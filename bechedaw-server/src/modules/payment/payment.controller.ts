import type { Request, RequestHandler, Response } from "express";
import mongoose, { Types } from "mongoose";
import Stripe from "stripe";
import type { AuthContext } from "../../middlewares/auth.js";
import { env } from "../../config/env.js";
import { AppError } from "../../utils/app-error.js";

const getStripe = (): Stripe => {
  if (!env.STRIPE_SECRET_KEY) {
    throw new AppError(
      503,
      "SERVICE_UNAVAILABLE",
      "Stripe is not configured.",
    );
  }
  return new Stripe(env.STRIPE_SECRET_KEY);
};

const markCheckoutPaid = async (
  session: Stripe.Checkout.Session,
  expectedBuyerId?: Types.ObjectId,
  eventId?: string,
): Promise<boolean> => {
  const orderIdValue = session.metadata?.orderId;
  const attemptId = session.metadata?.attemptId;
  if (!orderIdValue || !attemptId || !Types.ObjectId.isValid(orderIdValue)) {
    throw new AppError(
      400,
      "VALIDATION_ERROR",
      "Stripe payment metadata is invalid.",
    );
  }
  if (session.payment_status !== "paid") return false;

  const orderId = new Types.ObjectId(orderIdValue);
  const mongoSession = await mongoose.startSession();
  try {
    const updated = await mongoSession.withTransaction(async () => {
      const order = await mongoose.connection.collection("orders").findOne(
        {
          _id: orderId,
          ...(expectedBuyerId ? { buyerId: expectedBuyerId } : {}),
        },
        { session: mongoSession },
      );
      if (!order) return false;

      const expectedAmount = order.amount * 100;
      if (
        !Number.isSafeInteger(expectedAmount) ||
        session.currency !== "bdt" ||
        session.amount_total !== expectedAmount
      ) {
        return false;
      }

      const payment = await mongoose.connection
        .collection("payments")
        .findOne({ orderId }, { session: mongoSession });
      const attempts = Array.isArray(payment?.paymentAttempts)
        ? payment.paymentAttempts
        : [];
      const attempt = attempts.find(
        (item: { attemptId?: string; status?: string; paidAt?: Date }) =>
          item.attemptId === attemptId,
      );
      if (attempt?.status === "refunded") return false;

      const now = new Date();
      const transactionId =
        typeof session.payment_intent === "string"
          ? session.payment_intent
          : session.id;
      const gatewayResponse = {
        ...(eventId ? { eventId } : {}),
        sessionId: session.id,
      };
      if (payment && attempt) {
        const paymentUpdate = await mongoose.connection
          .collection("payments")
          .updateOne(
            { _id: payment._id, "paymentAttempts.attemptId": attemptId },
            {
              $set: {
                status: "paid",
                "paymentAttempts.$.status": "paid",
                "paymentAttempts.$.transactionId": transactionId,
                "paymentAttempts.$.paidAt": attempt.paidAt ?? now,
                "paymentAttempts.$.updatedAt": now,
                "paymentAttempts.$.gatewayResponse": gatewayResponse,
                updatedAt: now,
              },
            },
            { session: mongoSession },
          );
        if (paymentUpdate.matchedCount !== 1) return false;
      } else {
        const paidAttempt = {
          attemptId,
          status: "paid",
          transactionId,
          amount: order.amount,
          currency: "BDT",
          method: "card",
          createdAt: now,
          updatedAt: now,
          paidAt: now,
          gatewayResponse,
        };
        if (!payment) {
          await mongoose.connection.collection("payments").insertOne(
            {
              orderId,
              amount: order.amount,
              currency: "BDT",
              status: "paid",
              paymentAttempts: [paidAttempt],
              createdAt: now,
              updatedAt: now,
            },
            { session: mongoSession },
          );
        } else {
          await mongoose.connection.collection("payments").updateOne(
            { _id: payment._id },
            {
              $set: {
                amount: order.amount,
                currency: "BDT",
                status: "paid",
                updatedAt: now,
              },
              $push: { paymentAttempts: paidAttempt } as never,
            },
            { session: mongoSession },
          );
        }
      }

      await mongoose.connection.collection("orders").updateOne(
        { _id: orderId, paymentStatus: { $ne: "paid" } },
        {
          $set: {
            status: "confirmed",
            paymentStatus: "paid",
            updatedAt: now,
          },
          $push: {
            statusHistory: {
              status: "confirmed",
              changedAt: now,
              changedBy: null,
            },
          } as never,
        },
        { session: mongoSession },
      );
      return true;
    });
    return updated ?? false;
  } finally {
    await mongoSession.endSession();
  }
};

