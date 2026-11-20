import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import type { GlossaryEntry } from "@/data/glossary";
import { segmentIngredients } from "@/lib/glossary-match";
import { ingredientsOf, type Product } from "@/lib/off";
import { GlossaryCard } from "./GlossaryCard";
import { Missing } from "./Shell";

export function Ingredients({ product }: { product: Product }) {
  const [entry, setEntry] = useState<GlossaryEntry | null>(null);
  const text = ingredientsOf(product);
  const segments = useMemo(() => segmentIngredients(text), [text]);
  const categories = [...new Set(segments.flatMap((s) => s.entry ? [s.entry.category] : []))];

  if (!text) return <Missing>English ingredients not available from source</Missing>;
  return (
    <div className="space-y-3">
      {categories.length > 0 && (
        <p className="text-sm text-muted-foreground">Tap a colored ingredient to learn what it is.</p>
      )}
      <p className="ingredient-text">
        {segments.map((segment, index) => {
          const matched = segment.entry;
          return matched ? (
            <Button key={index} variant="ingredient" data-category={matched.category} onClick={() => setEntry(matched)}>
              {segment.text}
            </Button>
          ) : <span key={index}>{segment.text}</span>;
        })}
      </p>
      {categories.length === 0 && (
        <p className="text-sm text-muted-foreground">We do not have plain English explanations for these ingredients yet.</p>
      )}
      {categories.length > 0 && (
        <ul className="flex flex-wrap gap-2" aria-label="Ingredient categories">
          {categories.map((category) => (
            <li key={category} className="category-label" data-category={category}>{category}</li>
          ))}
        </ul>
      )}
      <GlossaryCard entry={entry} onClose={() => setEntry(null)} />
    </div>
  );
}