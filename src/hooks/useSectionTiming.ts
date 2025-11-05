import { useEffect, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAnonymousTracking } from './useAnonymousTracking';

export const useSectionTiming = (sectionName: string) => {
  const startTimeRef = useRef<number | null>(null);
  const { anonymousId, sessionToken } = useAnonymousTracking();

  useEffect(() => {
    // Record start time when section becomes visible
    startTimeRef.current = Date.now();

    return () => {
      // Record time spent when leaving section
      if (startTimeRef.current) {
        const timeSpent = (Date.now() - startTimeRef.current) / 1000; // Convert to seconds

        supabase.from('section_timings').insert([{
          anonymous_id: anonymousId,
          session_token: sessionToken,
          section_name: sectionName,
          time_spent_seconds: timeSpent
        }]).then(({ error }) => {
          if (error) console.error('Error tracking section timing:', error);
        });
      }
    };
  }, [sectionName, anonymousId, sessionToken]);
};
