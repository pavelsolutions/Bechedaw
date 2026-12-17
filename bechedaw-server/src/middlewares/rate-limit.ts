import { rateLimit } from "express-rate-limit";
import type { ApiErrorResponse } from "../types/api.js";

const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const RATE_LIMIT_MAX_REQUESTS = 100;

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
