import { encrypt, decrypt, EncryptedData } from './encryption';

/**
 * Triple-layer encryption for user validator
 * Layer 1: Standard encryption
 * Layer 2: Obfuscation with rotation
 * Layer 3: Base64 encoding with checksum
 */

const ROTATION_KEY = 'BATCH_VALIDATOR_2025';

// Simple checksum for validation
const calculateChecksum = (data: string): string => {
  let sum = 0;
  for (let i = 0; i < data.length; i++) {
    sum += data.charCodeAt(i);
  }
  return (sum % 256).toString(16).padStart(2, '0');
};

// Layer 2: XOR rotation cipher
const rotationCipher = (text: string, key: string, reverse: boolean = false): string => {
  let result = '';
  for (let i = 0; i < text.length; i++) {
    const charCode = text.charCodeAt(i);
    const keyChar = key.charCodeAt(i % key.length);
    result += String.fromCharCode(charCode ^ keyChar);
  }
  return result;
};

/**
 * Simple encryption for user validator (server-compatible)
 * Uses only master key + user ID, no sessionStorage dependency
 */
export const encryptUserValidator = async (userId: string): Promise<string> => {
  try {
    const masterKey = localStorage.getItem('_mk') || await createMasterKey();
    
    // Create a simple deterministic encryption using PBKDF2 + AES
    const encoder = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey(
      'raw',
      encoder.encode(masterKey + userId),
      'PBKDF2',
      false,
      ['deriveKey']
    );
    
    const aesKey = await crypto.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt: encoder.encode('validator-salt-v1'),
        iterations: 100000,
        hash: 'SHA-256'
      },
      keyMaterial,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt']
    );
    
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const ciphertext = await crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      aesKey,
      encoder.encode(userId)
    );
    
    // Format: checksum:iv:ciphertext (all base64)
    const ivB64 = btoa(String.fromCharCode(...iv));
    const cipherB64 = btoa(String.fromCharCode(...new Uint8Array(ciphertext)));
    const combined = `${ivB64}:${cipherB64}`;
    const checksum = calculateChecksum(combined);
    
    return `${checksum}:${combined}`;
  } catch (error) {
    console.error('Error encrypting user validator:', error);
    throw new Error('Failed to encrypt user validator');
  }
};

async function createMasterKey(): Promise<string> {
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  const masterKey = Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
  localStorage.setItem('_mk', masterKey);
  return masterKey;
}

/**
 * Decrypt and validate user validator
 * Returns true if the validator decrypts to the expected userId
 */
export const decryptUserValidator = async (
  encryptedValidator: string,
  expectedUserId: string
): Promise<boolean> => {
  try {
    // Layer 3: Extract and verify checksum
    const parts = encryptedValidator.split(':');
    if (parts.length !== 2) return false;

    const [checksum, base64] = parts;
    const calculatedChecksum = calculateChecksum(base64);
    if (checksum !== calculatedChecksum) return false;

    // Decode base64
    const layer2 = atob(base64);

    // Layer 2: Reverse rotation cipher
    const layer1 = rotationCipher(layer2, ROTATION_KEY, true);

    // Layer 1: Decrypt AES
    const encryptedData: EncryptedData = JSON.parse(layer1);
    const decryptedUserId = await decrypt(encryptedData);

    // Validate
    return decryptedUserId === expectedUserId;
  } catch (error) {
    console.error('Error decrypting user validator:', error);
    return false;
  }
};

/**
 * Extract user ID from encrypted validator (for server-side use only)
 */
export const extractUserId = async (encryptedValidator: string): Promise<string | null> => {
  try {
    const parts = encryptedValidator.split(':');
    if (parts.length !== 2) return null;

    const [checksum, base64] = parts;
    const calculatedChecksum = calculateChecksum(base64);
    if (checksum !== calculatedChecksum) return null;

    const layer2 = atob(base64);
    const layer1 = rotationCipher(layer2, ROTATION_KEY, true);
    const encryptedData: EncryptedData = JSON.parse(layer1);
    
    return await decrypt(encryptedData);
  } catch (error) {
    console.error('Error extracting user ID:', error);
    return null;
  }
};
