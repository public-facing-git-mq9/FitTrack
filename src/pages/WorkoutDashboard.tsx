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
import { decrypt, type EncryptedData } from "@/lib/encryption";

interface PredictedMax {
  exercise_name: string;
  predicted_1rm: number;
  workout_type: string;
}

export default function WorkoutDashboard() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { currentBatchId } = useBatchManagement();
  const [loading, setLoading] = useState(true);
  const [predictions, setPredictions] = useState<PredictedMax[]>([]);
  const [workoutTypes, setWorkoutTypes] = useState<string[]>([]);
  const [selectedType, setSelectedType] = useState<string>("");

  useEffect(() => {
    checkAuth();
  }, []);

  useEffect(() => {
    fetchPredictions();
  }, []);

  const checkAuth = async () => {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (!session) {
      navigate("/auth");
    }
  };

  const fetchPredictions = async () => {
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

      // Fetch predictions for ALL user's batches
      const { data: predictions, error: predictionsError } = await supabase
        .from("workout_predictions")
        .select("*")
        .in("batch_id", batchIds);

      if (predictionsError) {
        console.error('Database error:', predictionsError);
        throw predictionsError;
      }

      // Fetch completed workout logs for all user batches to get workout types
      const { data: logs, error: logsError } = await supabase
        .from("workout_logs")
        .select("encrypted_workout_type, encrypted_exercise_name")
        .in("batch_id", batchIds)
        .not("encrypted_completed_at", "is", null);

      if (logsError) {
        console.error('Database error:', logsError);
        throw logsError;
      }

      console.log("Raw prediction data:", predictions);
      console.log("Raw logs data:", logs);

      // Create a map of exercise name to workout type from logs
      const exerciseToWorkoutType = new Map<string, string>();
      for (const log of logs || []) {
        try {
          const exerciseName = await decrypt(log.encrypted_exercise_name as unknown as EncryptedData);
          const workoutType = await decrypt(log.encrypted_workout_type as unknown as EncryptedData);
          if (exerciseName && workoutType) {
            exerciseToWorkoutType.set(exerciseName, workoutType);
          }
        } catch (error) {
          console.warn('Failed to decrypt log:', error);
        }
      }

      // Decrypt and transform predictions
      const transformedPredictions: PredictedMax[] = (await Promise.all(
        (predictions || []).map(async (item: any) => {
          try {
            // Check if encrypted data exists
            if (!item.encrypted_exercise_name || !item.encrypted_predicted_1rm) {
              console.warn('Missing encrypted data for prediction:', item);
              return null;
            }

            const exerciseName = await decrypt(item.encrypted_exercise_name as unknown as EncryptedData);
            const predicted1RMStr = await decrypt(item.encrypted_predicted_1rm as unknown as EncryptedData);
            
            // Skip if decryption failed
            if (!exerciseName || !predicted1RMStr) {
              console.warn('Decryption failed for prediction:', item);
              return null;
            }

            // Get workout type from the map
            const workoutType = exerciseToWorkoutType.get(exerciseName);
            if (!workoutType) {
              console.warn('No workout type found for exercise:', exerciseName);
              return null;
            }

            return {
              exercise_name: exerciseName,
              predicted_1rm: Number(predicted1RMStr),
              workout_type: workoutType
            };
          } catch (error) {
            console.error('Failed to decrypt prediction:', error);
            return null;
          }
        })
      )).filter((p): p is PredictedMax => p !== null);

      console.log("Transformed predictions:", transformedPredictions);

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
        title: "Error",
        description: "Failed to load predicted maxes",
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
