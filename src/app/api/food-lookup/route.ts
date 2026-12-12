// USDA FoodData Central lookup (owner, Dec 12: real numbers, never guessed). Generic foods ("egg", "white rice")
// with values per 100 g and common portions ("1 large", "1 cup"). Uses FDC_API_KEY from the server's env when set
// (free at https://fdc.nal.usda.gov/api-key-signup), otherwise USDA's shared DEMO_KEY, which is rate-limited.
export const runtime = "nodejs";

type FdcNutrient = { nutrientNumber?: string; nutrientName?: string; unitName?: string; value?: number };
type FdcFood = { description?: string; dataType?: string; foodNutrients?: FdcNutrient[]; foodMeasures?: { disseminationText?: string; gramWeight?: number }[] };

const num = (f: FdcFood, nos: string[]) => {
  const n = f.foodNutrients?.find((x) => x.nutrientNumber && nos.includes(x.nutrientNumber) && (x.unitName ?? "").toUpperCase() !== "KJ");
  return n?.value ?? null;
};

export async function GET(req: Request) {
  const q = new URL(req.url).searchParams.get("q")?.trim().slice(0, 80) ?? "";
  if (q.length < 2) return Response.json({ hit: null });
  const key = process.env.FDC_API_KEY || "DEMO_KEY";
  const url = `https://api.nal.usda.gov/fdc/v1/foods/search?api_key=${key}&query=${encodeURIComponent(q)}&pageSize=8&dataType=${encodeURIComponent("Survey (FNDDS),Foundation,SR Legacy")}`;
  try {
    const res = await fetch(url, { next: { revalidate: 86400 } });
    if (!res.ok) return Response.json({ hit: null, error: `usda ${res.status}` });
    const data = (await res.json()) as { foods?: FdcFood[] };
    // Prefer Survey (FNDDS): everyday foods as eaten, with household portions.
    const foods = (data.foods ?? []).sort((a, b) => Number(b.dataType === "Survey (FNDDS)") - Number(a.dataType === "Survey (FNDDS)"));
    for (const f of foods) {
      const kcal = num(f, ["208", "957", "958"]);
      if (kcal === null || !f.description) continue;
      const hit = {
        name: f.description.charAt(0) + f.description.slice(1).toLowerCase(),
        per100: { kcal, protein: num(f, ["203"]) ?? 0, carbs: num(f, ["205"]) ?? 0, fat: num(f, ["204"]) ?? 0 },
        portions: (f.foodMeasures ?? []).filter((m) => m.gramWeight && m.disseminationText && !/quantity not specified/i.test(m.disseminationText))
          .map((m) => ({ label: m.disseminationText!, grams: m.gramWeight! })).slice(0, 8),
      };
      return Response.json({ hit });
    }
    return Response.json({ hit: null });
  } catch {
    return Response.json({ hit: null, error: "unreachable" });
  }
}
