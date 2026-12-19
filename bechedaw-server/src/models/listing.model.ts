import mongoose, { Schema } from "mongoose";

const listingSchema = new Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 120,
    },
    description: {
      type: String,
      required: true,
      trim: true,
      maxlength: 5000,
    },
    images: {
      type: [String],
      required: true,
      validate: {
        validator: (images: string[]) =>
          images.length >= 1 &&
          images.length <= 8 &&
          images.every((image) => /^https?:\/\//i.test(image)),
        message: "Listings require between 1 and 8 valid image URLs.",
      },
    },
    price: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isSafeInteger,
        message: "Price must be a safe integer in whole Taka.",
      },
    },
    categoryId: {
      type: Schema.Types.ObjectId,
      ref: "Category",
      required: true,
    },
    condition: {
      type: String,
      enum: ["new", "like-new", "used", "refurbished"],
      required: true,
    },
    location: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    sellerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected", "sold"],
      required: true,
      default: "pending",
    },
    isFeatured: {
      type: Boolean,
      required: true,
      default: false,
    },
    views: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
      validate: {
        validator: Number.isSafeInteger,
        message: "Views must be a non-negative safe integer.",
      },
    },
  },
  { timestamps: true, collection: "listings" },
);

listingSchema.index({ status: 1, categoryId: 1, price: 1 });
listingSchema.index({ status: 1, createdAt: -1 });
listingSchema.index({ status: 1, views: -1 });
listingSchema.index({ sellerId: 1, status: 1 });
listingSchema.index({ isFeatured: 1, status: 1 });
listingSchema.index(
  { title: "text", description: "text" },
  { weights: { title: 5, description: 1 } },
);

export const Listing =
  mongoose.models.Listing ??
  mongoose.model("Listing", listingSchema, "listings");
