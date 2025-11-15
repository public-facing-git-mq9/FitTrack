import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { EncryptionProvider } from "@/contexts/EncryptionContext";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import Privacy from "./pages/Privacy";
import NotFound from "./pages/NotFound";
import WorkoutDashboard from "./pages/WorkoutDashboard";
import WorkoutType from "./pages/WorkoutType";
import WorkoutLog from "./pages/WorkoutLog";
import PostWorkoutAnalysis from "./pages/PostWorkoutAnalysis";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <EncryptionProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/data-7k9m2x" element={<Privacy />} />
            <Route path="/workout" element={<WorkoutDashboard />} />
            <Route path="/workout/type" element={<WorkoutType />} />
            <Route path="/workout/log" element={<WorkoutLog />} />
            <Route path="/workout/analysis" element={<PostWorkoutAnalysis />} />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </EncryptionProvider>
  </QueryClientProvider>
);

export default App;
