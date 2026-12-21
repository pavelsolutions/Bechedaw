import express from "express";
import { connectDatabase } from "./config/database.js";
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
import { analyticsRouter } from "./modules/analytics/analytics.routes.js";
import { aiRouter } from "./modules/ai/ai.routes.js";
import {
  paymentRouter,
  stripeWebhookRouter,
} from "./modules/payment/payment.routes.js";

const app = express();

app.disable("x-powered-by");

// Accept both root routes (for example /listings) and /api-prefixed routes
// (for example /api/listings), so deployments can be configured with either.
app.use((req, _res, next) => {
  if (req.url === "/api" || req.url.startsWith("/api/") || req.url.startsWith("/api?")) {
    req.url = req.url.slice(4) || "/";
    if (req.url.startsWith("?")) {
      req.url = `/${req.url}`;
    }
  }
  next();
});

// Attach a request ID early so errors and responses can be traced.
app.use(requestId);

// Security headers and exact-origin CORS.
app.use(securityHeaders);
app.use(corsMiddleware);

// Global MVP rate limiting for all API requests.
app.use(apiRateLimiter);

// Friendly root response so visiting the deployed API URL does not 404.
app.get("/", (_req, res) => {
  res.json({
    success: true,
    name: "Bechedaw API",
    status: "ok",
    health: "/health/ready",
    endpoints: [
      "/health",
      "/auth",
      "/users",
      "/categories",
      "/listings",
      "/orders",
      "/reviews",
      "/wishlist",
      "/seller-applications",
      "/analytics",
      "/payments",
      "/ai",
    ],
  });
});

// Connect lazily on first request for serverless runtimes. In a long-running
// process server.ts connects before listening, so this resolves immediately.
app.use(async (_request, _response, next) => {
  try {
    await connectDatabase();
    next();
  } catch (error) {
    next(error);
  }
});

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
app.use("/analytics", analyticsRouter);
app.use("/ai", aiRouter);
app.use("/payments", paymentRouter);

// Unknown routes return a consistent JSON 404 response.
app.use(notFoundHandler);

// Central error handler must always be mounted last.
app.use(errorHandler);

export default app;

