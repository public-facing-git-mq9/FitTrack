// Migration utility to convert old encrypted data to new obfuscated format
import { supabase } from "@/integrations/supabase/client";
import { encrypt } from "./encryption";

interface OldEncryptedData {
  ciphertext: string;
  iv: string;
  keyId: string;
  hmac?: string;
  ephemeralSalt?: string;
  'badger-work-s1'?: string;
  'badger-work-s2'?: string;
}

const MIGRATION_FLAG = '_encryption_migrated_v2';

// Legacy decrypt function with backward compatibility for migration only
async function legacyDecrypt(encryptedData: OldEncryptedData): Promise<string> {
  const ALGORITHM = 'AES-GCM';
  const KEY_LENGTH = 256;
  const IV_LENGTH = 12;
  const TAG_LENGTH = 128;
  const HMAC_ALGORITHM = 'SHA-256';
  const DETERMINISTIC_SALT_KEY = 'lovable-fitness-deterministic-v1';

  const getMasterKey = async (): Promise<string> => {
    let masterKey = localStorage.getItem('_mk');
    if (!masterKey) {
      const array = new Uint8Array(32);
      crypto.getRandomValues(array);
      masterKey = Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
      localStorage.setItem('_mk', masterKey);
    }
    return masterKey;
  };

  const getUserId = async (): Promise<string> => {
    let userId = sessionStorage.getItem('_uid');
    if (!userId) {
      const array = new Uint8Array(16);
      crypto.getRandomValues(array);
      userId = Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
      sessionStorage.setItem('_uid', userId);
    }
    return userId;
  };

  const getDeterministicSalt = async (): Promise<string> => {
    const masterKey = await getMasterKey();
    const userId = await getUserId();
    const saltSource = `${masterKey}-${userId}-${DETERMINISTIC_SALT_KEY}`;
    const encoder = new TextEncoder();
    const data = encoder.encode(saltSource);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    return arrayBufferToBase64(hashBuffer);
  };

  const deriveHmacKey = async (password: string, deterministicSalt: string): Promise<CryptoKey> => {
    const encoder = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey(
      'raw',
      encoder.encode(password + deterministicSalt),
      'PBKDF2',
      false,
      ['deriveBits', 'deriveKey']
    );

    return crypto.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt: encoder.encode(DETERMINISTIC_SALT_KEY),
        iterations: 100000,
        hash: 'SHA-256'
      },
      keyMaterial,
      { name: 'HMAC', hash: HMAC_ALGORITHM, length: 256 },
      false,
      ['sign', 'verify']
    );
  };

  const deriveAesKey = async (password: string, ephemeralSalt: string): Promise<CryptoKey> => {
    const encoder = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey(
      'raw',
      encoder.encode(password),
      'PBKDF2',
      false,
      ['deriveBits', 'deriveKey']
    );

    return crypto.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt: encoder.encode(ephemeralSalt),
        iterations: 100000,
        hash: 'SHA-256'
      },
      keyMaterial,
      { name: ALGORITHM, length: KEY_LENGTH },
      false,
      ['encrypt', 'decrypt']
    );
  };

  const arrayBufferToBase64 = (buffer: ArrayBuffer): string => {
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.length; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  };

  const base64ToArrayBuffer = (base64: string): ArrayBuffer => {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes.buffer;
  };

  const constantTimeCompare = (a: Uint8Array, b: Uint8Array): boolean => {
    if (a.length !== b.length) return false;
    let result = 0;
    for (let i = 0; i < a.length; i++) {
      result |= a[i] ^ b[i];
    }
    return result === 0;
  };

  try {
    if (encryptedData.keyId === 'plain') {
      return atob(encryptedData.ciphertext);
    }

    const masterKey = await getMasterKey();
    const deterministicSalt = await getDeterministicSalt();

    // Handle legacy v1 encryption
    if (encryptedData.keyId === 'v1') {
      const aesKey = await deriveAesKey(masterKey, 'lovable-fitness-v1');
      const ciphertext = base64ToArrayBuffer(encryptedData.ciphertext);
      const iv = base64ToArrayBuffer(encryptedData.iv);
      
      const plaintext = await crypto.subtle.decrypt(
        { name: ALGORITHM, iv: iv, tagLength: TAG_LENGTH },
        aesKey,
        ciphertext
      );

      const decoder = new TextDecoder();
      return decoder.decode(plaintext);
    }

    // Handle v2-hmac or galts-badger-work-obscurer (with backward compatibility)
    const hmacKey = await deriveHmacKey(masterKey, deterministicSalt);
    const ciphertext = base64ToArrayBuffer(encryptedData.ciphertext);
    
    // Support both old and new field names
    const hmacValue = encryptedData['badger-work-s1'] || encryptedData.hmac || '';
    const storedHmac = base64ToArrayBuffer(hmacValue);
    const computedHmac = await crypto.subtle.sign('HMAC', hmacKey, new Uint8Array(ciphertext));
    
    const hmacValid = constantTimeCompare(
      new Uint8Array(storedHmac),
      new Uint8Array(computedHmac)
    );
    
    if (!hmacValid) {
      throw new Error('HMAC verification failed');
    }

    const ephemeralSaltValue = encryptedData['badger-work-s2'] || encryptedData.ephemeralSalt || '';
    const aesKey = await deriveAesKey(masterKey, ephemeralSaltValue);
    const iv = base64ToArrayBuffer(encryptedData.iv);
    
    const obfuscatedData = await crypto.subtle.decrypt(
      { name: ALGORITHM, iv: iv, tagLength: TAG_LENGTH },
      aesKey,
      ciphertext
    );

    const obfuscatedBytes = new Uint8Array(obfuscatedData);
    const encoder = new TextEncoder();
    const keystream = await crypto.subtle.sign('HMAC', hmacKey, encoder.encode(deterministicSalt));
    const hmacBytes = new Uint8Array(keystream);
    
    const deobfuscatedData = new Uint8Array(obfuscatedBytes.length);
    for (let i = 0; i < obfuscatedBytes.length; i++) {
      deobfuscatedData[i] = obfuscatedBytes[i] ^ hmacBytes[i % hmacBytes.length];
    }

    const decoder = new TextDecoder();
    return decoder.decode(deobfuscatedData);
  } catch (error) {
    console.error('Legacy decryption failed:', error);
    return '';
  }
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function isMigrationComplete(): boolean {
  return localStorage.getItem(MIGRATION_FLAG) === 'true';
}

