import { useEffect, useRef } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAnonymousTracking } from './useAnonymousTracking';

export const useFormCompletionTracking = () => {
  const startTimeRef = useRef<number | null>(null);
  const trackingIdRef = useRef<string | null>(null);
  const { anonymousId, sessionToken } = useAnonymousTracking();

  const startTracking = async () => {
    if (!startTimeRef.current) {
      startTimeRef.current = Date.now();
      
      const { data, error } = await supabase
        .from('form_completion_tracking')
        .insert([{
          anonymous_id: anonymousId,
          session_token: sessionToken,
          started_at: new Date().toISOString()
        }])
        .select('id')
        .single();

      if (!error && data) {
        trackingIdRef.current = data.id;
      }
    }
  };

  const completeTracking = async () => {
    if (startTimeRef.current && trackingIdRef.current) {
      const duration = (Date.now() - startTimeRef.current) / 1000;

      await supabase
        .from('form_completion_tracking')
        .update({
          completed_at: new Date().toISOString(),
          duration_seconds: duration
        })
        .eq('id', trackingIdRef.current);

      // Calculate statistics after form completion
      await supabase.rpc('calculate_statistics_with_outlier_removal');

      startTimeRef.current = null;
      trackingIdRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      startTimeRef.current = null;
      trackingIdRef.current = null;
    };
  }, []);

  return {
    startTracking,
    completeTracking
  };
};
