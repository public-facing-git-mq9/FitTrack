import { z } from "zod";

// Ultra-strict validation for data deletion requests
export const deletionRequestSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Email required")
    .max(255, "Email too long")
    .email("Invalid email")
    .refine(
      (email) => {
        // Block common injection patterns
        const injectionPatterns = [
          /<script/i,
          /javascript:/i,
          /on\w+=/i,
          /%3Cscript/i,
          /data:text\/html/i,
          /../, // Path traversal
          /\x00/, // Null bytes
        ];
        return !injectionPatterns.some((pattern) => pattern.test(email));
      },
      { message: "Invalid characters" }
    )
    .refine(
      (email) => {
        // Must have valid structure
        const parts = email.split("@");
        if (parts.length !== 2) return false;
        const [local, domain] = parts;
        return local.length > 0 && local.length <= 64 && domain.includes(".");
      },
      { message: "Invalid format" }
    ),

  reason: z
    .string()
    .trim()
    .min(1, "Reason required")
    .max(50, "Reason too long")
    .refine(
      (val) => {
        // Only allow specific reasons
        const validReasons = [
          "fraud_mistrigger",
          "data_privacy",
          "account_deletion",
          "other",
        ];
        return validReasons.includes(val);
      },
      { message: "Invalid reason" }
    ),

  additional_details: z
    .string()
    .trim()
    .max(500, "Details too long")
    .optional()
    .refine(
      (val) => {
        if (!val) return true;
        // Block injection attempts
        const dangerousPatterns = [
          /<script/i,
          /javascript:/i,
          /on\w+=/i,
          /%3Cscript/i,
          /data:text\/html/i,
          /../,
          /\x00/,
          /\$\{/,
          /eval\(/i,
          /exec\(/i,
        ];
        return !dangerousPatterns.some((pattern) => pattern.test(val));
      },
      { message: "Invalid input" }
    ),
});

export type DeletionRequestFormData = z.infer<typeof deletionRequestSchema>;
