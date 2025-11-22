import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Server-side decryption utilities (mirrors client-side encryption)
const ROTATION_KEY = 'BATCH_VALIDATOR_2025';
const ALGORITHM = 'AES-GCM';
const IV_LENGTH = 12;
const TAG_LENGTH = 128;

function calculateChecksum(data: string): string {
  let sum = 0;
  for (let i = 0; i < data.length; i++) {
    sum += data.charCodeAt(i);
  }
  return (sum % 256).toString(16).padStart(2, '0');
}

function rotationCipher(text: string, key: string): string {
  let result = '';
  for (let i = 0; i < text.length; i++) {
    const charCode = text.charCodeAt(i);
    const keyChar = key.charCodeAt(i % key.length);
    result += String.fromCharCode(charCode ^ keyChar);
  }
  return result;
}

function base64ToArrayBuffer(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

async function serverDecrypt(encryptedValidator: string, masterKey: string, userId: string): Promise<string | null> {
  try {
    // Format: checksum:iv:ciphertext
    const parts = encryptedValidator.split(':');
    if (parts.length !== 3) {
      console.error('Invalid validator format - expected 3 parts, got:', parts.length);
      return null;
    }
    
    const [checksum, ivB64, cipherB64] = parts;
    const combined = `${ivB64}:${cipherB64}`;
    const calculatedChecksum = calculateChecksum(combined);
    
    if (checksum !== calculatedChecksum) {
      console.error('Checksum validation failed');
      return null;
    }
    
    // Decode base64
    const iv = base64ToArrayBuffer(ivB64);
    const ciphertext = base64ToArrayBuffer(cipherB64);
    
    // Derive AES key using masterKey + userId
    const encoder = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey(
      'raw',
      encoder.encode(masterKey + userId),
      'PBKDF2',
      false,
      ['deriveKey']
    );
    
    const aesKey = await crypto.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt: encoder.encode('validator-salt-v1'),
        iterations: 100000,
        hash: 'SHA-256'
      },
      keyMaterial,
      { name: 'AES-GCM', length: 256 },
      false,
      ['decrypt']
    );
    
    // Decrypt
    const decrypted = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv },
      aesKey,
      ciphertext
    );
    
    const decoder = new TextDecoder();
    return decoder.decode(decrypted);
  } catch (error) {
    console.error('Server decryption error:', error);
    return null;
  }
}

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
      console.error('Missing authorization header');
      return new Response(
        JSON.stringify({ error: 'Authentication required' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Verify the user
    const { data: { user }, error: authError } = await supabase.auth.getUser(
      authHeader.replace('Bearer ', '')
    );

    if (authError || !user) {
      console.error('Authentication failed:', authError);
      return new Response(
        JSON.stringify({ error: 'Authentication failed' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { action, batchId, encryptedValidator, masterKey } = await req.json();

    if (action === 'getCurrentBatch') {
      // Decrypt validator server-side to verify user ownership
      if (!encryptedValidator || !masterKey) {
        console.error('Missing encryption parameters');
        return new Response(JSON.stringify({ error: 'Invalid request' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      
      const decryptedUserId = await serverDecrypt(encryptedValidator, masterKey, user.id);
      
      if (decryptedUserId !== user.id) {
        console.error('User ID mismatch for user:', user.id);
        return new Response(JSON.stringify({ error: 'Access denied' }), {
          status: 403,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      
      // Find batch with matching encrypted validator
      const { data: currentBatch, error } = await supabase
        .from('workout_batches')
        .select('id')
        .eq('encrypted_user_validator', encryptedValidator)
        .eq('is_current', true)
        .single();

      if (error && error.code !== 'PGRST116') {
        console.error('Batch fetch error:', error);
        return new Response(JSON.stringify({ error: 'Request failed' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }

      return new Response(
        JSON.stringify({ batchId: currentBatch?.id || null }),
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

      if (error) {
        console.error('Session fetch error:', error);
        return new Response(
          JSON.stringify({ error: 'Request failed' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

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

      if (error) {
        console.error('Prediction fetch error:', error);
        return new Response(
          JSON.stringify({ error: 'Request failed' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      return new Response(
        JSON.stringify({ predictions }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.error('Invalid action requested:', action);
    return new Response(
      JSON.stringify({ error: 'Invalid request' }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Batch management error:', error);
    return new Response(
      JSON.stringify({ error: 'Request failed' }),
      { 
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});
