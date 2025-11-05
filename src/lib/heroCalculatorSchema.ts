import { z } from "zod";

export const heroCalculatorSchema = z.object({
  weight: z
    .string()
    .refine((val) => !isNaN(parseFloat(val)), "Weight must be a valid number")
    .refine(
      (val) => {
        const num = parseFloat(val);
        return num >= 0 && num <= 9999.5;
      },
      "Weight must be between 0 and 9999.5"
    )
    .refine(
      (val) => {
        const num = parseFloat(val);
        return num % 0.5 === 0;
      },
      "Weight must be in increments of 0.5"
    ),
  reps: z
    .string()
    .refine((val) => !isNaN(parseInt(val)), "Reps must be a valid number")
    .refine(
      (val) => {
        const num = parseInt(val);
        return num >= 1 && num <= 20;
      },
      "Reps must be between 1 and 20"
    ),
});

export type HeroCalculatorFormData = z.infer<typeof heroCalculatorSchema>;
