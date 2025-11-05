import { MessageSquare, Star, Lightbulb } from "lucide-react";
import { useSectionTiming } from "@/hooks/useSectionTiming";

export const FeaturesSection = () => {
  useSectionTiming("features_section");

  const features = [
    {
      icon: MessageSquare,
      title: "I Have A Few Questions",
      description:
        "Nothing too serious, just some things I am genuinely curious about. Your answers might surprise us.",
    },
    {
      icon: Star,
      title: "Raving Reviews",
      description:
        "Well, I hope they'll be raving. I'm collecting thoughts, opinions, and whatever wild ideas you want to share.",
    },
    {
      icon: Lightbulb,
      title: "What're Your Thoughts?",
      description: "I am running out of sound bites, so I wanted to get some more.",
    },
  ];

  return (
    <section id="features" className="scroll-snap-section flex items-center justify-center relative">
      <div className="relative z-10 max-w-6xl mx-auto px-6 py-20">
        <h2 className="text-4xl md:text-5xl font-bold text-center mb-16 text-primary font-mono">The Deal</h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {features.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <div
                key={index}
                className="bg-card/80 backdrop-blur-sm p-8 rounded-lg border border-primary/20 hover:border-primary/40 transition-all hover:shadow-glow"
              >
                <Icon className="w-12 h-12 text-primary mb-4" />
                <h3 className="text-xl font-semibold mb-3 text-foreground font-mono">{feature.title}</h3>
                <p className="text-foreground/70 leading-relaxed">{feature.description}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
