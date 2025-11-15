import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.78.0'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

interface WorkoutLogInsertRequest {
  batch_id: string
  encrypted_workout_type: any
  encrypted_exercise_name: any
  encrypted_sets: any
  encrypted_reps: any
  encrypted_weight: any
  encrypted_rpe: any
}

Deno.serve(async (req) => {
  // Handle CORS preflight requests
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '',
      {
        auth: {
          persistSession: false,
        },
      }
    );

    // Get the authorization header from the request
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      throw new Error('No authorization header');
    }

    // Verify the user's JWT token
    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: userError } = await supabaseClient.auth.getUser(token);
    
    if (userError || !user) {
      throw new Error('Unauthorized');
    }

    const body: WorkoutLogInsertRequest = await req.json();
    
    console.log('Inserting workout log for batch:', body.batch_id);

    // Insert the new workout log
    const { data, error: insertError } = await supabaseClient
      .from('workout_logs')
      .insert({
        batch_id: body.batch_id,
        encrypted_workout_type: body.encrypted_workout_type,
        encrypted_exercise_name: body.encrypted_exercise_name,
        encrypted_sets: body.encrypted_sets,
        encrypted_reps: body.encrypted_reps,
        encrypted_weight: body.encrypted_weight,
        encrypted_rpe: body.encrypted_rpe,
      })
      .select()
      .single();

    if (insertError) {
      console.error('Error inserting workout log:', insertError);
      throw insertError;
    }

    console.log('Workout log inserted successfully:', data.id);

    return new Response(
      JSON.stringify({ success: true, data }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    );
  } catch (error) {
    console.error('Error in workout-log-insert:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      }
    );
  }
});
