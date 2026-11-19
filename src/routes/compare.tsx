import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { zodValidator, fallback } from "@tanstack/zod-adapter";
import { useState } from "react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { SearchForm, SearchResults, ExampleChips } from "@/components/bb/Search";
import { Segmented, Shell, Thumb } from "@/components/bb/Shell";
import { NUTRIENTS, getNutrient, larger, type Basis } from "@/lib/nutrition";
import { useProduct } from "./product.$barcode";
import type { Product } from "@/lib/off";

export const Route = createFileRoute("/compare")({
  validateSearch: zodValidator(
    z.object({ a: fallback(z.string(), "").optional(), b: fallback(z.string(), "").optional() }),
  ),
  head: () => ({
    meta: [
      { title: "Compare two foods | BiteBrief" },
      { name: "description", content: "Compare the nutrition of two packaged foods side by side on the same basis." },
      { property: "og:title", content: "Compare two foods | BiteBrief" },
      { property: "og:description", content: "Compare the nutrition of two packaged foods side by side on the same basis." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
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
    navigate({ search: (prev) => ({ ...prev, [picking!]: code }) });
    setPicking(null);
    setQuery("");
  };

  const A = pa.data;
  const B = pb.data;

  return (
    <Shell>
      <h1 className="mb-4 text-2xl font-bold">Compare</h1>
      <div className="grid grid-cols-2 gap-3">
        <SlotCard label="Product A" id={a} product={A} loading={pa.isFetching} failed={pa.isError} onChange={() => setPicking("a")} />
        <SlotCard label="Product B" id={b} product={B} loading={pb.isFetching} failed={pb.isError} onChange={() => setPicking("b")} />
      </div>

      {picking && (
        <section className="mt-5 rounded-xl border border-border p-4" aria-label={`Choose Product ${picking.toUpperCase()}`}>
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-semibold">Choose Product {picking.toUpperCase()}</h2>
            <Button variant="ghost" className="h-11" onClick={() => { setPicking(null); setQuery(""); }}>Cancel</Button>
          </div>
          <SearchForm initial={query} onSubmit={setQuery} />
          {query ? <SearchResults query={query} onPick={pick} /> : <ExampleChips onPick={setQuery} />}
        </section>
      )}

      <div className="mt-6 space-y-3">
        <Segmented label="Comparison basis" value={basis} onChange={setBasis} options={[{ value: "100g", label: "Per 100 g" }, { value: "serving", label: "Per serving" }]} />
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <span className="inline-block h-4 w-4 rounded bg-highlight" aria-hidden />
          Highlighted means more of this nutrient, not better or worse.
        </p>
      </div>

      <table className="mt-4 w-full table-fixed text-sm">
        <thead>
          <tr className="border-b border-border text-left">
            <th scope="col" className="w-[36%] py-2 font-semibold">Nutrient</th>
            <th scope="col" className="py-2 font-semibold">A</th>
            <th scope="col" className="py-2 font-semibold">B</th>
          </tr>
        </thead>
        <tbody>
          {NUTRIENTS.map((d) => {
            const va = A ? getNutrient(A.nutriments, A.serving_quantity, d, basis) : null;
            const vb = B ? getNutrient(B.nutriments, B.serving_quantity, d, basis) : null;
            const win = larger(va?.value ?? null, vb?.value ?? null);
            return (
              <tr key={d.key} className="border-b border-border">
                <th scope="row" className="py-2 pr-2 text-left font-medium">{d.label}{basis === "100g" && d.key === "energy-kcal" ? "" : ""}</th>
                <Cell has={!!A} v={va} unit={d.unit} hi={win === "a"} />
                <Cell has={!!B} v={vb} unit={d.unit} hi={win === "b"} />
              </tr>
            );
          })}
          <tr className="border-b border-border">
            <th scope="row" className="py-2 pr-2 text-left font-medium">Serving size</th>
            <td className="px-2 py-2">{A ? A.serving_size || <span className="italic text-muted-foreground">Not available</span> : ""}</td>
            <td className="px-2 py-2">{B ? B.serving_size || <span className="italic text-muted-foreground">Not available</span> : ""}</td>
          </tr>
        </tbody>
      </table>
      <p className="mt-3 text-xs text-muted-foreground">Equal values are not highlighted. A row with a missing value is not compared.</p>
    </Shell>
  );
}

function Cell({ has, v, unit, hi }: { has: boolean; v: { value: number | null; calculated: boolean } | null; unit: string; hi: boolean }) {
  if (!has) return <td className="px-2 py-2" />;
  return (
    <td className={`px-2 py-2 ${hi ? "bg-highlight font-semibold text-highlight-foreground" : ""}`}>
      {v?.value === null || !v ? (
        <span className="italic text-muted-foreground">Not available</span>
      ) : (
        <>
          {v.value} {unit}
          {v.calculated && <span className="block text-xs font-normal opacity-80">calculated</span>}
        </>
      )}
    </td>
  );
}

function SlotCard({ label, id, product, loading, failed, onChange }: { label: string; id?: string | undefined; product?: Product | undefined; loading: boolean; failed: boolean; onChange: () => void }) {
  return (
    <div className="flex flex-col gap-2 rounded-xl border border-border p-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</p>
      {!id ? (
        <button type="button" onClick={onChange} className="flex min-h-28 items-center justify-center rounded-lg border border-dashed border-border text-sm font-medium text-link">
          Add a product
        </button>
      ) : loading && !product ? (
        <Skeleton className="h-28 w-full" />
      ) : (
        <>
          {product ? (
            <>
              <Thumb src={product.image_front_url} alt="" />
              <p className="text-sm font-semibold leading-snug">{product.product_name?.trim() || <span className="italic text-muted-foreground">Name not available from source</span>}</p>
              {product.brands && <p className="text-xs text-muted-foreground">{product.brands}</p>}
            </>
          ) : (
            <p className="text-sm italic text-muted-foreground">{failed ? "Could not load this product" : ""}</p>
          )}
          <button type="button" onClick={onChange} className="mt-auto inline-flex min-h-11 items-center text-sm text-link underline">Change</button>
        </>
      )}
    </div>
  );
}
