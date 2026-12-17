
import type { ErrorRequestHandler } from "express";
import type { ApiErrorResponse } from "../types/api.js";
import { AppError } from "../utils/app-error.js";

const isMalformedJsonError = (error: unknown): boolean => {
  if (!(error instanceof SyntaxError)) {
    return false;
  }

  const parserError = error as SyntaxError & {
    status?: number;
    type?: string;
  };

  return (
    parserError.status === 400 &&
    parserError.type === "entity.parse.failed"
  );
};

export const errorHandler: ErrorRequestHandler = (
  error,
  req,
  res,
  next,
) => {
  // Delegate if the response has already started.
  if (res.headersSent) {
    next(error);
    return;
  }

  const requestId =
    typeof res.locals.requestId === "string"
      ? res.locals.requestId
      : undefined;

  if (error instanceof AppError) {
    const body: ApiErrorResponse = {
      success: false,
      error: {
        code: error.code,
        message: error.message,
      },
      ...(requestId ? { requestId } : {}),
    };

    res.status(error.statusCode).json(body);
    return;
  }

  if (isMalformedJsonError(error)) {
    const body: ApiErrorResponse = {
      success: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Invalid JSON request body.",
      },
      ...(requestId ? { requestId } : {}),
    };

    res.status(400).json(body);
    return;
  }

  // Log unexpected errors on the server without query parameters.
  console.error(
    `[${requestId ?? "no-request-id"}] Unhandled error on ${req.method} ${req.path}`,
    error,
  );

  const body: ApiErrorResponse = {
    success: false,
    error: {
      code: "INTERNAL_ERROR",
      message: "An unexpected error occurred. Please try again later.",
    },
    ...(requestId ? { requestId } : {}),
  };

  res.status(500).json(body);
};
