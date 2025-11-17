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
    windowHeight: window.innerHeight,
    screenWidth: window.screen.width,
    screenHeight: window.screen.height,
    screenAvailWidth: window.screen.availWidth,
    screenAvailHeight: window.screen.availHeight,
    screenColorDepth: window.screen.colorDepth,
    screenPixelDepth: window.screen.pixelDepth,
    devicePixelRatio: window.devicePixelRatio,
    orientation: window.screen.orientation?.type,
    orientationAngle: window.screen.orientation?.angle,
  }), []);

  const getBrowserInfo = useCallback((): Json => {
    const nav = navigator;
    return {
      userAgent: nav.userAgent,
      platform: nav.platform,
      language: nav.language,
      languages: [...nav.languages], // Convert readonly to mutable array
      cookieEnabled: nav.cookieEnabled,
      doNotTrack: nav.doNotTrack,
      maxTouchPoints: nav.maxTouchPoints,
      hardwareConcurrency: nav.hardwareConcurrency,
      deviceMemory: (nav as any).deviceMemory,
      vendor: nav.vendor,
      vendorSub: nav.vendorSub,
      productSub: nav.productSub,
      appName: nav.appName,
      appVersion: nav.appVersion,
      appCodeName: nav.appCodeName,
      onLine: nav.onLine,
      pdfViewerEnabled: nav.pdfViewerEnabled,
      webdriver: nav.webdriver,
      // Connection info
      connectionType: (nav as any).connection?.effectiveType,
      connectionDownlink: (nav as any).connection?.downlink,
      connectionRtt: (nav as any).connection?.rtt,
      connectionSaveData: (nav as any).connection?.saveData,
      // Plugins info (limited for privacy)
      pluginsLength: nav.plugins?.length,
      mimeTypesLength: nav.mimeTypes?.length,
      // Permissions
      permissions: nav.permissions ? 'available' : 'unavailable',
      // Geolocation
      geolocationAvailable: nav.geolocation ? true : false,
      // Timezone
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      timezoneOffset: new Date().getTimezoneOffset(),
      // Media devices
      mediaDevicesAvailable: nav.mediaDevices ? true : false,
      // Battery
      batteryAvailable: (nav as any).getBattery ? true : false,
      // Storage
      storageAvailable: navigator.storage ? true : false,
      // Clipboard
      clipboardAvailable: navigator.clipboard ? true : false,
      // Service Worker
      serviceWorkerAvailable: 'serviceWorker' in nav,
      // Credentials
      credentialsAvailable: navigator.credentials ? true : false,
      // USB/Bluetooth/Serial
      usbAvailable: (nav as any).usb ? true : false,
      bluetoothAvailable: (nav as any).bluetooth ? true : false,
      serialAvailable: (nav as any).serial ? true : false,
      // Canvas fingerprint
      canvasSupport: document.createElement('canvas').getContext ? true : false,
      // WebGL
      webglSupport: document.createElement('canvas').getContext('webgl') ? true : false,
      webgl2Support: document.createElement('canvas').getContext('webgl2') ? true : false,
      // Audio context
      audioContextSupport: typeof AudioContext !== 'undefined',
      // Local/Session Storage
      localStorageAvailable: typeof localStorage !== 'undefined',
      sessionStorageAvailable: typeof sessionStorage !== 'undefined',
      // IndexedDB
      indexedDBAvailable: typeof indexedDB !== 'undefined',
    };
  }, []);

  return {
    anonymousId,
    sessionToken,
    deviceId,
    getDeviceInfo,
    getBrowserInfo
  };
};
