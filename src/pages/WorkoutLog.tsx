import { Header } from "@/components/Header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { workoutLogSchema, type WorkoutLogFormData } from "@/lib/workoutSchema";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useEffect, useState } from "react";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import { calculateSessionPredictions, type ExercisePrediction } from "@/lib/oneRepMaxCalculations";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";

interface WorkoutLog {
  id: string;
  exercise_name: string;
  sets: number;
  reps: number;
  rpe: string;
  weight: number;
}

export default function WorkoutLog() {
  const { sessionId } = useParams();
  const [searchParams] = useSearchParams();
  const workoutType = searchParams.get("type");
  const navigate = useNavigate();
  const { toast } = useToast();
  const [exercises, setExercises] = useState<string[]>([]);
  const [logs, setLogs] = useState<WorkoutLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [predictions, setPredictions] = useState<ExercisePrediction[]>([]);
  const [showPredictions, setShowPredictions] = useState(false);
  const [showCancelDialog, setShowCancelDialog] = useState(false);

  const form = useForm<WorkoutLogFormData>({
    resolver: zodResolver(workoutLogSchema),
    defaultValues: {
      exerciseName: "",
      sets: "3",
      reps: "8",
      rpe: "70%",
      weight: "0",
    },
  });

  useEffect(() => {
    checkAuth();
    fetchExercises();
    fetchLogs();
  }, []);

  const checkAuth = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      navigate("/auth");
    }
  };

  const fetchExercises = async () => {
    if (!workoutType) return;
    
    try {
      const { data, error } = await supabase
        .from("workout_exercises")
        .select("name")
        .eq("category", workoutType);

      if (error) throw error;
      setExercises(data?.map(e => e.name) || []);
    } catch (error) {
      console.error("Error fetching exercises:", error);
    }
  };

  const fetchLogs = async () => {
    if (!sessionId) return;

    try {
      const { data, error } = await supabase
        .from("workout_logs")
        .select("*")
        .eq("session_id", sessionId)
        .order("created_at", { ascending: true });

      if (error) throw error;
      setLogs(data || []);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to load workout logs",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = async (data: WorkoutLogFormData) => {
    if (!sessionId) return;
    
    if (logs.length >= 8) {
      toast({
        title: "Limit Reached",
        description: "Maximum 8 exercises per session",
        variant: "destructive",
      });
      return;
    }

    try {
      const { error } = await supabase
        .from("workout_logs")
        .insert({
          session_id: sessionId,
          exercise_name: data.exerciseName,
          sets: parseInt(data.sets),
          reps: parseInt(data.reps),
          rpe: data.rpe,
          weight: parseFloat(data.weight),
        });

      if (error) throw error;

      // Add exercise to user's exercise list if not already there
      if (!exercises.includes(data.exerciseName) && workoutType) {
        const { data: { user } } = await supabase.auth.getUser();
        if (user) {
          await supabase.from("workout_exercises").insert({
            user_id: user.id,
            name: data.exerciseName,
            category: workoutType,
          });
        }
      }

      toast({
        title: "Success",
        description: "Exercise logged",
      });

      form.reset();
      fetchLogs();
      fetchExercises();
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to log exercise",
        variant: "destructive",
      });
    }
  };

  const deleteLog = async (logId: string) => {
    try {
      const { error } = await supabase
        .from("workout_logs")
        .delete()
        .eq("id", logId);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Exercise removed",
      });

      fetchLogs();
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to remove exercise",
        variant: "destructive",
      });
    }
  };

  const finishWorkout = async () => {
    if (!sessionId) return;

    try {
      // Calculate predictions
      const sessionPredictions = calculateSessionPredictions(logs);
      setPredictions(sessionPredictions);

      // Save predictions to database
      for (const exercisePred of sessionPredictions) {
        if (exercisePred.predictions.length === 0) continue;
        
        // Average the predictions for this exercise
        const avgPrediction = exercisePred.predictions.reduce(
          (sum, p) => sum + p.predicted1RM,
          0
        ) / exercisePred.predictions.length;

        // Combine all formula weights
        const combinedWeights = exercisePred.predictions[0].formulaWeights;

        await supabase.from("workout_predictions").insert({
          session_id: sessionId,
          exercise_name: exercisePred.exerciseName,
          predicted_1rm: avgPrediction,
          formula_weights: combinedWeights,
        });
      }

      // Mark session as complete
      await supabase
        .from("workout_sessions")
        .update({ completed: true })
        .eq("id", sessionId);

      // Show predictions
      setShowPredictions(true);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to complete workout",
        variant: "destructive",
      });
    }
  };

  const cancelWorkout = async () => {
    if (!sessionId) return;

    try {
      // Delete all logs for this session
      await supabase.from("workout_logs").delete().eq("session_id", sessionId);

      // Delete the session
      await supabase.from("workout_sessions").delete().eq("id", sessionId);

      toast({
        title: "Workout Cancelled",
        description: "Session has been deleted",
      });

      navigate("/workout");
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to cancel workout",
        variant: "destructive",
      });
    }
  };

  const handlePredictionsClose = () => {
    setShowPredictions(false);
    navigate("/workout");
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="max-w-4xl mx-auto px-6 py-24">
        <div className="flex items-center justify-between mb-6">
          <Button
            variant="ghost"
            onClick={() => navigate("/workout")}
            className="gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Dashboard
          </Button>
          
          {logs.length > 0 && (
            <Button
              variant="outline"
              onClick={() => setShowCancelDialog(true)}
              className="text-destructive hover:text-destructive"
            >
              Cancel Workout
            </Button>
          )}
        </div>

        <div className="mb-6">
          <h1 className="text-4xl font-bold font-mono mb-2">{workoutType} Workout</h1>
          <p className="text-muted-foreground">Add up to 8 exercises ({logs.length}/8)</p>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Log Exercise</CardTitle>
              <CardDescription>Fill in the details for your exercise</CardDescription>
            </CardHeader>
            <CardContent>
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="exerciseName"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Exercise Name</FormLabel>
                        <FormControl>
                          <Input
                            {...field}
                            list="exercises"
                            placeholder="e.g., Bench Press"
                          />
                        </FormControl>
                        <datalist id="exercises">
                          {exercises.map((exercise) => (
                            <option key={exercise} value={exercise} />
                          ))}
                        </datalist>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="sets"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Sets</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="1">1</SelectItem>
                              <SelectItem value="2">2</SelectItem>
                              <SelectItem value="3">3</SelectItem>
                              <SelectItem value="4">4</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="reps"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Reps</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="1">1</SelectItem>
                              <SelectItem value="4">4</SelectItem>
                              <SelectItem value="6">6</SelectItem>
                              <SelectItem value="8">8</SelectItem>
                              <SelectItem value="12">12</SelectItem>
                              <SelectItem value="15">15</SelectItem>
                              <SelectItem value="20">20</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <FormField
                      control={form.control}
                      name="rpe"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>RPE</FormLabel>
                          <Select onValueChange={field.onChange} defaultValue={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="40%">40%</SelectItem>
                              <SelectItem value="50%">50%</SelectItem>
                              <SelectItem value="60%">60%</SelectItem>
                              <SelectItem value="70%">70%</SelectItem>
                              <SelectItem value="80%">80%</SelectItem>
                              <SelectItem value="90%">90%</SelectItem>
                              <SelectItem value="100%">100%</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="weight"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Weight (lbs)</FormLabel>
                          <FormControl>
                            <Input
                              {...field}
                              type="number"
                              step="0.5"
                              min="0"
                              max="9999.5"
                              placeholder="0"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <Button type="submit" className="w-full gap-2" disabled={logs.length >= 8}>
                    <Plus className="w-4 h-4" />
                    Add Exercise
                  </Button>
                </form>
              </Form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Today's Exercises</CardTitle>
              <CardDescription>Your logged exercises for this session</CardDescription>
            </CardHeader>
            <CardContent>
              {loading ? (
                <p className="text-muted-foreground text-center py-4">Loading...</p>
              ) : logs.length === 0 ? (
                <p className="text-muted-foreground text-center py-8">No exercises logged yet</p>
              ) : (
                <div className="space-y-3">
                  {logs.map((log) => (
                    <div key={log.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex-1">
                        <p className="font-medium">{log.exercise_name}</p>
                        <p className="text-sm text-muted-foreground">
                          {log.sets} sets × {log.reps} reps @ {log.rpe} • {log.weight} lbs
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => deleteLog(log.id)}
                      >
                        <Trash2 className="w-4 h-4 text-destructive" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
              
              {logs.length > 0 && (
                <Button onClick={finishWorkout} className="w-full mt-6" size="lg">
                  Finish Workout
                </Button>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Predictions Dialog */}
        <Dialog open={showPredictions} onOpenChange={handlePredictionsClose}>
          <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Workout Complete! 🎉</DialogTitle>
              <DialogDescription>
                Here are your predicted 1RM values based on today's performance
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-6 mt-4">
              {predictions.map((pred) => (
                <div key={pred.exerciseName} className="space-y-3">
                  <h3 className="font-semibold text-lg">{pred.exerciseName}</h3>
                  {pred.predictions.map((p, idx) => (
                    <div key={idx} className="p-4 border rounded-lg bg-card">
                      <p className="text-2xl font-bold text-primary mb-2">
                        {p.predicted1RM} lbs
                      </p>
                      <div className="text-sm text-muted-foreground space-y-1">
                        <p className="font-medium mb-2">Formula Breakdown:</p>
                        {Object.entries(p.formulaWeights).map(([formula, data]) => (
                          <div key={formula} className="flex justify-between">
                            <span>{formula}:</span>
                            <span>
                              {data.value} lbs (weight: {(data.weight * 100).toFixed(1)}%)
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              ))}
            </div>
            <Button onClick={handlePredictionsClose} className="w-full mt-4">
              Done
            </Button>
          </DialogContent>
        </Dialog>

        {/* Cancel Workout Dialog */}
        <AlertDialog open={showCancelDialog} onOpenChange={setShowCancelDialog}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Cancel Workout?</AlertDialogTitle>
              <AlertDialogDescription>
                This will delete all exercises logged in this session. This action cannot be undone.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Keep Workout</AlertDialogCancel>
              <AlertDialogAction onClick={cancelWorkout} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                Delete Session
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </main>
    </div>
  );
}
