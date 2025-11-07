import { useCallback } from 'react';

const SESSION_TRACKER_KEY = '_st_tracker';
const FRAUD_THRESHOLD_MS = 45 * 1000; // 45 seconds

interface SessionTracker {
  timestamps: number[];
  deviceId: string;
}

export const useFraudDetection = () => {
  const checkRapidSessionCreation = useCallback((deviceId: string): boolean => {
    try {
      const stored = localStorage.getItem(SESSION_TRACKER_KEY);
      const now = Date.now();
      
      let tracker: SessionTracker;
      
      if (stored) {
        tracker = JSON.parse(stored);
        
        // Filter out timestamps older than 45 seconds
        tracker.timestamps = tracker.timestamps.filter(
          (ts) => now - ts < FRAUD_THRESHOLD_MS
        );
        
        // Check if there's a session within the last 45 seconds
        if (tracker.timestamps.length > 0 && tracker.deviceId === deviceId) {
          console.warn('Fraud detected: Rapid session creation detected');
          return true;
        }
      } else {
        tracker = {
          timestamps: [],
          deviceId
        };
      }
      
      // Add current timestamp
      tracker.timestamps.push(now);
      tracker.deviceId = deviceId;
      
      // Store updated tracker
      localStorage.setItem(SESSION_TRACKER_KEY, JSON.stringify(tracker));
      
      return false;
    } catch (error) {
      console.error('Error checking rapid session creation:', error);
      return false;
    }
  }, []);

  const clearSessionTracker = useCallback(() => {
    try {
      localStorage.removeItem(SESSION_TRACKER_KEY);
      console.log('Session tracker cleared after successful login');
    } catch (error) {
      console.error('Error clearing session tracker:', error);
    }
  }, []);

  return {
    checkRapidSessionCreation,
    clearSessionTracker
  };
};