function markMigrationComplete(): void {
  localStorage.setItem(MIGRATION_FLAG, 'true');
}

// Parse encrypted data from database (might be string or object)
function parseEncryptedData(data: any): OldEncryptedData | null {
  if (!data) return null;
  
  if (typeof data === 'string') {
    try {
      return JSON.parse(data);
    } catch {
      return null;
    }
  }
  
  if (typeof data === 'object') {
    return data;
  }
  
  return null;
}

// Check if data needs migration (has old field names)
function needsMigration(data: any): boolean {
  const parsed = parseEncryptedData(data);
  if (!parsed) return false;
  
  return (
    parsed.keyId === 'v1' ||
    parsed.keyId === 'v2-hmac' ||
    ('hmac' in parsed && !('badger-work-s1' in parsed)) ||
    ('ephemeralSalt' in parsed && !('badger-work-s2' in parsed))
  );
}

// Migrate a single encrypted field
async function migrateEncryptedField(data: any): Promise<any> {
  const parsed = parseEncryptedData(data);
  
  if (!parsed || !needsMigration(data)) {
    return data; // Already in new format or invalid
  }
  
  try {
    // Decrypt using legacy function with backward compatibility
    const plaintext = await legacyDecrypt(parsed);
    
    if (!plaintext) {
      console.warn('Failed to decrypt field during migration');
      return data; // Keep old data if decryption fails
    }
    
    // Re-encrypt using new format
    const newData = await encrypt(plaintext);
    return newData;
  } catch (error) {
    console.error('Migration error for field:', error);
    return data; // Keep old data on error
  }
}

// Migrate workout_exercises table
async function migrateWorkoutExercises(userId: string): Promise<number> {
  const { data: exercises, error } = await supabase
    .from('workout_exercises')
    .select('*')
    .eq('user_id', userId);

  if (error || !exercises) {
    console.error('Error fetching exercises:', error);
    return 0;
  }

  let migratedCount = 0;

  for (const exercise of exercises) {
    let needsUpdate = false;
    const updates: any = {};

    if (exercise.encrypted_user_id && needsMigration(exercise.encrypted_user_id)) {
      updates.encrypted_user_id = await migrateEncryptedField(exercise.encrypted_user_id);
      needsUpdate = true;
    }

    if (exercise.encrypted_name && needsMigration(exercise.encrypted_name)) {
      updates.encrypted_name = await migrateEncryptedField(exercise.encrypted_name);
      needsUpdate = true;
    }

    if (needsUpdate) {
      const { error: updateError } = await supabase
        .from('workout_exercises')
        .update(updates)
        .eq('id', exercise.id);

      if (!updateError) {
        migratedCount++;
      }
    }
  }

  return migratedCount;
}

