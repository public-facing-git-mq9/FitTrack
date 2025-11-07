import { Header } from "@/components/Header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus, Dumbbell, TrendingUp } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useEncryptionMigration } from "@/hooks/useEncryptionMigration";
import { ScrollArea, ScrollBar } from "@/components/ui/scroll-area";

interface WorkoutSession {
  id: string;
  workout_type: string;
  completed: boolean;
}

interface PredictedMax {
  exercise_name: string;
  predicted_1rm: number;
  workout_type: string;
}

export default function WorkoutDashboard() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [sessions, setSessions] = useState<WorkoutSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [predictions, setPredictions] = useState<PredictedMax[]>([]);
  const [workoutTypes, setWorkoutTypes] = useState<string[]>([]);
  const [selectedType, setSelectedType] = useState<string>("");
  const [showMaxes, setShowMaxes] = useState(false);
  
  // Automatically migrate old encrypted data on dashboard load
  useEncryptionMigration();

  useEffect(() => {
    checkAuth();
    fetchSessions();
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

  const fetchSessions = async () => {
    try {
      const { data, error } = await supabase.from("workout_sessions").select("*").limit(10);

      if (error) throw error;
      setSessions(data || []);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to load workout sessions",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchPredictions = async () => {
    try {
      const { data, error } = await supabase
        .from("workout_predictions")
        .select(`
          exercise_name,
          predicted_1rm,
          session_id,
          workout_sessions!inner(workout_type)
        `);

      if (error) throw error;

      // Transform and group predictions
      const transformedPredictions: PredictedMax[] = (data || []).map((item: any) => ({
        exercise_name: item.exercise_name,
        predicted_1rm: item.predicted_1rm,
        workout_type: item.workout_sessions.workout_type
      }));

      setPredictions(transformedPredictions);

      // Get unique workout types
      const types = Array.from(new Set(transformedPredictions.map(p => p.workout_type)));
      setWorkoutTypes(types);
      if (types.length > 0) {
        setSelectedType(types[0]);
      }
    } catch (error) {
      console.error("Failed to load predictions:", error);
    }
  };

  const continueSession = (sessionId: string, workoutType: string) => {
    navigate(`/workout/log/${sessionId}?type=${workoutType}`);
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
          <div className="flex flex-col gap-2">
            <Button onClick={() => navigate("/workout/type")} size="lg" className="gap-2">
              <Plus className="w-5 h-5" />
              New
            </Button>
            <Button 
              onClick={() => setShowMaxes(!showMaxes)} 
              size="lg" 
              variant="outline"
              className="gap-2"
            >
              <TrendingUp className="w-5 h-5" />
              My Max
            </Button>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <p className="text-muted-foreground">Loading...</p>
          </div>
        ) : sessions.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <Dumbbell className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-xl font-semibold mb-2">No workouts yet</h3>
              <p className="text-muted-foreground mb-4">Start tracking your workouts by creating your first session</p>
              <Button onClick={() => navigate("/workout/type")}>Create Your First Workout</Button>
            </CardContent>
          </Card>
        ) : (
          <>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3 mb-8">
              {sessions.map((session) => (
                <Card key={session.id} className="hover:border-primary transition-colors">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <CardTitle className="flex items-center gap-2">
                          {session.workout_type}
                          {!session.completed && (
                            <span className="text-xs bg-orange-500/10 text-orange-500 px-2 py-1 rounded font-normal">
                              Incomplete
                            </span>
                          )}
                        </CardTitle>
                        <CardDescription>Workout Session</CardDescription>
                      </div>
                      {!session.completed && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => continueSession(session.id, session.workout_type)}
                          className="ml-2"
                        >
                          Continue
                        </Button>
                      )}
                    </div>
                  </CardHeader>
                </Card>
              ))}
            </div>

            {showMaxes && predictions.length > 0 && (
              <div className="mt-8">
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
                  <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                    {filteredPredictions.map((pred, idx) => (
                      <Card key={`${pred.exercise_name}-${idx}`}>
                        <CardHeader>
                          <CardTitle className="text-lg">{pred.exercise_name}</CardTitle>
                          <CardDescription>Predicted 1RM</CardDescription>
                        </CardHeader>
                        <CardContent>
                          <div className="text-3xl font-bold text-primary">
                            {pred.predicted_1rm.toFixed(1)} lbs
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
          </>
        )}
      </main>
    </div>
  );
}
