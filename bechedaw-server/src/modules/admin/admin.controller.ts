import type { Request, Response } from "express";
import mongoose, { Types } from "mongoose";
import type { AuthContext } from "../../middlewares/auth.js";
import { AppError } from "../../utils/app-error.js";

export const getAdminOverview = async (
  _req: Request,
  res: Response,
): Promise<void> => {
  const db = mongoose.connection;
  const [users, sellers, listings, orders, payments, applications] =
    await Promise.all([
      db.collection("users").countDocuments(),
      db.collection("users").countDocuments({ role: "seller" }),
      db.collection("listings").aggregate([
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ]).toArray(),
      db.collection("orders").aggregate([
        {
          $group: {
            _id: null,
            totalOrders: { $sum: 1 },
            totalRevenue: { $sum: "$amount" },
          },
        },
      ]).toArray(),
      db.collection("payments").countDocuments({ status: "paid" }),
      db.collection("sellerApplications").countDocuments({ status: "pending" }),
    ]);

  const orderStats = orders[0] as
    | { totalOrders: number; totalRevenue: number }
    | undefined;
  const listingCounts = Object.fromEntries(
    listings.map((item) => [String(item._id), item.count]),
  );

  res.status(200).json({
    success: true,
    data: {
      totalUsers: users,
      totalSellers: sellers,
      listingCounts,
      totalOrders: orderStats?.totalOrders ?? 0,
      totalRevenue: orderStats?.totalRevenue ?? 0,
      paidPayments: payments,
      pendingSellerApplications: applications,
    },
  });
};

export const listUsers = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const search =
    typeof req.query.search === "string" ? req.query.search.trim() : "";
  const filter = search
    ? {
        $or: [
          { name: { $regex: search, $options: "i" } },
          { email: { $regex: search, $options: "i" } },
        ],
      }
    : {};
  const users = await mongoose.connection
    .collection("users")
    .find(filter)
    .sort({ createdAt: -1 })
    .limit(200)
    .toArray();

  res.status(200).json({ success: true, data: users });
};

export const updateUser = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const id = typeof req.params.id === "string" ? req.params.id : "";
  if (!Types.ObjectId.isValid(id)) {
    throw new AppError(404, "NOT_FOUND", "User was not found.");
  }

  const update: Record<string, unknown> = {
    ...req.body,
    updatedAt: new Date(),
  };
  if (req.body.role === "seller") {
    update.sellerStatus = "approved";
  }
  if (req.body.role === "user") {
    update.sellerStatus = undefined;
  }

  const result = await mongoose.connection.collection("users").updateOne(
    { _id: new Types.ObjectId(id) },
    { $set: update },
  );
  if (result.matchedCount !== 1) {
    throw new AppError(404, "NOT_FOUND", "User was not found.");
  }

  res.status(200).json({ success: true, data: update });
};

export const listAllOrders = async (
  _req: Request,
  res: Response,
): Promise<void> => {
  const orders = await mongoose.connection
    .collection("orders")
    .find({})
    .sort({ createdAt: -1 })
    .limit(500)
    .toArray();
  res.status(200).json({ success: true, data: orders });
};

export const listPayments = async (
  _req: Request,
  res: Response,
): Promise<void> => {
  const payments = await mongoose.connection
    .collection("payments")
    .find({})
    .sort({ createdAt: -1 })
    .limit(500)
    .toArray();
  res.status(200).json({ success: true, data: payments });
};

export const listReviews = async (
  _req: Request,
  res: Response,
): Promise<void> => {
  const reviews = await mongoose.connection
    .collection("reviews")
    .find({})
    .sort({ createdAt: -1 })
    .limit(500)
    .toArray();
  res.status(200).json({ success: true, data: reviews });
};

export const removeReview = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const auth = res.locals.auth as AuthContext;
  const id = typeof req.params.id === "string" ? req.params.id : "";
  if (!Types.ObjectId.isValid(id)) {
    throw new AppError(404, "NOT_FOUND", "Review was not found.");
  }
  const now = new Date();
  const result = await mongoose.connection.collection("reviews").updateOne(
    { _id: new Types.ObjectId(id) },
    {
      $set: {
        isRemoved: true,
        removedBy: new Types.ObjectId(auth.userId),
        removedAt: now,
        ...(req.body.removedReason
          ? { removedReason: req.body.removedReason }
          : {}),
      },
    },
  );
  if (result.matchedCount !== 1) {
    throw new AppError(404, "NOT_FOUND", "Review was not found.");
  }
  res.status(200).json({ success: true, data: { removed: true } });
};

export const listPendingListings = async (
  _req: Request,
  res: Response,
): Promise<void> => {
  const db = mongoose.connection;
  const listings = await db
    .collection("listings")
    .find({ status: "pending" })
    .sort({ createdAt: -1 })
    .toArray();
  res.status(200).json({ success: true, data: listings });
};


export const moderateListing = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const auth = res.locals.auth as AuthContext;
  const id = typeof req.params.id === "string" ? req.params.id : "";
  if (!Types.ObjectId.isValid(id)) {
    throw new AppError(404, "NOT_FOUND", "Listing was not found.");
  }

  const { status } = req.body;
  const validStatuses = ["approved", "rejected"];
  if (!status || !validStatuses.includes(status)) {
    throw new AppError(
      400,
      "VALIDATION_ERROR",
      `Status must be one of: ${validStatuses.join(", ")}.`,
    );
  }

  const now = new Date();
  const result = await mongoose.connection.collection("listings").updateOne(
    { _id: new Types.ObjectId(id) },
    {
      $set: {
        status,
        updatedAt: now,
      },
    },
  );
  if (result.matchedCount !== 1) {
    throw new AppError(404, "NOT_FOUND", "Listing was not found.");
  }

  res.status(200).json({ success: true, data: { status } });
};

// Admin Controller