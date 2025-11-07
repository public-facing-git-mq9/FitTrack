import { Header } from "@/components/Header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus, TrendingUp } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useEncryptionMigration } from "@/hooks/useEncryptionMigration";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";
import { decrypt } from "@/lib/encryption";

interface PredictedMax {
  exercise_name: string;
  predicted_1rm: number;
  workout_type: string;
}

export default function WorkoutDashboard() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [predictions, setPredictions] = useState<PredictedMax[]>([]);
  const [workoutTypes, setWorkoutTypes] = useState<string[]>([]);
  const [selectedType, setSelectedType] = useState<string>("");
  
  // Automatically migrate old encrypted data on dashboard load
  useEncryptionMigration();

  useEffect(() => {
    checkAuth();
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

      const { data, error } = await supabase
        .from("workout_predictions")
        .select(`
          exercise_name,
          predicted_1rm,
          session_id,
          encrypted_exercise_name,
          encrypted_predicted_1rm,
          encrypted_session_id,
          encrypted_formula_weights,
          workout_sessions!inner(encrypted_workout_type, workout_type, encrypted_user_id)
        `)
        .eq('workout_sessions.user_id', user.id);

      console.log("Query error:", error);
      console.log("Query data:", data);

      if (error) {
        console.error("Supabase query error details:", {
          message: error.message,
          details: error.details,
          hint: error.hint,
          code: error.code
        });
        throw error;
      }

      console.log("Raw prediction data:", data);

      // Transform and decrypt predictions
      const transformedPredictions: PredictedMax[] = [];
      
      for (const item of (data || []) as any[]) {
        try {
          let workoutType = item.workout_sessions?.workout_type || "Unknown";
          let exerciseName = item.exercise_name;
          let predicted1rm = item.predicted_1rm;
          
          // Try to decrypt encrypted fields
          if (item.encrypted_exercise_name) {
            try {
              const decrypted = await decrypt(item.encrypted_exercise_name);
              if (decrypted) exerciseName = decrypted;
            } catch (error) {
              console.error("Failed to decrypt exercise name:", error);
            }
          }

          if (item.encrypted_predicted_1rm) {
            try {
              const decrypted = await decrypt(item.encrypted_predicted_1rm);
              if (decrypted) predicted1rm = parseFloat(decrypted);
            } catch (error) {
              console.error("Failed to decrypt predicted 1RM:", error);
            }
          }
          
          // Try to decrypt if encrypted_workout_type exists
          if (item.workout_sessions?.encrypted_workout_type) {
            try {
              const encryptedData = item.workout_sessions.encrypted_workout_type;
              const decrypted = await decrypt(encryptedData);
              if (decrypted) workoutType = decrypted;
            } catch (decryptError) {
              console.error("Failed to decrypt workout type:", decryptError);
            }
          }

          transformedPredictions.push({
            exercise_name: exerciseName,
            predicted_1rm: predicted1rm,
            workout_type: workoutType
          });
        } catch (itemError) {
          console.error("Failed to process prediction item:", itemError, item);
        }
      }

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
