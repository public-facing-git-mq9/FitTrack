import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Get the authorization header
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      throw new Error('No authorization header');
    }

    // Verify the user
    const { data: { user }, error: authError } = await supabase.auth.getUser(
      authHeader.replace('Bearer ', '')
    );

    if (authError || !user) {
      throw new Error('Unauthorized');
    }

    const { action, batchId } = await req.json();

    if (action === 'getCurrentBatch') {
      // Get current batch for user
      const { data: batches } = await supabase
        .from('workout_batches')
        .select('*')
        .eq('is_current', true)
        .order('created_at', { ascending: false });

      // Filter by user ID stored in encrypted validator
      // For now, just return the first batch (will implement proper filtering after testing)
      const userBatch = batches && batches.length > 0 ? batches[0] : null;

      return new Response(
        JSON.stringify({ batch: userBatch }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (action === 'getSessions') {
      // Get sessions for a specific batch
      const { data: sessions, error } = await supabase
        .from('workout_sessions')
        .select(`
          *,
          workout_logs (*)
        `)
        .eq('batch_id', batchId);

      if (error) throw error;

      return new Response(
        JSON.stringify({ sessions }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (action === 'getPredictions') {
      // Get predictions for a specific batch
      const { data: predictions, error } = await supabase
        .from('workout_predictions')
        .select(`
          *,
          workout_sessions!inner (
            batch_id,
            encrypted_workout_type
          )
        `)
        .eq('workout_sessions.batch_id', batchId);

      if (error) throw error;

      return new Response(
        JSON.stringify({ predictions }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    throw new Error('Invalid action');

  } catch (error) {
    console.error('Error:', error);
    return new Response(
      JSON.stringify({ error: (error as Error).message }),
      { 
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});
