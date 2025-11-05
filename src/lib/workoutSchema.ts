import { z } from "zod";

export const workoutTypes = ["Chest", "Legs", "Arms", "Shoulders", "Back", "Push", "Pull"] as const;
export type WorkoutType = typeof workoutTypes[number];

export const workoutTypeSchema = z.object({
  workoutType: z.enum(workoutTypes),
});

export const workoutLogSchema = z.object({
  exerciseName: z.string()
    .trim()
    .min(1, "Exercise name is required")
    .max(100, "Exercise name must be less than 100 characters")
    .regex(/^[a-zA-Z0-9\s]+$/, "Exercise name can only contain letters, numbers, and spaces"),
  sets: z.enum(["1", "2", "3", "4"]),
  reps: z.enum(["1", "4", "6", "8", "12", "15", "20"]),
  rpe: z.enum(["40%", "50%", "60%", "70%", "80%", "90%", "100%"]),
  weight: z.string()
    .refine((val) => {
      const num = parseFloat(val);
      return !isNaN(num) && num >= 0 && num <= 9999.5;
    }, "Weight must be a valid number between 0 and 9999.5")
    .refine((val) => {
      const num = parseFloat(val);
      return (num * 2) % 1 === 0;
    }, "Weight must be in increments of 0.5"),
});

export type WorkoutLogFormData = z.infer<typeof workoutLogSchema>;

export const exerciseSchema = z.object({
  name: z.string()
    .trim()
    .min(1, "Exercise name is required")
    .max(100, "Exercise name must be less than 100 characters")
    .regex(/^[a-zA-Z0-9\s]+$/, "Exercise name can only contain letters, numbers, and spaces"),
  category: z.enum(workoutTypes),
});

export type ExerciseFormData = z.infer<typeof exerciseSchema>;
