import { GoogleGenAI, type Content } from "@google/genai";
import { z } from "zod";
import type { Car, ChatMessage, Constraints, Recommendation } from "@/lib/types";
import {
  CONSTRAINTS_SCHEMA,
  EXTRACTION_SYSTEM,
  RECOMMENDATION_SCHEMA,
  RECOMMENDER_SYSTEM,
} from "@/lib/prompts";

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
  // Don't throw at import time — let the route handler return a clean 500.
  console.warn("[gemini] GEMINI_API_KEY is not set");
}
const ai = new GoogleGenAI({ apiKey: apiKey ?? "" });

const MODEL = "gemini-2.5-flash";

const ConstraintsZ = z.object({
  budget_max_lakh: z.number().positive(),
  seats_min: z.number().int().min(1).max(9),
  fuel_type: z.array(z.enum(["Petrol", "Diesel", "CNG", "Hybrid", "Electric"])),
  transmission: z.enum(["automatic", "manual", "any"]),
  segment: z.array(z.enum(["Hatchback", "Sedan", "SUV", "MUV"])),
  soft_intent: z.string(),
});

const RecommendationZ = z.object({
  shortlist: z.array(z.object({ car_id: z.string(), reason: z.string() })),
  assistant_reply: z.string(),
});

function toGeminiContents(messages: ChatMessage[]): Content[] {
  return messages.map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content }],
  }));
}

function parseJsonResponse(text: string | undefined): unknown {
  if (!text) throw new Error("Empty response from Gemini");
  return JSON.parse(text);
}

export async function extractConstraints(messages: ChatMessage[]): Promise<Constraints> {
  const response = await ai.models.generateContent({
    model: MODEL,
    contents: toGeminiContents(messages),
    config: {
      systemInstruction: EXTRACTION_SYSTEM,
      responseMimeType: "application/json",
      responseSchema: CONSTRAINTS_SCHEMA,
      temperature: 0.1,
    },
  });
  return ConstraintsZ.parse(parseJsonResponse(response.text));
}

function compactCarForPrompt(c: Car) {
  return {
    id: c.id,
    name: `${c.make} ${c.model} ${c.variant}`,
    segment: c.segment,
    price_lakh: c.price_lakh,
    fuel: c.fuel_type,
    transmission: c.transmission,
    mileage_kmpl: c.mileage_kmpl,
    seats: c.seats,
    ncap_rating: c.ncap_rating,
    boot_space_l: c.boot_space_l,
    key_features: c.key_features,
    pros: c.pros,
    cons: c.cons,
    ideal_for: c.ideal_for,
  };
}

export async function rankAndExplain(
  messages: ChatMessage[],
  candidates: Car[],
  softIntent: string,
): Promise<Recommendation> {
  const candidateBlock = candidates.map(compactCarForPrompt);
  const contextTurn: Content = {
    role: "user",
    parts: [
      {
        text: [
          `BUYER SOFT INTENT: ${softIntent || "(not yet specified)"}`,
          "",
          `CANDIDATE CARS (${candidateBlock.length} cars passed the hard filters; pick 3-5):`,
          "```json",
          JSON.stringify(candidateBlock, null, 2),
          "```",
        ].join("\n"),
      },
    ],
  };

  const response = await ai.models.generateContent({
    model: MODEL,
    contents: [...toGeminiContents(messages), contextTurn],
    config: {
      systemInstruction: RECOMMENDER_SYSTEM,
      responseMimeType: "application/json",
      responseSchema: RECOMMENDATION_SCHEMA,
      temperature: 0.3,
    },
  });

  return RecommendationZ.parse(parseJsonResponse(response.text));
}