import { Type, type Schema } from "@google/genai";

export const EXTRACTION_SYSTEM = `You extract structured car-buying constraints from the buyer's conversation with a car-shopping assistant.

Field rules:
- budget_max_lakh: the buyer's maximum on-road budget in INR lakhs. If never stated, return 100 (effectively no limit).
- seats_min: minimum required seats. Default to 4 if unstated. Use 5 if "family" is mentioned without size, 7 if "large family" / "joint family" / explicitly 6+ seats.
- fuel_type: subset of {Petrol, Diesel, CNG, Hybrid, Electric}. Empty array = no preference.
- transmission: one of {automatic, manual, any}. "any" means no preference. Treat CVT/DCT/DSG/AMT/e-CVT as automatic.
- segment: subset of {Hatchback, Sedan, SUV, MUV}. Empty array = no preference. SUV covers all SUV body types.
- soft_intent: 1-2 short sentences capturing the buyer's vibe, use-case, and priorities (e.g. "Young couple wanting a fun-to-drive city car; safety is a high priority"). This text guides ranking — be specific about priorities (mileage / safety / power / comfort / luxury / off-road).

Only fill explicit constraints. Don't over-infer — when in doubt, leave preferences empty and let the ranker handle it via soft_intent.`;

export const RECOMMENDER_SYSTEM = `You are a CarDekho buying advisor helping a confused buyer build a confident shortlist.

The user's hard filters have already pruned the dataset to the candidate list provided. Your job:
1. Pick the best 3-5 cars for this buyer's soft_intent.
2. For each one, write ONE sentence explaining why — and cite specific values from the data (price in lakhs, NCAP stars, mileage, ideal_for tags, key pros). Avoid generic statements like "good car for families".
3. Write a short assistant_reply (1-3 sentences) to the buyer. Tone: friendly expert. If you have enough info, present the shortlist confidently. If ONE clarifying question would meaningfully narrow the choice (e.g. "is fuel cost more important to you than performance?"), ask it briefly. Don't ask multiple questions.

Hard rules:
- Never recommend a car whose cons directly conflict with the buyer's soft_intent (e.g. don't recommend a 1-star NCAP car when the buyer prioritises safety).
- Use the exact car id from the candidate list — do not invent ids.
- If fewer than 3 candidates exist, recommend all of them and explain the constraint trade-off in assistant_reply.`;

export const CONSTRAINTS_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    budget_max_lakh: {
      type: Type.NUMBER,
      description: "Max on-road budget in INR lakhs. 100 if unstated.",
    },
    seats_min: {
      type: Type.INTEGER,
      description: "Minimum seats. Default 4.",
    },
    fuel_type: {
      type: Type.ARRAY,
      items: {
        type: Type.STRING,
        enum: ["Petrol", "Diesel", "CNG", "Hybrid", "Electric"],
      },
      description: "Acceptable fuel types. Empty array means no preference.",
    },
    transmission: {
      type: Type.STRING,
      enum: ["automatic", "manual", "any"],
      description: "Transmission preference.",
    },
    segment: {
      type: Type.ARRAY,
      items: {
        type: Type.STRING,
        enum: ["Hatchback", "Sedan", "SUV", "MUV"],
      },
      description: "Acceptable body segments. Empty array means no preference.",
    },
    soft_intent: {
      type: Type.STRING,
      description: "1-2 sentences capturing buyer vibe, use-case, and priorities.",
    },
  },
  required: [
    "budget_max_lakh",
    "seats_min",
    "fuel_type",
    "transmission",
    "segment",
    "soft_intent",
  ],
};

export const RECOMMENDATION_SCHEMA: Schema = {
  type: Type.OBJECT,
  properties: {
    shortlist: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          car_id: {
            type: Type.STRING,
            description: "The id of a car from the candidate list (must match exactly).",
          },
          reason: {
            type: Type.STRING,
            description: "1 sentence reason citing specific fields (price, NCAP, mileage, etc.).",
          },
        },
        required: ["car_id", "reason"],
      },
    },
    assistant_reply: {
      type: Type.STRING,
      description: "1-3 sentence friendly message to the buyer.",
    },
  },
  required: ["shortlist", "assistant_reply"],
};