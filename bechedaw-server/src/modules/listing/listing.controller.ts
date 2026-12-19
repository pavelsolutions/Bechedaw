import type { Request, Response } from "express";
import mongoose, { Types } from "mongoose";
import type { AuthContext } from "../../middlewares/auth.js";
import { AppError } from "../../utils/app-error.js";

type ListingQuery = {
  search?: string;
  categoryId?: string;
  minPrice?: number;
  maxPrice?: number;
  condition?: "new" | "like-new" | "used" | "refurbished";
  location?: string;
  sort?: "priceAsc" | "priceDesc" | "newest" | "popularity";
  page?: number;
  limit?: number;
};

export const browseListings = async (
  _req: Request,
  res: Response,
): Promise<void> => {
  const query = (res.locals.validatedData ?? {}) as ListingQuery;
  const filter: Record<string, unknown> = { status: "approved" };

  if (query.search) {
    filter.$text = { $search: query.search };
  }
  if (query.categoryId) {
    filter.categoryId = new Types.ObjectId(query.categoryId);
  }
  if (query.condition) {
    filter.condition = query.condition;
  }
  if (query.location) {
    filter.location = { $regex: query.location, $options: "i" };
  }
  if (query.minPrice !== undefined || query.maxPrice !== undefined) {
    const price: Record<string, number> = {};
    if (query.minPrice !== undefined) price.$gte = query.minPrice;
    if (query.maxPrice !== undefined) price.$lte = query.maxPrice;
    filter.price = price;
  }

  const sort: Record<string, 1 | -1> =
    query.sort === "priceAsc"
      ? { price: 1 }
      : query.sort === "priceDesc"
        ? { price: -1 }
        : query.sort === "popularity"
          ? { views: -1 }
          : { createdAt: -1 };

  const page = query.page ?? 1;
  const limit = query.limit ?? 12;
  const skip = (page - 1) * limit;
  const collection = mongoose.connection.collection("listings");
  const [items, total] = await Promise.all([
    collection.find(filter).sort(sort).skip(skip).limit(limit).toArray(),
    collection.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: items,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
};

export const getListing = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const id = typeof req.params.id === "string" ? req.params.id : "";
  if (!Types.ObjectId.isValid(id)) {
    throw new AppError(404, "NOT_FOUND", "Listing was not found.");
  }

  const listingObjectId = new Types.ObjectId(id);
  const listing = await mongoose.connection
    .collection("listings")
    .findOne({
      _id: listingObjectId,
      status: "approved",
    });

  if (!listing) {
    throw new AppError(404, "NOT_FOUND", "Listing was not found.");
  }

  const [reviewStats, seller] = await Promise.all([
    mongoose.connection
      .collection("reviews")
      .aggregate([
        {
          $match: {
            listingId: listingObjectId,
            isRemoved: { $ne: true },
          },
        },
        {
          $group: {
            _id: null,
            rating: { $avg: "$rating" },
            reviewCount: { $sum: 1 },
          },
        },
      ])
      .toArray(),
    listing.sellerId
      ? mongoose.connection
          .collection("users")
          .findOne(
            { _id: listing.sellerId },
            { projection: { name: 1 } },
          )
      : Promise.resolve(null),
  ]);
  const stats = reviewStats[0] as
    | { rating: number; reviewCount: number }
    | undefined;

  res.status(200).json({
    success: true,
    data: {
      ...listing,
      ...(stats && stats.reviewCount > 0
        ? {
            rating: Math.round(stats.rating * 10) / 10,
            reviewCount: stats.reviewCount,
          }
        : {}),
      ...(seller?.name ? { seller: { name: seller.name } } : {}),
    },
  });
};

export const createListing = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const auth = res.locals.auth as AuthContext;
  const categoryId = new Types.ObjectId(req.body.categoryId);
  const category = await mongoose.connection
    .collection("categories")
    .findOne({ _id: categoryId, isActive: true });

  if (!category) {
    throw new AppError(
      400,
      "VALIDATION_ERROR",
      "Category must exist and be active.",
    );
  }

  const now = new Date();
  const listing = {
    ...req.body,
    categoryId,
    sellerId: new Types.ObjectId(auth.userId),
    status: "pending",
    isFeatured: false,
    views: 0,
    createdAt: now,
    updatedAt: now,
  };
  const result = await mongoose.connection
    .collection("listings")
    .insertOne(listing);

  res.status(201).json({
    success: true,
    data: { _id: result.insertedId, ...listing },
  });
};

export const updateMyListing = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const auth = res.locals.auth as AuthContext;
  const id = typeof req.params.id === "string" ? req.params.id : "";
  if (!Types.ObjectId.isValid(id)) {
    throw new AppError(404, "NOT_FOUND", "Listing was not found.");
  }

  const update: Record<string, unknown> = {
    ...req.body,
    updatedAt: new Date(),
  };
  if (req.body.categoryId) {
    update.categoryId = new Types.ObjectId(req.body.categoryId);
  }

  const result = await mongoose.connection.collection("listings").updateOne(
    {
      _id: new Types.ObjectId(id),
      sellerId: new Types.ObjectId(auth.userId),
    },
    { $set: update },
  );

  if (result.matchedCount !== 1) {
    throw new AppError(
      404,
      "NOT_FOUND",
      "Listing was not found or you do not own it.",
    );
  }

  res.status(200).json({ success: true, data: update });
};

export const moderateListing = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const id = typeof req.params.id === "string" ? req.params.id : "";
  if (!Types.ObjectId.isValid(id)) {
    throw new AppError(404, "NOT_FOUND", "Listing was not found.");
  }

  const result = await mongoose.connection.collection("listings").updateOne(
    {
      _id: new Types.ObjectId(id),
      status: "pending",
    },
    {
      $set: {
        status: req.body.status,
        updatedAt: new Date(),
      },
    },
  );

  if (result.matchedCount !== 1) {
    throw new AppError(
      409,
      "VALIDATION_ERROR",
      "Only pending listings can be moderated.",
    );
  }

  res.status(200).json({
    success: true,
    data: { status: req.body.status },
  });
};

export const listMyListings = async (
  _req: Request,
  res: Response,
): Promise<void> => {
  const auth = res.locals.auth as AuthContext;
  const listings = await mongoose.connection
    .collection("listings")
    .find({ sellerId: new Types.ObjectId(auth.userId) })
    .sort({ createdAt: -1 })
    .toArray();
  res.status(200).json({ success: true, data: listings });
};

export const deleteMyListing = async (
  req: Request,
  res: Response,
): Promise<void> => {
  const auth = res.locals.auth as AuthContext;
  const id = typeof req.params.id === "string" ? req.params.id : "";
  if (!Types.ObjectId.isValid(id)) {
    throw new AppError(404, "NOT_FOUND", "Listing was not found.");
  }

  const listingId = new Types.ObjectId(id);
  const hasOrders = await mongoose.connection
    .collection("orders")
    .findOne({ listingId }, { projection: { _id: 1 } });
  if (hasOrders) {
    throw new AppError(
      409,
      "VALIDATION_ERROR",
      "Listings with order history cannot be deleted.",
    );
  }

  const result = await mongoose.connection.collection("listings").deleteOne({
    _id: listingId,
    sellerId: new Types.ObjectId(auth.userId),
  });
  if (result.deletedCount !== 1) {
    throw new AppError(
      404,
      "NOT_FOUND",
      "Listing was not found or you do not own it.",
    );
  }
  res.status(200).json({ success: true, data: { deleted: true } });
};
