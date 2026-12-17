import type { RequestHandler } from "express";
import type { ApiErrorResponse } from "../types/api.js";

export const notFoundHandler: RequestHandler = (_req, res) => {
  const requestId =
    typeof res.locals.requestId === "string"
      ? res.locals.requestId
      : undefined;

  const body: ApiErrorResponse = {
    success: false,
    error: {
      code: "NOT_FOUND",
      message: "The requested endpoint was not found.",
    },
    ...(requestId ? { requestId } : {}),
  };

  res.status(404).json(body);
};
