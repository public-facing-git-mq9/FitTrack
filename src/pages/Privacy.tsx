import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";

const Privacy = () => {
  const [policyContent, setPolicyContent] = useState<string>("");

  useEffect(() => {
    const fetchPolicy = async () => {
      const { data, error } = await supabase
        .from("privacy_policy")
        .select("content")
        .order("created_at", { ascending: false })
        .limit(1)
        .single();

      if (data && !error) {
        setPolicyContent(data.content);
      }
    };

    fetchPolicy();
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-b from-background to-muted/20 p-6">
      <div className="max-w-4xl mx-auto">
        <Link to="/">
          <Button variant="ghost" className="mb-6">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Button>
        </Link>

        <div className="bg-card border border-border rounded-lg p-8">
          <h1 className="text-4xl font-bold mb-6 font-mono">Privacy Policy</h1>
          
          <div className="space-y-6 text-muted-foreground">
            <section>
              <h2 className="text-2xl font-bold mb-3 text-foreground">Cookie Policy</h2>
              <p>{policyContent}</p>
            </section>

            <section>
              <h2 className="text-2xl font-bold mb-3 text-foreground">Data We Collect</h2>
              <ul className="list-disc list-inside space-y-2">
                <li>Email address for account creation</li>
                <li>Browser user agent string</li>
                <li>Operating system information</li>
                <li>IP address for fraud detection</li>
                <li>Approximate geolocation (when fraud is detected)</li>
                <li>Session tokens and authentication attempts</li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-bold mb-3 text-foreground">How We Use Your Data</h2>
              <ul className="list-disc list-inside space-y-2">
                <li>To provide and maintain our service</li>
                <li>To detect and prevent fraudulent activity</li>
                <li>To improve our security measures</li>
                <li>To analyze usage patterns and optimize performance</li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-bold mb-3 text-foreground">Fraud Detection</h2>
              <p>
                When multiple login attempts are detected from the same session, we automatically
                trigger enhanced security measures including IP geolocation lookup. This helps us
                protect your account from unauthorized access.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-bold mb-3 text-foreground">Your Rights</h2>
              <p>
                You have the right to access, correct, or delete your personal data at any time.
                Contact us if you wish to exercise these rights.
              </p>
            </section>

            <section>
              <h2 className="text-2xl font-bold mb-3 text-foreground">Contact</h2>
              <p>
                If you have any questions about this privacy policy, please contact us through
                the app support channels.
              </p>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Privacy;
