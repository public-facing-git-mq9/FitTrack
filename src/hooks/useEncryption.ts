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
      throw new Error('Encryption key not available. Please log in.');
    }
    return encryptRaw(plaintext, encryptionKey);
  };

  const decrypt = async (encryptedData: EncryptedData): Promise<string> => {
    if (!encryptionKey) {
      throw new Error('Encryption key not available. Please log in.');
    }
    return decryptRaw(encryptedData, encryptionKey);
  };

  const encryptObject = async (obj: Record<string, any>): Promise<Record<string, any>> => {
    if (!encryptionKey) {
      throw new Error('Encryption key not available. Please log in.');
    }
    return encryptObjectRaw(obj, encryptionKey);
  };

  const decryptObject = async (obj: Record<string, any>): Promise<Record<string, any>> => {
    if (!encryptionKey) {
      throw new Error('Encryption key not available. Please log in.');
    }
    return decryptObjectRaw(obj, encryptionKey);
  };

  return {
    encrypt,
    decrypt,
    encryptObject,
    decryptObject,
    isEncryptionReady
  };
}
