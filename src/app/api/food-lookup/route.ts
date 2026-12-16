// USDA FoodData Central lookup (owner, Dec 12: real numbers, never guessed; Dec 15: micros too, all free). Two asks:
//   ?q=chicken breast  → generic foods ("egg", "white rice") with values per 100 g and common portions ("1 large").
//   ?upc=012345678905  → a packaged food by its barcode (USDA Branded Foods), when Open Food Facts doesn't have it.
// Uses FDC_API_KEY from the server's env when set (free, 1,000 lookups an hour, https://fdc.nal.usda.gov/api-key-signup),
// otherwise USDA's shared DEMO_KEY, which is rate-limited.
import { MICROS } from "@/lib/micros";
import type { Micros } from "@/lib/types";

export const runtime = "nodejs";

type FdcNutrient = { nutrientNumber?: string; nutrientName?: string; unitName?: string; value?: number };
type FdcFood = {
  description?: string; dataType?: string; brandOwner?: string; brandName?: string; gtinUpc?: string; servingSize?: number; servingSizeUnit?: string; householdServingFullText?: string;
  foodNutrients?: FdcNutrient[]; foodMeasures?: { disseminationText?: string; gramWeight?: number }[];
};

const num = (f: FdcFood, nos: string[]) => {
  const n = f.foodNutrients?.find((x) => x.nutrientNumber && nos.includes(x.nutrientNumber) && (x.unitName ?? "").toUpperCase() !== "KJ");
  return typeof n?.value === "number" ? n.value : null;
};
const micros = (f: FdcFood): Micros => {
  const m: Micros = {};
  for (const d of MICROS) { const v = num(f, d.usda); if (v !== null) m[d.k] = v; }
  return m;
};
const nice = (s: string) => s.charAt(0) + s.slice(1).toLowerCase();
const KEY = () => process.env.FDC_API_KEY || "DEMO_KEY";

async function search(query: string, types: string, size = 8): Promise<FdcFood[] | { error: string }> {
  const url = `https://api.nal.usda.gov/fdc/v1/foods/search?api_key=${KEY()}&query=${encodeURIComponent(query)}&pageSize=${size}&dataType=${encodeURIComponent(types)}`;
  const res = await fetch(url, { next: { revalidate: 86400 }, signal: AbortSignal.timeout(9000) });
  if (!res.ok) return { error: `usda ${res.status}` };
  return ((await res.json()) as { foods?: FdcFood[] }).foods ?? [];
}

export async function GET(req: Request) {
  const sp = new URL(req.url).searchParams;
  const upc = (sp.get("upc") ?? "").replace(/\D/g, "").slice(0, 14);
  try {
    if (upc.length >= 8) {
      // Branded foods carry the label per 100 g plus the label's serving size.
      const foods = await search(upc, "Branded", 5);
      if ("error" in foods) return Response.json({ product: null, error: foods.error });
      const strip = (s?: string) => (s ?? "").replace(/^0+/, "");
      const f = foods.find((x) => strip(x.gtinUpc) === strip(upc));
      const kcal = f ? num(f, ["208", "957", "958"]) : null;
      if (!f || kcal === null || !f.description) return Response.json({ product: null });
      const g = f.servingSizeUnit && /^(g|grm|ml|mlt)$/i.test(f.servingSizeUnit) ? f.servingSize ?? null : null;
      return Response.json({ product: {
        name: nice(f.description), brand: f.brandName || f.brandOwner || undefined,
        per100: { kcal, protein: num(f, ["203"]) ?? 0, carbs: num(f, ["205"]) ?? 0, fat: num(f, ["204"]) ?? 0, micros: micros(f) },
        servingGrams: g, servingText: f.householdServingFullText || (g ? `${g} g` : null),
      } });
    }
    const q = sp.get("q")?.trim().slice(0, 80) ?? "";
    if (q.length < 2) return Response.json({ hit: null });
    const found = await search(q, "Survey (FNDDS),Foundation,SR Legacy");
    if ("error" in found) return Response.json({ hit: null, error: found.error });
    // Prefer Survey (FNDDS): everyday foods as eaten, with household portions.
    const foods = found.sort((a, b) => Number(b.dataType === "Survey (FNDDS)") - Number(a.dataType === "Survey (FNDDS)"));
    for (const f of foods) {
      const kcal = num(f, ["208", "957", "958"]);
      if (kcal === null || !f.description) continue;
      const hit = {
        name: nice(f.description),
        per100: { kcal, protein: num(f, ["203"]) ?? 0, carbs: num(f, ["205"]) ?? 0, fat: num(f, ["204"]) ?? 0, micros: micros(f) },
        portions: (f.foodMeasures ?? []).filter((m) => m.gramWeight && m.disseminationText && !/quantity not specified/i.test(m.disseminationText))
          .map((m) => ({ label: m.disseminationText!, grams: m.gramWeight! })).slice(0, 8),
      };
      return Response.json({ hit });
    }
    return Response.json({ hit: null });
  } catch {
    return Response.json({ hit: null, product: null, error: "unreachable" });
  }
}
