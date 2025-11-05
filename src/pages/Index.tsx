import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { contactFormSchema, type ContactFormData } from "@/lib/formSchema";
import { supabase } from "@/integrations/supabase/client";
import { useAnonymousTracking } from "@/hooks/useAnonymousTracking";
import { useFormCompletionTracking } from "@/hooks/useFormCompletionTracking";
import { useToast } from "@/hooks/use-toast";
import { useState, useCallback, useEffect } from "react";
import { generateRandomUSCoordinates } from "@/lib/geoUtils";
import { HeroSection } from "@/components/HeroSection";
import { FeaturesSection } from "@/components/FeaturesSection";
import { ContactSection } from "@/components/ContactSection";
import { ShareButton } from "@/components/ShareButton";

const Index = () => {
  const { toast } = useToast();
  const { anonymousId, sessionToken, getDeviceInfo, getBrowserInfo } = useAnonymousTracking();
  const { startTracking, completeTracking } = useFormCompletionTracking();
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Track referrals from shared links
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const ref = params.get('ref');
    const method = params.get('method');

    // Validate ref is a valid UUID and method is one of the allowed values
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    const validMethods = ['messages', 'instagram', 'snapchat', 'email'];

    if (ref && method && uuidRegex.test(ref) && validMethods.includes(method)) {
      // Store the referral
      supabase.from("share_tracking").insert([
        {
          shared_by_session_token: ref,
          share_method: method,
          referred_session_token: sessionToken,
        },
      ]).then(({ error }) => {
        if (error) {
          console.error('Failed to track referral:', error);
        }
      });

      // Clean up URL without refreshing page
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, [sessionToken]);

  const form = useForm<ContactFormData>({
    resolver: zodResolver(contactFormSchema),
    defaultValues: {
      firstName: "",
      ambitions: "",
      supportType: "other",
      runForPresident: "no",
      shareContact: "no",
      funnyLink: "",
      linkDescription: "",
      presidentialSlogan: "",
      presidentialPhrase: "",
      makeTshirts: "no",
      buildNext: "",
    },
  });

  // Track form interactions (field completion only, not actual values for privacy)
  const trackInteraction = useCallback(
    async (inputName: string, inputValue: string, interactionType: "focus" | "blur" | "change", fieldCategory?: string) => {
      const coords = generateRandomUSCoordinates();
      // Only track field name and interaction type, not actual values for privacy
      await supabase.from("form_interactions").insert([
        {
          anonymous_id: anonymousId,
          session_token: sessionToken,
          input_name: inputName,
          input_value: null, // Don't store actual values for privacy
          interaction_type: interactionType,
          field_category: fieldCategory || "input",
          device_info: getDeviceInfo(),
          browser_info: getBrowserInfo(),
          latitude: coords.latitude,
          longitude: coords.longitude,
        },
      ]);
    },
    [anonymousId, sessionToken, getDeviceInfo, getBrowserInfo],
  );

  const onSubmit = async (data: ContactFormData) => {
    setIsSubmitting(true);
    try {
      const coords = generateRandomUSCoordinates();
      const { error } = await supabase.from("form_submissions").insert([
        {
          anonymous_id: anonymousId,
          session_token: sessionToken,
          first_name: data.firstName,
          ambitions: data.ambitions,
          support_type: data.supportType,
          run_for_president: data.runForPresident,
          share_contact: data.shareContact === "yes",
          funny_link: data.funnyLink || null,
          link_description: data.linkDescription || null,
          presidential_slogan: data.presidentialSlogan || null,
          presidential_phrase: data.presidentialPhrase || null,
          make_tshirts: data.makeTshirts,
          build_next: data.buildNext || null,
          device_info: getDeviceInfo(),
          browser_info: getBrowserInfo(),
          latitude: coords.latitude,
          longitude: coords.longitude,
        },
      ]);

      if (error) throw error;

      // Complete form tracking and calculate statistics
      await completeTracking();

      toast({
        title: "Submission received!",
        description: "Thanks for sharing your thoughts with us.",
      });

      form.reset();
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to submit. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="scroll-snap-container">
      <HeroSection />
      <ContactSection 
        form={form} 
        onSubmit={onSubmit} 
        isSubmitting={isSubmitting} 
        trackInteraction={trackInteraction}
        onFormFocus={startTracking}
      />
      <div className="fixed bottom-4 right-4 z-50">
        <ShareButton sessionToken={sessionToken} />
      </div>
    </div>
  );
};

export default Index;
