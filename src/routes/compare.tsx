import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { zodValidator, fallback } from "@tanstack/zod-adapter";
import { useEffect, useState } from "react";
import { ChevronDown } from "lucide-react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Skeleton } from "@/components/ui/skeleton";
import { SearchForm, SearchResults, ExampleChips } from "@/components/bb/Search";
import { RecentFoods } from "@/components/bb/FoodList";
import { Ingredients } from "@/components/bb/Ingredients";
import { Segmented, Shell, Thumb } from "@/components/bb/Shell";
import { NUTRIENTS, getNutrient, larger, comparisonBasisLabel, type Basis } from "@/lib/nutrition";
import { useProduct } from "@/hooks/use-product";
import { nameOf, type Product } from "@/lib/off";

export const Route = createFileRoute("/compare")({
  validateSearch: zodValidator(z.object({ a: fallback(z.string(), "").optional(), b: fallback(z.string(), "").optional() })),
  head: () => ({ meta: [
    { title: "Compare two foods | BiteBrief" },
    { name: "description", content: "Compare nutrition and explore the ingredients of two packaged foods on the same basis." },
    { property: "og:title", content: "Compare two foods | BiteBrief" },
    { property: "og:description", content: "Compare nutrition and explore the ingredients of two packaged foods on the same basis." },
    { property: "og:type", content: "website" },
    { name: "twitter:card", content: "summary" },
  ] }),
  component: ComparePage,
});

type Slot = "a" | "b";
function ComparePage() {
  const { a, b } = Route.useSearch();
  const navigate = useNavigate({ from: "/compare" });
  const pa = useProduct(a || undefined);
  const pb = useProduct(b || undefined);
  const [basis, setBasis] = useState<Basis>("100g");
  const [picking, setPicking] = useState<Slot | null>(null);
  const [query, setQuery] = useState("");
  const pick = (code: string) => {
    if (!picking) return;
    void navigate({ search: (prev) => ({ ...prev, [picking]: code }) });
    setPicking(null);
    setQuery("");
  };
  const remove = (slot: Slot) => {
    void navigate({ search: (prev) => {
      const next = { ...prev };
      delete next[slot];
      return next;
    } });
    if (picking === slot) { setPicking(null); setQuery(""); }
  };
  const A = pa.data;
  const B = pb.data;
  const per = comparisonBasisLabel(A?.quantity, B?.quantity);
  return (
    <Shell back>
      <h1 className="mb-5 text-3xl font-extrabold">Compare</h1>
      <div className="grid grid-cols-2 gap-3">
        <SlotCard label="Product A" id={a} product={A} loading={pa.isFetching} failed={pa.isError} onChange={() => setPicking("a")} onRemove={() => remove("a")} />
        <SlotCard label="Product B" id={b} product={B} loading={pb.isFetching} failed={pb.isError} onChange={() => setPicking("b")} onRemove={() => remove("b")} />
      </div>
      {picking && (
        <section className="mt-6 border-y border-dashed border-border py-5" aria-label={`Choose Product ${picking.toUpperCase()}`}>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold">Choose Product {picking.toUpperCase()}</h2>
            <Button variant="ghost" onClick={() => { setPicking(null); setQuery(""); }}>Cancel</Button>
          </div>
          <SearchForm initial={query} onSubmit={setQuery} onProduct={pick} />
          {query ? <SearchResults query={query} onPick={pick} /> : <>
            <ExampleChips onPick={setQuery} onProduct={pick} />
            <RecentFoods title="From this device" source="all" onPick={pick} />
          </>}
        </section>
      )}
      <div className="mt-7 space-y-4">
        <Segmented label="Comparison basis" value={basis} onChange={setBasis} options={[{ value: "100g", label: per }, { value: "serving", label: "Per serving" }]} />
        <p className="flex items-start gap-2 text-sm text-muted-foreground">
          <span className="mt-0.5 inline-block h-4 w-4 shrink-0 rounded bg-highlight" aria-hidden />
          Highlighted means more of this nutrient, not better or worse.
        </p>
      </div>
      <table className="nutrition-table mt-4 w-full table-fixed text-sm">
        <thead><tr className="border-b border-dashed border-border text-left">
          <th scope="col" className="w-[36%] py-3 font-semibold">Nutrient</th>
          <th scope="col" className="py-3 font-semibold">A</th><th scope="col" className="py-3 font-semibold">B</th>
        </tr></thead>
        <tbody>
          {NUTRIENTS.map((d) => {
            const va = A ? getNutrient(A.nutriments, A.serving_quantity, d, basis) : null;
            const vb = B ? getNutrient(B.nutriments, B.serving_quantity, d, basis) : null;
            const win = larger(va?.value ?? null, vb?.value ?? null);
            return <tr key={d.key} className="border-b border-dashed border-border">
              <th scope="row" className="py-3 pr-2 text-left font-medium">{d.label}</th>
              <Cell has={!!A} v={va} unit={d.unit} hi={win === "a"} />
              <Cell has={!!B} v={vb} unit={d.unit} hi={win === "b"} />
            </tr>;
          })}
          <tr className="border-b border-dashed border-border">
            <th scope="row" className="py-3 pr-2 text-left font-medium">Serving size</th>
            <td className="px-2 py-3 break-words">{A ? A.serving_size || <span className="italic text-muted-foreground">Not available</span> : ""}</td>
            <td className="px-2 py-3 break-words">{B ? B.serving_size || <span className="italic text-muted-foreground">Not available</span> : ""}</td>
          </tr>
        </tbody>
      </table>
      <p className="mt-3 text-xs leading-relaxed text-muted-foreground">{basis === "100g" ? `${per} lets you compare products that have different serving sizes. ` : "Per serving uses each product’s serving size. "}Equal values are not highlighted. A row with a missing value is not compared.</p>
      <section className="mt-8" aria-labelledby="compare-ingredients">
        <h2 id="compare-ingredients" className="mb-4 text-2xl font-extrabold">Ingredients</h2>
        <div className="space-y-4">
          {A && <IngredientPanel label="Product A" product={A} />}
          {B && <IngredientPanel label="Product B" product={B} />}
        </div>
      </section>
    </Shell>
  );
}

