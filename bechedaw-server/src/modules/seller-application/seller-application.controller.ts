import type { Request, Response } from "express";
import mongoose, { Types } from "mongoose";
import type { AuthContext } from "../../middlewares/auth.js";
import { AppError } from "../../utils/app-error.js";

export const getMySellerApplication = async (
  _req: Request,
  res: Response,
): Promise<void> => {
  const auth = res.locals.auth as AuthContext;
  const application = await mongoose.connection
    .collection("sellerApplications")
    .find({ userId: new Types.ObjectId(auth.userId) })
    .sort({ createdAt: -1 })
    .limit(1)
    .next();

  res.status(200).json({
    success: true,
    data: application ?? null,
  });
};

export const createMySellerApplication = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const auth = res.locals.auth as AuthContext;
  const userId = new Types.ObjectId(auth.userId);

  if (auth.role === "seller" && auth.sellerStatus === "approved") {
    throw new AppError(
      409,
      "FORBIDDEN",
      "This account is already an approved seller.",
    );
  }

  const existing = await mongoose.connection
    .collection("sellerApplications")
    .findOne({ userId, status: "pending" });

  if (existing) {
    throw new AppError(
      409,
      "VALIDATION_ERROR",
      "A pending seller application already exists.",
    );
  }

  const now = new Date();
  const result = await mongoose.connection
    .collection("sellerApplications")
    .insertOne({
      userId,
      ...req.body,
      status: "pending",
      createdAt: now,
      updatedAt: now,
    });

  res.status(201).json({
    success: true,
    data: {
      _id: result.insertedId,
      userId,
      ...req.body,
      status: "pending",
      createdAt: now,
      updatedAt: now,
    },
  });
};

export const decideSellerApplication = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const auth = res.locals.auth as AuthContext;
  const id = typeof req.params.id === "string" ? req.params.id : "";
  if (!Types.ObjectId.isValid(id)) {
    throw new AppError(404, "NOT_FOUND", "Seller application was not found.");
  }

  const applicationId = new Types.ObjectId(id);
  const session = await mongoose.startSession();
  let status = "";

  try {
    await session.withTransaction(async () => {
      const applications = mongoose.connection.collection("sellerApplications");
      const application = await applications.findOne(
        { _id: applicationId, status: "pending" },
        { session },
      );
      if (!application) {
        throw new AppError(
          409,
          "VALIDATION_ERROR",
          "Application is missing or was already reviewed.",
        );
      }

      status = req.body.status;
      const now = new Date();
      await applications.updateOne(
        { _id: applicationId, status: "pending" },
        {
          $set: {
            status,
            reviewedBy: new Types.ObjectId(auth.userId),
            reviewedAt: now,
            ...(req.body.reviewNote
              ? { reviewNote: req.body.reviewNote }
              : {}),
            updatedAt: now,
          },
        },
        { session },
      );

      await mongoose.connection.collection("users").updateOne(
        { _id: application.userId },
        status === "approved"
          ? {
              $set: {
                role: "seller",
                sellerStatus: "approved",
                businessName: application.businessName,
                businessDescription: application.businessDescription,
                updatedAt: now,
              },
            }
          : {
              $set: {
                sellerStatus: "rejected",
                updatedAt: now,
              },
            },
        { session },
      );
    });
  } finally {
    await session.endSession();
  }

  res.status(200).json({
    success: true,
    data: { status },
  });
};

export const listSellerApplications = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const status =
    typeof req.query.status === "string" ? req.query.status : undefined;
  const filter = status ? { status } : {};
  const applications = await mongoose.connection
    .collection("sellerApplications")
    .find(filter)
    .sort({ createdAt: -1 })
    .toArray();

  res.status(200).json({ success: true, data: applications });
};
