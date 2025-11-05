import { useState, useCallback } from 'react';
import { v4 as uuidv4 } from 'uuid';
import type { Json } from '@/integrations/supabase/types';
import { obfuscate, deobfuscate } from '@/lib/obfuscation';

export const useAnonymousTracking = () => {
  const [anonymousId] = useState(() => {
    const stored = localStorage.getItem('_aid');
    if (stored) return deobfuscate(stored);
    const newId = uuidv4();
    localStorage.setItem('_aid', obfuscate(newId));
    return newId;
  });

  const [sessionToken] = useState(() => {
    const stored = sessionStorage.getItem('_st');
    if (stored) return deobfuscate(stored);
    const newToken = uuidv4();
    sessionStorage.setItem('_st', obfuscate(newToken));
    return newToken;
  });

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
    getDeviceInfo,
    getBrowserInfo
  };
};
