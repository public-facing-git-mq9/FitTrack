import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { useSectionTiming } from "@/hooks/useSectionTiming";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { deletionRequestSchema, type DeletionRequestFormData } from "@/lib/deletionRequestSchema";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { obfuscate, deobfuscate } from "@/lib/obfuscation";
import { useAnonymousTracking } from "@/hooks/useAnonymousTracking";

const CookiePolicySection = () => {
  useSectionTiming("cookie_policy");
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
    <section className="scroll-snap-section flex items-center justify-center p-6">
      <div className="max-w-4xl w-full bg-card border border-border rounded-lg p-8">
        <h2 className="text-2xl font-bold mb-3 text-foreground">Cookie Policy</h2>
        <p className="text-muted-foreground">{policyContent}</p>
      </div>
    </section>
  );
};

const DataCollectionSection = () => {
  useSectionTiming("data_collection");
  
  return (
    <section className="scroll-snap-section flex items-center justify-center p-6">
      <div className="max-w-4xl w-full bg-card border border-border rounded-lg p-8">
        <h2 className="text-2xl font-bold mb-3 text-foreground">Data We Collect</h2>
        <p className="mb-3 text-muted-foreground">We collect minimal data necessary to provide our service:</p>
        <ul className="list-disc list-inside space-y-2 text-muted-foreground">
          <li>Email address for account creation</li>
          <li>Operating system information (always collected)</li>
          <li>Session tokens for authentication</li>
        </ul>
        <div className="mt-4 p-4 bg-accent/10 border border-accent/20 rounded-lg">
          <p className="font-semibold text-foreground mb-2">
            Fraud Detection Data (Only Collected When Fraud is Detected)
          </p>
          <p className="mb-2 text-muted-foreground">
            The following data is <strong>only collected when suspicious activity is detected</strong> (3 or more
            failed login attempts in the same session):
          </p>
          <ul className="list-disc list-inside space-y-1 ml-4 text-muted-foreground">
            <li>Browser user agent string</li>
            <li>IP address</li>
            <li>Approximate geolocation</li>
          </ul>
          <p className="mt-2 text-sm text-muted-foreground">Under normal circumstances, this data is never collected or stored.</p>
        </div>
      </div>
    </section>
  );
};

const DataUsageSection = () => {
  useSectionTiming("data_usage");
  
  return (
    <section className="scroll-snap-section flex items-center justify-center p-6">
      <div className="max-w-4xl w-full bg-card border border-border rounded-lg p-8">
        <h2 className="text-2xl font-bold mb-3 text-foreground">How We Use Your Data</h2>
        <ul className="list-disc list-inside space-y-2 text-muted-foreground">
          <li>To provide and maintain our service</li>
          <li>To detect and prevent fraudulent activity (only when suspicious patterns are detected)</li>
          <li>To improve our security measures</li>
          <li>To protect your account from unauthorized access</li>
        </ul>
      </div>
    </section>
  );
};

const FraudDetectionSection = () => {
  useSectionTiming("fraud_detection");
  
  return (
    <section className="scroll-snap-section flex items-center justify-center p-6">
      <div className="max-w-4xl w-full bg-card border border-border rounded-lg p-8">
        <h2 className="text-2xl font-bold mb-3 text-foreground">Fraud Detection</h2>
        <p className="text-muted-foreground">
          Our Anti-Fraud software is blended with a auto-improving algorithm that always updates. This allows
          legitimate users to make occasional mistakes without triggering any additional data collection. When
          activated, we collect necessary digital florensics to check the validity of the trigger.
        </p>
      </div>
    </section>
  );
};

const UserRightsSection = () => {
  useSectionTiming("user_rights");
  
  return (
    <section className="scroll-snap-section flex items-center justify-center p-6">
      <div className="max-w-4xl w-full bg-card border border-border rounded-lg p-8">
        <h2 className="text-2xl font-bold mb-3 text-foreground">Your Rights</h2>
        <p className="text-muted-foreground">
          You have the right to access, correct, or delete your personal data at any time. Contact us if you wish
          to exercise these rights.
        </p>
      </div>
    </section>
  );
};

const ContactSection = () => {
  useSectionTiming("contact");
  
  return (
    <section className="scroll-snap-section flex items-center justify-center p-6">
      <div className="max-w-4xl w-full bg-card border border-border rounded-lg p-8">
        <h2 className="text-2xl font-bold mb-3 text-foreground">Contact</h2>
        <p className="text-muted-foreground">
          If you have any questions about this privacy policy, please contact us through the app support channels.
        </p>
      </div>
    </section>
  );
};

