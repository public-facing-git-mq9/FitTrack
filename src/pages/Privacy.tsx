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
              <p className="mb-3">We collect minimal data necessary to provide our service:</p>
              <ul className="list-disc list-inside space-y-2">
                <li>Email address for account creation</li>
                <li>Operating system information (always collected)</li>
                <li>Session tokens for authentication</li>
              </ul>
              <div className="mt-4 p-4 bg-accent/10 border border-accent/20 rounded-lg">
                <p className="font-semibold text-foreground mb-2">Fraud Detection Data (Only Collected When Fraud is Detected)</p>
                <p className="mb-2">The following data is <strong>only collected when suspicious activity is detected</strong> (3 or more failed login attempts in the same session):</p>
                <ul className="list-disc list-inside space-y-1 ml-4">
                  <li>Browser user agent string</li>
                  <li>IP address</li>
                  <li>Approximate geolocation</li>
                </ul>
                <p className="mt-2 text-sm">Under normal circumstances, this data is never collected or stored.</p>
              </div>
            </section>

            <section>
              <h2 className="text-2xl font-bold mb-3 text-foreground">How We Use Your Data</h2>
              <ul className="list-disc list-inside space-y-2">
                <li>To provide and maintain our service</li>
                <li>To detect and prevent fraudulent activity (only when suspicious patterns are detected)</li>
                <li>To improve our security measures</li>
                <li>To protect your account from unauthorized access</li>
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-bold mb-3 text-foreground">Fraud Detection</h2>
              <p>
                Our fraud detection system only activates when we detect 3 or more failed login attempts 
                from the same session. This allows legitimate users to make occasional mistakes without 
                triggering any additional data collection. When activated, we collect IP address and 
                approximate geolocation to help protect your account from unauthorized access attempts.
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

            <section className="border-t border-border pt-6 mt-8">
              <h2 className="text-2xl font-bold mb-3 text-foreground">Request Data Deletion</h2>
              <div className="bg-card border border-border rounded-lg p-6 space-y-4">
                <p>
                  You have the right to request deletion of your personal data at any time. 
                  This includes:
                </p>
                <ul className="list-disc list-inside space-y-2 ml-4">
                  <li>All authentication attempt records and fraud detection data</li>
                  <li>Your account information and email address</li>
                  <li>Any other personal data we have collected</li>
                </ul>
                
                <div className="mt-4 p-4 bg-accent/10 border border-accent/20 rounded-lg">
                  <p className="font-semibold text-foreground mb-2">
                    Believe the fraud detection was triggered incorrectly?
                  </p>
                  <p className="text-sm">
                    If you believe our fraud detection system was triggered in error for your account, 
                    you can request immediate deletion of all fraud-related data associated with your 
                    session or account.
                  </p>
                </div>

                <div className="mt-6">
                  <h3 className="font-semibold text-foreground mb-2">How to Request Deletion</h3>
                  <p className="mb-3">
                    To request deletion of your data, please email us at:
                  </p>
                  <a 
                    href="mailto:privacy@workouttracker.app?subject=Data%20Deletion%20Request"
                    className="inline-flex items-center gap-2 px-6 py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors font-medium"
                  >
                    privacy@workouttracker.app
                  </a>
                  <p className="mt-3 text-sm text-muted-foreground">
                    Please include your email address and specify what data you would like deleted. 
                    We will process your request within 30 days and confirm once completed.
                  </p>
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Privacy;
