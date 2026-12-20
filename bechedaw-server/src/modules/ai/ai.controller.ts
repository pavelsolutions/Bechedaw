import type { Request, Response } from "express";
import mongoose from "mongoose";
import { env } from "../../config/env.js";
import { AppError } from "../../utils/app-error.js";

// Ai Assistant
export const chatWithAssistant = async (
  req: Request,
  res: Response,
): Promise<void> => {
  if (!env.GEMINI_API_KEY) {
    throw new AppError(
      503,
      "AI_UNAVAILABLE",
      "Bechedaw Assistant is not configured.",
    );
  }

  const listings = await mongoose.connection
    .collection("listings")
    .find(
      { status: "approved" },
      {
        projection: {
          title: 1,
          description: 1,
          price: 1,
          condition: 1,
          location: 1,
          categoryId: 1,
          _id: 1,
        },
      },
    )
    .limit(30)
    .toArray();

  const safeListings = listings.map((listing) => ({
    id: listing._id.toHexString(),
    title: listing.title,
    description: listing.description,
    price: listing.price,
    condition: listing.condition,
    location: listing.location,
  }));

  const prompt = [
    "You are Bechedaw Assistant for a Bangladesh pre-owned marketplace.",
    "Only recommend products from the JSON inventory below.",
    "Never invent listings, prices, availability, or seller details.",
    "If no listing matches, say that clearly and suggest another category.",
    "Answer in concise, helpful text.",
    `Inventory: ${JSON.stringify(safeListings)}`,
    `User request: ${req.body.message}`,
  ].join("\n");

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${env.GEMINI_MODEL}:generateContent?key=${env.GEMINI_API_KEY}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [{ role: "user", parts: [{ text: prompt }] }],
      }),
    },
  );

  if (!response.ok) {
    throw new AppError(
      502,
      "AI_UNAVAILABLE",
      "Bechedaw Assistant could not answer right now.",
    );
  }

  const payload = (await response.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
  };
  const answer =
    payload.candidates?.[0]?.content?.parts
      ?.map((part) => part.text)
      .filter(Boolean)
      .join("\n") ??
    "I could not find a suitable answer right now.";

  res.status(200).json({
    success: true,
    data: { answer },
  });
};
