import { z } from "zod";

export const createSellerApplicationSchema = z
  .object({
    businessName: z.string().trim().min(1).max(120),
    businessDescription: z.string().trim().min(1).max(2000),
    nidOrDocument: z
      .string()
      .trim()
      .min(1)
      .max(2048)
      .refine(
        (value) =>
          !/^https?:\/\//i.test(value) &&
          !/^data:/i.test(value),
        "NID/document must be a private storage reference, not a public URL or data URI.",
      ),
  })
  .strict();

export const decideSellerApplicationSchema = z
  .object({
    status: z.enum(["approved", "rejected"]),
    reviewNote: z.string().trim().max(500).optional(),
  })
  .strict();
