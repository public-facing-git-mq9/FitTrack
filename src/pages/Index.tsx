import { HeroSection } from "@/components/HeroSection";
import { InfoSection } from "@/components/InfoSection";
import { Header } from "@/components/Header";

const Index = () => {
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
