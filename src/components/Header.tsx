import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { Dumbbell } from "lucide-react";

export const Header = () => {
  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-sm border-b border-border">
      <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 text-xl font-bold text-primary">
          <Dumbbell className="w-6 h-6" />
          <span className="font-mono">FitTrack</span>
        </Link>
        
        <Link to="/auth">
          <Button variant="outline" className="font-mono">
            Sign In
          </Button>
        </Link>
      </div>
    </header>
  );
};
