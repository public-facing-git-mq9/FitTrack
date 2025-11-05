import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import { useSectionTiming } from "@/hooks/useSectionTiming";

export const HeroSection = () => {
  useSectionTiming("hero_section");

  return (
    <section className="scroll-snap-section flex items-center justify-center relative overflow-hidden">
      <div className="relative z-10 max-w-5xl mx-auto px-6 text-center">
        <h1 className="text-5xl md:text-7xl font-bold mb-8 text-primary leading-tight font-mono">Just For Fun</h1>

        <div className="text-left max-w-2xl mx-auto mb-8 p-6 bg-card/30 border border-primary/20">
          <h2 className="text-xl font-bold mb-4 font-mono">Privacy Statement</h2>
          <p className="text-sm text-foreground/80 mb-3">We collect detailed analytics to understand form usage:</p>
          <ul className="text-sm text-foreground/70 space-y-2 list-disc list-inside">
            <li>Device fingerprinting (window dimensions, browser type)</li>
            <li>User Behavior (How users interact with the fields)</li>
            <li>Anonymous session's ID</li>
            <li>Session Tokens</li>
          </ul>
          <p className="text-xs text-foreground/60 mt-3">
            No personally identifiable information is collected, but interaction patterns are monitored.
          </p>
        </div>

        <div className="mt-10">
          <a href="#form">
            <Button
              size="lg"
              className="bg-primary text-primary-foreground hover:bg-primary/90 gap-2 text-lg px-8 py-6 shadow-lg hover:shadow-xl transition-all font-mono"
            >
              Fill Out The Form
              <ArrowRight className="w-5 h-5" />
            </Button>
          </a>
        </div>
      </div>
    </section>
  );
};
