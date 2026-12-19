import { z } from "zod";

export const initiatePaymentSchema = z
  .object({
    orderId: z.string().regex(/^[a-f\d]{24}$/i),
  })
  .strict();
