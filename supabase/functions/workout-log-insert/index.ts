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
      console.error('Missing authorization header');
      return new Response(
        JSON.stringify({ error: 'Authentication required' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 401 }
      );
    }

    // Verify the user's JWT token
    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: userError } = await supabaseClient.auth.getUser(token);
    
    if (userError || !user) {
      console.error('Authentication failed:', userError);
      return new Response(
        JSON.stringify({ error: 'Authentication failed' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 401 }
      );
    }

    const body: WorkoutLogInsertRequest = await req.json();
    
    // Validate encrypted data structure and size
    const MAX_FIELD_SIZE = 10240; // 10KB per field
    const encryptedFields = [
      body.encrypted_workout_type,
      body.encrypted_exercise_name,
      body.encrypted_sets,
      body.encrypted_reps,
      body.encrypted_weight,
      body.encrypted_rpe
    ];

    for (const field of encryptedFields) {
      // Validate structure
      if (!field || typeof field !== 'object' || !field.ciphertext || !field.iv) {
        console.error('Invalid encrypted data structure');
        return new Response(
          JSON.stringify({ error: 'Invalid data format' }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
        );
      }

      // Validate size
      const fieldSize = JSON.stringify(field).length;
      if (fieldSize > MAX_FIELD_SIZE) {
        console.error('Encrypted field exceeds size limit:', fieldSize);
        return new Response(
          JSON.stringify({ error: 'Data too large' }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
        );
      }
    }
    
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
      return new Response(
        JSON.stringify({ error: 'Insert failed' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
      );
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
    return new Response(
      JSON.stringify({ error: 'Request failed' }),
      { 
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      }
    );
  }
});