// Migrate workout_sessions table
async function migrateWorkoutSessions(userId: string): Promise<number> {
  const { data: sessions, error } = await supabase
    .from('workout_sessions')
    .select('*')
    .eq('user_id', userId);

  if (error || !sessions) {
    console.error('Error fetching sessions:', error);
    return 0;
  }

  let migratedCount = 0;

  for (const session of sessions) {
    if (session.encrypted_user_id && needsMigration(session.encrypted_user_id)) {
      const updates = {
        encrypted_user_id: await migrateEncryptedField(session.encrypted_user_id)
      };

      const { error: updateError } = await supabase
        .from('workout_sessions')
        .update(updates)
        .eq('id', session.id);

      if (!updateError) {
        migratedCount++;
      }
    }
  }

  return migratedCount;
}

// Migrate workout_logs table
async function migrateWorkoutLogs(userId: string): Promise<number> {
  // Get all sessions for this user first
  const { data: sessions, error: sessionsError } = await supabase
    .from('workout_sessions')
    .select('id')
    .eq('user_id', userId);

  if (sessionsError || !sessions) {
    console.error('Error fetching sessions for logs:', sessionsError);
    return 0;
  }

  const sessionIds = sessions.map(s => s.id);
  if (sessionIds.length === 0) return 0;

  const { data: logs, error } = await supabase
    .from('workout_logs')
    .select('*')
    .in('session_id', sessionIds);

  if (error || !logs) {
    console.error('Error fetching logs:', error);
    return 0;
  }

  let migratedCount = 0;

  for (const log of logs) {
    let needsUpdate = false;
    const updates: any = {};

    if (log.encrypted_weight && needsMigration(log.encrypted_weight)) {
      updates.encrypted_weight = await migrateEncryptedField(log.encrypted_weight);
      needsUpdate = true;
    }

    if (log.encrypted_exercise_name && needsMigration(log.encrypted_exercise_name)) {
      updates.encrypted_exercise_name = await migrateEncryptedField(log.encrypted_exercise_name);
      needsUpdate = true;
    }

    if (log.encrypted_rpe && needsMigration(log.encrypted_rpe)) {
      updates.encrypted_rpe = await migrateEncryptedField(log.encrypted_rpe);
      needsUpdate = true;
    }

    if (needsUpdate) {
      const { error: updateError } = await supabase
        .from('workout_logs')
        .update(updates)
        .eq('id', log.id);

      if (!updateError) {
        migratedCount++;
      }
    }
  }

  return migratedCount;
}

// Main migration function
export async function migrateAllEncryptedData(): Promise<{
  success: boolean;
  exercisesMigrated: number;
  sessionsMigrated: number;
  logsMigrated: number;
  error?: string;
}> {
  try {
    // Check if already migrated
    if (isMigrationComplete()) {
      return {
        success: true,
        exercisesMigrated: 0,
        sessionsMigrated: 0,
        logsMigrated: 0
      };
    }

    // Get current user
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError || !user) {
      return {
        success: false,
        exercisesMigrated: 0,
        sessionsMigrated: 0,
        logsMigrated: 0,
        error: 'No authenticated user'
      };
    }

    console.log('Starting encryption migration...');

    // Migrate all tables
    const exercisesMigrated = await migrateWorkoutExercises(user.id);
    const sessionsMigrated = await migrateWorkoutSessions(user.id);
    const logsMigrated = await migrateWorkoutLogs(user.id);

    // Mark migration as complete
    markMigrationComplete();

    console.log(`Migration complete: ${exercisesMigrated} exercises, ${sessionsMigrated} sessions, ${logsMigrated} logs`);

    return {
      success: true,
      exercisesMigrated,
      sessionsMigrated,
      logsMigrated
    };
  } catch (error) {
    console.error('Migration failed:', error);
    return {
      success: false,
      exercisesMigrated: 0,
      sessionsMigrated: 0,
      logsMigrated: 0,
      error: error instanceof Error ? error.message : 'Unknown error'
    };
  }
}
