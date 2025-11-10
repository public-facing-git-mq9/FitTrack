import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { encryptUserValidator, decryptUserValidator } from '@/lib/batchEncryption';

export const useBatchManagement = () => {
  const [currentBatchId, setCurrentBatchId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadCurrentBatch();
  }, []);

  const loadCurrentBatch = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setIsLoading(false);
        return;
      }

      // Get master key and create encrypted validator
      const masterKey = localStorage.getItem('_mk');
      if (!masterKey) {
        console.error("No master key found - initializing new key");
        // This will trigger creation on first encrypt call
      }

      const encryptedValidator = await encryptUserValidator(user.id);
      const masterKeyForServer = localStorage.getItem('_mk')!; // Get it after potential creation

      // Use edge function to get current batch (validates encrypted user validator server-side)
      const { data: sessionData } = await supabase.auth.getSession();
      const response = await supabase.functions.invoke('batch-management', {
        body: { 
          action: 'getCurrentBatch',
          encryptedValidator,
          masterKey: masterKeyForServer
        },
        headers: {
          Authorization: `Bearer ${sessionData.session?.access_token}`
        }
      });

      if (response.error) throw response.error;

      const { batchId } = response.data;

      if (batchId) {
        setCurrentBatchId(batchId);
      } else {
        // No current batch, create one
        await createNewBatch(user.id);
      }
    } catch (error) {
      console.error('Error loading current batch:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const createNewBatch = async (userId: string) => {
    try {
      const encryptedValidator = await encryptUserValidator(userId);
      
      const { data, error } = await supabase
        .from('workout_batches')
        .insert([{
          encrypted_user_validator: encryptedValidator,
          is_current: true
        }])
        .select()
        .single();

      if (error) throw error;
      setCurrentBatchId(data.id);
      return data.id;
    } catch (error) {
      console.error('Error creating new batch:', error);
      throw error;
    }
  };

  const mergeBatches = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      // Get all non-current batches
      const { data: oldBatches } = await supabase
        .from('workout_batches')
        .select('*')
        .eq('is_current', false)
        .is('merged_at', null);

      if (!oldBatches || oldBatches.length === 0) {
        return; // Nothing to merge
      }

      // Mark current batch as merged
      if (currentBatchId) {
        await supabase
          .from('workout_batches')
          .update({ is_current: false, merged_at: new Date().toISOString() })
          .eq('id', currentBatchId);
      }

      // Mark old batches as merged
      const oldBatchIds = oldBatches.map(b => b.id);
      await supabase
        .from('workout_batches')
        .update({ merged_at: new Date().toISOString() })
        .in('id', oldBatchIds);

      // Create new current batch (combining old + current)
      const newBatchId = await createNewBatch(user.id);
      
      // Update all sessions from old batches to new batch
      await supabase
        .from('workout_sessions')
        .update({ batch_id: newBatchId })
        .in('batch_id', [...oldBatchIds, currentBatchId].filter(Boolean));

      // Update all exercises from old batches to new batch
      await supabase
        .from('workout_exercises')
        .update({ batch_id: newBatchId })
        .in('batch_id', [...oldBatchIds, currentBatchId].filter(Boolean));

      setCurrentBatchId(newBatchId);
    } catch (error) {
      console.error('Error merging batches:', error);
      throw error;
    }
  };

  const completeCurrentBatch = async () => {
    try {
      if (!currentBatchId) return;

      // Mark current batch as not current
      await supabase
        .from('workout_batches')
        .update({ is_current: false })
        .eq('id', currentBatchId);

      // Check if we need to merge (more than 2 batches total)
      const { data: allBatches } = await supabase
        .from('workout_batches')
        .select('id')
        .is('merged_at', null);

      if (allBatches && allBatches.length > 2) {
        await mergeBatches();
      } else {
        // Just create a new current batch
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          await createNewBatch(user.id);
        }
      }
    } catch (error) {
      console.error('Error completing batch:', error);
      throw error;
    }
  };

  return {
    currentBatchId,
    isLoading,
    createNewBatch,
    mergeBatches,
    completeCurrentBatch,
    reloadBatch: loadCurrentBatch
  };
};
