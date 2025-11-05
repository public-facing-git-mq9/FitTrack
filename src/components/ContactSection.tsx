import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import type { UseFormReturn } from "react-hook-form";
import type { ContactFormData } from "@/lib/formSchema";
import { useSectionTiming } from "@/hooks/useSectionTiming";

interface ContactSectionProps {
  form: UseFormReturn<ContactFormData>;
  onSubmit: (data: ContactFormData) => void;
  isSubmitting: boolean;
  trackInteraction: (inputName: string, inputValue: string, interactionType: "focus" | "blur" | "change", fieldCategory?: string) => void;
  onFormFocus?: () => void;
}

export const ContactSection = ({ form, onSubmit, isSubmitting, trackInteraction, onFormFocus }: ContactSectionProps) => {
  useSectionTiming("form_section");

  const handleFirstFocus = () => {
    if (onFormFocus) {
      onFormFocus();
    }
  };

  return (
    <section id="form" className="scroll-snap-section flex items-center justify-center relative">
      <div className="relative z-10 max-w-3xl mx-auto px-6 py-20 w-full">
        <h2 className="text-4xl md:text-5xl font-bold text-center mb-4 text-primary font-mono">The Questions</h2>
        <p className="text-center text-foreground/70 mb-12 text-lg">
          Answer what you want, skip what you don't. No pressure.
        </p>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
            {/* First Name */}
            <FormField
              control={form.control}
              name="firstName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-foreground font-mono">Name</FormLabel>
                  <FormControl>
                  <Input
                      {...field}
                      placeholder="What do people call you?"
                      className="bg-card/50 backdrop-blur-sm border-primary/30"
                      onFocus={() => {
                        handleFirstFocus();
                        trackInteraction("firstName", field.value, "focus", "input");
                      }}
                      onBlur={() => trackInteraction("firstName", field.value, "blur", "input")}
                      onChange={(e) => {
                        field.onChange(e);
                        trackInteraction("firstName", e.target.value, "change", "input");
                      }}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Ambitions and Support Type - Same Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="ambitions"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-foreground font-mono">Your Ambitions *</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        placeholder="What are you working towards?"
                        className="bg-card/50 backdrop-blur-sm border-primary/30"
                      onFocus={() => trackInteraction("ambitions", field.value, "focus", "input")}
                      onBlur={() => trackInteraction("ambitions", field.value, "blur", "input")}
                      onChange={(e) => {
                        field.onChange(e);
                        trackInteraction("ambitions", e.target.value, "change", "input");
                      }}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="supportType"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-foreground font-mono">I Can Support With</FormLabel>
                    <Select 
                      onValueChange={(value) => {
                        field.onChange(value);
                        trackInteraction("supportType", value, "change", "select");
                      }} 
                      defaultValue={field.value}
                    >
                      <FormControl>
                        <SelectTrigger 
                          className="bg-card/50 backdrop-blur-sm border-primary/30"
                          onFocus={() => trackInteraction("supportType", field.value, "focus", "select")}
                          onBlur={() => trackInteraction("supportType", field.value, "blur", "select")}
                        >
                          <SelectValue placeholder="Pick your superpower" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent className="bg-card border-primary/30 z-50">
                        <SelectItem value="marketing">Marketing</SelectItem>
                        <SelectItem value="business">Business</SelectItem>
                        <SelectItem value="governance">Governance</SelectItem>
                        <SelectItem value="graphic design">Graphic Design</SelectItem>
                        <SelectItem value="moral support">Moral Support</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Run for President and Make T-Shirts - Same Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="runForPresident"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-foreground font-mono">Should I Run for President?</FormLabel>
                    <FormControl>
                      <RadioGroup 
                        onValueChange={(value) => {
                          field.onChange(value);
                          trackInteraction("runForPresident", value, "change", "radio");
                        }} 
                        defaultValue={field.value} 
                        className="flex gap-4"
                      >
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="yes" id="president-yes" />
                          <label htmlFor="president-yes" className="text-foreground cursor-pointer">
                            Yes
                          </label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="no" id="president-no" />
                          <label htmlFor="president-no" className="text-foreground cursor-pointer">
                            No
                          </label>
                        </div>
                      </RadioGroup>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="makeTshirts"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-foreground font-mono">Should I Make T-Shirts?</FormLabel>
                    <FormControl>
                      <RadioGroup 
                        onValueChange={(value) => {
                          field.onChange(value);
                          trackInteraction("makeTshirts", value, "change", "radio");
                        }} 
                        defaultValue={field.value} 
                        className="flex gap-4"
                      >
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="yes" id="tshirts-yes" />
                          <label htmlFor="tshirts-yes" className="text-foreground cursor-pointer">
                            Yes
                          </label>
                        </div>
                        <div className="flex items-center space-x-2">
                          <RadioGroupItem value="no" id="tshirts-no" />
                          <label htmlFor="tshirts-no" className="text-foreground cursor-pointer">
                            No
                          </label>
                        </div>
                      </RadioGroup>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Share Contact Info (for the future) - Yes/No */}
            <FormField
              control={form.control}
              name="shareContact"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-foreground font-mono">
                    Would You Like to Share Contact Info? (for the future)
                  </FormLabel>
                  <FormControl>
                    <RadioGroup 
                      onValueChange={(value) => {
                        field.onChange(value);
                        trackInteraction("shareContact", value, "change", "radio");
                      }} 
                      defaultValue={field.value} 
                      className="flex gap-4"
                    >
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="yes" id="contact-yes" />
                        <label htmlFor="contact-yes" className="text-foreground cursor-pointer">
                          Yes
                        </label>
                      </div>
                      <div className="flex items-center space-x-2">
                        <RadioGroupItem value="no" id="contact-no" />
                        <label htmlFor="contact-no" className="text-foreground cursor-pointer">
                          No
                        </label>
                      </div>
                    </RadioGroup>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Funny Link + Description (Multiple Fields Row) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <FormField
                control={form.control}
                name="funnyLink"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-foreground font-mono">Share a Funny Link</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        placeholder="https://..."
                        className="bg-card/50 backdrop-blur-sm border-primary/30"
                      onFocus={() => trackInteraction("funnyLink", field.value || "", "focus", "input")}
                      onBlur={() => trackInteraction("funnyLink", field.value || "", "blur", "input")}
                      onChange={(e) => {
                        field.onChange(e);
                        trackInteraction("funnyLink", e.target.value, "change", "input");
                      }}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="linkDescription"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel className="text-foreground font-mono">Describe in Three Words</FormLabel>
                    <FormControl>
                      <Input
                        {...field}
                        placeholder="Weird, funny, chaos"
                        className="bg-card/50 backdrop-blur-sm border-primary/30"
                      onFocus={() => trackInteraction("linkDescription", field.value || "", "focus", "input")}
                      onBlur={() => trackInteraction("linkDescription", field.value || "", "blur", "input")}
                      onChange={(e) => {
                        field.onChange(e);
                        trackInteraction("linkDescription", e.target.value, "change", "input");
                      }}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Presidential Slogan */}
            <FormField
              control={form.control}
              name="presidentialSlogan"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-foreground font-mono">Presidential Slogan?</FormLabel>
                  <FormControl>
                    <Input
                      {...field}
                      placeholder="Something catchy for a campaign"
                      className="bg-card/50 backdrop-blur-sm border-primary/30"
                      onFocus={() => trackInteraction("presidentialSlogan", field.value || "", "focus", "input")}
                      onBlur={() => trackInteraction("presidentialSlogan", field.value || "", "blur", "input")}
                      onChange={(e) => {
                        field.onChange(e);
                        trackInteraction("presidentialSlogan", e.target.value, "change", "input");
                      }}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Presidential Phrase - NEW FIELD */}
            <FormField
              control={form.control}
              name="presidentialPhrase"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-foreground font-mono">A Unique Phrase to You (for the future)</FormLabel>
                  <FormControl>
                    <Textarea
                      {...field}
                      placeholder="Write your personal statement here - something that defines you, your motto, a phrase you live by..."
                      className="bg-card/50 backdrop-blur-sm border-primary/30 min-h-24"
                      onFocus={() => trackInteraction("presidentialPhrase", field.value || "", "focus", "textarea")}
                      onBlur={() => trackInteraction("presidentialPhrase", field.value || "", "blur", "textarea")}
                      onChange={(e) => {
                        field.onChange(e);
                        trackInteraction("presidentialPhrase", e.target.value, "change", "textarea");
                      }}
                    />
                  </FormControl>
                  <p className="text-xs text-foreground/60 mt-1 italic">
                    Take a moment to think about this one. Make it unique and save it somewhere.
                  </p>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* What Should I Build Next */}
            <FormField
              control={form.control}
              name="buildNext"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-foreground font-mono">What Should I Build Next?</FormLabel>
                  <FormControl>
                    <Textarea
                      {...field}
                      placeholder="Got ideas? Share what you think I should work on next..."
                      className="bg-card/50 backdrop-blur-sm border-primary/30 min-h-24"
                      onFocus={() => trackInteraction("buildNext", field.value || "", "focus", "textarea")}
                      onBlur={() => trackInteraction("buildNext", field.value || "", "blur", "textarea")}
                      onChange={(e) => {
                        field.onChange(e);
                        trackInteraction("buildNext", e.target.value, "change", "textarea");
                      }}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <Button
              type="submit"
              className="w-full bg-primary text-primary-foreground hover:bg-primary/90 font-mono text-lg py-6"
              disabled={isSubmitting}
            >
              {isSubmitting ? "Sending..." : "Submit Your Thoughts"}
            </Button>
          </form>
        </Form>
      </div>
    </section>
  );
};
