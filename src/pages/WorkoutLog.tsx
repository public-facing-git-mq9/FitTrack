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
import { ArrowLeft, Trash2, Edit2 } from "lucide-react";
import { calculateSessionPredictions } from "@/lib/oneRepMaxCalculations";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useBatchManagement } from "@/hooks/useBatchManagement";
import { useEncryption } from "@/hooks/useEncryption";

interface WorkoutLog {
  id: string;
  exercise_name: string;
  sets: number;
  reps: number;
  rpe: string;
  weight: number;
}

interface WorkoutLogWithType extends WorkoutLog {
  workout_type: string;
}

const MAX_EXERCISES = 8; // Configurable limit

export default function WorkoutLog() {
  const [searchParams] = useSearchParams();
  const workoutType = searchParams.get("type");
  const navigate = useNavigate();
  const { toast } = useToast();
  const { currentBatchId, completeCurrentBatch } = useBatchManagement();
  const { encrypt, decrypt, isEncryptionReady } = useEncryption();
  const [exercises, setExercises] = useState<string[]>([]);
  const [logs, setLogs] = useState<WorkoutLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const [editingLog, setEditingLog] = useState<WorkoutLog | null>(null);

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
    if (isEncryptionReady) {
      fetchLogs();
    }
  }, [isEncryptionReady]);

  useEffect(() => {
    if (currentBatchId && workoutType && isEncryptionReady) {
      fetchLogs();
    }
  }, [currentBatchId, workoutType]);

  useEffect(() => {
    if (editingLog) {
      form.reset({
        exerciseName: editingLog.exercise_name,
        sets: editingLog.sets.toString() as "1" | "2" | "3" | "4",
        reps: editingLog.reps.toString() as "1" | "4" | "6" | "8" | "12" | "15" | "20",
        rpe: editingLog.rpe as "40%" | "50%" | "60%" | "70%" | "80%" | "90%" | "100%",
        weight: editingLog.weight.toString(),
      });
    }
  }, [editingLog, form]);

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
    if (!currentBatchId || !workoutType) return;

    if (!isEncryptionReady) {
      console.log("Encryption not ready, waiting...");
      return;
    }

    try {
      const { data, error } = await supabase
        .from("workout_logs")
        .select("*")
        .eq("batch_id", currentBatchId)
        .is("encrypted_completed_at", null);

      if (error) throw error;
      
      // Decrypt and filter logs by workout type
      const decryptedLogs = await Promise.all(
        (data || []).map(async (log): Promise<WorkoutLogWithType | null> => {
          try {
            const [exerciseName, sets, reps, rpe, weight, logWorkoutType] = await Promise.all([
              decrypt(log.encrypted_exercise_name as any),
              decrypt(log.encrypted_sets as any),
              decrypt(log.encrypted_reps as any),
              decrypt(log.encrypted_rpe as any),
              decrypt(log.encrypted_weight as any),
              decrypt(log.encrypted_workout_type as any),
            ]);

            return {
              id: log.id,
              exercise_name: exerciseName,
              sets: parseInt(sets),
              reps: parseInt(reps),
              rpe,
              weight: parseFloat(weight),
              workout_type: logWorkoutType,
            };
          } catch (decryptError) {
            console.error("Failed to decrypt workout log:", log.id, decryptError);
            return null;
          }
        })
      );

      const validLogs: WorkoutLog[] = decryptedLogs
        .filter((log): log is WorkoutLogWithType => log !== null && log.workout_type === workoutType)
        .map(({ workout_type, ...rest }) => rest);
      
      setLogs(validLogs);
    } catch (error) {
      console.error("Error fetching logs:", error);
      toast({
        title: "Error loading workout logs",
        description: "Could not decrypt your workout data. Please try logging in again.",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const onSubmit = async (data: WorkoutLogFormData) => {
    console.log('📝 Form submitted - checking encryption state...');
    console.log('Encryption ready:', isEncryptionReady);
    console.log('Current batch ID:', currentBatchId);
    console.log('Workout type:', workoutType);
    
    if (!currentBatchId || !workoutType) {
      toast({
        title: "Error",
        description: "Missing workout session. Please try logging in again.",
        variant: "destructive",
      });
      return;
    }

    if (!isEncryptionReady) {
      console.error('❌ Encryption not ready when trying to submit!');
      toast({
        title: "Error",
        description: "Encryption not ready. Please sign out and back in.",
        variant: "destructive",
      });
      return;
    }
    
    if (!editingLog && logs.length >= MAX_EXERCISES) {
      toast({
        title: "Limit Reached",
        description: `Maximum ${MAX_EXERCISES} exercises per session`,
        variant: "destructive",
      });
      return;
    }

    try {
      // Encrypt data
      const [encryptedExerciseName, encryptedSets, encryptedReps, encryptedWeight, encryptedRpe, encryptedWorkoutType] = await Promise.all([
        encrypt(data.exerciseName),
        encrypt(data.sets),
        encrypt(data.reps),
        encrypt(data.weight),
        encrypt(data.rpe),
        encrypt(workoutType),
      ]);

      if (editingLog) {
        const { error } = await supabase
          .from("workout_logs")
          .update({
            encrypted_exercise_name: encryptedExerciseName as any,
            encrypted_sets: encryptedSets as any,
            encrypted_reps: encryptedReps as any,
            encrypted_weight: encryptedWeight as any,
            encrypted_rpe: encryptedRpe as any,
          })
          .eq("id", editingLog.id);

        if (error) throw error;

        toast({
          title: "Success",
          description: "Exercise updated",
        });
        setEditingLog(null);
      } else {
        // Insert new workout log directly
        const { error: insertError } = await supabase
          .from("workout_logs")
          .insert([{
            batch_id: currentBatchId,
            encrypted_workout_type: encryptedWorkoutType as any,
            encrypted_exercise_name: encryptedExerciseName as any,
            encrypted_sets: encryptedSets as any,
            encrypted_reps: encryptedReps as any,
            encrypted_weight: encryptedWeight as any,
            encrypted_rpe: encryptedRpe as any,
          }]);

        if (insertError) throw insertError;

        // Add exercise to user's exercise list
        if (!exercises.includes(data.exerciseName) && workoutType) {
          const { data: { user } } = await supabase.auth.getUser();
          if (user) {
            await supabase.from("workout_exercises").insert({
              name: data.exerciseName,
              category: workoutType,
              user_id: user.id,
            });
          }
        }

        toast({
          title: "Success",
          description: "Exercise logged",
        });
      }

      form.reset();
      fetchLogs();
      fetchExercises();
    } catch (error) {
      console.error('Submit error:', error);
      toast({
        title: "Error",
        description: editingLog ? "Failed to update exercise" : "Failed to log exercise",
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

      if (editingLog?.id === logId) {
        setEditingLog(null);
        form.reset();
      }

      fetchLogs();
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to remove exercise",
        variant: "destructive",
      });
    }
  };

  const startEditing = (log: WorkoutLog) => {
    setEditingLog(log);
  };

  const cancelEditing = () => {
    setEditingLog(null);
    form.reset({
      exerciseName: "",
      sets: "3",
      reps: "8",
      rpe: "70%",
      weight: "0",
    });
  };

  const finishWorkout = async () => {
    if (!currentBatchId || !workoutType) return;

    try {
      // Calculate predictions
      const sessionPredictions = calculateSessionPredictions(logs);

      // Save predictions to database (only weighted average, not individual formulas)
      for (const exercisePred of sessionPredictions) {
        if (exercisePred.predictions.length === 0) continue;
        
        // Calculate weighted average of all predictions for this exercise
        const avgPrediction = exercisePred.predictions.reduce(
          (sum, p) => sum + p.predicted1RM,
          0
        ) / exercisePred.predictions.length;

        // Encrypt the exercise name, weighted average, and timestamp
        const timestamp = Date.now().toString();
        const [encryptedExerciseName, encryptedPredictedMax, encryptedCreatedAt] = await Promise.all([
          encrypt(exercisePred.exerciseName),
          encrypt(avgPrediction.toString()),
          encrypt(timestamp),
        ]);

        await supabase.from("workout_predictions").insert([{
          batch_id: currentBatchId!,
          encrypted_exercise_name: encryptedExerciseName as any,
          encrypted_predicted_1rm: encryptedPredictedMax as any,
          encrypted_created_at: encryptedCreatedAt as any,
        }]);
      }

      // Mark all logs as complete with encrypted timestamp
      const completedTimestamp = Date.now().toString();
      const encryptedCompletedAt = await encrypt(completedTimestamp);
      
      const logIds = logs.map(log => log.id);
      await supabase
        .from("workout_logs")
        .update({ encrypted_completed_at: encryptedCompletedAt as any })
        .in("id", logIds);

      // Complete the current batch and handle merging if needed
      await completeCurrentBatch();

      // Navigate to dashboard
      toast({
        title: "Success",
        description: "Workout completed!",
      });
      navigate("/workout");
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to complete workout",
        variant: "destructive",
      });
    }
  };

  const cancelWorkout = async () => {
    if (!currentBatchId || !workoutType) return;

    try {
      // Delete all incomplete logs for this workout type
      const logIds = logs.map(log => log.id);
      if (logIds.length > 0) {
        await supabase.from("workout_logs").delete().in("id", logIds);
      }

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
          <p className="text-muted-foreground">Add up to {MAX_EXERCISES} exercises ({logs.length}/{MAX_EXERCISES})</p>
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>{editingLog ? "Edit Exercise" : "Log Exercise"}</CardTitle>
              <CardDescription>
                {editingLog ? "Update the details for this exercise" : "Fill in the details for your exercise"}
              </CardDescription>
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
                          <Select onValueChange={field.onChange} value={field.value}>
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
                          <Select onValueChange={field.onChange} value={field.value}>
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
                          <Select onValueChange={field.onChange} value={field.value}>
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

                  <div className="flex gap-2">
                    <Button 
                      type="submit" 
                      className="flex-1" 
                      disabled={!editingLog && logs.length >= MAX_EXERCISES}
                    >
                      {editingLog ? "Update Exercise" : "Add Exercise"}
                    </Button>
                    {editingLog && (
                      <Button 
                        type="button" 
                        variant="outline" 
                        onClick={cancelEditing}
                      >
                        Cancel
                      </Button>
                    )}
                  </div>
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
                    <div 
                      key={log.id} 
                      className={`flex items-center justify-between p-3 border rounded-lg ${
                        editingLog?.id === log.id ? "border-primary bg-primary/5" : ""
                      }`}
                    >
                      <div className="flex-1">
                        <p className="font-medium">{log.exercise_name}</p>
                        <p className="text-sm text-muted-foreground">
                          {log.sets} sets × {log.reps} reps @ {log.rpe} • {log.weight} lbs
                        </p>
                      </div>
                      <div className="flex gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => startEditing(log)}
                        >
                          <Edit2 className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => deleteLog(log.id)}
                        >
                          <Trash2 className="w-4 h-4 text-destructive" />
                        </Button>
                      </div>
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