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
  deviceId: string;
  rapidSessionDetected: boolean; // Client-side detection flag
  failedLoginDetected: boolean; // Multiple failed login attempts
  telemetry?: {
    browser: any;
    device: any;
  };
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // Verify authentication
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      console.error('Missing authorization header');
      return new Response(
        JSON.stringify({ error: 'Authentication required' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 401 }
      );
    }

    const { sessionToken, email, userAgent, deviceId, rapidSessionDetected, failedLoginDetected, telemetry }: FraudCheckRequest = await req.json();

    // Initialize Supabase client
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Verify the JWT token and get user
    const token = authHeader.replace('Bearer ', '');
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    
    if (authError || !user) {
      console.error('Authentication failed:', authError);
      return new Response(
        JSON.stringify({ error: 'Authentication failed' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 401 }
      );
    }

    // Verify the user's email matches the request
    if (user.email !== email) {
      console.error('Email mismatch for user:', user.id);
      return new Response(
        JSON.stringify({ error: 'Access denied' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' }, status: 403 }
      );
    }

    let fraudScore = 0;
    let fraudTriggered = false;
    let fraudOccurrence: any[] = [];

    // Only collect IP and geolocation data if fraud was detected client-side
    if (rapidSessionDetected || failedLoginDetected) {
      fraudTriggered = true;
      fraudScore = rapidSessionDetected ? 60 : 50;

      // NOW we can collect IP address since fraud has been detected
      const ipAddress = req.headers.get('x-forwarded-for')?.split(',')[0] || 
                       req.headers.get('x-real-ip') || 
                       'unknown';

      // Collect comprehensive geolocation data
      try {
        const geoResponse = await fetch(`http://ip-api.com/json/${ipAddress}?fields=status,message,country,countryCode,region,regionName,city,zip,lat,lon,timezone,isp,org,as,asname,proxy,hosting`);
        const geoData = await geoResponse.json();
        
        if (geoData.status === 'success') {
          const reasons = [];
          if (rapidSessionDetected) reasons.push('rapid_session_creation');
          if (failedLoginDetected) reasons.push('multiple_failed_logins');
          
          fraudOccurrence.push({
            timestamp: new Date().toISOString(),
            reason: reasons.join(', '),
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
            // Comprehensive telemetry
            browser_telemetry: telemetry?.browser || null,
            device_telemetry: telemetry?.device || null
          });

          // Increase fraud score for VPN/proxy/hosting
          if (geoData.proxy || geoData.hosting) {
            fraudScore += 30;
          }
        }
      } catch (geoError) {
        console.error('Geolocation error:', geoError);
        const reasons = [];
        if (rapidSessionDetected) reasons.push('rapid_session_creation');
        if (failedLoginDetected) reasons.push('multiple_failed_logins');
        
        fraudOccurrence.push({
          timestamp: new Date().toISOString(),
          reason: reasons.join(', '),
          device_id: deviceId,
          geolocation_error: String(geoError),
          user_agent: userAgent,
          // Comprehensive telemetry
          browser_telemetry: telemetry?.browser || null,
          device_telemetry: telemetry?.device || null
        });
      }
    }

    // Extract OS info from user agent
    const osInfo = extractOS(userAgent);

    // Store the auth attempt with fraud occurrence data
    // Only store IP address if fraud was detected (GDPR compliant)
    const { error: insertError } = await supabase
      .from('auth_attempts')
      .insert({
        session_token: sessionToken,
        email: email,
        user_agent: userAgent,
        operating_system: osInfo,
        ip_address: fraudTriggered ? fraudOccurrence[0]?.ip_address : null,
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
        osInfo,
        message: fraudTriggered 
          ? `Suspicious activity detected - ${rapidSessionDetected ? 'rapid session creation' : ''}${rapidSessionDetected && failedLoginDetected ? ' and ' : ''}${failedLoginDetected ? 'multiple failed logins' : ''}`
          : 'Authentication check passed'
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    console.error('Fraud detection error:', error);
    return new Response(
      JSON.stringify({ 
        error: 'Request failed',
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
