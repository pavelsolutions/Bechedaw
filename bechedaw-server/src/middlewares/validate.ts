import type { RequestHandler } from "express";
import type { ZodType } from "zod";
import { AppError } from "../utils/app-error.js";

type RequestSource = "body" | "params" | "query";

export const validate = <T>(
  schema: ZodType<T>,
  source: RequestSource = "body",
): RequestHandler => {
  return (req, _res, next) => {
    const result = schema.safeParse(req[source]);

    if (!result.success) {
      const details = result.error.issues.map((issue) => ({
        field: issue.path.join(".") || source,
        message: issue.message,
      }));

      next(
        new AppError(
          400,
          "VALIDATION_ERROR",
          "Request validation failed.",
          details,
        ),
      );
      return;
    }

    if (source === "body") {
      req.body = result.data;
    } else if (source === "params") {
      req.params = result.data as typeof req.params;
    } else {
      req.query = result.data as typeof req.query;
    }

    next();
  };
};
