import "dotenv/config";
import type { Server } from "node:http";
import app from "./app.js";
import { env } from "./config/env.js";
import { connectDatabase } from "./config/database.js";
import mongoose from "mongoose";

const startServer = async (): Promise<void> => {
  try {
    // Connect to MongoDB before starting the HTTP server.
    await connectDatabase();

    const server: Server = app.listen(env.PORT, () => {
      console.log(
        `Bechedaw server listening on http://localhost:${env.PORT}`,
      );
    });

    let isShuttingDown = false;

    const shutdown = (signal: NodeJS.Signals): void => {
      if (isShuttingDown) return;

      isShuttingDown = true;

      console.log(`${signal} received. Closing server...`);

      server.close(async (error) => {
        if (error) {
          console.error("Failed to close HTTP server:", error);
          process.exitCode = 1;
        }

        try {
          await mongoose.disconnect();
          console.log("MongoDB disconnected successfully.");
        } catch (disconnectError) {
          console.error(
            "Failed to disconnect MongoDB cleanly:",
            disconnectError,
          );
          process.exitCode = 1;
        }
      });
    };

    process.on("SIGINT", () => shutdown("SIGINT"));
    process.on("SIGTERM", () => shutdown("SIGTERM"));
  } catch (error) {
    console.error("Server startup failed:", error);
    process.exit(1);
  }
};

void startServer();