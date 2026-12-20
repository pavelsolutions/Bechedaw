import mongoose from "mongoose";
import { env } from "./env.js";
import "../models/index.js";

let connectionPromise: Promise<void> | null = null;

export const connectDatabase = (): Promise<void> => {
  if (mongoose.connection.readyState === 1) {
    return Promise.resolve();
  }

  if (connectionPromise) {
    return connectionPromise;
  }

  connectionPromise = mongoose
    .connect(env.MONGODB_URI)
    .then(() => {
      console.log("MongoDB connected successfully.");
    })
    .catch((error: unknown) => {
      connectionPromise = null;
      console.error("MongoDB connection failed:", error);
      throw error;
    });

  return connectionPromise;
};
