import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface DeletionRequest {
  email: string;
  reason: string;
  additional_details?: string;
  session_token: string;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Verify authentication
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized - Authentication required' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 401 }
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Verify the JWT token and get user
    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    
    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: 'Invalid authentication token' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 401 }
      );
    }

    const { email, reason, additional_details, session_token }: DeletionRequest = await req.json();

    // Verify the user owns the email address
    if (user.email !== email) {
      return new Response(
        JSON.stringify({ error: 'You can only request deletion of your own account' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 403 }
      );
    }

    // Log without sensitive data
    console.log('Deletion request received');

    // Check rate limiting - count requests from this session in last 15 minutes
    const fifteenMinutesAgo = new Date(Date.now() - 15 * 60 * 1000).toISOString();
    const { data: recentRequests, error: countError } = await supabase
      .from('data_deletion_requests')
      .select('id', { count: 'exact' })
      .eq('session_token', session_token)
      .gte('created_at', fifteenMinutesAgo);

    if (countError) {
      console.error('Error checking rate limit:', countError);
    }

    const requestCount = recentRequests?.length || 0;

    // Rate limit: max 3 requests per 15 minutes
    if (requestCount >= 3) {
      console.warn('Rate limit exceeded for deletion request');
      
      // Trigger fraud detection
      await supabase.functions.invoke('fraud-detection', {
        body: {
          email,
          session_token,
          attempt_type: 'deletion_abuse',
        },
      });

      return new Response(
        JSON.stringify({ 
          rate_limited: true, 
          fraud_triggered: true,
          message: 'Too many requests' 
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 429 }
      );
    }

    // Validate input patterns for suspicious content
    const suspiciousPatterns = [
      /<script/i,
      /javascript:/i,
      /on\w+=/i,
      /%3Cscript/i,
      /data:text\/html/i,
      /../,
      /\x00/,
      /\$\{/,
      /eval\(/i,
      /exec\(/i,
      /'.*OR.*'.*=/i, // SQL injection
      /".*OR.*".*=/i,
    ];

    const allInputs = [email, reason, additional_details || ''].join(' ');
    const hasSuspiciousContent = suspiciousPatterns.some(pattern => pattern.test(allInputs));

    if (hasSuspiciousContent) {
      console.warn('Suspicious input detected in deletion request');
      
      // Trigger fraud detection
      await supabase.functions.invoke('fraud-detection', {
        body: {
          email,
          session_token,
          attempt_type: 'deletion_injection',
        },
      });

      return new Response(
        JSON.stringify({ 
          fraud_triggered: true,
          message: 'Invalid input detected' 
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 400 }
      );
    }

    // Insert the deletion request
    const { error: insertError } = await supabase
      .from('data_deletion_requests')
      .insert([{
        email,
        reason,
        additional_details,
        session_token,
      }]);

    if (insertError) {
      console.error('Error inserting deletion request:', insertError);
      throw insertError;
    }

    console.log('Deletion request successfully recorded');

    return new Response(
      JSON.stringify({ success: true }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in deletion-request function:', error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 500 }
    );
  }
});
