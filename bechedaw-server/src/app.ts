import express from "express";
import { corsMiddleware } from "./middlewares/cors.js";
import { errorHandler } from "./middlewares/error-handler.js";
import { notFoundHandler } from "./middlewares/not-found.js";
import { apiRateLimiter } from "./middlewares/rate-limit.js";
import { requestId } from "./middlewares/request-id.js";
import { securityHeaders } from "./middlewares/security-headers.js";
import { healthRouter } from "./modules/health/health.routes.js";

const app = express();

app.disable("x-powered-by");

// Attach a request ID early so errors and responses can be traced.
app.use(requestId);

// Security headers and exact-origin CORS.
app.use(securityHeaders);
app.use(corsMiddleware);

// Global MVP rate limiting for all API requests.
app.use(apiRateLimiter);

// Parse JSON request bodies with a safe size limit.
app.use(express.json({ limit: "1mb" }));

// Infrastructure route: confirms the API process is running.
app.use("/health", healthRouter);

// Unknown routes return a consistent JSON 404 response.
app.use(notFoundHandler);

// Central error handler must always be mounted last.
app.use(errorHandler);

export default app;

