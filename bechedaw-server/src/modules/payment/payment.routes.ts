import { Router, raw } from "express";
import { authenticate } from "../../middlewares/auth.js";
import { validate } from "../../middlewares/validate.js";
import { asyncHandler } from "../../utils/async-handler.js";
import {
  completePayment,
  initiatePayment,
  reconcilePendingPayments,
  stripeWebhook,
} from "./payment.controller.js";
import { initiatePaymentSchema } from "./payment.schemas.js";

export const paymentRouter = Router();
export const stripeWebhookRouter = Router();

paymentRouter.get(
  "/checkout/complete",
  authenticate,
  asyncHandler(completePayment),
);

paymentRouter.post(
  "/reconcile",
  authenticate,
  asyncHandler(reconcilePendingPayments),
);

paymentRouter.post(
  "/checkout",
  authenticate,
  validate(initiatePaymentSchema),
  asyncHandler(initiatePayment),
);

stripeWebhookRouter.post(
  "/",
  raw({ type: "application/json" }),
  stripeWebhook,
);

// Payment Integration