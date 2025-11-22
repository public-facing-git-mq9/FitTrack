import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { authSchema, type AuthFormData } from "@/lib/authSchema";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useNavigate } from "react-router-dom";
import { CookiePolicy } from "@/components/CookiePolicy";
import { Loader2, ShieldAlert } from "lucide-react";
import { useAnonymousTracking } from "@/hooks/useAnonymousTracking";
import { useFraudDetection } from "@/hooks/useFraudDetection";
import { useEncryptionContext } from "@/contexts/EncryptionContext";
import { generateSalt, deriveKeyFromPassword } from "@/lib/zeroKnowledgeEncryption";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

const Auth = () => {
  const { toast } = useToast();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(false);
  const { sessionToken, deviceId, getBrowserInfo, getDeviceInfo } = useAnonymousTracking();
  const { checkRapidSessionCreation, trackFailedLogin, clearSessionTracker } = useFraudDetection();
  const { setEncryptionKey, clearEncryptionKey } = useEncryptionContext();

  const form = useForm<AuthFormData>({
    resolver: zodResolver(authSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const performFraudCheck = async (email: string, failedLoginDetected: boolean = false) => {
    const userAgent = navigator.userAgent;

    // Check for rapid session creation client-side (GDPR compliant)
    const rapidSessionDetected = checkRapidSessionCreation(deviceId);

    // Collect comprehensive telemetry
    const browserInfo = getBrowserInfo();
    const deviceInfo = getDeviceInfo();

    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const { data, error } = await supabase.functions.invoke("fraud-detection", {
        headers: {
          Authorization: `Bearer ${session?.access_token}`,
        },
        body: {
          sessionToken,
          email,
          userAgent,
          deviceId,
          rapidSessionDetected,
          failedLoginDetected,
          telemetry: {
            browser: browserInfo,
            device: deviceInfo,
          },
        },
      });

      if (error) throw error;

      if (data?.fraudTriggered) {
        toast({
          title: "Security Alert",
          description: "Unusual activity detected. Please try again later.",
          variant: "destructive",
        });
        return false;
      }

      return true;
    } catch (error) {
      return true; // Allow login to proceed if fraud check fails
    }
  };

  const onSignIn = async (data: AuthFormData) => {
    setIsLoading(true);
    try {
      // Perform initial fraud check
      const isSafe = await performFraudCheck(data.email);
      if (!isSafe) {
        setIsLoading(false);
        return;
      }

      // Sign in with Supabase Auth
      const { data: authData, error } = await supabase.auth.signInWithPassword({
        email: data.email,
        password: data.password,
      });

      if (error) {
        // Track failed login attempt
        const failedLoginFraud = trackFailedLogin(sessionToken);

        // Report fraud if threshold reached
        if (failedLoginFraud) {
          await performFraudCheck(data.email, true);
        }

        throw error;
      }

      if (!authData.user) throw new Error("No user data returned");

      console.log("🔐 Starting encryption setup for user:", authData.user.id);

      // Fetch user's encryption salt from their batches
      const { data: batchData, error: batchError } = await supabase
        .from("workout_batches")
        .select("encryption_salt, id, is_current")
        .eq("user_id", authData.user.id)
        .not("encryption_salt", "is", null)
        .maybeSingle();

      console.log("📦 Batch query result:", { batchData, batchError });

      if (batchError && batchError.code !== 'PGRST116') {
        console.error("❌ Error fetching encryption salt:", batchError);
        throw new Error(`Database error: ${batchError.message}`);
      }

      let encryptionSalt: string;
      
      // If no batch exists with salt, get deterministic salt and create batch
      if (!batchData?.encryption_salt) {
        console.log("⚠️ No existing batch found, getting deterministic salt...");
        
        try {
          // Get or create deterministic salt for this user
          const { data: saltData, error: saltError } = await supabase
            .rpc('get_or_create_user_salt', { p_user_id: authData.user.id });

          console.log("🔑 RPC result:", { saltData, saltError });

          if (saltError) {
            console.error("❌ Error calling get_or_create_user_salt:", saltError);
            throw new Error(`RPC error: ${saltError.message}`);
          }

          if (!saltData) {
            console.error("❌ RPC returned null salt");
            throw new Error("Failed to generate encryption salt - RPC returned null");
          }

          encryptionSalt = saltData;
          console.log("✅ Got deterministic salt (length:", encryptionSalt.length, ")");

          // Create initial batch with the deterministic salt
          const { error: createBatchError } = await supabase
            .from("workout_batches")
            .insert({
              user_id: authData.user.id,
              encryption_salt: encryptionSalt,
              is_current: true,
            });

          if (createBatchError) {
            console.error("❌ Error creating batch:", createBatchError);
            throw new Error(`Failed to create batch: ${createBatchError.message}`);
          }

          console.log("✅ Initial batch created successfully");
        } catch (rpcError: any) {
          console.error("❌ Exception during salt generation:", rpcError);
          throw new Error(`Encryption setup failed: ${rpcError.message}`);
        }
      } else {
        encryptionSalt = batchData.encryption_salt;
        console.log("✅ Found existing encryption salt from batch (length:", encryptionSalt.length, ")");
      }

      // Derive encryption key from password + salt
      console.log("🔑 Starting key derivation...");
      try {
        const encryptionKey = await deriveKeyFromPassword(data.password, encryptionSalt);
        console.log("✅ Key derived successfully, type:", typeof encryptionKey);

        // Store key in memory (React context)
        console.log("💾 Setting encryption key in context...");
        setEncryptionKey(encryptionKey, encryptionSalt);
        console.log("✅ Encryption key stored in context successfully");
      } catch (keyError: any) {
        console.error("❌ Key derivation failed:", keyError);
        throw new Error(`Failed to derive encryption key: ${keyError.message}`);
      }

      // Clear session tracker on successful login (GDPR compliant)
      clearSessionTracker();

      toast({
        title: "Welcome back!",
        description: "Your data is now unlocked and ready to use.",
      });

      navigate("/");
    } catch (error: any) {
      clearEncryptionKey();
      toast({
        title: "Sign in failed",
        description: error.message || "Invalid email or password.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const onSignUp = async (data: AuthFormData) => {
    setIsLoading(true);
    try {
      // Perform fraud check
      const isSafe = await performFraudCheck(data.email);
      if (!isSafe) {
        setIsLoading(false);
        return;
      }

      // Generate unique encryption salt for this user
      const encryptionSalt = generateSalt();
      console.log("🔐 Generated encryption salt for new user");

      const redirectUrl = `${window.location.origin}/`;

      // Create account with Supabase Auth
      const { data: authData, error } = await supabase.auth.signUp({
        email: data.email,
        password: data.password,
        options: {
          emailRedirectTo: redirectUrl,
        },
      });

      if (error) throw error;
      if (!authData.user) throw new Error("No user data returned");

      console.log("✅ User account created, user ID:", authData.user.id);

      // Wait a moment for auth to fully propagate
      await new Promise(resolve => setTimeout(resolve, 500));

      // Verify user is authenticated
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        throw new Error("Authentication session not established. Please try signing in.");
      }

      console.log("✅ Session confirmed, creating batch...");

      // Create first workout batch with encryption salt
      const { data: batchData, error: batchError } = await supabase
        .from("workout_batches")
        .insert({
          user_id: authData.user.id,
          encryption_salt: encryptionSalt,
          is_current: true,
        })
        .select()
        .single();

      if (batchError) {
        console.error("❌ Error creating batch with salt:", batchError);
        throw new Error(`Failed to initialize encryption: ${batchError.message}`);
      }

      if (!batchData) {
        throw new Error("Batch was not created successfully");
      }

      console.log("✅ Batch created successfully, ID:", batchData.id);

      // Derive encryption key from password + salt
      console.log("🔑 Deriving encryption key from password...");
      const encryptionKey = await deriveKeyFromPassword(data.password, encryptionSalt);
      console.log("✅ Encryption key derived successfully");

      // Store key in memory (React context)
      setEncryptionKey(encryptionKey, encryptionSalt);
      console.log("✅ Encryption key stored in context");

      // Verify encryption is ready before proceeding
      await new Promise(resolve => setTimeout(resolve, 100));
      
      // Clear session tracker on successful signup (GDPR compliant)
      clearSessionTracker();

      toast({
        title: "Account created!",
        description: "Welcome to FitTrack. Your data is encrypted and secure.",
      });

      navigate("/");
    } catch (error: any) {
      console.error("❌ Signup error:", error);
      clearEncryptionKey();
      
      // If user was created but batch failed, inform them to sign in
      const errorMessage = error.message?.includes("encryption") 
        ? "Account created but encryption setup failed. Please try signing in."
        : error.message || "Could not create account.";
      
      toast({
        title: "Sign up failed",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-background to-muted/20 p-6">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="text-3xl font-bold font-mono text-center">FitTrack</CardTitle>
          <CardDescription className="text-center">
            Sign in to track your workouts and optimize your training
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Alert className="mb-4 border-yellow-600/50 bg-yellow-600/10">
            <ShieldAlert className="h-4 w-4 text-yellow-600" />
            <AlertTitle className="text-yellow-600">Permanant Password Entry</AlertTitle>
            <AlertDescription className="text-sm text-yellow-600/90">
              Your password cannot change <strong>If you forget your password, your data cannot be recovered.</strong>{" "}
              There is no password reset option. Please store your password safely.
            </AlertDescription>
          </Alert>

          <Tabs defaultValue="signin" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="signin">Sign In</TabsTrigger>
              <TabsTrigger value="signup">Sign Up</TabsTrigger>
            </TabsList>

            <TabsContent value="signin">
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSignIn)} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Email</FormLabel>
                        <FormControl>
                          <Input type="email" placeholder="your@email.com" autoComplete="email" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="password"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Password</FormLabel>
                        <FormControl>
                          <Input type="password" placeholder="••••••••" autoComplete="current-password" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <CookiePolicy>
                    <Button
                      type="submit"
                      className="w-full font-mono bg-primary/90 md:bg-primary md:hover:bg-primary/90"
                      disabled={isLoading}
                    >
                      {isLoading ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Signing in...
                        </>
                      ) : (
                        "Sign In"
                      )}
                    </Button>
                  </CookiePolicy>
                </form>
              </Form>
            </TabsContent>

            <TabsContent value="signup">
              <Form {...form}>
                <form onSubmit={form.handleSubmit(onSignUp)} className="space-y-4">
                  <FormField
                    control={form.control}
                    name="email"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Email</FormLabel>
                        <FormControl>
                          <Input type="email" placeholder="your@email.com" autoComplete="email" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <FormField
                    control={form.control}
                    name="password"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Password</FormLabel>
                        <FormControl>
                          <Input type="password" placeholder="••••••••" autoComplete="new-password" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />

                  <CookiePolicy>
                    <Button
                      type="submit"
                      className="w-full font-mono bg-primary/90 md:bg-primary md:hover:bg-primary/90"
                      disabled={isLoading}
                    >
                      {isLoading ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          Creating account...
                        </>
                      ) : (
                        "Sign Up"
                      )}
                    </Button>
                  </CookiePolicy>
                </form>
              </Form>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
};

export default Auth;
