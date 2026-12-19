import { z } from "zod";

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "production", "test"], {
      error: "NODE_ENV must be one of: development, production, test.",
    })
    .default("development"),
  PORT: z.coerce
    .number({
      error: "PORT must be a valid integer between 1 and 65535.",
    })
    .int("PORT must be a valid integer between 1 and 65535.")
    .min(1, "PORT must be a valid integer between 1 and 65535.")
    .max(65535, "PORT must be a valid integer between 1 and 65535.")
    .default(5000),
  MONGODB_URI: z
    .string({
      error: "MONGODB_URI is required.",
    })
    .trim()
    .min(1, "MONGODB_URI is required."),
  CLIENT_URL: z
    .string({
      error: "CLIENT_URL is required.",
    })
    .trim()
    .min(1, "CLIENT_URL is required.")
    .refine((value) => {
      try {
        const url = new URL(value);
        return (
          (url.protocol === "http:" || url.protocol === "https:") &&
          url.hostname.length > 0
        );
      } catch {
        return false;
      }
    }, "CLIENT_URL must be a valid http(s) URL.")
    .transform((value) => new URL(value).origin),
  JWKS_URL: z
    .string({
      error: "JWKS_URL must be a valid http(s) URL.",
    })
    .trim()
    .url("JWKS_URL must be a valid http(s) URL.")
    .default(`${process.env.CLIENT_URL}/api/auth/jwks`),
  JWT_ISSUER: z
    .string()
    .trim()
    .min(1)
    .optional(),
  JWT_AUDIENCE: z
    .string()
    .trim()
    .min(1)
    .optional(),
  GEMINI_API_KEY: z.string().trim().min(1).optional(),
  GEMINI_MODEL: z.string().trim().min(1).default("gemini-3.5-flash-lite"),
  STRIPE_SECRET_KEY: z.string().trim().min(1).optional(),
  STRIPE_WEBHOOK_SECRET: z.string().trim().min(1).optional(),
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
  const details = parsedEnv.error.issues
    .map((issue) => {
      const fieldName = issue.path.join(".") || "environment";
      return `- ${fieldName}: ${issue.message}`;
    })
    .join("\n");

  console.error(`Invalid environment configuration:\n${details}`);
  process.exit(1);
}

export type Env = z.infer<typeof envSchema>;

export const env: Env = parsedEnv.data;
