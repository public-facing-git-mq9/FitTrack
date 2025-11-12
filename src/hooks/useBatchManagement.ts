import { useState, useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';

const BATCH_STORAGE_KEY = '_current_batch_id';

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

      // Check localStorage first for cached batch ID
      const cachedBatchId = localStorage.getItem(BATCH_STORAGE_KEY);
      
      // Get current batch from database
      const { data: currentBatch, error } = await supabase
        .from('workout_batches')
        .select('id')
        .eq('user_id', user.id)
        .eq('is_current', true)
        .is('merged_at', null)
        .single();

      if (error && error.code !== 'PGRST116') { // PGRST116 = no rows returned
        throw error;
      }

      if (currentBatch) {
        setCurrentBatchId(currentBatch.id);
        localStorage.setItem(BATCH_STORAGE_KEY, currentBatch.id);
      } else if (cachedBatchId) {
        // Verify cached batch still exists and is current
        const { data: cachedBatch } = await supabase
          .from('workout_batches')
          .select('id')
          .eq('id', cachedBatchId)
          .eq('user_id', user.id)
          .eq('is_current', true)
          .single();
        
        if (cachedBatch) {
          setCurrentBatchId(cachedBatchId);
        } else {
          // Cached batch is invalid, create new one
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
      const { data, error } = await supabase
        .from('workout_batches')
        .insert([{
          user_id: userId,
          is_current: true
        }])
        .select()
        .single();

      if (error) throw error;
      setCurrentBatchId(data.id);
      localStorage.setItem(BATCH_STORAGE_KEY, data.id);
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
      
      // Update all workout logs from old batches to new batch
      await supabase
        .from('workout_logs')
        .update({ batch_id: newBatchId })
        .in('batch_id', [...oldBatchIds, currentBatchId].filter(Boolean));

      // Update all predictions from old batches to new batch
      await supabase
        .from('workout_predictions')
        .update({ batch_id: newBatchId })
        .in('batch_id', [...oldBatchIds, currentBatchId].filter(Boolean));

      setCurrentBatchId(newBatchId);
      localStorage.setItem(BATCH_STORAGE_KEY, newBatchId);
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
