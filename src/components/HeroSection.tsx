import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import { useSectionTiming } from "@/hooks/useSectionTiming";
import workoutPhone1 from "@/assets/workout-phone-1.jpg";
import workoutPhone2 from "@/assets/workout-phone-2.jpg";
import { Link } from "react-router-dom";

export const HeroSection = () => {
  useSectionTiming("hero_section");

  return (
    <section className="scroll-snap-section flex items-center justify-center relative overflow-hidden pt-20">
      <div className="relative z-10 max-w-7xl mx-auto px-6 py-20">
        <div className="grid md:grid-cols-2 gap-12 items-center">
          <div>
            <h1 className="text-5xl md:text-7xl font-bold mb-6 text-primary leading-tight font-mono">
              Train Smarter,
              <br />
              Not Harder
            </h1>
            <p className="text-xl text-muted-foreground mb-8">
              AI-powered workout tracking that analyzes your performance and suggests
              the optimal weight for every exercise. Take the guesswork out of training.
            </p>
            <div className="flex gap-4">
              <Link to="/auth">
                <Button
                  size="lg"
                  className="bg-primary text-primary-foreground hover:bg-primary/90 gap-2 text-lg px-8 py-6 shadow-lg hover:shadow-xl transition-all font-mono"
                >
                  Get Started
                  <ArrowRight className="w-5 h-5" />
                </Button>
              </Link>
            </div>
          </div>

          <div className="relative h-[600px] flex items-center justify-center">
            <div 
              className="absolute left-0 top-1/2 -translate-y-1/2 w-64 aspect-[9/19] rounded-[2.5rem] overflow-hidden shadow-2xl border-4 border-border transform -rotate-6 hover:rotate-0 transition-transform duration-500"
            >
              <img 
                src={workoutPhone1} 
                alt="Workout tracking app showing exercise statistics and progress" 
                className="w-full h-full object-cover"
              />
            </div>
            <div 
              className="absolute right-0 top-1/2 -translate-y-1/2 w-64 aspect-[9/19] rounded-[2.5rem] overflow-hidden shadow-2xl border-4 border-border transform rotate-6 hover:rotate-0 transition-transform duration-500"
            >
              <img 
                src={workoutPhone2} 
                alt="AI-powered workout recommendations and weight suggestions" 
                className="w-full h-full object-cover"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
