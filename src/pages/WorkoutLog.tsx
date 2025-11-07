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
import { encrypt, decrypt } from "@/lib/encryption";
import { obfuscate } from "@/lib/obfuscation";

interface WorkoutLog {
  id: string;
  exercise_name: string;
  sets: number;
  reps: number;
  rpe: string;
  weight: number;
}

const MAX_EXERCISES = 8; // Configurable limit

export default function WorkoutLog() {
  const { sessionId } = useParams();
  const [searchParams] = useSearchParams();
  const workoutType = searchParams.get("type");
  const navigate = useNavigate();
  const { toast } = useToast();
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
    fetchLogs();
  }, []);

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
    if (!sessionId) return;

    try {
      const { data, error } = await supabase
        .from("workout_logs")
        .select("*")
        .eq("session_id", sessionId);

      if (error) throw error;
      
      // Decrypt the encrypted fields for display
      const decryptedLogs = await Promise.all((data || []).map(async (log) => {
        try {
          const exerciseName = log.encrypted_exercise_name 
            ? await decrypt(JSON.parse(log.encrypted_exercise_name))
            : "Unknown";
          const weight = log.encrypted_weight
            ? await decrypt(JSON.parse(log.encrypted_weight))
            : "0";
          const rpe = log.encrypted_rpe
            ? await decrypt(JSON.parse(log.encrypted_rpe))
            : "70%";
          
          return {
            ...log,
            exercise_name: exerciseName,
            weight: parseFloat(weight),
            rpe: rpe,
          };
        } catch (decryptError) {
          console.error("Decryption error for log:", log.id, decryptError);
          return {
            ...log,
            exercise_name: "Unknown",
            weight: 0,
            rpe: "70%",
          };
        }
      }));
      
      setLogs(decryptedLogs);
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
    
    if (!editingLog && logs.length >= MAX_EXERCISES) {
      toast({
        title: "Limit Reached",
        description: `Maximum ${MAX_EXERCISES} exercises per session`,
        variant: "destructive",
      });
      return;
    }

    try {
      // Encrypt sensitive fields
      const encryptedExerciseName = await encrypt(data.exerciseName);
      const encryptedWeight = await encrypt(data.weight);
      const encryptedRpe = await encrypt(data.rpe);

      if (editingLog) {
        // Update existing log - only encrypted data
        const { error } = await supabase
          .from("workout_logs")
          .update({
            sets: parseInt(data.sets),
            reps: parseInt(data.reps),
            encrypted_exercise_name: JSON.stringify(encryptedExerciseName),
            encrypted_weight: JSON.stringify(encryptedWeight),
            encrypted_rpe: JSON.stringify(encryptedRpe),
            encryption_key_id: "v2-hmac",
          })
          .eq("id", editingLog.id);

        if (error) throw error;

        toast({
          title: "Success",
          description: "Exercise updated",
        });
        setEditingLog(null);
      } else {
        // Encrypt workout type for the log
        const encryptedWorkoutType = workoutType ? await encrypt(workoutType) : null;
        
        // Insert new log - only encrypted data
        const { error } = await supabase
          .from("workout_logs")
          .insert({
            session_id: sessionId,
            sets: parseInt(data.sets),
            reps: parseInt(data.reps),
            encrypted_exercise_name: JSON.stringify(encryptedExerciseName),
            encrypted_weight: JSON.stringify(encryptedWeight),
            encrypted_rpe: JSON.stringify(encryptedRpe),
            encrypted_workout_type: encryptedWorkoutType ? JSON.stringify(encryptedWorkoutType) : null,
            encryption_key_id: "v2-hmac",
          });

        if (error) throw error;

        // Add exercise to user's exercise list with encrypted data
        if (!exercises.includes(data.exerciseName) && workoutType) {
          const { data: { user } } = await supabase.auth.getUser();
          if (user) {
            const encryptedName = await encrypt(data.exerciseName);
            const obfuscatedUserId = obfuscate(user.id);
            
            await supabase.from("workout_exercises").insert({
              user_id: user.id, // Plain UUID for foreign key/RLS (never displayed)
              encrypted_user_id: obfuscatedUserId, // Obfuscated version for display
              name: data.exerciseName, // Plaintext for queries
              encrypted_name: JSON.stringify(encryptedName), // Encrypted version
              category: workoutType,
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
    if (!sessionId) return;

    try {
      // Calculate predictions
      const sessionPredictions = calculateSessionPredictions(logs);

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

        // Encrypt sensitive prediction data using galt-badger-works-obfuscater-v2
        const encryptedSessionId = await encrypt(sessionId!);
        const encryptedExerciseName = await encrypt(exercisePred.exerciseName);
        const encryptedPredicted1rm = await encrypt(avgPrediction.toString());
        const encryptedFormulaWeights = await encrypt(JSON.stringify(combinedWeights));

        await supabase.from("workout_predictions").insert([{
          session_id: sessionId!,
          exercise_name: exercisePred.exerciseName,
          predicted_1rm: avgPrediction,
          formula_weights: combinedWeights,
          encrypted_session_id: encryptedSessionId as any,
          encrypted_exercise_name: encryptedExerciseName as any,
          encrypted_predicted_1rm: encryptedPredicted1rm as any,
          encrypted_formula_weights: encryptedFormulaWeights as any,
          encryption_key_id: 'galt-badger-works-obfuscater-v2'
        }]);
      }

      // Get current user and obfuscate user_id
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const obfuscatedUserId = obfuscate(user.id);
        
        // Mark session as complete with obfuscated user_id
        await supabase
          .from("workout_sessions")
          .update({ 
            completed: true,
            encrypted_user_id: obfuscatedUserId
          })
          .eq("id", sessionId);
      }

      // Navigate to analysis page
      toast({
        title: "Success",
        description: "Workout completed!",
      });
      navigate(`/workout/analysis/${sessionId}`);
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