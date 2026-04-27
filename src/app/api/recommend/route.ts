import { NextRequest } from "next/server";
import { z } from "zod";
import { filterCars } from "@/lib/cars";
import { extractConstraints, rankAndExplain } from "@/lib/gemini";
import type { Constraints } from "@/lib/types";

function describeActiveConstraints(c: Constraints): string {
  const parts: string[] = [];
  if (c.budget_max_lakh < 100) parts.push(`budget ≤ ₹${c.budget_max_lakh} lakhs`);
  if (c.seats_min > 4) parts.push(`at least ${c.seats_min} seats`);
  if (c.fuel_type.length) parts.push(`fuel type ${c.fuel_type.join(" or ")}`);
  if (c.transmission !== "any") parts.push(`${c.transmission} transmission`);
  if (c.segment.length) parts.push(c.segment.join(" or "));
  return parts.join(", ");
}

function buildRelaxationHint(c: Constraints): string {
  const options: string[] = [];
  if (c.budget_max_lakh < 100) options.push("stretch the budget");
  if (c.seats_min > 4) options.push("accept fewer seats");
  if (c.fuel_type.length) options.push("open up to other fuel types");
  if (c.transmission !== "any") options.push("be flexible on transmission");
  if (c.segment.length) options.push("consider another body type");
  return options.join(", or ");
}

function buildEmptyCandidatesReply(c: Constraints): string {
  const summary = describeActiveConstraints(c);
  const hint = buildRelaxationHint(c);
  if (!summary) {
    return "I couldn't find any cars in the dataset that match. Could you tell me a bit more about what you're looking for?";
  }
  if (!hint) {
    return `No cars match: ${summary}. Could you relax one of these constraints?`;
  }
  return `No cars match all of: ${summary}. Could you ${hint}?`;
}

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const RequestZ = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string().min(1),
      }),
    )
    .min(1),
});

export async function POST(req: NextRequest) {
  if (!process.env.GEMINI_API_KEY) {
    return Response.json(
      { error: "GEMINI_API_KEY is not configured on the server." },
      { status: 500 },
    );
  }

  let parsed;
  try {
    parsed = RequestZ.parse(await req.json());
  } catch (err) {
    return Response.json(
      { error: "Invalid request body", details: err instanceof Error ? err.message : String(err) },
      { status: 400 },
    );
  }

  try {
    const constraints = await extractConstraints(parsed.messages);
    const candidates = filterCars(constraints);

    if (candidates.length === 0) {
      return Response.json({
        shortlist: [],
        assistant_reply: buildEmptyCandidatesReply(constraints),
        debug: { constraints, candidate_count: 0 },
      });
    }

    const result = await rankAndExplain(parsed.messages, candidates, constraints.soft_intent);
    return Response.json({
      ...result,
      debug: { constraints, candidate_count: candidates.length },
    });
  } catch (err) {
    console.error("[/api/recommend]", err);
    return Response.json(
      {
        error: "Recommendation failed",
        message: err instanceof Error ? err.message : String(err),
      },
      { status: 500 },
    );
  }
}