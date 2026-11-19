import { useQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowLeft } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { GlossaryCard } from "@/components/bb/GlossaryCard";
import { NutritionTable } from "@/components/bb/NutritionTable";
import { Missing, Segmented, Shell, StateBox, Thumb } from "@/components/bb/Shell";
import type { GlossaryEntry } from "@/data/glossary";
import { segmentIngredients } from "@/lib/glossary-match";
import { basisLabel, hasAnyNutrition, type Basis } from "@/lib/nutrition";
import { getProduct, ingredientsOf, lastQuery, OffError, type Product } from "@/lib/off";

export const Route = createFileRoute("/product/$barcode")({
  head: ({ params }) => ({
    meta: [
      { title: `Product ${params.barcode} | BiteBrief` },
      { name: "description", content: "Nutrition and ingredients for this packaged food, explained in plain English." },
      { property: "og:title", content: `Product ${params.barcode} | BiteBrief` },
      { property: "og:description", content: "Nutrition and ingredients for this packaged food, explained in plain English." },
      { property: "og:type", content: "article" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ProductPage,
});

export function useProduct(barcode: string | undefined) {
  return useQuery({
    queryKey: ["product", barcode],
    queryFn: () => getProduct(barcode!),
    enabled: !!barcode,
    retry: false,
    refetchOnWindowFocus: false,
    staleTime: Infinity,
  });
}

function ProductPage() {
  const { barcode } = Route.useParams();
  const q = useProduct(barcode);
  const [back, setBack] = useState("");
  useEffect(() => setBack(lastQuery()), []);

  return (
    <Shell>
      <Link to="/" search={{ q: back || undefined }} className="mb-4 inline-flex min-h-11 items-center gap-1 text-sm text-link">
        <ArrowLeft className="h-4 w-4" aria-hidden /> {back ? "Back to results" : "Back to search"}
      </Link>
      {q.isPending ? (
        <div className="space-y-3"><Skeleton className="h-40 w-40" /><Skeleton className="h-6 w-2/3" /><Skeleton className="h-60 w-full" /></div>
      ) : q.isError ? (
        <ProductError error={q.error} barcode={barcode} retry={() => q.refetch()} />
      ) : (
        <ProductBody product={q.data} barcode={barcode} />
      )}
    </Shell>
  );
}

function NoNutrition({ barcode }: { barcode: string }) {
  return (
    <StateBox title="Nutrition facts are not available">
      <p>The source has no nutrition data for this product yet. BiteBrief never fills in missing numbers.</p>
      <a className="inline-flex min-h-11 items-center text-link underline" href={`https://world.openfoodfacts.org/product/${barcode}`} target="_blank" rel="noreferrer">View or add it on Open Food Facts</a>
    </StateBox>
  );
}

function ProductError({ error, barcode, retry }: { error: Error; barcode: string; retry: () => void }) {
  const kind = error instanceof OffError ? error.kind : "network";
  if (kind === "notfound") return <NoNutrition barcode={barcode} />;
  if (kind === "rate")
    return (
      <StateBox title="Searching is paused for a moment">
        <p>The food database allows 10 searches a minute. Please wait about a minute, then search again. Product pages you already opened still work.</p>
        <Button className="h-11" onClick={retry}>Try again</Button>
      </StateBox>
    );
  return (
    <StateBox title="Could not reach the food database">
      <p>Check your connection and try again.</p>
      <Button className="h-11" onClick={retry}>Try again</Button>
    </StateBox>
  );
}

function ProductBody({ product, barcode }: { product: Product; barcode: string }) {
  const [basis, setBasis] = useState<Basis>("100g");
  const [entry, setEntry] = useState<GlossaryEntry | null>(null);
  const ingredients = ingredientsOf(product);
  const segments = useMemo(() => segmentIngredients(ingredients), [ingredients]);
  const anyMatch = segments.some((s) => s.entry);
  const per = basisLabel(product.quantity);
  const sub = [product.brands, product.quantity].filter(Boolean).join(" · ");
  const allergens = (product.allergens_tags ?? []).map((t) => t.replace(/^en:/, "")).map((t) => t.charAt(0).toUpperCase() + t.slice(1).replace(/-/g, " "));

  return (
    <div className="space-y-8">
      <section className="space-y-3">
        <Thumb src={product.image_front_url} alt={product.product_name ?? "Product image"} size="lg" />
        <h1 className="text-2xl font-bold leading-tight">{product.product_name?.trim() || <Missing>Name not available from source</Missing>}</h1>
        {sub && <p className="text-muted-foreground">{sub}</p>}
        <p className="text-sm">{product.serving_size ? <>Serving size: {product.serving_size}</> : <Missing>Serving size not available from source</Missing>}</p>
        <Button asChild variant="outline" className="h-12 w-full text-base">
          <Link to="/compare" search={{ a: barcode, b: undefined }}>Compare with another product</Link>
        </Button>
      </section>

      <section aria-labelledby="nut">
        <h2 id="nut" className="mb-3 text-xl font-bold">Nutrition</h2>
        {hasAnyNutrition(product.nutriments, product.serving_quantity) ? (
          <>
            <Segmented label="Nutrition basis" value={basis} onChange={setBasis} options={[{ value: "100g", label: per }, { value: "serving", label: "Per serving" }]} />
            <div className="mt-3"><NutritionTable product={product} basis={basis} /></div>
            <p className="mt-3 text-xs text-muted-foreground">{per} lets you compare products that have different serving sizes.</p>
          </>
        ) : (
          <NoNutrition barcode={barcode} />
        )}
      </section>

      <section aria-labelledby="ing">
        <h2 id="ing" className="mb-1 text-xl font-bold">Ingredients</h2>
        {!ingredients ? (
          <Missing>Ingredients not available from source</Missing>
        ) : (
          <>
            {anyMatch ? (
              <p className="mb-3 text-xs text-muted-foreground">Underlined ingredients have a plain English explanation. Tap one to read it.</p>
            ) : (
              <p className="mb-3 text-sm text-muted-foreground">None of these ingredients are in our glossary yet.</p>
            )}
            <p className="leading-8">
              {segments.map((s, i) =>
                s.entry ? (
                  <button key={i} type="button" onClick={() => setEntry(s.entry!)} className="inline rounded px-0.5 font-medium text-link underline decoration-2 underline-offset-4 hover:bg-highlight">
                    {s.text}
                  </button>
                ) : (
                  <span key={i}>{s.text}</span>
                ),
              )}
            </p>
          </>
        )}
      </section>

      <section aria-labelledby="all">
        <h2 id="all" className="mb-2 text-xl font-bold">Allergens</h2>
        {allergens.length ? (
          <ul className="flex flex-wrap gap-2">{allergens.map((a) => <li key={a} className="rounded-full bg-muted px-3 py-1 text-sm">{a}</li>)}</ul>
        ) : (
          <Missing />
        )}
      </section>

      <a className="inline-flex min-h-11 items-center text-link underline" href={`https://world.openfoodfacts.org/product/${barcode}`} target="_blank" rel="noreferrer">
        View this product on Open Food Facts
      </a>
      <GlossaryCard entry={entry} onClose={() => setEntry(null)} />
    </div>
  );
}
