import { z } from "zod";

export const updateUserProfileSchema = z
  .object({
    name: z.string().trim().min(1).max(100).optional(),
    profileImage: z
      .string()
      .trim()
      .url()
      .max(2048)
      .optional(),
    phone: z
      .string()
      .trim()
      .max(20)
      .regex(/^[0-9+\s-]*$/)
      .optional(),
    address: z.string().trim().max(300).optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one profile field is required.",
  });