export const initiatePayment = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const auth = res.locals.auth as AuthContext;
  const orderId = new Types.ObjectId(req.body.orderId);
  const order = await mongoose.connection.collection("orders").findOne({
    _id: orderId,
    buyerId: new Types.ObjectId(auth.userId),
  });

  if (!order) {
    throw new AppError(404, "NOT_FOUND", "Order was not found.");
  }
  if (order.status === "cancelled" || order.status === "refunded") {
    throw new AppError(
      409,
      "VALIDATION_ERROR",
      "Payment cannot start for this order.",
    );
  }
  if (order.paymentStatus === "paid") {
    throw new AppError(
      409,
      "VALIDATION_ERROR",
      "This order is already paid.",
    );
  }

  const buyer = await mongoose.connection.collection("users").findOne(
    { _id: new Types.ObjectId(auth.userId) },
    { projection: { email: 1 } },
  );
  if (typeof buyer?.email !== "string" || !buyer.email) {
    throw new AppError(
      409,
      "VALIDATION_ERROR",
      "Add a valid email address to your account before paying.",
    );
  }

  const stripe = getStripe();
  const attemptId = new Types.ObjectId().toHexString();
  const now = new Date();
  const stripeAmount = order.amount * 100;
  if (!Number.isSafeInteger(stripeAmount) || stripeAmount < 1) {
    throw new AppError(
      400,
      "VALIDATION_ERROR",
      "This order amount cannot be processed.",
    );
  }

  const paymentCollection = mongoose.connection.collection("payments");
  const existingPayment = await paymentCollection.findOne({ orderId });
  const pendingAttempt = Array.isArray(existingPayment?.paymentAttempts)
    ? existingPayment.paymentAttempts.find(
        (attempt: {
          attemptId?: string;
          status?: string;
          transactionId?: string;
        }) => attempt.status === "pending",
      )
    : undefined;

  if (pendingAttempt) {
    if (
      typeof pendingAttempt.transactionId !== "string" ||
      !pendingAttempt.transactionId.startsWith("cs_")
    ) {
      throw new AppError(
        409,
        "VALIDATION_ERROR",
        "A payment attempt is still being prepared. Please try again shortly.",
      );
    }

    const existingSession = await stripe.checkout.sessions.retrieve(
      pendingAttempt.transactionId,
    );
    if (
      existingSession.metadata?.orderId !== orderId.toHexString() ||
      existingSession.metadata?.attemptId !== pendingAttempt.attemptId ||
      existingSession.currency !== "bdt" ||
      existingSession.amount_total !== stripeAmount
    ) {
      throw new AppError(
        409,
        "VALIDATION_ERROR",
        "The existing Stripe session does not match this order.",
      );
    }

    if (existingSession.payment_status === "paid") {
      const updated = await markCheckoutPaid(
        existingSession,
        new Types.ObjectId(auth.userId),
      );
      if (updated) {
        res.status(200).json({
          success: true,
          data: { paymentStatus: "paid" },
        });
        return;
      }
    }
    if (existingSession.status === "open" && existingSession.url) {
      res.status(200).json({
        success: true,
        data: { checkoutUrl: existingSession.url },
      });
      return;
    }
    if (existingSession.status !== "expired") {
      throw new AppError(
        409,
        "VALIDATION_ERROR",
        "This payment is still processing. Refresh My orders in a moment.",
      );
    }

    const failedAt = new Date();
    await paymentCollection.updateOne(
      { orderId, "paymentAttempts.attemptId": pendingAttempt.attemptId },
      {
        $set: {
          status: "failed",
          "paymentAttempts.$.status": "failed",
          "paymentAttempts.$.failureCode": "checkout_session_expired",
          "paymentAttempts.$.failureReason":
            "Stripe Checkout session expired before payment.",
          "paymentAttempts.$.failedAt": failedAt,
          "paymentAttempts.$.updatedAt": failedAt,
          updatedAt: failedAt,
        },
      },
    );
  }

  const reservation = await paymentCollection.updateOne(
    {
      orderId,
      "paymentAttempts.status": { $nin: ["pending", "paid", "refunded"] },
    },
    {
      $set: {
        status: "pending",
        currency: "BDT",
        amount: order.amount,
        updatedAt: now,
      },
      $push: {
        paymentAttempts: {
          attemptId,
          status: "pending",
          amount: order.amount,
          currency: "BDT",
          method: "card",
          createdAt: now,
          updatedAt: now,
        },
      } as never,
    },
  );
  if (reservation.matchedCount !== 1) {
    throw new AppError(
      409,
      "VALIDATION_ERROR",
      "A payment attempt is already in progress. Refresh My orders before trying again.",
    );
  }

  let session: Stripe.Response<Stripe.Checkout.Session>;
  try {
    session = await stripe.checkout.sessions.create({
      mode: "payment",
      customer_email: buyer.email,
      success_url: `${env.CLIENT_URL}/payment/return?status=success&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${env.CLIENT_URL}/payment/return?status=cancelled`,
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "bdt",
            unit_amount: stripeAmount,
            product_data: {
              name: order.listingTitle ?? "Bechedaw marketplace purchase",
            },
          },
        },
      ],
      metadata: {
        orderId: orderId.toHexString(),
        attemptId,
      },
    });
  } catch (error) {
    const failedAt = new Date();
    const isAmountTooSmall =
      error instanceof Stripe.errors.StripeInvalidRequestError &&
      error.code === "amount_too_small";

    if (isAmountTooSmall) {
      await mongoose.connection.collection("payments").updateOne(
        { orderId },
        {
          $set: {
            status: "failed",
            "paymentAttempts.$[attempt].status": "failed",
            "paymentAttempts.$[attempt].failureCode": "amount_too_small",
            "paymentAttempts.$[attempt].failureReason":
              "Amount is below Stripe's minimum charge.",
            "paymentAttempts.$[attempt].failedAt": failedAt,
            "paymentAttempts.$[attempt].updatedAt": failedAt,
            updatedAt: failedAt,
          },
        },
        { arrayFilters: [{ "attempt.status": "pending" }] },
      );
      throw new AppError(
        400,
        "VALIDATION_ERROR",
        "This order is below Stripe's minimum charge amount. Please choose a higher-priced item or another payment method.",
      );
    }

    await mongoose.connection.collection("payments").updateOne(
      { orderId, "paymentAttempts.attemptId": attemptId },
      {
        $set: {
          status: "failed",
          "paymentAttempts.$.status": "failed",
          "paymentAttempts.$.failureCode": "stripe_checkout_failed",
          "paymentAttempts.$.failureReason":
            "Stripe Checkout session creation failed.",
          "paymentAttempts.$.failedAt": failedAt,
          "paymentAttempts.$.updatedAt": failedAt,
          updatedAt: failedAt,
        },
      },
    );
    throw error;
  }

  await mongoose.connection.collection("payments").updateOne(
    { orderId, "paymentAttempts.attemptId": attemptId },
    {
      $set: {
        "paymentAttempts.$.transactionId": session.id,
        "paymentAttempts.$.updatedAt": new Date(),
        updatedAt: new Date(),
      },
    },
  );

  res.status(200).json({
    success: true,
    data: { checkoutUrl: session.url },
  });
};

