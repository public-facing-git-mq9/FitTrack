import { Header } from "@/components/Header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { workoutTypeSchema, workoutTypes, type WorkoutType } from "@/lib/workoutSchema";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { useEffect } from "react";
import { ArrowLeft } from "lucide-react";
import { useBatchManagement } from "@/hooks/useBatchManagement";
import { encrypt } from "@/lib/encryption";

export default function WorkoutType() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { currentBatchId, isLoading } = useBatchManagement();

  const form = useForm({
    resolver: zodResolver(workoutTypeSchema),
  });

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      navigate("/auth");
    }
  };

  const onSubmit = async (data: { workoutType: WorkoutType }) => {
    if (!currentBatchId) {
      toast({
        title: "Error",
        description: "No active batch found",
        variant: "destructive",
      });
      return;
    }

    try {
      // Encrypt workout type
      const encryptedWorkoutType = await encrypt(data.workoutType);

      const { data: session, error } = await supabase
        .from("workout_sessions")
        .insert([{
          batch_id: currentBatchId,
          encrypted_workout_type: encryptedWorkoutType as any,
          completed: false
        }])
        .select()
        .single();

      if (error) throw error;

      toast({
        title: "Success",
        description: "Workout session created",
      });

      navigate(`/workout/log/${session.id}?type=${data.workoutType}`);
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to create workout session",
        variant: "destructive",
      });
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <main className="max-w-2xl mx-auto px-6 py-24">
        <Button
          variant="ghost"
          onClick={() => navigate("/workout")}
          className="mb-6 gap-2"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Dashboard
        </Button>

        <Card>
          <CardHeader>
            <CardTitle className="text-3xl font-mono">Select Workout Type</CardTitle>
            <CardDescription>Choose the muscle group you want to train today</CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                <FormField
                  control={form.control}
                  name="workoutType"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Workout Type</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select workout type" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          {workoutTypes.map((type) => (
                            <SelectItem key={type} value={type}>
                              {type}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <Button type="submit" className="w-full" size="lg" disabled={isLoading || !currentBatchId}>
                  {isLoading ? "Loading..." : "Start Workout"}
                </Button>
              </form>
            </Form>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
