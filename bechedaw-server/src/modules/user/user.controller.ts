import type { Request, Response } from "express";
import mongoose, { Types } from "mongoose";
import type { AuthContext } from "../../middlewares/auth.js";
import { AppError } from "../../utils/app-error.js";

export const getCurrentUserProfile = async (
  _req: Request,
  res: Response,
): Promise<void> => {
  const auth = res.locals.auth as AuthContext;
  const user = await mongoose.connection
    .collection("users")
    .findOne(
      { _id: new Types.ObjectId(auth.userId) },
      {
        projection: {
          name: 1,
          email: 1,
          image: 1,
          profileImage: 1,
          phone: 1,
          address: 1,
          role: 1,
          sellerStatus: 1,
          businessName: 1,
          businessDescription: 1,
          isBanned: 1,
          createdAt: 1,
          updatedAt: 1,
        },
      },
    );

  if (!user) {
    throw new AppError(404, "NOT_FOUND", "User was not found.");
  }

  res.status(200).json({
    success: true,
    data: {
      ...user,
      profileImage: user.profileImage ?? user.image ?? null,
    },
  });
};

export const updateCurrentUserProfile = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const auth = res.locals.auth as AuthContext;
  const result = await mongoose.connection.collection("users").updateOne(
    { _id: new Types.ObjectId(auth.userId) },
    {
      $set: {
        ...req.body,
        updatedAt: new Date(),
      },
    },
  );

  if (result.matchedCount !== 1) {
    throw new AppError(404, "NOT_FOUND", "User was not found.");
  }

  res.status(200).json({
    success: true,
    data: req.body,
  });
};
