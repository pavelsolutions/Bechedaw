import type { Request, Response } from "express";
import mongoose from "mongoose";
import { AppError } from "../../utils/app-error.js";

export const getLiveness = (_req: Request, res: Response): void => {
  res.setHeader("Cache-Control", "no-store");
  res.status(200).json({
    status: "ok",
    service: "bechedaw-server",
  });
};

export const getReadiness = (_req: Request, res: Response): void => {
  const isDatabaseConnected = mongoose.connection.readyState === 1;

  res.setHeader("Cache-Control", "no-store");

  if (!isDatabaseConnected) {
    throw new AppError(
      503,
      "SERVICE_UNAVAILABLE",
      "Service is temporarily unavailable.",
    );
  }

  res.status(200).json({
    status: "ok",
    service: "bechedaw-server",
    database: "connected",
  });
};