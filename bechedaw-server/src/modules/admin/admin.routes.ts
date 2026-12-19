import { Router } from "express";
import { authenticate, requireRoles } from "../../middlewares/auth.js";
import { validate } from "../../middlewares/validate.js";
import { asyncHandler } from "../../utils/async-handler.js";
import {
  getAdminOverview,
  listUsers,
  updateUser,
  listAllOrders,
  listPayments,
  listReviews,
  removeReview,
  listPendingListings,
  moderateListing,
} from "./admin.controller.js";
import {
  removeReviewSchema,
  updateUserAdminSchema,
} from "./admin.schemas.js";

export const adminRouter = Router();

adminRouter.use(authenticate, requireRoles("admin"));

adminRouter.get("/overview", asyncHandler(getAdminOverview));
adminRouter.get("/users", asyncHandler(listUsers));
adminRouter.patch(
  "/users/:id",
  validate(updateUserAdminSchema),
  asyncHandler(updateUser),
);
adminRouter.get("/orders", asyncHandler(listAllOrders));
adminRouter.get("/payments", asyncHandler(listPayments));
adminRouter.get("/reviews", asyncHandler(listReviews));
adminRouter.patch(
  "/reviews/:id/remove",
  validate(removeReviewSchema),
  asyncHandler(removeReview),
);
adminRouter.get("/listings/pending", asyncHandler(listPendingListings));
adminRouter.patch(
  "/listings/:id/status",
  authenticate,
  asyncHandler(moderateListing),
);