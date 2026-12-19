import express from "express";
import { corsMiddleware } from "./middlewares/cors.js";
import { errorHandler } from "./middlewares/error-handler.js";
import { notFoundHandler } from "./middlewares/not-found.js";
import { apiRateLimiter } from "./middlewares/rate-limit.js";
import { requestId } from "./middlewares/request-id.js";
import { securityHeaders } from "./middlewares/security-headers.js";
import { healthRouter } from "./modules/health/health.routes.js";
import { authRouter } from "./modules/auth/auth.routes.js";
import { userRouter } from "./modules/user/user.routes.js";
import {
  sellerApplicationAdminRouter,
  sellerApplicationRouter,
} from "./modules/seller-application/seller-application.routes.js";
import { categoryRouter } from "./modules/category/category.routes.js";
import {
  listingAdminRouter,
  listingRouter,
} from "./modules/listing/listing.routes.js";
import { orderRouter } from "./modules/order/order.routes.js";
import { reviewRouter } from "./modules/review/review.routes.js";
import { wishlistRouter } from "./modules/wishlist/wishlist.routes.js";
import { adminRouter } from "./modules/admin/admin.routes.js";
import { aiRouter } from "./modules/ai/ai.routes.js";
import {
  paymentRouter,
  stripeWebhookRouter,
} from "./modules/payment/payment.routes.js";

const app = express();

app.disable("x-powered-by");

// Attach a request ID early so errors and responses can be traced.
app.use(requestId);

// Security headers and exact-origin CORS.
app.use(securityHeaders);
app.use(corsMiddleware);

// Global MVP rate limiting for all API requests.
app.use(apiRateLimiter);

app.use("/payments/webhook", stripeWebhookRouter);

// Parse JSON request bodies with a safe size limit.
app.use(express.json({ limit: "1mb" }));

// Infrastructure route: confirms the API process is running.
app.use("/health", healthRouter);
app.use("/auth", authRouter);
app.use("/users", userRouter);
app.use("/seller-applications", sellerApplicationRouter);
app.use("/categories", categoryRouter);
app.use("/listings", listingRouter);
app.use("/admin/listings", listingAdminRouter);
app.use("/orders", orderRouter);
app.use("/reviews", reviewRouter);
app.use("/wishlist", wishlistRouter);
app.use("/admin/seller-applications", sellerApplicationAdminRouter);
app.use("/admin", adminRouter);
app.use("/ai", aiRouter);
app.use("/payments", paymentRouter);

// Unknown routes return a consistent JSON 404 response.
app.use(notFoundHandler);

// Central error handler must always be mounted last.
app.use(errorHandler);

export default app;

