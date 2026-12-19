import mongoose, { Schema } from "mongoose";

const categorySchema = new Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 60,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 500,
    },
    image: {
      type: String,
      trim: true,
      maxlength: 2048,
    },
    isActive: {
      type: Boolean,
      required: true,
      default: true,
    },
    slug: {
      type: String,
      trim: true,
      lowercase: true,
      maxlength: 60,
    },
  },
  { timestamps: true, collection: "categories" },
);

categorySchema.index(
  { name: 1 },
  { unique: true, collation: { locale: "en", strength: 2 } },
);
categorySchema.index({ slug: 1 }, { unique: true, sparse: true });

export const Category =
  mongoose.models.Category ??
  mongoose.model("Category", categorySchema, "categories");
