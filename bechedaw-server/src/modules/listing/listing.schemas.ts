import { z } from "zod";

export const createListingSchema = z
  .object({
    title: z.string().trim().min(3).max(120),
    description: z.string().trim().min(1).max(5000),
    images: z
      .array(z.string().trim().url().startsWith("https://"))
      .min(1)
      .max(8),
    price: z.number().int().safe().positive(),
    categoryId: z.string().regex(/^[a-f\d]{24}$/i),
    condition: z.enum(["new", "like-new", "used", "refurbished"]),
    location: z.string().trim().min(1).max(100),
  })
  .strict();

export const updateListingSchema = createListingSchema
  .partial()
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one listing field is required.",
  });

export const listingQuerySchema = z
  .object({
    search: z.string().trim().max(120).optional(),
    categoryId: z
      .string()
      .regex(/^[a-f\d]{24}$/i)
      .optional(),
    minPrice: z.coerce.number().int().safe().nonnegative().optional(),
    maxPrice: z.coerce.number().int().safe().nonnegative().optional(),
    condition: z
      .enum(["new", "like-new", "used", "refurbished"])
      .optional(),
    location: z.string().trim().max(100).optional(),
    sort: z
      .enum(["priceAsc", "priceDesc", "newest", "popularity"])
      .optional(),
    page: z.coerce.number().int().positive().optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
  })
  .strict();

export const moderateListingSchema = z
  .object({
    status: z.enum(["approved", "rejected"]),
  })
  .strict();
