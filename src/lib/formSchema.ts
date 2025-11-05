import { z } from 'zod';

const sanitizeString = (str: string) => {
  return str
    .replace(/[<>]/g, '')
    .replace(/javascript:/gi, '')
    .replace(/on\w+=/gi, '')
    .trim();
};

export const contactFormSchema = z.object({
  firstName: z
    .string()
    .trim()
    .min(1, { message: "First name is required" })
    .max(100, { message: "First name must be less than 100 characters" })
    .transform(sanitizeString),
  ambitions: z
    .string()
    .trim()
    .min(1, { message: "Tell us about your ambitions" })
    .max(200, { message: "Ambitions must be less than 200 characters" })
    .transform(sanitizeString),
  supportType: z
    .enum(["marketing", "business", "governance", "graphic design", "moral support", "other"])
    .default("other"),
  runForPresident: z
    .enum(["yes", "no"])
    .default("no"),
  shareContact: z
    .enum(["yes", "no"])
    .default("no"),
  funnyLink: z
    .string()
    .trim()
    .url({ message: "Please enter a valid URL" })
    .refine(
      (val) => !val || val.startsWith('http://') || val.startsWith('https://'),
      { message: "Please enter a valid http or https URL" }
    )
    .optional()
    .or(z.literal("")),
  linkDescription: z
    .string()
    .trim()
    .max(100, { message: "Description must be less than 100 characters" })
    .optional()
    .transform((val) => val ? sanitizeString(val) : ""),
  presidentialSlogan: z
    .string()
    .trim()
    .max(200, { message: "Slogan must be less than 200 characters" })
    .optional()
    .transform((val) => val ? sanitizeString(val) : ""),
  presidentialPhrase: z
    .string()
    .trim()
    .max(200, { message: "Phrase must be less than 200 characters" })
    .optional()
    .transform((val) => val ? sanitizeString(val) : ""),
  makeTshirts: z
    .enum(["yes", "no"])
    .default("no"),
  buildNext: z
    .string()
    .trim()
    .max(500, { message: "Must be less than 500 characters" })
    .optional()
    .transform((val) => val ? sanitizeString(val) : ""),
});

export type ContactFormData = z.infer<typeof contactFormSchema>;
