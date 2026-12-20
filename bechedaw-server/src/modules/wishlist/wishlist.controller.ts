import type { Request, Response } from "express";
import mongoose, { Types } from "mongoose";
import type { AuthContext } from "../../middlewares/auth.js";
import { AppError } from "../../utils/app-error.js";

export const getWishlist = async (
  _req: Request,
  res: Response,
): Promise<void> => {
  const auth = res.locals.auth as AuthContext;
  const user = await mongoose.connection.collection("users").findOne(
    { _id: new Types.ObjectId(auth.userId) },
    { projection: { wishlist: 1 } },
  );
  const ids = (user?.wishlist as Types.ObjectId[] | undefined) ?? [];
  const listings = await mongoose.connection
    .collection("listings")
    .find({ _id: { $in: ids } })
    .toArray();

  res.status(200).json({ success: true, data: listings });
};

export const addWishlistItem = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const auth = res.locals.auth as AuthContext;
  const id = typeof req.params.id === "string" ? req.params.id : "";
  if (!Types.ObjectId.isValid(id)) {
    throw new AppError(404, "NOT_FOUND", "Listing was not found.");
  }

  await mongoose.connection.collection("users").updateOne(
    { _id: new Types.ObjectId(auth.userId) },
    { $addToSet: { wishlist: new Types.ObjectId(id) } },
  );
  res.status(200).json({ success: true, data: { listingId: id } });
};

export const removeWishlistItem = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const auth = res.locals.auth as AuthContext;
  const id = typeof req.params.id === "string" ? req.params.id : "";
  if (!Types.ObjectId.isValid(id)) {
    throw new AppError(404, "NOT_FOUND", "Listing was not found.");
  }

  await mongoose.connection.collection("users").updateOne(
    { _id: new Types.ObjectId(auth.userId) },
    { $pull: { wishlist: new Types.ObjectId(id) } } as never,
  );
  res.status(200).json({ success: true, data: { removed: true } });
};
// wishlist function