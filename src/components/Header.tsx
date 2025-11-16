import { Button } from "@/components/ui/button";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { Dumbbell, LogOut } from "lucide-react";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useEncryptionContext } from "@/contexts/EncryptionContext";

export const Header = () => {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();
  const isOnWorkoutPage = location.pathname.startsWith("/workout");
  const { clearEncryptionKey } = useEncryptionContext();

  useEffect(() => {
    checkAuth();
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      setIsAuthenticated(!!session);
    });

    return () => subscription.unsubscribe();
  }, []);

  const checkAuth = async () => {
    const { data: { session } } = await supabase.auth.getSession();
    setIsAuthenticated(!!session);
  };

  const handleSignOut = async () => {
    clearEncryptionKey();
    await supabase.auth.signOut();
    navigate("/");
  };

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-sm border-b border-border">
      <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
        <Link to="/" className="flex items-center gap-2 text-xl font-bold text-primary">
          <Dumbbell className="w-6 h-6" />
          <span className="font-mono">FitTrack</span>
        </Link>
        
        <div className="flex items-center gap-4">
          {isAuthenticated ? (
            <>
              {!isOnWorkoutPage && (
                <Link to="/workout">
                  <Button variant="ghost" className="font-mono">
                    Workouts
                  </Button>
                </Link>
              )}
              <Button variant="outline" onClick={handleSignOut} className="font-mono gap-2">
                <LogOut className="w-4 h-4" />
                Sign Out
              </Button>
            </>
          ) : (
            <Link to="/auth">
              <Button variant="outline" className="font-mono">
                Sign In
              </Button>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
};
