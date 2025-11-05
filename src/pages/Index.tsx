import { HeroSection } from "@/components/HeroSection";
import { InfoSection } from "@/components/InfoSection";
import { Header } from "@/components/Header";
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";

const Index = () => {
  const navigate = useNavigate();

  useEffect(() => {
    const checkAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        navigate("/workout");
      }
    };

    checkAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (session) {
        navigate("/workout");
      }
    });

    return () => subscription.unsubscribe();
  }, [navigate]);

  return (
    <>
      <Header />
      <div className="scroll-snap-container">
        <HeroSection />
        <InfoSection />
      </div>
    </>
  );
};

export default Index;
