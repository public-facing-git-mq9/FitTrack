import { z } from "zod";

export const heroCalculatorSchema = z.object({
  exerciseName: z
    .string()
    .trim()
    .min(1, "Exercise name is required")
    .max(100, "Exercise name must be less than 100 characters")
    .regex(/^[a-zA-Z0-9\s-]+$/, "Exercise name can only contain letters, numbers, spaces, and hyphens"),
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
