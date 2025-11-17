import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Download } from "lucide-react";
import { toast } from "sonner";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import { useEncryption } from "@/hooks/useEncryption";
import { useBatchManagement } from "@/hooks/useBatchManagement";

interface Prediction {
  exercise_name: string;
  predicted_1rm: number;
  workout_type: string;
}

interface ExerciseAnalysis {
  exerciseName: string;
  currentPrediction: number;
  historicalPredictions: number[];
  averagePrediction: number;
}

export default function PostWorkoutAnalysis() {
  const navigate = useNavigate();
  const { currentBatchId } = useBatchManagement();
  const { decrypt, isEncryptionReady } = useEncryption();
  const [workoutType, setWorkoutType] = useState<string>("");
  const [analysis, setAnalysis] = useState<ExerciseAnalysis[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (currentBatchId && isEncryptionReady) {
      fetchAnalysis();
    }
  }, [currentBatchId, isEncryptionReady]);

  const fetchAnalysis = async () => {
    if (!isEncryptionReady) {
      toast.error("Encryption not ready. Please wait a moment.");
      setLoading(false);
      return;
    }

    try {
      if (!currentBatchId) return;

      // Fetch all predictions for current batch
      const { data: predictions, error: predictionsError } = await supabase
        .from("workout_predictions")
        .select("*")
        .eq("batch_id", currentBatchId);

      if (predictionsError) throw predictionsError;

      // Decrypt predictions
      const decryptedPredictions = await Promise.all(
        (predictions || []).map(async (pred) => {
          try {
            const [exerciseName, predicted1RM] = await Promise.all([
              decrypt(pred.encrypted_exercise_name as any),
              decrypt(pred.encrypted_predicted_1rm as any),
            ]);

            return {
              exercise_name: exerciseName,
              predicted_1rm: parseFloat(predicted1RM),
            };
          } catch (decryptError) {
            console.error("Failed to decrypt prediction:", pred.id, decryptError);
            return null;
          }
        })
      );

      const validPredictions = decryptedPredictions.filter((p): p is { exercise_name: string; predicted_1rm: number } => p !== null);

      // Get workout type from the first completed log
      const { data: completedLogs, error: logsError } = await supabase
        .from("workout_logs")
        .select("encrypted_workout_type")
        .eq("batch_id", currentBatchId)
        .not("encrypted_completed_at", "is", null)
        .limit(1);

      if (logsError) throw logsError;

      if (completedLogs && completedLogs.length > 0) {
        try {
          const type = await decrypt(completedLogs[0].encrypted_workout_type as any);
          setWorkoutType(type);
        } catch (decryptError) {
          console.error("Failed to decrypt workout type:", decryptError);
        }
      }

      // Group predictions by exercise - showing only current values
      const exerciseMap = new Map<string, number[]>();
      validPredictions.forEach((pred) => {
        const existing = exerciseMap.get(pred.exercise_name) || [];
        exerciseMap.set(pred.exercise_name, [...existing, pred.predicted_1rm]);
      });

      // Calculate analysis for each exercise
      const analysisResults: ExerciseAnalysis[] = [];
      exerciseMap.forEach((values, exerciseName) => {
        const currentPred = values[values.length - 1];
        const historicalPreds = values.slice(0, -1);
        const average =
          values.reduce((sum, val) => sum + val, 0) / values.length;

        analysisResults.push({
          exerciseName,
          currentPrediction: currentPred,
          historicalPredictions: historicalPreds,
          averagePrediction: Math.round(average * 10) / 10,
        });
      });

      setAnalysis(analysisResults);
    } catch (error) {
      console.error("Error fetching analysis:", error);
      toast.error("Failed to load workout analysis. Your data may be encrypted with a different key.");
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
        `workout-analysis-${workoutType}-${new Date().toISOString().split("T")[0]}.pdf`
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
              {workoutType} Session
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
              This analysis shows your predicted 1RM values from your recent workouts.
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
