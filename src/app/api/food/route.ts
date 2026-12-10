import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { adminClient, caller, json } from "@/lib/server";

// Food recognition (owner, Dec 10): a photo of a meal or drink, or a few words ("chicken, rice and broccoli"),
// → each item with a serving and its calories, protein, carbs and fat. Needs ANTHROPIC_API_KEY on the server
// (never in the app). When accounts are switched on, only signed-in people can use it.
export const runtime = "nodejs";
export const maxDuration = 60;

const Item = z.object({
  name: z.string().describe("Short food or drink name, e.g. 'Grilled chicken breast'"),
  serving: z.string().describe("How much, in plain words, e.g. '1 cup', '6 oz', '1 medium', '16 oz bottle'"),
  kcal: z.number().describe("Calories for that serving"),
  protein: z.number().describe("Grams of protein"),
  carbs: z.number().describe("Grams of carbohydrate"),
  fat: z.number().describe("Grams of fat"),
});
const Result = z.object({
  items: z.array(Item).describe("Every food and drink you can see or that was described; empty if none"),
  note: z.string().describe("One short sentence: anything uncertain (portion size, hidden oil), or empty"),
});

const SYSTEM = `You estimate nutrition for a fitness app's food log.
List each food and drink separately with a realistic serving for what is shown or described, then calories, protein, carbs and fat for that serving, using typical values (USDA-style).
If a package label or nutrition facts panel is readable, use its numbers. If portion size is unclear, assume a normal single serving and say so in the note.
If there is no food or drink, return no items and say so in the note. Round calories to the nearest 5 and grams to whole numbers.`;

const MAX_IMAGE = 4_000_000; // base64 characters (~3 MB image)

export async function POST(req: Request) {
  if (!process.env.ANTHROPIC_API_KEY) return json({ error: "setup", message: "Food recognition isn't switched on yet." }, 503);
  if (adminClient() && !(await caller(req))) return json({ error: "signin", message: "Sign in to use food recognition." }, 401);

  let body: { image?: string; mediaType?: string; text?: string };
  try { body = await req.json(); } catch { return json({ error: "bad", message: "Couldn't read that." }, 400); }
  const text = (body.text ?? "").trim().slice(0, 500);
  const image = body.image && body.image.length <= MAX_IMAGE ? body.image : undefined;
  const mediaType = (["image/jpeg", "image/png", "image/webp", "image/gif"] as const).find((t) => t === body.mediaType) ?? "image/jpeg";
  if (!image && !text) return json({ error: "bad", message: body.image ? "That photo is too big." : "Add a photo or type what you had." }, 400);

  const content: Anthropic.ContentBlockParam[] = [];
  if (image) content.push({ type: "image", source: { type: "base64", media_type: mediaType, data: image } });
  content.push({ type: "text", text: text ? `What I had: ${text}` : "What's in this photo?" });

  const client = new Anthropic();
  try {
    // fallbacks: "default" re-runs a declined request on a suitable fallback model inside the same call.
    const response = await client.beta.messages.parse({
      model: "claude-opus-5-5",
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      max_tokens: 4000,
      system: SYSTEM,
      output_config: { effort: "low", format: zodOutputFormat(Result) },
      messages: [{ role: "user", content }],
    });
    if (response.stop_reason === "refusal" || !response.parsed_output) return json({ error: "none", message: "Couldn't read that one. Try another photo or type it." }, 422);
    return json(response.parsed_output);
  } catch (error) {
    if (error instanceof Anthropic.RateLimitError) return json({ error: "busy", message: "Busy right now. Try again in a minute." }, 429);
    if (error instanceof Anthropic.APIError) return json({ error: "api", message: "Food recognition hit a problem. Try again." }, 502);
    throw error;
  }
}
