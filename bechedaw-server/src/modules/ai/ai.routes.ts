import { Router } from "express";
import { validate } from "../../middlewares/validate.js";
import { asyncHandler } from "../../utils/async-handler.js";
import { chatWithAssistant } from "./ai.controller.js";
import { aiChatSchema } from "./ai.schemas.js";

export const aiRouter = Router();

aiRouter.post(
  "/chat",
  validate(aiChatSchema),
  asyncHandler(chatWithAssistant),
);
