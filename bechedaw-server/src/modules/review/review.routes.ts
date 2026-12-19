import { Router } from "express";
import { authenticate } from "../../middlewares/auth.js";
import { validate } from "../../middlewares/validate.js";
import { asyncHandler } from "../../utils/async-handler.js";
import {
  createReview,
  listListingReviews,
  listMyReviews,
} from "./review.controller.js";
import { createReviewSchema } from "./review.schemas.js";

export const reviewRouter = Router();

reviewRouter.post(
  "/",
  authenticate,
  validate(createReviewSchema),
  asyncHandler(createReview),
);
reviewRouter.get("/mine", authenticate, asyncHandler(listMyReviews));
reviewRouter.get("/listing/:id", asyncHandler(listListingReviews));
