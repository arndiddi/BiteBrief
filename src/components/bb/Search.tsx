import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useEffect, useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { nameOf, OffError, searchProducts, type SearchHit } from "@/lib/off";
import { StateBox, Thumb } from "./Shell";

export const EXAMPLES = ["Cheerios", "Greek yogurt", "Protein powder"];

export function SearchForm({ initial, onSubmit }: { initial: string; onSubmit: (q: string) => void }) {
  const [value, setValue] = useState(initial);
  const id = useId();
  useEffect(() => setValue(initial), [initial]);
  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        if (value.trim()) onSubmit(value.trim());
      }}
    >
      <label htmlFor={id} className="mb-2 block text-sm font-semibold">
        Search packaged foods
      </label>
      <div className="flex gap-2">
        <Input id={id} type="search" value={value} onChange={(e) => setValue(e.target.value)} placeholder="Try Cheerios or Greek yogurt" className="market-input h-12 min-w-0 flex-1 text-base" aria-describedby={`${id}-help`} />
        <Button type="submit" className="h-11 px-5">Search</Button>
      </div>
      <p id={`${id}-help`} className="mt-2 text-xs text-muted-foreground">Press Search or Enter to look up products.</p>
    </form>
  );
}

export function ExampleChips({ onPick }: { onPick: (q: string) => void }) {
  return (
    <div className="mt-5 flex flex-wrap gap-2">
      {EXAMPLES.map((e) => (
        <Button key={e} variant="outline" onClick={() => onPick(e)} className="example-chip rounded-full px-4 text-sm">
          {e}
        </Button>
      ))}
    </div>
  );
}

function HitBody({ hit }: { hit: SearchHit }) {
  const sub = [hit.brands, hit.quantity].filter(Boolean).join(" · ");
  return (
    <>
      <Thumb src={hit.image_front_small_url} alt="" />
      <div className="min-w-0">
        <p className="font-semibold">{nameOf(hit) || <span className="italic text-muted-foreground">Name not available from source</span>}</p>
        {sub && <p className="truncate text-sm text-muted-foreground">{sub}</p>}
      </div>
    </>
  );
}

const cardCls = "market-card flex min-h-11 w-full items-center justify-start gap-3 whitespace-normal p-4 text-left";

export function SearchResults({ query, onPick }: { query: string; onPick?: (code: string) => void }) {
  const q = useQuery({
    queryKey: ["search", query.toLowerCase()],
    queryFn: () => searchProducts(query),
    retry: false,
    refetchOnWindowFocus: false,
    staleTime: Infinity,
  });
  if (q.isPending)
    return (
      <div className="mt-6 space-y-3" aria-busy="true" aria-label="Loading results">
        {[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-[90px] w-full rounded-xl" />)}
      </div>
    );
  if (q.isError) {
    const kind = q.error instanceof OffError ? q.error.kind : "network";
    return (
      <div className="mt-6">
        {kind === "rate" ? (
          <StateBox title="Searching is paused for a moment">
            <p>The food database allows 10 searches a minute. Please wait about a minute, then search again. Product pages you already opened still work.</p>
            <Button onClick={() => q.refetch()} className="h-11">Try again</Button>
          </StateBox>
        ) : (
          <StateBox title="The food database did not answer">
            <p>It may be busy for a moment. Try again in a few seconds. If it keeps happening, check your connection.</p>
            <Button onClick={() => q.refetch()} className="h-11">Try again</Button>
          </StateBox>
        )}
      </div>
    );
  }
  if (q.data.length === 0)
    return (
      <div className="mt-6">
        <StateBox title={`No products found for "${query}"`}>
          <p>The food database is built by volunteers, so some products are missing. Try:</p>
          <ul className="list-disc pl-5">
            <li>Searching by brand name</li>
            <li>Using fewer words</li>
            <li>Checking the spelling</li>
          </ul>
        </StateBox>
      </div>
    );
  return (
    <div className="mt-6">
      <p className="mb-3 text-sm text-muted-foreground" aria-live="polite">
        {q.data.length} {q.data.length === 1 ? "result" : "results"} for "{query}"
      </p>
      <ul className="space-y-3">
        {q.data.map((hit) => (
          <li key={hit.code}>
            {onPick ? (
              <Button variant="outline" className={cardCls} onClick={() => onPick(hit.code)}><HitBody hit={hit} /></Button>
            ) : (
              <Link to="/product/$barcode" params={{ barcode: hit.code }} className={cardCls}><HitBody hit={hit} /></Link>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
