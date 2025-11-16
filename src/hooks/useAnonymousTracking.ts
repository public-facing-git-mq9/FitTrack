import { useState, useCallback, useEffect } from 'react';
import { v4 as uuidv4 } from 'uuid';
import type { Json } from '@/integrations/supabase/types';

export const useAnonymousTracking = () => {
  const [anonymousId, setAnonymousId] = useState<string>('');
  const [sessionToken, setSessionToken] = useState<string>('');
  const [deviceId, setDeviceId] = useState<string>('');

  useEffect(() => {
    // Initialize anonymous ID
    let storedAid = localStorage.getItem('_aid');
    if (!storedAid) {
      storedAid = uuidv4();
      localStorage.setItem('_aid', storedAid);
    }
    setAnonymousId(storedAid);

    // Initialize device ID (persists across sessions for fraud detection)
    let storedDid = localStorage.getItem('_did');
    if (!storedDid) {
      storedDid = uuidv4();
      localStorage.setItem('_did', storedDid);
    }
    setDeviceId(storedDid);

    // Initialize session token
    let storedSt = sessionStorage.getItem('_st');
    if (!storedSt) {
      storedSt = uuidv4();
      sessionStorage.setItem('_st', storedSt);
    }
    setSessionToken(storedSt);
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
