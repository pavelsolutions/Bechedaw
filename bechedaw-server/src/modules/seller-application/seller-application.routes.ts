import { Router } from "express";
import { authenticate, requireRoles } from "../../middlewares/auth.js";
import { validate } from "../../middlewares/validate.js";
import { asyncHandler } from "../../utils/async-handler.js";
import {
  createMySellerApplication,
  getMySellerApplication,
} from "./seller-application.controller.js";
import { createSellerApplicationSchema } from "./seller-application.schemas.js";
import { decideSellerApplicationSchema } from "./seller-application.schemas.js";
import {
  decideSellerApplication,
  listSellerApplications,
} from "./seller-application.controller.js";

export const sellerApplicationRouter = Router();

sellerApplicationRouter.get(
  "/me",
  authenticate,
  asyncHandler(getMySellerApplication),
);
sellerApplicationRouter.post(
  "/",
  authenticate,
  validate(createSellerApplicationSchema),
  asyncHandler(createMySellerApplication),
);

export const sellerApplicationAdminRouter = Router();

sellerApplicationAdminRouter.get(
  "/",
  authenticate,
  requireRoles("admin"),
  asyncHandler(listSellerApplications),
);
sellerApplicationAdminRouter.patch(
  "/:id",
  authenticate,
  requireRoles("admin"),
  validate(decideSellerApplicationSchema),
  asyncHandler(decideSellerApplication),
);

// seller application 