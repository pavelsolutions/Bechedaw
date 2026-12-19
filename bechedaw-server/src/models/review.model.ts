import mongoose, { Schema } from "mongoose";

const reviewSchema = new Schema(
  {
    orderId: {
      type: Schema.Types.ObjectId,
      ref: "Order",
      required: true,
      unique: true,
    },
    reviewerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    sellerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    listingId: {
      type: Schema.Types.ObjectId,
      ref: "Listing",
      required: true,
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
      validate: {
        validator: Number.isInteger,
        message: "Rating must be an integer from 1 to 5.",
      },
    },
    comment: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 1000,
    },
    isRemoved: {
      type: Boolean,
      required: true,
      default: false,
    },
    removedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
    removedAt: Date,
    removedReason: {
      type: String,
      trim: true,
      maxlength: 500,
    },
  },
  { timestamps: { createdAt: true, updatedAt: false }, collection: "reviews" },
);

reviewSchema.index({ sellerId: 1, createdAt: -1 });
reviewSchema.index({ reviewerId: 1, createdAt: -1 });
reviewSchema.index({ listingId: 1, createdAt: -1 });

export const Review =
  mongoose.models.Review ??
  mongoose.model("Review", reviewSchema, "reviews");
