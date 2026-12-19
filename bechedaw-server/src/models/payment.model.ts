import mongoose, { Schema } from "mongoose";

const paymentAttemptSchema = new Schema(
  {
    attemptId: {
      type: String,
      required: true,
      trim: true,
      maxlength: 255,
    },
    transactionId: {
      type: String,
      trim: true,
      maxlength: 255,
    },
    status: {
      type: String,
      enum: ["pending", "paid", "failed", "refunded"],
      required: true,
      default: "pending",
    },
    amount: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isSafeInteger,
        message: "Attempt amount must be a safe integer in whole Taka.",
      },
    },
    currency: {
      type: String,
      trim: true,
      uppercase: true,
      maxlength: 10,
    },
    method: {
      type: String,
      trim: true,
      maxlength: 100,
    },
    gatewayResponse: {
      type: Schema.Types.Mixed,
    },
    failureCode: {
      type: String,
      trim: true,
      maxlength: 100,
    },
    failureReason: {
      type: String,
      trim: true,
      maxlength: 500,
    },
    paidAt: Date,
    failedAt: Date,
    refundedAt: Date,
    refundedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
    refundReason: {
      type: String,
      trim: true,
      maxlength: 500,
    },
  },
  { _id: false, timestamps: true },
);

const paymentSchema = new Schema(
  {
    orderId: {
      type: Schema.Types.ObjectId,
      ref: "Order",
      required: true,
      unique: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isSafeInteger,
        message: "Payment amount must be a safe integer in whole Taka.",
      },
    },
    currency: {
      type: String,
      trim: true,
      uppercase: true,
      maxlength: 10,
    },
    status: {
      type: String,
      enum: ["pending", "paid", "failed", "refunded"],
      required: true,
      default: "pending",
    },
    paymentAttempts: {
      type: [paymentAttemptSchema],
      default: [],
    },
  },
  { timestamps: true, collection: "payments" },
);

paymentSchema.index(
  { "paymentAttempts.attemptId": 1 },
  {
    unique: true,
    partialFilterExpression: {
      "paymentAttempts.attemptId": { $type: "string" },
    },
  },
);
paymentSchema.index(
  { "paymentAttempts.transactionId": 1 },
  {
    unique: true,
    partialFilterExpression: {
      "paymentAttempts.transactionId": { $type: "string" },
    },
  },
);

export const Payment =
  mongoose.models.Payment ??
  mongoose.model("Payment", paymentSchema, "payments");
