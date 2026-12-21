import { Router } from "express";
import { authenticate, requireRoles } from "../../middlewares/auth.js";
import { validate } from "../../middlewares/validate.js";
import { asyncHandler } from "../../utils/async-handler.js";
import {
  createOrder,
  downloadOrderReceipt,
  getOwnedOrder,
  listMyOrders,
  listMySales,
  updateOrderStatus,
} from "./order.controller.js";
import { createOrderSchema, orderStatusSchema } from "./order.schemas.js";

export const orderRouter = Router();

orderRouter.post(
  "/",
  authenticate,
  validate(createOrderSchema),
  asyncHandler(createOrder),
);
orderRouter.get("/mine", authenticate, asyncHandler(listMyOrders));
orderRouter.get(
  "/sales",
  authenticate,
  requireRoles("seller"),
  asyncHandler(listMySales),
);
orderRouter.get(
  "/:id/receipt",
  authenticate,
  asyncHandler(downloadOrderReceipt),
);
orderRouter.get("/:id", authenticate, asyncHandler(getOwnedOrder));
orderRouter.patch(
  "/:id/status",
  authenticate,
  validate(orderStatusSchema),
  asyncHandler(updateOrderStatus),
);

// Order Api Accessed