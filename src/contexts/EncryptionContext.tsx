/**
 * Encryption Context
 * 
 * Manages the encryption key in memory for the current session.
 * The key is derived from the user's password and exists only in memory.
 * When the user logs out or closes the browser, the key is permanently lost.
 */

import { createContext, useContext, useState, useCallback, ReactNode } from 'react';

interface EncryptionContextType {
  encryptionKey: CryptoKey | null;
  userSalt: string | null;
  setEncryptionKey: (key: CryptoKey, salt: string) => void;
  clearEncryptionKey: () => void;
  isEncryptionReady: boolean;
}

const EncryptionContext = createContext<EncryptionContextType | undefined>(undefined);

export function EncryptionProvider({ children }: { children: ReactNode }) {
  const [encryptionKey, setEncryptionKeyState] = useState<CryptoKey | null>(null);
  const [userSalt, setUserSalt] = useState<string | null>(null);

  const setEncryptionKey = useCallback((key: CryptoKey, salt: string) => {
    console.log('🔑 Setting encryption key in context...');
    setEncryptionKeyState(key);
    setUserSalt(salt);
    console.log('✅ Encryption key set successfully - isReady:', key !== null && salt !== null);
  }, []);

  const clearEncryptionKey = useCallback(() => {
    console.log('🧹 Clearing encryption key from context...');
    setEncryptionKeyState(null);
    setUserSalt(null);
    console.log('🔒 Encryption key cleared from memory');
  }, []);

  const isEncryptionReady = encryptionKey !== null && userSalt !== null;
  
  // Debug logging when state changes
  console.log('🔍 EncryptionContext state:', { 
    hasKey: encryptionKey !== null, 
    hasSalt: userSalt !== null, 
    isReady: isEncryptionReady 
  });

  return (
    <EncryptionContext.Provider
      value={{
        encryptionKey,
        userSalt,
        setEncryptionKey,
        clearEncryptionKey,
        isEncryptionReady
      }}
    >
      {children}
    </EncryptionContext.Provider>
  );
}

export function useEncryptionContext() {
  const context = useContext(EncryptionContext);
  if (context === undefined) {
    throw new Error('useEncryptionContext must be used within EncryptionProvider');
  }
  return context;
}
