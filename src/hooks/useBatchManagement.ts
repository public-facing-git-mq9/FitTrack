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

      // Get current batch
      const { data: batches } = await supabase
        .from('workout_batches')
        .select('*')
        .eq('is_current', true)
        .order('created_at', { ascending: false })
        .limit(1);

      if (batches && batches.length > 0) {
        // Verify the batch belongs to this user
        const isValid = await decryptUserValidator(batches[0].encrypted_user_validator, user.id);
        if (isValid) {
          setCurrentBatchId(batches[0].id);
        } else {
          // Invalid batch, create new one
          await createNewBatch(user.id);
        }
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
