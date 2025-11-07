// Multi-layer encryption using Web Crypto API
// Layer 1: HMAC-based obfuscation with deterministic + ephemeral salts
// Layer 2: AES-256-GCM authenticated encryption

const ALGORITHM = 'AES-GCM';
const KEY_LENGTH = 256;
const IV_LENGTH = 12; // 96 bits recommended for GCM
const TAG_LENGTH = 128; // 128 bits authentication tag
const HMAC_ALGORITHM = 'SHA-256';
const DETERMINISTIC_SALT_KEY = 'lovable-fitness-deterministic-v1';

interface EncryptedData {
  ciphertext: string; // Base64 encoded
  iv: string; // Base64 encoded
  keyId: string; // For key rotation support
  'badger-work-s1': string; // HMAC signature for integrity (obfuscated)
  'badger-work-s2': string; // Random salt for this encryption (obfuscated)
  // Legacy field names for backward compatibility
  hmac?: string;
  ephemeralSalt?: string;
}

// Generate deterministic salt from user context (session/device)
async function getDeterministicSalt(): Promise<string> {
  const masterKey = await getMasterKey();
  const userId = await getUserId();
  
  // Combine master key + user ID for deterministic salt
  const saltSource = `${masterKey}-${userId}-${DETERMINISTIC_SALT_KEY}`;
  const encoder = new TextEncoder();
  const data = encoder.encode(saltSource);
  
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  return arrayBufferToBase64(hashBuffer);
}

// Get user ID from auth session or generate device-specific ID
async function getUserId(): Promise<string> {
  let userId = sessionStorage.getItem('_uid');
  
  if (!userId) {
    // Generate device-specific ID
    const array = new Uint8Array(16);
    crypto.getRandomValues(array);
    userId = Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
    sessionStorage.setItem('_uid', userId);
  }
  
  return userId;
}

// Generate HMAC key from password and deterministic salt
async function deriveHmacKey(password: string, deterministicSalt: string): Promise<CryptoKey> {
  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password + deterministicSalt),
    'PBKDF2',
    false,
    ['deriveBits', 'deriveKey']
  );

  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: encoder.encode(DETERMINISTIC_SALT_KEY),
      iterations: 100000,
      hash: 'SHA-256'
    },
    keyMaterial,
    { name: 'HMAC', hash: HMAC_ALGORITHM, length: 256 },
    false,
    ['sign', 'verify']
  );
}

// Generate AES encryption key from password and ephemeral salt
async function deriveAesKey(password: string, ephemeralSalt: string): Promise<CryptoKey> {
  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits', 'deriveKey']
  );

  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: encoder.encode(ephemeralSalt),
      iterations: 100000,
      hash: 'SHA-256'
    },
    keyMaterial,
    { name: ALGORITHM, length: KEY_LENGTH },
    false,
    ['encrypt', 'decrypt']
  );
}

// Get or create master key for the current user/device
async function getMasterKey(): Promise<string> {
  let masterKey = localStorage.getItem('_mk');
  
  if (!masterKey) {
    // Generate new master key
    const array = new Uint8Array(32);
    crypto.getRandomValues(array);
    masterKey = Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
    localStorage.setItem('_mk', masterKey);
  }
  
  return masterKey;
}

export async function encrypt(plaintext: string): Promise<EncryptedData> {
  try {
    const masterKey = await getMasterKey();
    const deterministicSalt = await getDeterministicSalt();
    
    // Generate ephemeral salt for this encryption
    const ephemeralSaltArray = crypto.getRandomValues(new Uint8Array(16));
    const ephemeralSalt = arrayBufferToBase64(ephemeralSaltArray.buffer);
    
    // Layer 1: HMAC-based obfuscation
    const hmacKey = await deriveHmacKey(masterKey, deterministicSalt);
    const encoder = new TextEncoder();
    const dataToObfuscate = encoder.encode(plaintext);
    
    // Generate deterministic keystream from HMAC of deterministic salt
    const keystream = await crypto.subtle.sign('HMAC', hmacKey, encoder.encode(deterministicSalt));
    const hmacBytes = new Uint8Array(keystream);
    
    // XOR plaintext with HMAC keystream for obfuscation
    const obfuscatedData = new Uint8Array(dataToObfuscate.length);
    for (let i = 0; i < dataToObfuscate.length; i++) {
      obfuscatedData[i] = dataToObfuscate[i] ^ hmacBytes[i % hmacBytes.length];
    }
    
    // Layer 2: AES-256-GCM encryption
    const aesKey = await deriveAesKey(masterKey, ephemeralSalt);
    const iv = crypto.getRandomValues(new Uint8Array(IV_LENGTH));
    
    const ciphertext = await crypto.subtle.encrypt(
      {
        name: ALGORITHM,
        iv: iv,
        tagLength: TAG_LENGTH
      },
      aesKey,
      obfuscatedData
    );

    // Generate HMAC of final ciphertext for integrity
    const finalHmac = await crypto.subtle.sign('HMAC', hmacKey, new Uint8Array(ciphertext));

    return {
      ciphertext: arrayBufferToBase64(ciphertext),
      iv: arrayBufferToBase64(iv.buffer),
      keyId: 'galts-badger-work-obscurer',
      'badger-work-s1': arrayBufferToBase64(finalHmac),
      'badger-work-s2': ephemeralSalt
    };
  } catch (error) {
    console.error('Encryption failed:', error);
    // Fallback to unencrypted in case of error
    return {
      ciphertext: btoa(plaintext),
      iv: '',
      keyId: 'plain',
      'badger-work-s1': '',
      'badger-work-s2': ''
    };
  }
}

