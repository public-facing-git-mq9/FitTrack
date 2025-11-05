import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.7.1";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface FraudCheckRequest {
  sessionToken: string;
  email: string;
  userAgent: string;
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

    const { sessionToken, email, userAgent }: FraudCheckRequest = await req.json();

    // Get IP address from request
    const ipAddress = req.headers.get('x-forwarded-for')?.split(',')[0] || 
                     req.headers.get('x-real-ip') || 
                     'unknown';

    console.log('Fraud check initiated');

    // Initialize Supabase client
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

    // Verify the user's email matches the request
    if (user.email !== email) {
      return new Response(
        JSON.stringify({ error: 'Email mismatch - can only track your own authentication attempts' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 403 }
      );
    }

    // Check recent attempts for this session
    const { data: recentAttempts, error: attemptsError } = await supabase
      .from('auth_attempts')
      .select('*')
      .eq('session_token', sessionToken)
      .gte('created_at', new Date(Date.now() - 5 * 60 * 1000).toISOString())
      .order('created_at', { ascending: false });

    if (attemptsError) {
      console.error('Error fetching attempts:', attemptsError);
    }

    const attemptCount = recentAttempts?.length || 0;
    let fraudTriggered = false;
    let fraudScore = 0;
    let latitude = null;
    let longitude = null;

    // If 3 or more attempts in the same session, trigger fraud analysis (allows 2 attempts before triggering)
    if (attemptCount >= 3) {
      console.log('Fraud analysis triggered - multiple attempts detected');
      fraudTriggered = true;
      fraudScore = 50;

      // Get geolocation data from IP using ipapi.co
      try {
        const geoResponse = await fetch(`https://ipapi.co/${ipAddress}/json/`);
        if (geoResponse.ok) {
          const geoData = await geoResponse.json();
          latitude = geoData.latitude;
          longitude = geoData.longitude;
          console.log('Geolocation obtained');

          // Increase fraud score if using VPN/proxy
          if (geoData.org?.toLowerCase().includes('vpn') || 
              geoData.org?.toLowerCase().includes('proxy')) {
            fraudScore += 30;
          }
        }
      } catch (geoError) {
        console.error('Geolocation lookup failed:', geoError);
      }

      // Check for suspicious patterns
      if (recentAttempts) {
        const uniqueEmails = new Set(recentAttempts.map(a => a.email));
        if (uniqueEmails.size > 2) {
          fraudScore += 20; // Multiple email attempts
        }
      }
    }

    // Extract OS info from user agent
    const osInfo = extractOS(userAgent);

    // Store the auth attempt with fraud analysis
    const { error: insertError } = await supabase
      .from('auth_attempts')
      .insert({
        session_token: sessionToken,
        attempt_type: 'signin',
        email: email,
        user_agent: userAgent,
        os_info: osInfo,
        ip_address: ipAddress,
        latitude: latitude,
        longitude: longitude,
        fraud_score: fraudScore,
        fraud_triggered: fraudTriggered,
      });

    if (insertError) {
      console.error('Error storing auth attempt:', insertError);
      throw insertError;
    }

    console.log('Auth attempt recorded:', { fraudTriggered, attemptCount });

    return new Response(
      JSON.stringify({
        success: true,
        fraudTriggered,
        fraudScore,
        attemptCount: attemptCount + 1,
        ipAddress,
        osInfo,
        ...(fraudTriggered && { latitude, longitude }),
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Fraud detection error:', error);
    return new Response(
      JSON.stringify({ 
        error: error instanceof Error ? error.message : 'Unknown error',
        success: false,
      }),
      {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});

function extractOS(userAgent: string): string {
  if (userAgent.includes('Windows')) return 'Windows';
  if (userAgent.includes('Mac OS')) return 'macOS';
  if (userAgent.includes('Linux')) return 'Linux';
  if (userAgent.includes('Android')) return 'Android';
  if (userAgent.includes('iOS') || userAgent.includes('iPhone') || userAgent.includes('iPad')) return 'iOS';
  return 'Unknown';
}
