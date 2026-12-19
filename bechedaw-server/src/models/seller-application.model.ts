import mongoose, { Schema } from "mongoose";

const sellerApplicationSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    businessName: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 120,
    },
    businessDescription: {
      type: String,
      required: true,
      trim: true,
      minlength: 1,
      maxlength: 2000,
    },
    nidOrDocument: {
      type: String,
      required: true,
      trim: true,
      maxlength: 2048,
    },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      required: true,
      default: "pending",
    },
    reviewedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
    reviewedAt: Date,
    reviewNote: {
      type: String,
      trim: true,
      maxlength: 500,
    },
  },
  { timestamps: true, collection: "sellerApplications" },
);

sellerApplicationSchema.index(
  { userId: 1 },
  {
    unique: true,
    partialFilterExpression: { status: "pending" },
  },
);
sellerApplicationSchema.index({ status: 1, createdAt: 1 });
sellerApplicationSchema.index({ userId: 1, createdAt: -1 });
sellerApplicationSchema.index({ reviewedBy: 1 });

sellerApplicationSchema.pre("validate", function () {
  if (this.status === "pending") {
    if (this.reviewedBy || this.reviewedAt) {
      throw new mongoose.Error.ValidatorError({
        path: "status",
        value: this.status,
        message: "Pending applications cannot have review data.",
      });
    }
  } else {
    if (!this.reviewedBy || !this.reviewedAt) {
      throw new mongoose.Error.ValidatorError({
        path: "status",
        value: this.status,
        message:
          "Reviewed applications require reviewedBy and reviewedAt.",
      });
    }
  }
});

export const SellerApplication =
  mongoose.models.SellerApplication ??
  mongoose.model(
    "SellerApplication",
    sellerApplicationSchema,
    "sellerApplications",
  );
