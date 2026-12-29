import type { ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { useSaved, type Food } from "@/lib/saved";
import { Thumb } from "./Shell";

function Body({ food }: { food: Food }) {
  const sub = [food.brands, food.quantity].filter(Boolean).join(" · ");
  return (
    <>
      <Thumb src={food.image} alt="" />
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{food.name || <span className="italic text-muted-foreground">Name not available from source</span>}</span>
        {sub && <span className="block truncate text-sm font-normal text-muted-foreground">{sub}</span>}
      </span>
    </>
  );
}

const row = "flex min-h-11 w-full items-center justify-start gap-3 whitespace-normal p-4 text-left";

/** One food as a card. Opens the product, or hands its code to onPick. */
export function FoodCard({ food, onPick, children }: { food: Food; onPick?: ((code: string) => void) | undefined; children?: ReactNode }) {
  return (
    <li className="market-card overflow-hidden">
      {onPick ? (
        <Button variant="ghost" className={`${row} h-auto rounded-none`} onClick={() => onPick(food.code)}><Body food={food} /></Button>
      ) : (
        <Link to="/product/$barcode" params={{ barcode: food.code }} className={row}><Body food={food} /></Link>
      )}
      {children}
    </li>
  );
}

/** Short list from this device. Renders nothing until there is something to show. */
export function RecentFoods({ title, source, onPick }: { title: string; source: "history" | "all"; onPick?: (code: string) => void }) {
  const { saved, history } = useSaved();
  const seen = new Set<string>();
  const foods = (source === "all" ? [...saved, ...history] : history)
    .filter((f) => (seen.has(f.code) ? false : (seen.add(f.code), true)))
    .slice(0, source === "all" ? 6 : 3);
  if (!foods.length) return null;
  return (
    <section className="mt-8" aria-label={title}>
      <h2 className="mb-3 text-lg font-bold">{title}</h2>
      <ul className="space-y-3">{foods.map((f) => <FoodCard key={f.code} food={f} onPick={onPick} />)}</ul>
    </section>
  );
}
