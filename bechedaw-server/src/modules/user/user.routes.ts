import { Router } from "express";
import { authenticate } from "../../middlewares/auth.js";
import { validate } from "../../middlewares/validate.js";
import { asyncHandler } from "../../utils/async-handler.js";
import {
  getCurrentUserProfile,
  updateCurrentUserProfile,
} from "./user.controller.js";
import { updateUserProfileSchema } from "./user.schemas.js";

export const userRouter = Router();

userRouter.get("/me", authenticate, asyncHandler(getCurrentUserProfile));
userRouter.patch(
  "/me/profile",
  authenticate,
  validate(updateUserProfileSchema),
  asyncHandler(updateCurrentUserProfile),
);
