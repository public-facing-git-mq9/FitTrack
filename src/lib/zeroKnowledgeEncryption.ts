/**
 * Zero-Knowledge Encryption Module
 * 
 * This implements proper zero-knowledge encryption where:
 * - Encryption keys are derived from user password using PBKDF2
 * - Keys are NEVER stored anywhere (not localStorage, not database)
 * - Keys exist only in memory during the session
 * - Server cannot decrypt data (true zero-knowledge)
 * - Losing password = permanent data loss (no recovery possible)
 * 
 * Architecture:
 * - PBKDF2 with 600,000 iterations for key derivation
 * - AES-256-GCM for authenticated encryption
 * - Unique IV per encrypted field
 * - Per-user salt stored in database (public, not secret)
 */

const PBKDF2_ITERATIONS = 600000; // OWASP recommendation for 2024
const SALT_LENGTH = 32; // 256 bits
const IV_LENGTH = 12; // 96 bits for GCM
const KEY_LENGTH = 256; // 256 bits for AES-256

export interface EncryptedData {
  ciphertext: string; // Base64 encoded
  iv: string; // Base64 encoded
}

/**
 * Generate a random salt for a new user
 * This salt is stored in the database (public, not secret)
 */
export function generateSalt(): string {
  const saltArray = new Uint8Array(SALT_LENGTH);
  crypto.getRandomValues(saltArray);
  return arrayBufferToBase64(saltArray);
}

/**
 * Derive encryption key from password and salt using PBKDF2
 * This is CPU-intensive by design (prevents brute force)
 * 
 * @param password - User's password (never stored)
 * @param salt - Per-user salt from database
 * @returns CryptoKey for AES-GCM encryption
 */
export async function deriveKeyFromPassword(
  password: string,
  salt: string
): Promise<CryptoKey> {
  // Convert password to key material
  const encoder = new TextEncoder();
  const passwordBuffer = encoder.encode(password);
  
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    passwordBuffer,
    'PBKDF2',
    false,
    ['deriveKey']
  );

  // Convert salt from base64
  const saltBytes = base64ToArrayBuffer(salt);

  // Derive the actual encryption key
  return await crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: saltBytes as BufferSource,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256'
    },
    keyMaterial,
    {
      name: 'AES-GCM',
      length: KEY_LENGTH
    },
    false, // Not extractable (can't export the key)
    ['encrypt', 'decrypt']
  );
}

/**
 * Encrypt plaintext using AES-256-GCM
 * 
 * @param plaintext - Data to encrypt
 * @param key - Derived encryption key
 * @returns Encrypted data with IV
 */
export async function encrypt(
  plaintext: string,
  key: CryptoKey
): Promise<EncryptedData> {
  const encoder = new TextEncoder();
  const data = encoder.encode(plaintext);

  // Generate random IV (unique per encryption)
  const iv = crypto.getRandomValues(new Uint8Array(IV_LENGTH));

  // Encrypt with AES-GCM (includes authentication tag)
  const ciphertext = await crypto.subtle.encrypt(
    {
      name: 'AES-GCM',
      iv: iv
    },
    key,
    data
  );

  return {
    ciphertext: arrayBufferToBase64(ciphertext),
    iv: arrayBufferToBase64(iv)
  };
}

/**
 * Decrypt ciphertext using AES-256-GCM
 * 
 * @param encryptedData - Data to decrypt with IV
 * @param key - Derived encryption key
 * @returns Decrypted plaintext
 * @throws Error if decryption fails (wrong key, tampered data)
 */
export async function decrypt(
  encryptedData: EncryptedData,
  key: CryptoKey
): Promise<string> {
  const ciphertextBytes = base64ToArrayBuffer(encryptedData.ciphertext);
  const ivBytes = base64ToArrayBuffer(encryptedData.iv);

  try {
    const decrypted = await crypto.subtle.decrypt(
      {
        name: 'AES-GCM',
        iv: ivBytes as BufferSource
      },
      key,
      ciphertextBytes as BufferSource
    );

    const decoder = new TextDecoder();
    return decoder.decode(decrypted);
  } catch (error) {
    console.error('Decryption failed:', error);
    throw new Error('Failed to decrypt data. Wrong password or corrupted data.');
  }
}

/**
 * Encrypt an entire object (recursively encrypts string values)
 */
export async function encryptObject(
  obj: Record<string, any>,
  key: CryptoKey
): Promise<Record<string, any>> {
  const result: Record<string, any> = {};
  
  for (const [k, value] of Object.entries(obj)) {
    if (typeof value === 'string') {
      result[k] = await encrypt(value, key);
    } else if (typeof value === 'object' && value !== null) {
      result[k] = await encryptObject(value, key);
    } else {
      result[k] = value;
    }
  }
  
  return result;
}

/**
 * Decrypt an entire object (recursively decrypts EncryptedData values)
 */
export async function decryptObject(
  obj: Record<string, any>,
  key: CryptoKey
): Promise<Record<string, any>> {
  const result: Record<string, any> = {};
  
  for (const [k, value] of Object.entries(obj)) {
    if (value && typeof value === 'object' && 'ciphertext' in value && 'iv' in value) {
      result[k] = await decrypt(value as EncryptedData, key);
    } else if (typeof value === 'object' && value !== null) {
      result[k] = await decryptObject(value, key);
    } else {
      result[k] = value;
    }
  }
  
  return result;
}

// Helper functions for base64 encoding/decoding
function arrayBufferToBase64(buffer: ArrayBuffer | Uint8Array): string {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToArrayBuffer(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}
