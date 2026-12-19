import { z } from "zod";

export const createCategorySchema = z
  .object({
    name: z.string().trim().min(2).max(60),
    description: z.string().trim().max(500).optional(),
    image: z
      .union([z.string().trim().url().max(2048), z.literal("")])
      .optional(),
    isActive: z.boolean().optional(),
    slug: z
      .string()
      .trim()
      .toLowerCase()
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
      .max(60)
      .optional(),
  })
  .strict();

export const updateCategorySchema = createCategorySchema
  .partial()
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one category field is required.",
  });
