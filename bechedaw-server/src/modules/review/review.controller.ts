import type { Request, Response } from "express";
import mongoose, { Types } from "mongoose";
import type { AuthContext } from "../../middlewares/auth.js";
import { AppError } from "../../utils/app-error.js";

export const createReview = async (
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
    throw new AppError(404, "NOT_FOUND", "Delivered order was not found.");
  }
  if (order.status !== "delivered") {
    throw new AppError(
      409,
      "VALIDATION_ERROR",
      "Only delivered orders can be reviewed.",
    );
  }

  const existing = await mongoose.connection
    .collection("reviews")
    .findOne({ orderId });
  if (existing) {
    throw new AppError(
      409,
      "VALIDATION_ERROR",
      "A review already exists for this order.",
    );
  }

  const now = new Date();
  const result = await mongoose.connection.collection("reviews").insertOne({
    orderId,
    reviewerId: new Types.ObjectId(auth.userId),
    sellerId: order.sellerId,
    listingId: order.listingId,
    rating: req.body.rating,
    comment: req.body.comment,
    isRemoved: false,
    createdAt: now,
  });

  res.status(201).json({
    success: true,
    data: { _id: result.insertedId, ...req.body },
  });
};

export const listListingReviews = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const id = typeof req.params.id === "string" ? req.params.id : "";
  if (!Types.ObjectId.isValid(id)) {
    res.status(200).json({ success: true, data: [] });
    return;
  }

  const reviews = await mongoose.connection
    .collection("reviews")
    .find({
      listingId: new Types.ObjectId(id),
      isRemoved: { $ne: true },
    })
    .sort({ createdAt: -1 })
    .limit(50)
    .toArray();

  const reviewerIds = Array.from(
    new Set(
      reviews
        .map((review) => String(review.reviewerId || ""))
        .filter((value) => Types.ObjectId.isValid(value)),
    ),
  ).map((value) => new Types.ObjectId(value));
  const users = reviewerIds.length
    ? await mongoose.connection
        .collection("users")
        .find(
          { _id: { $in: reviewerIds } },
          { projection: { name: 1 } },
        )
        .toArray()
    : [];
  const reviewerNames = new Map(
    users.map((user) => [user._id.toString(), String(user.name || "")]),
  );

  res.status(200).json({
    success: true,
    data: reviews.map((review) => ({
      _id: review._id,
      listingId: review.listingId,
      rating: review.rating,
      comment: review.comment,
      reviewerName:
        reviewerNames.get(String(review.reviewerId)) || "Verified buyer",
      createdAt: review.createdAt,
    })),
  });
};

export const listMyReviews = async (
  _req: Request,
  res: Response,
): Promise<void> => {
  const auth = res.locals.auth as AuthContext;
  const reviews = await mongoose.connection
    .collection("reviews")
    .find({
      reviewerId: new Types.ObjectId(auth.userId),
      isRemoved: { $ne: true },
    })
    .sort({ createdAt: -1 })
    .toArray();

  res.status(200).json({ success: true, data: reviews });
};
