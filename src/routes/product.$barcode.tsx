import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { SaveButton, SavedDetails, SaveNotice } from "@/components/bb/SaveFood";
import { Ingredients } from "@/components/bb/Ingredients";
import { useProduct } from "@/hooks/use-product";
import { NutritionTable } from "@/components/bb/NutritionTable";
import { Missing, Segmented, Shell, StateBox, Thumb } from "@/components/bb/Shell";
import { basisLabel, hasAnyNutrition, type Basis } from "@/lib/nutrition";
import { nameOf, OffError, type Product } from "@/lib/off";
import { recordView } from "@/lib/saved";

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

function ProductPage() {
  const { barcode } = Route.useParams();
  const q = useProduct(barcode);

  return (
    <Shell back>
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
  if (kind === "notfound")
    return (
      <StateBox title="This product is not in the food database yet">
        <p>The food database is built by volunteers, so some products are missing. Barcode: {barcode}</p>
        <Button asChild><Link to="/" search={{ q: undefined }}>Search by name</Link></Button>
        <a className="flex min-h-11 items-center text-link underline" href={`https://world.openfoodfacts.org/product/${barcode}`} target="_blank" rel="noreferrer">Add it on Open Food Facts</a>
      </StateBox>
    );
  if (kind === "rate")
    return (
      <StateBox title="The food database is busy right now">
        <p>Please wait about a minute, then try again.</p>
        <Button className="h-11" onClick={retry}>Try again</Button>
      </StateBox>
    );
  return (
    <StateBox title="The food database did not answer">
      <p>It may be busy for a moment. Try again in a few seconds. If it keeps happening, check your connection.</p>
      <Button className="h-11" onClick={retry}>Try again</Button>
    </StateBox>
  );
}

function ProductBody({ product, barcode }: { product: Product; barcode: string }) {
  const [basis, setBasis] = useState<Basis>("100g");
  useEffect(() => recordView(product), [product]);
  const per = basisLabel(product.quantity);
  const sub = [product.brands, product.quantity].filter(Boolean).join(" · ");
  const allergens = (product.allergens_tags ?? []).map((t) => t.replace(/^en:/, "")).map((t) => t.charAt(0).toUpperCase() + t.slice(1).replace(/-/g, " "));

  return (
    <div className="space-y-8">
      <section className="market-card important-card space-y-3 p-5">
        <Thumb src={product.image_front_url} alt={nameOf(product) || "Product image"} size="lg" />
        <h1 className="text-2xl font-bold leading-tight">{nameOf(product) || <Missing>Name not available from source</Missing>}</h1>
        {sub && <p className="text-muted-foreground">{sub}</p>}
        <p className="text-sm">{product.serving_size ? <>Serving size: {product.serving_size}</> : <Missing>Serving size not available from source</Missing>}</p>
        <SaveButton product={product} />
        <SaveNotice />
        <Button asChild variant="outline" className="h-12 w-full text-base">
          <Link to="/compare" search={{ a: barcode, b: undefined }}>Compare with another product</Link>
        </Button>
      </section>

      <SavedDetails code={product.code} />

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
        <Ingredients product={product} />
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
    </div>
  );
}
