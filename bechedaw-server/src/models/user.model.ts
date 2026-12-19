import mongoose, { Schema } from "mongoose";

const userSchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 254,
      match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    },
    profileImage: {
      type: String,
      trim: true,
      maxlength: 2048,
    },
    phone: {
      type: String,
      trim: true,
      maxlength: 20,
      match: /^[0-9+\s-]*$/,
    },
    address: {
      type: String,
      trim: true,
      maxlength: 300,
    },
    role: {
      type: String,
      enum: ["admin", "user", "seller"],
      required: true,
      default: "user",
    },
    sellerStatus: {
      type: String,
      enum: ["pending", "approved", "rejected"],
    },
    businessName: {
      type: String,
      trim: true,
      maxlength: 120,
    },
    businessDescription: {
      type: String,
      trim: true,
      maxlength: 2000,
    },
    isBanned: {
      type: Boolean,
      required: true,
      default: false,
    },
    wishlist: [
      {
        type: Schema.Types.ObjectId,
        ref: "Listing",
      },
    ],
  },
  { timestamps: true, collection: "users" },
);

userSchema.index(
  { email: 1 },
  { unique: true, collation: { locale: "en", strength: 2 } },
);
userSchema.index({ role: 1, sellerStatus: 1 });

export const User =
  mongoose.models.User ?? mongoose.model("User", userSchema, "users");
