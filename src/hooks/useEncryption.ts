/**
 * Encryption Hook
 * 
 * Provides easy access to encryption functions with the current session key
 */

import { useEncryptionContext } from '@/contexts/EncryptionContext';
import {
  encrypt as encryptRaw,
  decrypt as decryptRaw,
  encryptObject as encryptObjectRaw,
  decryptObject as decryptObjectRaw,
  EncryptedData
} from '@/lib/zeroKnowledgeEncryption';

export function useEncryption() {
  const { encryptionKey, isEncryptionReady } = useEncryptionContext();

  const encrypt = async (plaintext: string): Promise<EncryptedData> => {
    if (!encryptionKey) {
      throw new Error('Encryption key not available. Please log in again.');
    }
    try {
      return encryptRaw(plaintext, encryptionKey);
    } catch (error) {
      console.error('Encryption failed:', error);
      throw new Error('Failed to encrypt data. Your session may have expired.');
    }
  };

  const decrypt = async (encryptedData: EncryptedData): Promise<string> => {
    if (!encryptionKey) {
      throw new Error('Encryption key not available. Please log in again.');
    }
    try {
      return decryptRaw(encryptedData, encryptionKey);
    } catch (error) {
      console.error('Decryption failed:', error);
      throw new Error('Failed to decrypt data. Wrong password or corrupted data.');
    }
  };

  const encryptObject = async (obj: Record<string, any>): Promise<Record<string, any>> => {
    if (!encryptionKey) {
      throw new Error('Encryption key not available. Please log in again.');
    }
    try {
      return encryptObjectRaw(obj, encryptionKey);
    } catch (error) {
      console.error('Object encryption failed:', error);
      throw new Error('Failed to encrypt data. Your session may have expired.');
    }
  };

  const decryptObject = async (obj: Record<string, any>): Promise<Record<string, any>> => {
    if (!encryptionKey) {
      throw new Error('Encryption key not available. Please log in again.');
    }
    try {
      return decryptObjectRaw(obj, encryptionKey);
    } catch (error) {
      console.error('Object decryption failed:', error);
      throw new Error('Failed to decrypt data. Wrong password or corrupted data.');
    }
  };

  return {
    encrypt,
    decrypt,
    encryptObject,
    decryptObject,
    isEncryptionReady
  };
}
