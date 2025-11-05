import { useSectionTiming } from "@/hooks/useSectionTiming";
import { BarChart3, Brain, TrendingUp } from "lucide-react";

export const InfoSection = () => {
  useSectionTiming("info_section");

  return (
    <section className="scroll-snap-section flex items-center justify-center relative overflow-hidden bg-gradient-to-b from-background to-muted/20">
      <div className="relative z-10 max-w-6xl mx-auto px-6 py-20">
        <h2 className="text-4xl md:text-5xl font-bold mb-6 text-center text-primary font-mono">
          Intelligent Workout Optimization
        </h2>
        <p className="text-xl text-center text-muted-foreground mb-12 max-w-3xl mx-auto">
          Our advanced statistical analysis engine learns from your performance data to suggest the optimal weight for
          every exercise.
        </p>

        <div className="grid md:grid-cols-3 gap-8 mt-16">
          <div className="p-6 bg-card/50 border border-border rounded-lg">
            <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
              <BarChart3 className="w-6 h-6 text-primary" />
            </div>
            <h3 className="text-xl font-bold mb-3 font-mono">Statistical Analysis</h3>
            <p className="text-muted-foreground">
              Analyzes your workout history using advanced algorithms to identify patterns and trends in your
              performance metrics.
            </p>
          </div>

          <div className="p-6 bg-card/50 border border-border rounded-lg">
            <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
              <Brain className="w-6 h-6 text-primary" />
            </div>
            <h3 className="text-xl font-bold mb-3 font-mono">Smart Recommendations</h3>
            <p className="text-muted-foreground">
              Predicts your optimal weight based on your strength progression, recovery patterns, and training
              consistency.
            </p>
          </div>

          <div className="p-6 bg-card/50 border border-border rounded-lg">
            <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
              <TrendingUp className="w-6 h-6 text-primary" />
            </div>
            <h3 className="text-xl font-bold mb-3 font-mono">Continuous Learning</h3>
            <p className="text-muted-foreground">
              The system continuously adapts to your progress, ensuring recommendations stay accurate as you get
              stronger.
            </p>
          </div>
        </div>

        <div className="mt-16 p-8 bg-primary/5 border border-primary/20 rounded-lg">
          <h3 className="text-2xl font-bold mb-4 font-mono">How It Works</h3>
          <ul className="space-y-3 text-muted-foreground">
            <li className="flex items-start gap-2">
              <span className="text-primary font-bold">1.</span>
              Track your workouts with detailed metrics including weights, reps, and perceived difficulty
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary font-bold">2.</span>
              Our Intelligence analyzes patterns in your performance using regression analysis and machine learning
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary font-bold">3.</span>
              Receive personalized weight recommendations that maximize gains while preventing injury
            </li>
            <li className="flex items-start gap-2">
              <span className="text-primary font-bold">4.</span>
              Watch your progress accelerate as the system fine-tunes suggestions based on your results
            </li>
          </ul>
        </div>
      </div>
    </section>
  );
};
