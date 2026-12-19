import type { Request, Response } from "express";
import mongoose, { Types } from "mongoose";
import type { AuthContext } from "../../middlewares/auth.js";
import { AppError } from "../../utils/app-error.js";

export const createOrder = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const auth = res.locals.auth as AuthContext;
  const listingId = new Types.ObjectId(req.body.listingId);
  const buyerId = new Types.ObjectId(auth.userId);
  const session = await mongoose.startSession();

  try {
    let createdOrderId: Types.ObjectId | undefined;

    await session.withTransaction(async () => {
      const listings = mongoose.connection.collection("listings");
      const listing = await listings.findOne(
        { _id: listingId, status: "approved" },
        { session },
      );

      if (!listing) {
        throw new AppError(
          409,
          "VALIDATION_ERROR",
          "This listing is no longer available.",
        );
      }
      if (listing.sellerId.toString() === buyerId.toString()) {
        throw new AppError(
          403,
          "FORBIDDEN",
          "You cannot buy your own listing.",
        );
      }

      const claim = await listings.updateOne(
        { _id: listingId, status: "approved" },
        {
          $set: {
            status: "sold",
            updatedAt: new Date(),
          },
        },
        { session },
      );
      if (claim.modifiedCount !== 1) {
        throw new AppError(
          409,
          "VALIDATION_ERROR",
          "This listing was claimed by another buyer.",
        );
      }

      const now = new Date();
      const order = {
        buyerId,
        sellerId: listing.sellerId,
        listingId,
        amount: listing.price,
        status: "pending",
        paymentStatus: "unpaid",
        shippingAddress: req.body.shippingAddress,
        recipientName: req.body.recipientName,
        recipientPhone: req.body.recipientPhone,
        listingTitle: listing.title,
        listingImage: listing.images?.[0] ?? null,
        statusHistory: [
          { status: "pending", changedAt: now, changedBy: buyerId },
        ],
        createdAt: now,
        updatedAt: now,
      };

      const result = await mongoose.connection
        .collection("orders")
        .insertOne(order, { session });
      createdOrderId = result.insertedId;

      await mongoose.connection.collection("payments").insertOne(
        {
          orderId: result.insertedId,
          amount: listing.price,
          status: "pending",
          paymentAttempts: [],
          createdAt: now,
          updatedAt: now,
        },
        { session },
      );
    });

    res.status(201).json({
      success: true,
      data: { _id: createdOrderId },
    });
  } finally {
    await session.endSession();
  }
};

export const listMyOrders = async (
  _req: Request,
  res: Response,
): Promise<void> => {
  const auth = res.locals.auth as AuthContext;
  const orders = await mongoose.connection
    .collection("orders")
    .find({ buyerId: new Types.ObjectId(auth.userId) })
    .sort({ createdAt: -1 })
    .toArray();

  res.status(200).json({ success: true, data: orders });
};

export const listMySales = async (
  _req: Request,
  res: Response,
): Promise<void> => {
  const auth = res.locals.auth as AuthContext;
  const orders = await mongoose.connection
    .collection("orders")
    .find({ sellerId: new Types.ObjectId(auth.userId) })
    .sort({ createdAt: -1 })
    .toArray();

  res.status(200).json({ success: true, data: orders });
};

export const getOwnedOrder = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const auth = res.locals.auth as AuthContext;
  const id = typeof req.params.id === "string" ? req.params.id : "";
  if (!Types.ObjectId.isValid(id)) {
    throw new AppError(404, "NOT_FOUND", "Order was not found.");
  }

  const ownershipFilter =
    auth.role === "admin"
      ? {}
      : {
          $or: [
            { buyerId: new Types.ObjectId(auth.userId) },
            { sellerId: new Types.ObjectId(auth.userId) },
          ],
        };
  const order = await mongoose.connection.collection("orders").findOne({
    _id: new Types.ObjectId(id),
    ...ownershipFilter,
  });

  if (!order) {
    throw new AppError(404, "NOT_FOUND", "Order was not found.");
  }

  res.status(200).json({ success: true, data: order });
};

export const updateOrderStatus = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const auth = res.locals.auth as AuthContext;
  const id = typeof req.params.id === "string" ? req.params.id : "";
  if (!Types.ObjectId.isValid(id)) {
    throw new AppError(404, "NOT_FOUND", "Order was not found.");
  }

  const orderId = new Types.ObjectId(id);
  const order = await mongoose.connection.collection("orders").findOne({
    _id: orderId,
  });
  if (!order) {
    throw new AppError(404, "NOT_FOUND", "Order was not found.");
  }

  const requestedStatus = req.body.status as
    | "cancelled"
    | "shipped"
    | "delivered"
    | "refunded";
  let allowed = false;

  if (
    requestedStatus === "cancelled" &&
    order.buyerId.toString() === auth.userId &&
    order.status === "pending"
  ) {
    allowed = true;
  }
  if (
    requestedStatus === "shipped" &&
    order.sellerId.toString() === auth.userId &&
    order.status === "confirmed"
  ) {
    allowed = true;
  }
  if (
    requestedStatus === "delivered" &&
    order.buyerId.toString() === auth.userId &&
    order.status === "shipped"
  ) {
    allowed = true;
  }
  if (
    requestedStatus === "refunded" &&
    auth.role === "admin" &&
    order.paymentStatus === "paid"
  ) {
    allowed = true;
  }

  if (!allowed) {
    throw new AppError(
      409,
      "VALIDATION_ERROR",
      "This order status transition is not allowed.",
    );
  }

  const now = new Date();
  await mongoose.connection.collection("orders").updateOne(
    { _id: orderId },
    {
      $set: {
        status: requestedStatus,
        ...(requestedStatus === "cancelled"
          ? { paymentStatus: "unpaid" }
          : {}),
        ...(requestedStatus === "refunded"
          ? { paymentStatus: "refunded" }
          : {}),
        updatedAt: now,
      },
      $push: {
        statusHistory: {
          status: requestedStatus,
          changedAt: now,
          changedBy: new Types.ObjectId(auth.userId),
        },
      },
    } as never,
  );

  if (requestedStatus === "cancelled") {
    await mongoose.connection.collection("listings").updateOne(
      { _id: order.listingId, status: "sold" },
      { $set: { status: "approved", updatedAt: now } },
    );
  }

  res.status(200).json({
    success: true,
    data: { status: requestedStatus },
  });
};