function IngredientPanel({ label, product }: { label: string; product: Product }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(min-width: 768px)");
    setOpen(query.matches);
    const update = () => setOpen(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return <Collapsible open={open} onOpenChange={setOpen} className="market-card overflow-hidden">
    <CollapsibleTrigger asChild>
      <Button variant="ghost" className="flex w-full justify-between gap-3 whitespace-normal rounded-none p-4 text-left">
        <span className="min-w-0">{label}: {nameOf(product) || "Name not available from source"}</span>
        <ChevronDown aria-hidden className={`shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
      </Button>
    </CollapsibleTrigger>
    <CollapsibleContent className="px-4 pb-5"><Ingredients product={product} /></CollapsibleContent>
  </Collapsible>;
}

function Cell({ has, v, unit, hi }: { has: boolean; v: { value: number | null; calculated: boolean } | null; unit: string; hi: boolean }) {
  if (!has) return <td className="px-2 py-3" />;
  return <td className={`px-2 py-3 ${hi ? "bg-highlight font-semibold text-highlight-foreground" : "font-bold text-foreground"}`}>
    {v?.value === null || !v ? <span className="font-normal italic text-muted-foreground">Not available</span> : <>
      {v.value} {unit}{v.calculated && <span className="block text-xs font-normal">calculated</span>}
    </>}
  </td>;
}

function SlotCard({ label, id, product, loading, failed, onChange, onRemove }: { label: string; id?: string | undefined; product?: Product | undefined; loading: boolean; failed: boolean; onChange: () => void; onRemove: () => void }) {
  return <div className="market-card flex min-w-0 flex-col gap-2 p-3 sm:p-4" aria-label={label}>
    <p className="text-xs font-semibold uppercase text-muted-foreground">{label}</p>
    {!id ? <Button variant="ghost" onClick={onChange} className="flex min-h-28 whitespace-normal rounded-xl border-2 border-dashed border-border text-sm text-link">Add a product</Button> : <>
      {loading && !product ? <Skeleton className="h-28 w-full" /> : product ? <>
        <Thumb src={product.image_front_url} alt={nameOf(product) || "Product image"} />
        <p className="break-words text-sm font-semibold leading-snug">{nameOf(product) || "Name not available from source"}</p>
        {product.brands && <p className="break-words text-xs text-muted-foreground">{product.brands}</p>}
      </> : <p className="text-sm italic text-muted-foreground">{failed ? "Could not load this product" : ""}</p>}
      <div className="mt-auto flex flex-col items-start pt-2">
        <Button variant="link" className="px-0" onClick={onChange}>Change</Button>
        <Button asChild variant="link" className="whitespace-normal px-0 text-left"><Link to="/product/$barcode" params={{ barcode: id }}>View on its own</Link></Button>
        <Button variant="link" className="px-0" onClick={onRemove}>Remove</Button>
      </div>
    </>}
  </div>;
}
