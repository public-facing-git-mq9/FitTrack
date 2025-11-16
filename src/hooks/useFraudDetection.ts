import { useCallback } from 'react';

const SESSION_TRACKER_KEY = '_st_tracker';
const FAILED_LOGIN_TRACKER_KEY = '_fl_tracker';
const FRAUD_THRESHOLD_MS = 45 * 1000; // 45 seconds
const MAX_FAILED_ATTEMPTS = 3;

interface SessionTracker {
  timestamps: number[];
  deviceId: string;
}

interface FailedLoginTracker {
  attempts: number;
  sessionToken: string;
  lastAttempt: number;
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

  const trackFailedLogin = useCallback((sessionToken: string): boolean => {
    try {
      const stored = sessionStorage.getItem(FAILED_LOGIN_TRACKER_KEY);
      const now = Date.now();
      
      let tracker: FailedLoginTracker;
      
      if (stored) {
        tracker = JSON.parse(stored);
        
        // Reset if different session or more than 5 minutes passed
        if (tracker.sessionToken !== sessionToken || now - tracker.lastAttempt > 300000) {
          tracker = {
            attempts: 1,
            sessionToken,
            lastAttempt: now
          };
        } else {
          tracker.attempts++;
          tracker.lastAttempt = now;
        }
      } else {
        tracker = {
          attempts: 1,
          sessionToken,
          lastAttempt: now
        };
      }
      
      sessionStorage.setItem(FAILED_LOGIN_TRACKER_KEY, JSON.stringify(tracker));
      
      // Check if fraud threshold reached
      if (tracker.attempts >= MAX_FAILED_ATTEMPTS) {
        console.warn(`Fraud detected: ${tracker.attempts} failed login attempts in same session`);
        return true;
      }
      
      return false;
    } catch (error) {
      console.error('Error tracking failed login:', error);
      return false;
    }
  }, []);

  const clearSessionTracker = useCallback(() => {
    try {
      localStorage.removeItem(SESSION_TRACKER_KEY);
      sessionStorage.removeItem(FAILED_LOGIN_TRACKER_KEY);
      console.log('Session trackers cleared after successful login');
    } catch (error) {
      console.error('Error clearing session tracker:', error);
    }
  }, []);

  return {
    checkRapidSessionCreation,
    trackFailedLogin,
    clearSessionTracker
  };
};
