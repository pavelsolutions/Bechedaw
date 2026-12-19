import type { Request, Response } from "express";
import mongoose, { Types } from "mongoose";
import { AppError } from "../../utils/app-error.js";

export const listCategories = async (
  _req: Request,
  res: Response,
): Promise<void> => {
  const categories = await mongoose.connection
    .collection("categories")
    .find({ isActive: true })
    .sort({ name: 1 })
    .toArray();

  res.status(200).json({ success: true, data: categories });
};

export const getCategory = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const id = typeof req.params.id === "string" ? req.params.id : "";
  const category = await mongoose.connection
    .collection("categories")
    .findOne({ slug: id });

  if (!category && Types.ObjectId.isValid(id)) {
    const byId = await mongoose.connection
      .collection("categories")
      .findOne({ _id: new Types.ObjectId(id) });
    if (byId) {
      res.status(200).json({ success: true, data: byId });
      return;
    }
  }

  if (!category) {
    throw new AppError(404, "NOT_FOUND", "Category was not found.");
  }

  res.status(200).json({ success: true, data: category });
};

export const createCategory = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const now = new Date();
  const result = await mongoose.connection.collection("categories").insertOne({
    ...req.body,
    isActive: req.body.isActive ?? true,
    createdAt: now,
    updatedAt: now,
  });

  res.status(201).json({
    success: true,
    data: { _id: result.insertedId, ...req.body },
  });
};

export const updateCategory = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const id = typeof req.params.id === "string" ? req.params.id : "";
  if (!Types.ObjectId.isValid(id)) {
    throw new AppError(404, "NOT_FOUND", "Category was not found.");
  }

  const result = await mongoose.connection.collection("categories").updateOne(
    { _id: new Types.ObjectId(id) },
    { $set: { ...req.body, updatedAt: new Date() } },
  );

  if (result.matchedCount !== 1) {
    throw new AppError(404, "NOT_FOUND", "Category was not found.");
  }

  res.status(200).json({ success: true, data: req.body });
};

export const deleteCategory = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const id = typeof req.params.id === "string" ? req.params.id : "";
  if (!Types.ObjectId.isValid(id)) {
    throw new AppError(404, "NOT_FOUND", "Category was not found.");
  }

  const categoryId = new Types.ObjectId(id);
  const hasListings = await mongoose.connection
    .collection("listings")
    .findOne({ categoryId }, { projection: { _id: 1 } });

  if (hasListings) {
    throw new AppError(
      409,
      "VALIDATION_ERROR",
      "A category with listings cannot be deleted.",
    );
  }

  const result = await mongoose.connection
    .collection("categories")
    .deleteOne({ _id: categoryId });

  if (result.deletedCount !== 1) {
    throw new AppError(404, "NOT_FOUND", "Category was not found.");
  }

  res.status(200).json({
    success: true,
    data: { deleted: true },
  });
};
