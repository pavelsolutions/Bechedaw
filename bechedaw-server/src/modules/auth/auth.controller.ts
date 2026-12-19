import type { Request, Response } from "express";
import type { AuthContext } from "../../middlewares/auth.js";

export const getCurrentUser = (_req: Request, res: Response): void => {
  const auth = res.locals.auth as AuthContext;

  res.status(200).json({
    success: true,
    data: auth,
  });
};
