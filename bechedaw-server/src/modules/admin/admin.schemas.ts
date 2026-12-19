import { z } from "zod";

export const updateUserAdminSchema = z
  .object({
    isBanned: z.boolean().optional(),
    role: z.enum(["user", "seller", "admin"]).optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: "At least one admin field is required.",
  });

export const removeReviewSchema = z
  .object({
    removedReason: z.string().trim().max(500).optional(),
  })
  .strict();
