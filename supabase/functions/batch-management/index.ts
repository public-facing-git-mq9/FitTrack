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
    // Layer 3: Extract and verify checksum
    const parts = encryptedValidator.split(':');
    if (parts.length !== 2) return null;
    
    const [checksum, base64] = parts;
    const calculatedChecksum = calculateChecksum(base64);
    if (checksum !== calculatedChecksum) return null;
    
    // Decode base64
    const layer2 = atob(base64);
    
    // Layer 2: Reverse rotation cipher
    const layer1 = rotationCipher(layer2, ROTATION_KEY);
    
    // Layer 1: Parse encrypted data structure
    const encryptedData = JSON.parse(layer1);
    
    // Derive deterministic salt
    const saltSource = `${masterKey}-${userId}-lovable-fitness-deterministic-v1`;
    const encoder = new TextEncoder();
    const saltData = encoder.encode(saltSource);
    const deterministicSaltHash = await crypto.subtle.digest('SHA-256', saltData);
    const deterministicSalt = arrayBufferToBase64(deterministicSaltHash);
    
    // Derive HMAC key
    const hmacKeyMaterial = await crypto.subtle.importKey(
      'raw',
      encoder.encode(masterKey + deterministicSalt),
      'PBKDF2',
      false,
      ['deriveBits', 'deriveKey']
    );
    
    const hmacKey = await crypto.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt: encoder.encode('lovable-fitness-deterministic-v1'),
        iterations: 100000,
        hash: 'SHA-256'
      },
      hmacKeyMaterial,
      { name: 'HMAC', hash: 'SHA-256', length: 256 },
      false,
      ['sign', 'verify']
    );
    
    // Derive AES key
    const aesKeyMaterial = await crypto.subtle.importKey(
      'raw',
      encoder.encode(masterKey),
      'PBKDF2',
      false,
      ['deriveBits', 'deriveKey']
    );
    
    const aesKey = await crypto.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt: encoder.encode(encryptedData['badger-work-s2']),
        iterations: 100000,
        hash: 'SHA-256'
      },
      aesKeyMaterial,
      { name: ALGORITHM, length: 256 },
      false,
      ['decrypt']
    );
    
    // Decrypt AES
    const ciphertext = base64ToArrayBuffer(encryptedData.ciphertext);
    const iv = base64ToArrayBuffer(encryptedData.iv);
    
    const obfuscatedData = await crypto.subtle.decrypt(
      {
        name: ALGORITHM,
        iv: iv,
        tagLength: TAG_LENGTH
      },
      aesKey,
      ciphertext
    );
    
    // Deobfuscate HMAC layer
    const obfuscatedBytes = new Uint8Array(obfuscatedData);
    const keystream = await crypto.subtle.sign('HMAC', hmacKey, encoder.encode(deterministicSalt));
    const hmacBytes = new Uint8Array(keystream);
    
    const deobfuscatedData = new Uint8Array(obfuscatedBytes.length);
    for (let i = 0; i < obfuscatedBytes.length; i++) {
      deobfuscatedData[i] = obfuscatedBytes[i] ^ hmacBytes[i % hmacBytes.length];
    }
    
    const decoder = new TextDecoder();
    return decoder.decode(deobfuscatedData);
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
      throw new Error('No authorization header');
    }

    // Verify the user
    const { data: { user }, error: authError } = await supabase.auth.getUser(
      authHeader.replace('Bearer ', '')
    );

    if (authError || !user) {
      throw new Error('Unauthorized');
    }

    const { action, batchId, encryptedValidator, masterKey } = await req.json();

    if (action === 'getCurrentBatch') {
      // Decrypt validator server-side to verify user ownership
      if (!encryptedValidator || !masterKey) {
        return new Response(JSON.stringify({ error: 'Missing encryption parameters' }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
      
      const decryptedUserId = await serverDecrypt(encryptedValidator, masterKey, user.id);
      
      if (decryptedUserId !== user.id) {
        console.error('User ID mismatch:', { decryptedUserId, expectedUserId: user.id });
        return new Response(JSON.stringify({ error: 'Invalid validator' }), {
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
        return new Response(JSON.stringify({ error: error.message }), {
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
