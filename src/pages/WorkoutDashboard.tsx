import { Header } from "@/components/Header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus, TrendingUp } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { useBatchManagement } from "@/hooks/useBatchManagement";
import { useEncryption } from "@/hooks/useEncryption";
import type { EncryptedData } from "@/lib/zeroKnowledgeEncryption";

interface PredictedMax {
  exercise_name: string;
  predicted_1rm: number;
  workout_type: string;
}

export default function WorkoutDashboard() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { currentBatchId } = useBatchManagement();
  const { decrypt, isEncryptionReady } = useEncryption();
  const [loading, setLoading] = useState(true);
  const [predictions, setPredictions] = useState<PredictedMax[]>([]);
  const [workoutTypes, setWorkoutTypes] = useState<string[]>([]);
  const [selectedType, setSelectedType] = useState<string>("");

  useEffect(() => {
    checkAuth();
  }, []);

  useEffect(() => {
    if (isEncryptionReady) {
      fetchPredictions();
    }
  }, [isEncryptionReady]);

  const checkAuth = async () => {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session) {
      navigate("/auth");
    }
  };

  const fetchPredictions = async () => {
    if (!isEncryptionReady) {
      console.error("❌ Encryption not ready - redirecting to auth");
      toast({
        title: "Session expired",
        description: "Please sign in again to access your encrypted data.",
        variant: "destructive",
      });
      setLoading(false);
      // Clear session and redirect to auth
      await supabase.auth.signOut();
      navigate("/auth");
      return;
    }

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      console.log("Fetching predictions for user:", user.id);

      // Get all user's batches
      const { data: userBatches, error: batchesError } = await supabase
        .from("workout_batches")
        .select("id")
        .eq("user_id", user.id);

      if (batchesError) {
        console.error('Error fetching batches:', batchesError);
        throw batchesError;
      }

      if (!userBatches || userBatches.length === 0) {
        setLoading(false);
        return;
      }

      const batchIds = userBatches.map(b => b.id);

      // Fetch ALL workout logs for cleanup and analysis
      const { data: allLogs, error: logsError } = await supabase
        .from("workout_logs")
        .select("*")
        .in("batch_id", batchIds);

      if (logsError) {
        console.error('Database error:', logsError);
        throw logsError;
      }

      // Cleanup: Delete oldest logs for exercises with more than 4 entries
      const exerciseLogMap = new Map<string, any[]>();
      
      for (const log of allLogs || []) {
        try {
          const exerciseName = await decrypt(log.encrypted_exercise_name as unknown as EncryptedData);
          if (exerciseName) {
            if (!exerciseLogMap.has(exerciseName)) {
              exerciseLogMap.set(exerciseName, []);
            }
            exerciseLogMap.get(exerciseName)!.push(log);
          }
        } catch (decryptError) {
          console.error("Failed to decrypt exercise name for log:", log.id, decryptError);
          continue;
        }
      }

      // Delete excess logs (keep only 4 most recent per exercise)
      for (const [exerciseName, logs] of exerciseLogMap.entries()) {
        if (logs.length > 4) {
          // Sort by ID (oldest first)
          logs.sort((a, b) => a.id.localeCompare(b.id));
          
          // Delete oldest logs beyond the first 4
          const logsToDelete = logs.slice(0, logs.length - 4);
          const idsToDelete = logsToDelete.map(log => log.id);
          
          console.log(`Cleaning up ${idsToDelete.length} old logs for ${exerciseName}`);
          
          const { error: deleteError } = await supabase
            .from("workout_logs")
            .delete()
            .in("id", idsToDelete);

          if (deleteError) {
            console.error('Error deleting old logs:', deleteError);
          }
        }
      }

      // Fetch ALL predictions for cleanup
      const { data: allPredictions, error: predictionsError } = await supabase
        .from("workout_predictions")
        .select("*")
        .in("batch_id", batchIds);

      if (predictionsError) {
        console.error('Database error:', predictionsError);
        throw predictionsError;
      }

      // Cleanup predictions: Delete oldest predictions for exercises with more than 4 entries
      const exercisePredictionMap = new Map<string, any[]>();
      
      for (const pred of allPredictions || []) {
        try {
          const exerciseName = await decrypt(pred.encrypted_exercise_name as unknown as EncryptedData);
          if (exerciseName) {
            if (!exercisePredictionMap.has(exerciseName)) {
              exercisePredictionMap.set(exerciseName, []);
            }
            exercisePredictionMap.get(exerciseName)!.push(pred);
          }
        } catch (decryptError) {
          console.error("Failed to decrypt prediction exercise name:", pred.id, decryptError);
          continue;
        }
      }

      // Delete excess predictions (keep only 4 most recent per exercise)
      for (const [exerciseName, preds] of exercisePredictionMap.entries()) {
        if (preds.length > 4) {
          // Sort by ID (oldest first)
          preds.sort((a, b) => a.id.localeCompare(b.id));
          
          // Delete oldest predictions beyond the first 4
          const predsToDelete = preds.slice(0, preds.length - 4);
          const idsToDelete = predsToDelete.map(pred => pred.id);
          
          console.log(`Cleaning up ${idsToDelete.length} old predictions for ${exerciseName}`);
          
          const { error: deleteError } = await supabase
            .from("workout_predictions")
            .delete()
            .in("id", idsToDelete);

          if (deleteError) {
            console.error('Error deleting old predictions:', deleteError);
          }
        }
      }

      // Get completed logs for workout types
      const completedLogs = (allLogs || []).filter(log => log.encrypted_completed_at);

      console.log("Raw prediction data:", predictions);

      // Create a map of exercise name to workout type from completed logs
      const exerciseToWorkoutType = new Map<string, string>();
      for (const log of completedLogs) {
        try {
          const exerciseName = await decrypt(log.encrypted_exercise_name as unknown as EncryptedData);
          const workoutType = await decrypt(log.encrypted_workout_type as unknown as EncryptedData);
          if (exerciseName && workoutType) {
            exerciseToWorkoutType.set(exerciseName, workoutType);
          }
        } catch (decryptError) {
          console.error('Failed to decrypt log for workout type mapping:', log.id, decryptError);
          continue;
        }
      }

      // Decrypt and transform predictions, then calculate mean for each exercise
      const exerciseData = new Map<string, { predictions: number[], workoutType: string }>();
      
      for (const [exerciseName, preds] of exercisePredictionMap.entries()) {
        const workoutType = exerciseToWorkoutType.get(exerciseName);
        if (!workoutType) continue;

        const predictionValues: number[] = [];
        
        for (const pred of preds) {
          try {
            const predicted1RMStr = await decrypt(pred.encrypted_predicted_1rm as unknown as EncryptedData);
            if (predicted1RMStr) {
              predictionValues.push(Number(predicted1RMStr));
            }
          } catch (decryptError) {
            console.error('Failed to decrypt prediction value:', pred.id, decryptError);
            continue;
          }
        }

        if (predictionValues.length > 0) {
          exerciseData.set(exerciseName, {
            predictions: predictionValues,
            workoutType
          });
        }
      }

      // Calculate mean for each exercise (from up to 4 most recent predictions)
      const transformedPredictions: PredictedMax[] = Array.from(exerciseData.entries()).map(
        ([exerciseName, data]) => {
          const mean = data.predictions.reduce((sum, val) => sum + val, 0) / data.predictions.length;
          return {
            exercise_name: exerciseName,
            predicted_1rm: Math.round(mean * 10) / 10, // Round to 1 decimal place
            workout_type: data.workoutType
          };
        }
      );

      console.log("Transformed predictions (means):", transformedPredictions);

      setPredictions(transformedPredictions);

      // Get unique workout types
      const types = Array.from(new Set(transformedPredictions.map(p => p.workout_type)));
      console.log("Workout types:", types);
      setWorkoutTypes(types);
      if (types.length > 0) {
        setSelectedType(types[0]);
      }
    } catch (error) {
      console.error("Failed to load predictions:", error);
      toast({
        title: "Error loading data",
        description: "Could not decrypt your workout data. Please try logging in again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const filteredPredictions = predictions.filter(p => p.workout_type === selectedType);

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="max-w-7xl mx-auto px-6 py-24">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-4xl font-bold font-mono mb-2">Workout Dashboard</h1>
            <p className="text-muted-foreground">Track your fitness journey</p>
          </div>
          <Button onClick={() => navigate("/workout/type")} size="lg" className="gap-2">
            <Plus className="w-5 h-5" />
            New
          </Button>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">Loading...</p>
          </div>
        ) : predictions.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <TrendingUp className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-xl font-semibold mb-2">No workout data yet</h3>
              <p className="text-muted-foreground mb-4">Complete your first workout to see predicted maxes</p>
              <Button onClick={() => navigate("/workout/type")}>Start Your First Workout</Button>
            </CardContent>
          </Card>
        ) : (
          <div>
            <div className="flex items-center gap-2 mb-4">
              <TrendingUp className="w-6 h-6 text-primary" />
              <h2 className="text-2xl font-bold font-mono">Predicted Maxes</h2>
            </div>

            <ScrollArea className="w-full whitespace-nowrap mb-4">
              <div className="flex gap-2 pb-4">
                {workoutTypes.map((type) => (
                  <Button
                    key={type}
                    variant={selectedType === type ? "default" : "outline"}
                    onClick={() => setSelectedType(type)}
                    className="flex-shrink-0"
                  >
                    {type}
                  </Button>
                ))}
              </div>
              <ScrollBar orientation="horizontal" />
            </ScrollArea>

            {filteredPredictions.length > 0 ? (
              <div className="space-y-3">
                {filteredPredictions.map((pred, idx) => (
                  <Card key={`${pred.exercise_name}-${idx}`}>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <h3 className="font-semibold text-lg">{pred.exercise_name}</h3>
                          <p className="text-sm text-muted-foreground">Predicted 1RM</p>
                        </div>
                        <div className="text-3xl font-bold text-primary">
                          {pred.predicted_1rm.toFixed(1)} lbs
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <Card>
                <CardContent className="py-8 text-center">
                  <p className="text-muted-foreground">No predictions for this workout type yet</p>
                </CardContent>
              </Card>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
