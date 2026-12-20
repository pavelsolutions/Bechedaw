import type { RequestHandler } from "express";
import { createRemoteJWKSet, jwtVerify } from "jose";
import mongoose, { Types } from "mongoose";
import { env } from "../config/env.js";
import { AppError } from "../utils/app-error.js";

export type AuthRole = "admin" | "user" | "seller";

export interface AuthContext {
  userId: string;
  role: AuthRole;
  sellerStatus?: "pending" | "approved" | "rejected";
}

const jwks = createRemoteJWKSet(new URL(env.JWKS_URL));
// JWT Implemnted 

export const authenticate: RequestHandler = async (req, _res, next) => {
  const authorization = req.header("authorization");
  const [scheme, token] = authorization?.trim().split(/\s+/, 2) ?? [];

  if (scheme?.toLowerCase() !== "bearer" || !token) {
    next(new AppError(401, "UNAUTHORIZED", "Authentication is required."));
    return;
  }

  try {
    const options: Parameters<typeof jwtVerify>[2] = {};

    if (env.JWT_ISSUER) {
      options.issuer = env.JWT_ISSUER;
    }
    if (env.JWT_AUDIENCE) {
      options.audience = env.JWT_AUDIENCE;
    }

    const { payload } = await jwtVerify(token, jwks, options);
    if (typeof payload.sub !== "string" || payload.sub.length === 0) {
      throw new AppError(
        401,
        "UNAUTHORIZED",
        "Authentication token has no user identity.",
      );
    }

    if (!Types.ObjectId.isValid(payload.sub)) {
      throw new AppError(
        401,
        "UNAUTHORIZED",
        "Authentication token identity is invalid.",
      );
    }

    const user = await mongoose.connection.collection("users").findOne(
      { _id: new Types.ObjectId(payload.sub) },
      { projection: { role: 1, sellerStatus: 1, isBanned: 1 } },
    );

    if (!user) {
      throw new AppError(
        401,
        "UNAUTHORIZED",
        "Authenticated user no longer exists.",
      );
    }
    if (user.isBanned === true) {
      throw new AppError(
        403,
        "FORBIDDEN",
        "This account has been banned.",
      );
    }

    const role = user.role as AuthRole;
    const context: AuthContext = {
      userId: user._id.toHexString(),
      role,
      ...(user.sellerStatus
        ? {
            sellerStatus: user.sellerStatus as
              | "pending"
              | "approved"
              | "rejected",
          }
        : {}),
    };

    _res.locals.auth = context;
    next();
  } catch (error) {
    if (error instanceof AppError) {
      next(error);
      return;
    }

    next(new AppError(401, "UNAUTHORIZED", "Invalid or expired token."));
  }
};

export const requireRoles =
  (...allowedRoles: AuthRole[]): RequestHandler =>
  (_req, res, next) => {
    const auth = res.locals.auth as AuthContext | undefined;

    if (!auth || !allowedRoles.includes(auth.role)) {
      next(new AppError(403, "FORBIDDEN", "You cannot access this resource."));
      return;
    }

    next();
  };

export const requireApprovedSeller: RequestHandler = (_req, res, next) => {
  const auth = res.locals.auth as AuthContext | undefined;

  if (
    auth?.role !== "seller" ||
    auth.sellerStatus !== "approved"
  ) {
    next(
      new AppError(
        403,
        "FORBIDDEN",
        "An approved seller account is required.",
      ),
    );
    return;
  }

  next();
};
