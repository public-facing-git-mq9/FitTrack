import { Header } from "@/components/Header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Plus, Dumbbell } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface WorkoutSession {
  id: string;
  workout_type: string;
  created_at: string;
  completed: boolean;
}

export default function WorkoutDashboard() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [sessions, setSessions] = useState<WorkoutSession[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    checkAuth();
    fetchSessions();
  }, []);

  const checkAuth = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      navigate("/auth");
    }
  };

  const fetchSessions = async () => {
    try {
      const { data, error } = await supabase
        .from("workout_sessions")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(10);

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

  const continueSession = (sessionId: string, workoutType: string) => {
    navigate(`/workout/log/${sessionId}?type=${workoutType}`);
  };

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
            Create Workout
          </Button>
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
              <Button onClick={() => navigate("/workout/type")}>
                Create Your First Workout
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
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
                      <CardDescription>
                        {new Date(session.created_at).toLocaleDateString()} at{" "}
                        {new Date(session.created_at).toLocaleTimeString()}
                      </CardDescription>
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
        )}
      </main>
    </div>
  );
}
