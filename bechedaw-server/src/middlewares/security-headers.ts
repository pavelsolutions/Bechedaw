import type { RequestHandler } from "express";
import * as helmetModule from "helmet";

type HelmetFactory = () => RequestHandler;

const helmet = (
  (helmetModule as unknown as { default?: unknown }).default ?? helmetModule
) as unknown as HelmetFactory;

export const securityHeaders = helmet();
