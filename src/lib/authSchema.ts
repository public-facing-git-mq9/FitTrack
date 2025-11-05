import { z } from 'zod';

// Advanced security validation
const sanitizeInput = (str: string) => {
  return str
    .replace(/[<>]/g, '')
    .replace(/javascript:/gi, '')
    .replace(/on\w+=/gi, '')
    .replace(/data:text\/html/gi, '')
    .replace(/vbscript:/gi, '')
    .replace(/file:/gi, '')
    .trim();
};

// Email validation with additional security checks
const emailSchema = z
  .string()
  .trim()
  .min(1, { message: "Email is required" })
  .max(255, { message: "Email must be less than 255 characters" })
  .email({ message: "Invalid email format" })
  .refine(
    (email) => {
      // Prevent SQL injection patterns
      const sqlPatterns = /(\bor\b|\band\b|union|select|insert|update|delete|drop|create|alter|exec|script)/gi;
      return !sqlPatterns.test(email);
    },
    { message: "Invalid email format" }
  )
  .refine(
    (email) => {
      // Check for suspicious characters
      const suspiciousChars = /[<>{}()[\]\\|;`]/;
      return !suspiciousChars.test(email);
    },
    { message: "Email contains invalid characters" }
  )
  .refine(
    (email) => {
      // Validate domain
      const parts = email.split('@');
      if (parts.length !== 2) return false;
      const domain = parts[1];
      return domain.includes('.') && domain.length >= 3;
    },
    { message: "Invalid email domain" }
  )
  .transform(sanitizeInput);

// Password validation with strength requirements
const passwordSchema = z
  .string()
  .min(8, { message: "Password must be at least 8 characters" })
  .max(128, { message: "Password must be less than 128 characters" })
  .refine(
    (password) => /[A-Z]/.test(password),
    { message: "Password must contain at least one uppercase letter" }
  )
  .refine(
    (password) => /[a-z]/.test(password),
    { message: "Password must contain at least one lowercase letter" }
  )
  .refine(
    (password) => /[0-9]/.test(password),
    { message: "Password must contain at least one number" }
  )
  .refine(
    (password) => /[^A-Za-z0-9]/.test(password),
    { message: "Password must contain at least one special character" }
  )
  .refine(
    (password) => {
      // Prevent common injection patterns
      const dangerousPatterns = /(<script|javascript:|data:text\/html|on\w+=)/gi;
      return !dangerousPatterns.test(password);
    },
    { message: "Password contains invalid patterns" }
  );

export const authSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
});

export type AuthFormData = z.infer<typeof authSchema>;
