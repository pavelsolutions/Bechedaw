import { Router } from "express";
import { authenticate, requireRoles } from "../../middlewares/auth.js";
import { validate } from "../../middlewares/validate.js";
import { asyncHandler } from "../../utils/async-handler.js";
import {
  createCategory,
  deleteCategory,
  getCategory,
  listCategories,
  updateCategory,
} from "./category.controller.js";
import { createCategorySchema, updateCategorySchema } from "./category.schemas.js";

export const categoryRouter = Router();

categoryRouter.get("/", asyncHandler(listCategories));
categoryRouter.get("/:id", asyncHandler(getCategory));
categoryRouter.post(
  "/",
  authenticate,
  requireRoles("admin"),
  validate(createCategorySchema),
  asyncHandler(createCategory),
);
categoryRouter.patch(
  "/:id",
  authenticate,
  requireRoles("admin"),
  validate(updateCategorySchema),
  asyncHandler(updateCategory),
);
categoryRouter.delete(
  "/:id",
  authenticate,
  requireRoles("admin"),
  asyncHandler(deleteCategory),
);

// category update 