import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Download } from "lucide-react";
import { toast } from "sonner";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import { decrypt } from "@/lib/encryption";

interface WorkoutSession {
  id: string;
  workout_type: string;
}

interface Prediction {
  exercise_name: string;
  predicted_1rm: number;
  formula_weights: any;
  session_id: string;
}

interface ExerciseAnalysis {
  exerciseName: string;
  currentPrediction: number;
  historicalPredictions: number[];
  averagePrediction: number;
}

export default function PostWorkoutAnalysis() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  const [session, setSession] = useState<WorkoutSession | null>(null);
  const [analysis, setAnalysis] = useState<ExerciseAnalysis[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchAnalysis();
  }, [sessionId]);

  const fetchAnalysis = async () => {
    try {
      // Fetch current session
      const { data: currentSession, error: sessionError } = await supabase
        .from("workout_sessions")
        .select("*")
        .eq("id", sessionId)
        .single();

      if (sessionError) throw sessionError;
      setSession(currentSession);

      // Fetch last 4 completed sessions of the same workout type (including current)
      const { data: sessions, error: sessionsError } = await supabase
        .from("workout_sessions")
        .select("id")
        .eq("workout_type", currentSession.workout_type)
        .eq("completed", true)
        .limit(4);

      if (sessionsError) throw sessionsError;

      const sessionIds = sessions.map((s) => s.id);

      // Fetch predictions for these sessions
      const { data: predictions, error: predictionsError } = await supabase
        .from("workout_predictions")
        .select("*")
        .in("session_id", sessionIds);

      if (predictionsError) throw predictionsError;

      // Decrypt predictions
      const decryptedPredictions = await Promise.all(
        (predictions || []).map(async (pred) => {
          let exerciseName = pred.exercise_name;
          let predicted1rm = pred.predicted_1rm;

          // Try to decrypt encrypted fields
          if (pred.encrypted_exercise_name && typeof pred.encrypted_exercise_name === 'object') {
            try {
              const decrypted = await decrypt(pred.encrypted_exercise_name as any);
              if (decrypted) exerciseName = decrypted;
            } catch (error) {
              console.error("Failed to decrypt exercise name:", error);
            }
          }

          if (pred.encrypted_predicted_1rm && typeof pred.encrypted_predicted_1rm === 'object') {
            try {
              const decrypted = await decrypt(pred.encrypted_predicted_1rm as any);
              if (decrypted) predicted1rm = parseFloat(decrypted);
            } catch (error) {
              console.error("Failed to decrypt predicted 1RM:", error);
            }
          }

          return {
            ...pred,
            exercise_name: exerciseName,
            predicted_1rm: predicted1rm
          };
        })
      );

      // Group predictions by exercise
      const exerciseMap = new Map<string, Prediction[]>();
      decryptedPredictions.forEach((pred) => {
        const existing = exerciseMap.get(pred.exercise_name) || [];
        exerciseMap.set(pred.exercise_name, [...existing, pred]);
      });

      // Calculate analysis for each exercise
      const analysisResults: ExerciseAnalysis[] = [];
      exerciseMap.forEach((preds, exerciseName) => {
        const currentPred = preds.find((p) => p.session_id === sessionId);
        const historicalPreds = preds
          .filter((p) => p.session_id !== sessionId)
          .slice(0, 3)
          .map((p) => p.predicted_1rm);

        if (currentPred) {
          const allPredictions = [currentPred.predicted_1rm, ...historicalPreds];
          const average =
            allPredictions.reduce((sum, val) => sum + val, 0) /
            allPredictions.length;

          analysisResults.push({
            exerciseName,
            currentPrediction: currentPred.predicted_1rm,
            historicalPredictions: historicalPreds,
            averagePrediction: Math.round(average * 10) / 10,
          });
        }
      });

      setAnalysis(analysisResults);
    } catch (error) {
      toast.error("Failed to load workout analysis");
    } finally {
      setLoading(false);
    }
  };

  const exportToPDF = async () => {
    const element = document.getElementById("workout-analysis");
    if (!element) return;

    try {
      toast.info("Generating PDF...");
      const canvas = await html2canvas(element, {
        scale: 2,
        backgroundColor: "#ffffff",
      });

      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4",
      });

      const imgWidth = 210; // A4 width in mm
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      pdf.addImage(imgData, "PNG", 0, 0, imgWidth, imgHeight);
      pdf.save(
        `workout-analysis-${session?.workout_type}-${new Date().toISOString().split("T")[0]}.pdf`
      );
      toast.success("PDF downloaded successfully!");
    } catch (error) {
      toast.error("Failed to generate PDF");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Loading analysis...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8 max-w-4xl">
        <div className="flex items-center justify-between mb-6">
          <Button
            variant="ghost"
            onClick={() => navigate("/workout")}
            className="gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Dashboard
          </Button>
          <Button onClick={exportToPDF} className="gap-2">
            <Download className="h-4 w-4" />
            Save as PDF
          </Button>
        </div>

        <div id="workout-analysis" className="bg-background p-8 space-y-6">
          <div className="text-center space-y-2">
            <h1 className="text-4xl font-bold text-foreground">
              Post-Workout Analysis
            </h1>
            <p className="text-xl text-muted-foreground">
              {session?.workout_type} Session
            </p>
            <p className="text-sm text-muted-foreground">
              Session completed
            </p>
          </div>

          <div className="space-y-4">
            {analysis.length === 0 ? (
              <Card>
                <CardContent className="py-8 text-center">
                  <p className="text-muted-foreground">
                    No predictions available for this workout.
                  </p>
                </CardContent>
              </Card>
            ) : (
              analysis.map((exercise) => (
                <Card key={exercise.exerciseName}>
                  <CardHeader>
                    <CardTitle className="text-2xl">
                      {exercise.exerciseName}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="p-4 rounded-lg bg-primary/10">
                        <p className="text-sm text-muted-foreground mb-1">
                          Current Session 1RM
                        </p>
                        <p className="text-3xl font-bold text-primary">
                          {exercise.currentPrediction} lbs
                        </p>
                      </div>

                      <div className="p-4 rounded-lg bg-secondary/10">
                        <p className="text-sm text-muted-foreground mb-1">
                          Historical Average
                        </p>
                        <p className="text-3xl font-bold text-secondary-foreground">
                          {exercise.historicalPredictions.length > 0
                            ? `${Math.round((exercise.historicalPredictions.reduce((a, b) => a + b, 0) / exercise.historicalPredictions.length) * 10) / 10} lbs`
                            : "N/A"}
                        </p>
                      </div>

                      <div className="p-4 rounded-lg bg-accent/10">
                        <p className="text-sm text-muted-foreground mb-1">
                          Overall Average 1RM
                        </p>
                        <p className="text-3xl font-bold text-accent-foreground">
                          {exercise.averagePrediction} lbs
                        </p>
                      </div>
                    </div>

                    {exercise.historicalPredictions.length > 0 && (
                      <div className="pt-4 border-t">
                        <p className="text-sm font-medium mb-2">
                          Previous Sessions ({exercise.historicalPredictions.length})
                        </p>
                        <div className="flex gap-2 flex-wrap">
                          {exercise.historicalPredictions.map((pred, idx) => (
                            <div
                              key={idx}
                              className="px-3 py-1 rounded-md bg-muted text-sm"
                            >
                              {pred} lbs
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="pt-4 border-t">
                      <p className="text-sm text-muted-foreground">
                        Data points used:{" "}
                        {exercise.historicalPredictions.length + 1} session
                        {exercise.historicalPredictions.length + 1 !== 1
                          ? "s"
                          : ""}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              ))
            )}
          </div>

          <div className="pt-6 border-t text-center text-sm text-muted-foreground">
            <p>
              This analysis is based on the last 4 {session?.workout_type}{" "}
              workouts.
            </p>
            <p className="mt-1">
              1RM predictions use weighted formulas (Epley, Brzycki, Lander,
              Lombardi, Wathen).
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