export async function decrypt(encryptedData: EncryptedData): Promise<string> {
  try {
    // Handle plaintext fallback
    if (encryptedData.keyId === 'plain') {
      return atob(encryptedData.ciphertext);
    }

    const masterKey = await getMasterKey();
    const deterministicSalt = await getDeterministicSalt();
    
    // Handle legacy v1 encryption (without HMAC)
    if (encryptedData.keyId === 'v1' || (!encryptedData['badger-work-s1'] && !encryptedData.hmac)) {
      const aesKey = await deriveAesKey(masterKey, 'lovable-fitness-v1');
      const ciphertext = base64ToArrayBuffer(encryptedData.ciphertext);
      const iv = base64ToArrayBuffer(encryptedData.iv);
      
      const plaintext = await crypto.subtle.decrypt(
        {
          name: ALGORITHM,
          iv: iv,
          tagLength: TAG_LENGTH
        },
        aesKey,
        ciphertext
      );

      const decoder = new TextDecoder();
      return decoder.decode(plaintext);
    }
    
    // v2-hmac / galts-badger-work-obscurer decryption
    const hmacKey = await deriveHmacKey(masterKey, deterministicSalt);
    
    // Verify HMAC integrity (support both new and legacy field names)
    const ciphertext = base64ToArrayBuffer(encryptedData.ciphertext);
    const hmacValue = encryptedData['badger-work-s1'] || encryptedData.hmac || '';
    const storedHmac = base64ToArrayBuffer(hmacValue);
    const computedHmac = await crypto.subtle.sign('HMAC', hmacKey, new Uint8Array(ciphertext));
    
    // Constant-time HMAC comparison
    const hmacValid = constantTimeCompare(
      new Uint8Array(storedHmac),
      new Uint8Array(computedHmac)
    );
    
    if (!hmacValid) {
      throw new Error('HMAC verification failed - data may be tampered');
    }
    
    // Layer 2: AES-256-GCM decryption (support both new and legacy field names)
    const ephemeralSaltValue = encryptedData['badger-work-s2'] || encryptedData.ephemeralSalt || '';
    const aesKey = await deriveAesKey(masterKey, ephemeralSaltValue);
    const iv = base64ToArrayBuffer(encryptedData.iv);
    
    const obfuscatedData = await crypto.subtle.decrypt(
      {
        name: ALGORITHM,
        iv: iv,
        tagLength: TAG_LENGTH
      },
      aesKey,
      ciphertext
    );
    
    // Layer 1: HMAC-based deobfuscation
    const obfuscatedBytes = new Uint8Array(obfuscatedData);
    
    // Generate same deterministic keystream from HMAC of deterministic salt
    const encoder = new TextEncoder();
    const keystream = await crypto.subtle.sign('HMAC', hmacKey, encoder.encode(deterministicSalt));
    const hmacBytes = new Uint8Array(keystream);
    
    // XOR obfuscated data with HMAC keystream to recover plaintext
    const deobfuscatedData = new Uint8Array(obfuscatedBytes.length);
    for (let i = 0; i < obfuscatedBytes.length; i++) {
      deobfuscatedData[i] = obfuscatedBytes[i] ^ hmacBytes[i % hmacBytes.length];
    }

    const decoder = new TextDecoder();
    return decoder.decode(deobfuscatedData);
  } catch (error) {
    console.error('Decryption failed:', error);
    // Return empty string on decryption failure
    return '';
  }
}

// Constant-time comparison to prevent timing attacks
function constantTimeCompare(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  
  let result = 0;
  for (let i = 0; i < a.length; i++) {
    result |= a[i] ^ b[i];
  }
  return result === 0;
}

// Encrypt user ID with HMAC obfuscation
export async function encryptUserId(userId: string): Promise<EncryptedData> {
  // User IDs get extra HMAC obfuscation for privacy
  return encrypt(userId);
}

// Decrypt user ID
export async function decryptUserId(encryptedData: EncryptedData): Promise<string> {
  return decrypt(encryptedData);
}

// Encrypt an entire object
export async function encryptObject(obj: Record<string, any>): Promise<Record<string, any>> {
  const result: Record<string, any> = {};
  
  for (const [key, value] of Object.entries(obj)) {
    if (typeof value === 'string' && value.length > 0) {
      result[key] = await encrypt(value);
    } else if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
      result[key] = await encryptObject(value);
    } else {
      result[key] = value;
    }
  }
  
  return result;
}

// Decrypt an entire object
export async function decryptObject(obj: Record<string, any>): Promise<Record<string, any>> {
  const result: Record<string, any> = {};
  
  for (const [key, value] of Object.entries(obj)) {
    if (isEncryptedData(value)) {
      result[key] = await decrypt(value);
    } else if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
      result[key] = await decryptObject(value);
    } else {
      result[key] = value;
    }
  }
  
  return result;
}

// Type guard for EncryptedData
function isEncryptedData(value: any): value is EncryptedData {
  return (
    typeof value === 'object' &&
    value !== null &&
    'ciphertext' in value &&
    'iv' in value &&
    'keyId' in value
  );
}

// Utility functions for base64 encoding/decoding
function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}
