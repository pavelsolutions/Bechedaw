import { Router } from "express";
import { authenticate, requireRoles } from "../../middlewares/auth.js";
import { asyncHandler } from "../../utils/async-handler.js";
import {
  getAdminAnalytics,
  getSellerAnalytics,
  getUserAnalytics,
} from "./analytics.controller.js";

export const analyticsRouter = Router();

analyticsRouter.get(
  "/user",
  authenticate,
  asyncHandler(getUserAnalytics),
);
analyticsRouter.get(
  "/seller",
  authenticate,
  requireRoles("seller"),
  asyncHandler(getSellerAnalytics),
);
analyticsRouter.get(
  "/admin",
  authenticate,
  requireRoles("admin"),
  asyncHandler(getAdminAnalytics),
);
