import { Link } from "react-router-dom";
import {
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
} from "@/components/ui/hover-card";

interface CookiePolicyProps {
  children: React.ReactNode;
}

export const CookiePolicy = ({ children }: CookiePolicyProps) => {
  return (
    <HoverCard openDelay={100}>
      <HoverCardTrigger asChild>
        {children}
      </HoverCardTrigger>
      <HoverCardContent className="w-80 p-4">
        <div className="space-y-2">
          <h4 className="text-sm font-semibold">Cookie Policy</h4>
          <p className="text-xs text-muted-foreground">
            We use session cookies to maintain your login state and prevent fraud. 
            By signing in, you consent to our use of cookies for security purposes.
          </p>
          <Link 
            to="/data-7k9m2x" 
            className="text-xs text-primary hover:underline inline-block"
          >
            Learn more about our privacy policy →
          </Link>
        </div>
      </HoverCardContent>
    </HoverCard>
  );
};