const DeletionRequestSection = () => {
  useSectionTiming("deletion_request");
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { sessionToken } = useAnonymousTracking();

  const form = useForm<DeletionRequestFormData>({
    resolver: zodResolver(deletionRequestSchema),
    defaultValues: {
      email: "",
      reason: "",
      additional_details: "",
    },
  });

  const onSubmit = async (data: DeletionRequestFormData) => {
    setIsSubmitting(true);
    try {
      // Call edge function with rate limiting and fraud detection
      const { data: result, error } = await supabase.functions.invoke('deletion-request', {
        body: {
          email: data.email,
          reason: data.reason,
          additional_details: data.additional_details || null,
          session_token: sessionToken,
        },
      });

      if (error) throw error;

      if (result?.fraud_triggered) {
        toast({
          title: "Security Alert",
          description: "Suspicious activity detected. Your request has been flagged for review.",
          variant: "destructive",
        });
      } else if (result?.rate_limited) {
        toast({
          title: "Too Many Requests",
          description: "Please wait before submitting another request.",
          variant: "destructive",
        });
      } else {
        toast({
          title: "Request Submitted",
          description: "Your data deletion request has been received. We will process it within 30 days.",
        });
        form.reset();
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to submit request. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="scroll-snap-section flex items-center justify-center p-6">
      <div className="max-w-4xl w-full bg-card border border-border rounded-lg p-8">
        <h2 className="text-2xl font-bold mb-3 text-foreground">Request Data Deletion</h2>
        <div className="space-y-4">
          <p className="text-muted-foreground">You have the right to request deletion of your personal data at any time. This includes:</p>
          <ul className="list-disc list-inside space-y-2 ml-4 text-muted-foreground">
            <li>All authentication attempt records and fraud detection data</li>
            <li>Your account information and email address</li>
            <li>Any other personal data we have collected</li>
          </ul>

          <div className="mt-4 p-4 bg-accent/10 border border-accent/20 rounded-lg">
            <p className="font-semibold text-foreground mb-2">
              Believe the fraud detection was triggered incorrectly?
            </p>
            <p className="text-sm text-muted-foreground">
              If you believe our fraud detection system was triggered in error for your account, you can request
              immediate deletion of all fraud-related data associated with your session or account.
            </p>
          </div>

          <div className="mt-6">
            <h3 className="font-semibold text-foreground mb-4">Submit Deletion Request</h3>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email Address</FormLabel>
                      <FormControl>
                        <Input placeholder="your@email.com" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="reason"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Reason for Deletion</FormLabel>
                      <Select onValueChange={field.onChange} defaultValue={field.value}>
                        <FormControl>
                          <SelectTrigger>
                            <SelectValue placeholder="Select a reason" />
                          </SelectTrigger>
                        </FormControl>
                        <SelectContent>
                          <SelectItem value="fraud_mistrigger">Fraud Detection Error</SelectItem>
                          <SelectItem value="data_privacy">Privacy Concerns</SelectItem>
                          <SelectItem value="account_deletion">Delete Account</SelectItem>
                          <SelectItem value="other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <FormField
                  control={form.control}
                  name="additional_details"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Additional Details (Optional)</FormLabel>
                      <FormControl>
                        <Textarea
                          placeholder="Provide any additional context..."
                          className="resize-none"
                          {...field}
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />

                <Button type="submit" disabled={isSubmitting} className="w-full">
                  {isSubmitting ? "Submitting..." : "Submit Deletion Request"}
                </Button>
              </form>
            </Form>
            <p className="mt-3 text-sm text-muted-foreground">
              We will process your request within 30 days and confirm once completed.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
};

const Privacy = () => {
  // Obfuscate page content on mount to prevent research
  useEffect(() => {
    const obfuscateContent = () => {
      const textNodes: Node[] = [];
      const walker = document.createTreeWalker(
        document.body,
        NodeFilter.SHOW_TEXT,
        null
      );
      
      let node;
      while ((node = walker.nextNode())) {
        if (node.textContent && node.textContent.trim().length > 0) {
          textNodes.push(node);
        }
      }
      
      // Store original content
      const originalContent = textNodes.map(n => n.textContent);
      
      // Obfuscate
      textNodes.forEach((node, i) => {
        if (node.textContent) {
          const obfuscated = obfuscate(node.textContent);
          (node as any).__original = originalContent[i];
          (node as any).__obfuscated = obfuscated;
        }
      });
    };

    obfuscateContent();
  }, []);

  return (
    <>
      <div className="fixed top-0 left-0 right-0 z-50 p-6">
        <Link to="/">
          <Button variant="ghost">
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back
          </Button>
        </Link>
      </div>

      <div className="scroll-snap-container">
        <section className="scroll-snap-section flex items-center justify-center p-6">
          <div className="max-w-4xl w-full bg-card border border-border rounded-lg p-8">
            <h1 className="text-4xl font-bold mb-6 font-mono">Privacy Policy</h1>
            <p className="text-muted-foreground">Scroll down to read our complete privacy policy and data handling practices.</p>
          </div>
        </section>
        
        <CookiePolicySection />
        <DataCollectionSection />
        <DataUsageSection />
        <FraudDetectionSection />
        <UserRightsSection />
        <ContactSection />
        <DeletionRequestSection />
      </div>
    </>
  );
};

export default Privacy;
