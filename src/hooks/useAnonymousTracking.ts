import { useState, useCallback, useEffect } from 'react';
import { v4 as uuidv4 } from 'uuid';
import type { Json } from '@/integrations/supabase/types';
import { encrypt, decrypt } from '@/lib/encryption';

export const useAnonymousTracking = () => {
  const [anonymousId, setAnonymousId] = useState<string>('');
  const [sessionToken, setSessionToken] = useState<string>('');
  const [deviceId, setDeviceId] = useState<string>('');

  useEffect(() => {
    const initializeIds = async () => {
      // Initialize anonymous ID
      const storedAid = localStorage.getItem('_aid');
      if (storedAid) {
        try {
          const parsed = JSON.parse(storedAid);
          const decrypted = await decrypt(parsed);
          setAnonymousId(decrypted);
        } catch {
          const newId = uuidv4();
          setAnonymousId(newId);
          const encrypted = await encrypt(newId);
          localStorage.setItem('_aid', JSON.stringify(encrypted));
        }
      } else {
        const newId = uuidv4();
        setAnonymousId(newId);
        const encrypted = await encrypt(newId);
        localStorage.setItem('_aid', JSON.stringify(encrypted));
      }

      // Initialize device ID (persists across sessions for fraud detection)
      const storedDid = localStorage.getItem('_did');
      if (storedDid) {
        try {
          const parsed = JSON.parse(storedDid);
          const decrypted = await decrypt(parsed);
          setDeviceId(decrypted);
        } catch {
          const newId = uuidv4();
          setDeviceId(newId);
          const encrypted = await encrypt(newId);
          localStorage.setItem('_did', JSON.stringify(encrypted));
        }
      } else {
        const newId = uuidv4();
        setDeviceId(newId);
        const encrypted = await encrypt(newId);
        localStorage.setItem('_did', JSON.stringify(encrypted));
      }

      // Initialize session token
      const storedSt = sessionStorage.getItem('_st');
      if (storedSt) {
        try {
          const parsed = JSON.parse(storedSt);
          const decrypted = await decrypt(parsed);
          setSessionToken(decrypted);
        } catch {
          const newToken = uuidv4();
          setSessionToken(newToken);
          const encrypted = await encrypt(newToken);
          sessionStorage.setItem('_st', JSON.stringify(encrypted));
        }
      } else {
        const newToken = uuidv4();
        setSessionToken(newToken);
        const encrypted = await encrypt(newToken);
        sessionStorage.setItem('_st', JSON.stringify(encrypted));
      }
    };

    initializeIds();
  }, []);

  const getDeviceInfo = useCallback((): Json => ({
    windowWidth: window.innerWidth,
    windowHeight: window.innerHeight
  }), []);

  const getBrowserInfo = useCallback((): Json => ({
    // Minimal browser info
  }), []);

  return {
    anonymousId,
    sessionToken,
    deviceId,
    getDeviceInfo,
    getBrowserInfo
  };
};