export const completePayment = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const auth = res.locals.auth as AuthContext;
  const sessionId = req.query.session_id;
  if (
    typeof sessionId !== "string" ||
    !sessionId.startsWith("cs_") ||
    sessionId.length > 255
  ) {
    throw new AppError(
      400,
      "VALIDATION_ERROR",
      "A valid Stripe Checkout session is required.",
    );
  }

  const session = await getStripe().checkout.sessions.retrieve(sessionId);
  const orderIdValue = session.metadata?.orderId;
  if (
    session.mode !== "payment" ||
    session.payment_status !== "paid" ||
    !orderIdValue ||
    !Types.ObjectId.isValid(orderIdValue)
  ) {
    throw new AppError(
      409,
      "VALIDATION_ERROR",
      "Stripe has not confirmed this payment yet.",
    );
  }

  const orderId = new Types.ObjectId(orderIdValue);
  const buyerId = new Types.ObjectId(auth.userId);
  const order = await mongoose.connection.collection("orders").findOne({
    _id: orderId,
    buyerId,
  });
  if (!order) {
    throw new AppError(404, "NOT_FOUND", "Order was not found.");
  }

  const expectedAmount = order.amount * 100;
  if (
    !Number.isSafeInteger(expectedAmount) ||
    session.currency !== "bdt" ||
    session.amount_total !== expectedAmount
  ) {
    throw new AppError(
      409,
      "VALIDATION_ERROR",
      "The Stripe payment does not match this order.",
    );
  }

  const updated = await markCheckoutPaid(session, buyerId);
  if (!updated) {
    throw new AppError(
      409,
      "VALIDATION_ERROR",
      "The payment could not be matched to this order.",
    );
  }

  res.status(200).json({
    success: true,
    data: { orderId: orderId.toHexString(), paymentStatus: "paid" },
  });
};

