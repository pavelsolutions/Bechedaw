import { z } from "zod";

export const createOrderSchema = z
  .object({
    listingId: z.string().regex(/^[a-f\d]{24}$/i),
    recipientName: z.string().trim().min(2).max(100),
    recipientPhone: z
      .string()
      .trim()
      .min(6)
      .max(20)
      .regex(/^[0-9+\s-]+$/, "Enter a valid phone number."),
    shippingAddress: z.string().trim().min(1).max(500),
  })
  .strict();

export const orderStatusSchema = z
  .object({
    status: z.enum(["cancelled", "shipped", "delivered", "refunded"]),
  })
  .strict();
