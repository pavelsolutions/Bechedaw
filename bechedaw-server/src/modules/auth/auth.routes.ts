import { Router } from "express";
import { authenticate } from "../../middlewares/auth.js";
import { getCurrentUser } from "./auth.controller.js";

export const authRouter = Router();

authRouter.get("/me", authenticate, getCurrentUser);