export const reconcilePendingPayments = async (
  _req: Request,
  res: Response,
): Promise<void> => {
  const auth = res.locals.auth as AuthContext;
  const buyerId = new Types.ObjectId(auth.userId);
  const orders = await mongoose.connection
    .collection("orders")
    .find({
      buyerId,
      paymentStatus: { $ne: "paid" },
      status: { $nin: ["cancelled", "refunded"] },
    })
    .sort({ createdAt: -1 })
    .limit(20)
    .toArray();
  if (!orders.length) {
    res.status(200).json({ success: true, data: { paidOrderIds: [] } });
    return;
  }

  const orderIds = orders.map((order) => order._id);
  const ordersById = new Map(
    orders.map((order) => [order._id.toString(), order]),
  );
  const payments = await mongoose.connection
    .collection("payments")
    .find({
      orderId: { $in: orderIds },
      "paymentAttempts.status": "pending",
    })
    .toArray();
  const checkoutSessions = payments.flatMap((payment) => {
    const order = ordersById.get(payment.orderId.toString());
    if (!order || !Array.isArray(payment.paymentAttempts)) return [];
    return payment.paymentAttempts
      .filter(
        (attempt: { status?: string; transactionId?: string }) =>
          attempt.status === "pending" &&
          typeof attempt.transactionId === "string" &&
          attempt.transactionId.startsWith("cs_"),
      )
      .map(
        (attempt: { transactionId: string }) => ({
          order,
          sessionId: attempt.transactionId,
        }),
      );
  });
  if (!checkoutSessions.length) {
    res.status(200).json({ success: true, data: { paidOrderIds: [] } });
    return;
  }

  const stripe = getStripe();
  const paidOrderIds = new Set<string>();
  for (const checkout of checkoutSessions) {
    const session = await stripe.checkout.sessions.retrieve(checkout.sessionId);
    const expectedAmount = checkout.order.amount * 100;
    if (
      session.mode !== "payment" ||
      session.payment_status !== "paid" ||
      session.currency !== "bdt" ||
      !Number.isSafeInteger(expectedAmount) ||
      session.amount_total !== expectedAmount ||
      session.metadata?.orderId !== checkout.order._id.toString()
    ) {
      continue;
    }

    if (await markCheckoutPaid(session, buyerId)) {
      paidOrderIds.add(checkout.order._id.toString());
    }
  }

  res.status(200).json({
    success: true,
    data: { paidOrderIds: Array.from(paidOrderIds) },
  });
};

export const stripeWebhook: RequestHandler = async (req, res, next) => {
  if (!env.STRIPE_WEBHOOK_SECRET) {
    next(
      new AppError(
        503,
        "SERVICE_UNAVAILABLE",
        "Stripe webhook is not configured.",
      ),
    );
    return;
  }

  const stripe = getStripe();
  const signature = req.header("stripe-signature");
  if (!signature) {
    next(new AppError(400, "VALIDATION_ERROR", "Missing Stripe signature."));
    return;
  }

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      signature,
      env.STRIPE_WEBHOOK_SECRET,
    );
  } catch {
    next(new AppError(400, "VALIDATION_ERROR", "Invalid Stripe webhook."));
    return;
  }

  if (
    event.type !== "checkout.session.completed" &&
    event.type !== "checkout.session.async_payment_succeeded"
  ) {
    res.status(200).json({ received: true });
    return;
  }

  const session = event.data.object as Stripe.Checkout.Session;
  if (session.payment_status !== "paid") {
    res.status(200).json({ received: true });
    return;
  }

  try {
    await markCheckoutPaid(session, undefined, event.id);
  } catch (error) {
    next(error);
    return;
  }

  res.status(200).json({ received: true });
};
