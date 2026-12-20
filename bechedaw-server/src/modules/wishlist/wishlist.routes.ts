import { Router } from "express";
import { authenticate } from "../../middlewares/auth.js";
import { asyncHandler } from "../../utils/async-handler.js";
import {
  addWishlistItem,
  getWishlist,
  removeWishlistItem,
} from "./wishlist.controller.js";

export const wishlistRouter = Router();

wishlistRouter.get("/", authenticate, asyncHandler(getWishlist));
wishlistRouter.put("/:id", authenticate, asyncHandler(addWishlistItem));
wishlistRouter.delete("/:id", authenticate, asyncHandler(removeWishlistItem));
// wishlist added