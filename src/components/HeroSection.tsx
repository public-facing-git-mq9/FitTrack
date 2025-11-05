import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ArrowRight, Calculator } from "lucide-react";
import { useSectionTiming } from "@/hooks/useSectionTiming";
import { useAnonymousTracking } from "@/hooks/useAnonymousTracking";
import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { heroCalculatorSchema, type HeroCalculatorFormData } from "@/lib/heroCalculatorSchema";
import { calculateOneRepMax } from "@/lib/oneRepMaxCalculations";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export const HeroSection = () => {
  useSectionTiming("hero_section");
  const { anonymousId, sessionToken, getDeviceInfo, getBrowserInfo } = useAnonymousTracking();
  const [prediction, setPrediction] = useState<{ predicted1RM: number; formulaWeights: Record<string, { value: number; weight: number }> } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const form = useForm<HeroCalculatorFormData>({
    resolver: zodResolver(heroCalculatorSchema),
    defaultValues: {
      exerciseName: "",
      weight: "",
      reps: "",
    },
  });

  const trackInteraction = async (fieldName: string, value: string) => {
    try {
      await supabase.from("form_interactions").insert({
        anonymous_id: anonymousId,
        session_token: sessionToken,
        input_name: fieldName,
        field_category: "hero_calculator",
        interaction_type: "input",
        input_value: value.substring(0, 100),
        device_info: getDeviceInfo(),
        browser_info: getBrowserInfo(),
      });
    } catch (err) {
      console.error("Failed to track interaction:", err);
    }
  };

  const onSubmit = async (data: HeroCalculatorFormData) => {
    setError(null);
    setPrediction(null);

    // Track submission
    await trackInteraction("hero_calculator_submit", JSON.stringify({
      exercise: data.exerciseName,
      weight: data.weight,
      reps: data.reps,
    }));

    try {
      const weight = parseFloat(data.weight);
      const reps = parseInt(data.reps);

      const result = calculateOneRepMax(weight, reps);
      setPrediction(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to calculate 1RM");
    }
  };

  return (
    <section className="scroll-snap-section flex items-center justify-center relative overflow-hidden pt-20">
      <div className="relative z-10 max-w-7xl mx-auto px-6 py-20">
        <div className="text-center mb-12">
          <h1 className="text-5xl md:text-7xl font-bold mb-6 text-primary leading-tight font-mono">
            Calculate Your
            <br />
            Max Potential
          </h1>
          <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
            Enter your workout data below and see your predicted 1-rep max instantly using scientifically validated formulas
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-8 items-start max-w-5xl mx-auto">
          <Card className="shadow-2xl">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-2xl">
                <Calculator className="w-6 h-6" />
                Try the Calculator
              </CardTitle>
              <CardDescription>
                Input your exercise details to see your predicted maximum lift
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
                            placeholder="e.g., Bench Press"
                            onBlur={() => trackInteraction("exerciseName", field.value)}
                          />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <div className="grid grid-cols-2 gap-4">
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
                              onBlur={() => trackInteraction("weight", field.value)}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="reps"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Reps Performed</FormLabel>
                          <Select
                            onValueChange={(value) => {
                              field.onChange(value);
                              trackInteraction("reps", value);
                            }}
                            defaultValue={field.value}
                          >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {Array.from({ length: 20 }, (_, i) => i + 1).map((n) => (
                                <SelectItem key={n} value={n.toString()}>
                                  {n}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <Button type="submit" className="w-full gap-2" size="lg">
                    <Calculator className="w-4 h-4" />
                    Calculate 1RM
                  </Button>
                </form>
              </Form>

              <div className="mt-6 pt-6 border-t">
                <Link to="/auth">
                  <Button variant="outline" size="lg" className="w-full gap-2">
                    Sign Up for Full Features
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-2xl bg-secondary/5">
            <CardHeader>
              <CardTitle className="text-2xl">Your Results</CardTitle>
              <CardDescription>
                {prediction ? "Based on your input" : "Enter your workout data to see results"}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {error && (
                <div className="p-4 bg-destructive/10 text-destructive rounded-lg">
                  {error}
                </div>
              )}

              {prediction ? (
                <>
                  <div className="p-6 bg-primary/10 rounded-lg text-center">
                    <p className="text-sm text-muted-foreground mb-2">Predicted 1RM</p>
                    <p className="text-5xl font-bold text-primary">
                      {prediction.predicted1RM} lbs
                    </p>
                  </div>

                  <div className="space-y-3">
                    <p className="font-semibold text-sm">Formula Breakdown:</p>
                    {Object.entries(prediction.formulaWeights).map(([formula, data]) => (
                      <div key={formula} className="flex justify-between items-center p-3 bg-card rounded-lg border">
                        <span className="font-medium">{formula}</span>
                        <div className="text-right">
                          <p className="font-bold text-primary">{data.value} lbs</p>
                          <p className="text-xs text-muted-foreground">
                            Weight: {(data.weight * 100).toFixed(1)}%
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="pt-4 border-t text-sm text-muted-foreground">
                    <p>
                      This prediction uses weighted formulas (Epley, Brzycki, Lander, Lombardi, Wathen)
                      based on their scientific accuracy (r-value) for your rep range.
                    </p>
                  </div>
                </>
              ) : (
                <div className="text-center py-12 text-muted-foreground">
                  <Calculator className="w-16 h-16 mx-auto mb-4 opacity-20" />
                  <p>Fill out the form to calculate your predicted 1-rep max</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </section>
  );
};
