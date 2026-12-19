import { Router } from "express";
import {
  authenticate,
  requireApprovedSeller,
  requireRoles,
} from "../../middlewares/auth.js";
import { validate } from "../../middlewares/validate.js";
import { asyncHandler } from "../../utils/async-handler.js";
import {
  browseListings,
  createListing,
  getListing,
  moderateListing,
  updateMyListing,
  listMyListings,
  deleteMyListing,
} from "./listing.controller.js";
import {
  createListingSchema,
  listingQuerySchema,
  moderateListingSchema,
  updateListingSchema,
} from "./listing.schemas.js";

export const listingRouter = Router();

listingRouter.get(
  "/",
  validate(listingQuerySchema, "query"),
  asyncHandler(browseListings),
);
listingRouter.get("/:id", asyncHandler(getListing));
listingRouter.post(
  "/",
  authenticate,
  requireApprovedSeller,
  validate(createListingSchema),
  asyncHandler(createListing),
);
listingRouter.patch(
  "/:id",
  authenticate,
  requireApprovedSeller,
  validate(updateListingSchema),
  asyncHandler(updateMyListing),
);
listingRouter.get(
  "/seller/mine",
  authenticate,
  requireApprovedSeller,
  asyncHandler(listMyListings),
);
listingRouter.delete(
  "/:id",
  authenticate,
  requireApprovedSeller,
  asyncHandler(deleteMyListing),
);

export const listingAdminRouter = Router();

listingAdminRouter.patch(
  "/:id/status",
  authenticate,
  requireRoles("admin"),
  validate(moderateListingSchema),
  asyncHandler(moderateListing),
);
