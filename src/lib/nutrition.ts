export type Nutriments = Record<string, unknown>;
export type Basis = "100g" | "serving";

export const NUTRIENTS = [
  { label: "Calories", key: "energy-kcal", unit: "kcal", whole: true, factor: 1 },
  { label: "Total fat", key: "fat", unit: "g", whole: false, factor: 1 },
  { label: "Saturated fat", key: "saturated-fat", unit: "g", whole: false, factor: 1 },
  { label: "Carbohydrates", key: "carbohydrates", unit: "g", whole: false, factor: 1 },
  { label: "Sugars", key: "sugars", unit: "g", whole: false, factor: 1 },
  { label: "Fiber", key: "fiber", unit: "g", whole: false, factor: 1 },
  { label: "Protein", key: "proteins", unit: "g", whole: false, factor: 1 },
  { label: "Sodium", key: "sodium", unit: "mg", whole: true, factor: 1000 },
] as const;
export type NutrientDef = (typeof NUTRIENTS)[number];

function num(v: unknown): number | null {
  if (v === null || v === undefined || v === "") return null;
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? n : null;
}

export function round(n: number, whole: boolean) {
  return whole ? Math.round(n) : Math.round(n * 10) / 10;
}

export type NutrientValue = { value: number | null; calculated: boolean };

export function getNutrient(
  nutriments: Nutriments | undefined,
  servingQuantity: unknown,
  def: NutrientDef,
  basis: Basis,
): NutrientValue {
  const n = nutriments ?? {};
  const per100 = num(n[`${def.key}_100g`]);
  if (basis === "100g") {
    return { value: per100 === null ? null : round(per100 * def.factor, def.whole), calculated: false };
  }
  const serving = num(n[`${def.key}_serving`]);
  if (serving !== null) return { value: round(serving * def.factor, def.whole), calculated: false };
  const sq = num(servingQuantity);
  if (sq !== null && sq > 0 && per100 !== null) {
    return { value: round(((per100 * sq) / 100) * def.factor, def.whole), calculated: true };
  }
  return { value: null, calculated: false };
}

export function hasAnyNutrition(nutriments: Nutriments | undefined, sq: unknown) {
  return NUTRIENTS.some(
    (d) => getNutrient(nutriments, sq, d, "100g").value !== null || getNutrient(nutriments, sq, d, "serving").value !== null,
  );
}

export function isLiquid(quantity?: string) {
  return !!quantity && /\d\s*(ml|cl|l|fl\.?\s*oz)\b/i.test(quantity);
}

export function basisLabel(quantity?: string) {
  return isLiquid(quantity) ? "Per 100 ml" : "Per 100 g";
}

export function comparisonBasisLabel(a?: string, b?: string) {
  return isLiquid(a) && isLiquid(b) ? "Per 100 ml" : "Per 100 g";
}

/** Returns which side holds the larger value, or null when not comparable. */
export function larger(a: number | null, b: number | null): "a" | "b" | null {
  if (a === null || b === null || a === b) return null;
  return a > b ? "a" : "b";
}
