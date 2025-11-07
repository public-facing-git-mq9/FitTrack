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
  deviceId?: string;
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

    const { sessionToken, email, userAgent, deviceId }: FraudCheckRequest = await req.json();

    // Get IP address from request
    const ipAddress = req.headers.get('x-forwarded-for')?.split(',')[0] || 
                     req.headers.get('x-real-ip') || 
                     'unknown';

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

    let fraudScore = 0;
    let fraudTriggered = false;
    let fraudOccurrence: any[] = [];

    // Check for rapid device session creation (45 seconds)
    if (deviceId) {
      const fortyFiveSecondsAgo = new Date(Date.now() - 45 * 1000).toISOString();
      const { data: recentDeviceSessions, error: deviceError } = await supabase
        .from('device_sessions')
        .select('*')
        .eq('device_id', deviceId)
        .gte('created_at', fortyFiveSecondsAgo);

      if (deviceError) {
        console.error('Error fetching device sessions:', deviceError);
      }

      // Flag as fraud if creating sessions within 45 seconds
      if (recentDeviceSessions && recentDeviceSessions.length >= 1) {
        fraudTriggered = true;
        fraudScore = 60;

        // Collect comprehensive geolocation data
        try {
          const geoResponse = await fetch(`http://ip-api.com/json/${ipAddress}?fields=status,message,country,countryCode,region,regionName,city,zip,lat,lon,timezone,isp,org,as,asname,proxy,hosting`);
          const geoData = await geoResponse.json();
          
          if (geoData.status === 'success') {
            fraudOccurrence.push({
              timestamp: new Date().toISOString(),
              reason: 'rapid_session_creation',
              device_id: deviceId,
              ip_address: ipAddress,
              country: geoData.country,
              country_code: geoData.countryCode,
              region: geoData.regionName,
              city: geoData.city,
              postal: geoData.zip,
              latitude: geoData.lat,
              longitude: geoData.lon,
              timezone: geoData.timezone,
              isp: geoData.isp,
              org: geoData.org,
              asn: geoData.as,
              asn_name: geoData.asname,
              is_proxy: geoData.proxy || false,
              is_hosting: geoData.hosting || false,
              user_agent: userAgent,
              session_count: recentDeviceSessions.length + 1,
              time_since_last_session_seconds: recentDeviceSessions.length > 0 
                ? (Date.now() - new Date(recentDeviceSessions[0].created_at).getTime()) / 1000 
                : null
            });

            // Increase fraud score for VPN/proxy/hosting
            if (geoData.proxy || geoData.hosting) {
              fraudScore += 30;
            }
          }
        } catch (geoError) {
          console.error('Geolocation error:', geoError);
          fraudOccurrence.push({
            timestamp: new Date().toISOString(),
            reason: 'rapid_session_creation',
            device_id: deviceId,
            ip_address: ipAddress,
            geolocation_error: String(geoError),
            user_agent: userAgent,
            session_count: recentDeviceSessions.length + 1
          });
        }
      }

      // Record this device session
      await supabase.from('device_sessions').insert({
        device_id: deviceId,
        session_token: sessionToken,
        ip_address: ipAddress,
        user_agent: userAgent
      });
    }

    // Extract OS info from user agent
    const osInfo = extractOS(userAgent);

    // Store the auth attempt with fraud occurrence data
    const { error: insertError } = await supabase
      .from('auth_attempts')
      .insert({
        session_token: sessionToken,
        email: email,
        user_agent: userAgent,
        operating_system: osInfo,
        ip_address: ipAddress,
        fraud_score: fraudScore,
        fraud_triggered: fraudTriggered,
        fraud_occurrence: fraudTriggered ? fraudOccurrence : []
      });

    if (insertError) {
      console.error('Error inserting auth attempt:', insertError);
      throw insertError;
    }

    return new Response(
      JSON.stringify({
        success: true,
        fraudTriggered,
        fraudScore,
        fraudOccurrence: fraudTriggered ? fraudOccurrence : [],
        ipAddress,
        osInfo,
        message: fraudTriggered 
          ? 'Suspicious activity detected - rapid session creation' 
          : 'Authentication check passed'
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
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
