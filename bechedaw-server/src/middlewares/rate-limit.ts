import { rateLimit } from "express-rate-limit";
import type { ApiErrorResponse } from "../types/api.js";

const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
// Dashboards load several endpoints per tab, so keep the global limit generous
// enough for normal browsing and admin moderation during a 15-minute window.
const RATE_LIMIT_MAX_REQUESTS = 1000;

export const apiRateLimiter = rateLimit({
  windowMs: RATE_LIMIT_WINDOW_MS,
  limit: RATE_LIMIT_MAX_REQUESTS,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  handler: (_req, res) => {
    const requestId =
      typeof res.locals.requestId === "string"
        ? res.locals.requestId
        : undefined;

    const body: ApiErrorResponse = {
      success: false,
      error: {
        code: "RATE_LIMITED",
        message: "Too many requests. Please try again later.",
      },
      ...(requestId ? { requestId } : {}),
    };

    res.status(429).json(body);
  },
});
