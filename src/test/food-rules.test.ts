import { describe, expect, it } from "vitest";
import { comparisonBasisLabel, getNutrient, larger, NUTRIENTS } from "@/lib/nutrition";
import { segmentIngredients } from "@/lib/glossary-match";
import { hasPreviousPage } from "@/lib/back-navigation";

describe("Food label rules", () => {
  it("returns to search on a direct entry and uses history after in app navigation", () => {
    expect(hasPreviousPage(1, 0, "")).toBe(false);
    expect(hasPreviousPage(2, 0, "")).toBe(false);
    expect(hasPreviousPage(2, 1, "")).toBe(true);
    expect(hasPreviousPage(2, 0, "https://example.com/")).toBe(true);
  });
  it("uses millilitres only when both quantities are drinks", () => {
    expect(comparisonBasisLabel("330 ml", "2 l")).toBe("Per 100 ml");
    expect(comparisonBasisLabel("330 ml", "250 g")).toBe("Per 100 g");
    expect(comparisonBasisLabel("330 ml", undefined)).toBe("Per 100 g");
  });
  it("highlights only the larger source value", () => {
    expect(larger(2, 1)).toBe("a");
    expect(larger(1, 2)).toBe("b");
  });
  it("never highlights equal values or a missing value", () => {
    expect(larger(0, 0)).toBeNull();
    expect(larger(null, 2)).toBeNull();
    expect(larger(2, null)).toBeNull();
  });
  it("retains source zero and leaves absent nutrients missing", () => {
    const fiber = NUTRIENTS.find((n) => n.key === "fiber");
    if (!fiber) throw new Error("Fiber definition missing");
    expect(getNutrient({ fiber_100g: 0 }, undefined, fiber, "100g").value).toBe(0);
    expect(getNutrient({}, undefined, fiber, "100g").value).toBeNull();
  });
  it("matches requested ingredients to their approved categories", () => {
    const matches = segmentIngredients("CORN STARCH, tripotassium phosphate, mixed tocopherols");
    expect(matches.flatMap((s) => s.entry ? [s.entry.category] : [])).toEqual(["Thickener", "Acidity regulator", "Preservative"]);
  });
  it("uses whole words and longest phrases without overlapping matches", () => {
    const matches = segmentIngredients("corn starches, modified corn starch, high fructose corn syrup");
    expect(matches.flatMap((s) => s.entry ? [s.text] : [])).toEqual(["modified corn starch", "high fructose corn syrup"]);
    expect(matches.map((s) => s.text).join("")).toBe("corn starches, modified corn starch, high fructose corn syrup");
  });
});
