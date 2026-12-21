import cors, { type CorsOptions } from "cors";
import { env } from "../config/env.js";
import { AppError } from "../utils/app-error.js";

const corsOptions: CorsOptions = {
  origin: (origin, callback) => {
    // Requests without an Origin header are not browser CORS requests
    // (for example server-to-server calls and basic health probes).
    if (!origin || origin === env.CLIENT_URL) {
      callback(null, true);
      return;
    }

    callback(new AppError(403, "FORBIDDEN", "Origin is not allowed by CORS."));
  },
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "X-Request-Id"],
  exposedHeaders: ["X-Request-Id", "Content-Disposition"],
  // The approved architecture sends API auth in a Bearer header, so
  // cross-origin cookies/credentials are not enabled.
  credentials: false,
  maxAge: 86_400,
  optionsSuccessStatus: 204,
};

export const corsMiddleware = cors(corsOptions);
