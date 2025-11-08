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
 * Encrypt user ID with triple-layer encryption
 */
export const encryptUserValidator = async (userId: string): Promise<string> => {
  try {
    // Layer 1: Standard AES encryption
    const encryptedData = await encrypt(userId);
    const layer1 = JSON.stringify(encryptedData);

    // Layer 2: Rotation cipher
    const layer2 = rotationCipher(layer1, ROTATION_KEY);

    // Layer 3: Base64 with checksum
    const base64 = btoa(layer2);
    const checksum = calculateChecksum(base64);
    const layer3 = `${checksum}:${base64}`;

    return layer3;
  } catch (error) {
    console.error('Error encrypting user validator:', error);
    throw new Error('Failed to encrypt user validator');
  }
};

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
