import { randomUUID } from "node:crypto";
import type { RequestHandler } from "express";

const SAFE_REQUEST_ID_PATTERN = /^[A-Za-z0-9._-]{1,100}$/;

export const requestId: RequestHandler = (req, res, next) => {
  const incomingRequestId = req.header("x-request-id")?.trim();
  const id =
    incomingRequestId && SAFE_REQUEST_ID_PATTERN.test(incomingRequestId)
      ? incomingRequestId
      : randomUUID();

  res.locals.requestId = id;
  res.setHeader("X-Request-Id", id);
  next();
};
