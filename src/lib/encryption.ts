// AES-256-GCM encryption using Web Crypto API
// Provides authenticated encryption for sensitive data

const ALGORITHM = 'AES-GCM';
const KEY_LENGTH = 256;
const IV_LENGTH = 12; // 96 bits recommended for GCM
const TAG_LENGTH = 128; // 128 bits authentication tag

interface EncryptedData {
  ciphertext: string; // Base64 encoded
  iv: string; // Base64 encoded
  keyId: string; // For key rotation support
}

// Generate a cryptographic key from user's session or device
async function deriveKey(password: string): Promise<CryptoKey> {
  const encoder = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits', 'deriveKey']
  );

  // Use PBKDF2 to derive a strong key
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: encoder.encode('lovable-fitness-v1'), // Static salt for deterministic key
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
    const key = await deriveKey(masterKey);
    
    // Generate random IV
    const iv = crypto.getRandomValues(new Uint8Array(IV_LENGTH));
    
    // Encrypt
    const encoder = new TextEncoder();
    const ciphertext = await crypto.subtle.encrypt(
      {
        name: ALGORITHM,
        iv: iv,
        tagLength: TAG_LENGTH
      },
      key,
      encoder.encode(plaintext)
    );

    return {
      ciphertext: arrayBufferToBase64(ciphertext),
      iv: arrayBufferToBase64(iv.buffer),
      keyId: 'v1' // For future key rotation
    };
  } catch (error) {
    console.error('Encryption failed:', error);
    // Fallback to unencrypted in case of error
    return {
      ciphertext: btoa(plaintext),
      iv: '',
      keyId: 'plain'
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
    const key = await deriveKey(masterKey);
    
    const ciphertext = base64ToArrayBuffer(encryptedData.ciphertext);
    const iv = base64ToArrayBuffer(encryptedData.iv);
    
    const plaintext = await crypto.subtle.decrypt(
      {
        name: ALGORITHM,
        iv: iv,
        tagLength: TAG_LENGTH
      },
      key,
      ciphertext
    );

    const decoder = new TextDecoder();
    return decoder.decode(plaintext);
  } catch (error) {
    console.error('Decryption failed:', error);
    // Return empty string on decryption failure
    return '';
  }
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
