import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { useEffect, useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { normalizeBarcode } from "@/lib/barcode";
import { nameOf, OffError, searchProducts, SUGGEST_MIN_LENGTH, suggestProducts, type SearchHit } from "@/lib/off";
import { matchFoods, useSaved } from "@/lib/saved";
import { ScanButton } from "./Scan";
import { StateBox, Thumb } from "./Shell";

type Example = { label: string; code?: string };
/** An example with a code opens that product. Its numbers were checked against USDA's record for the same barcode. */
export const EXAMPLES: Example[] = [{ label: "KIND bar", code: "0602652270291" }, { label: "Greek yogurt" }, { label: "Protein powder" }];

const PAUSE_MS = 400;

/** Suggestions for the text being typed: foods on this device first, then the food database. */
function useSuggestions(value: string, active: boolean) {
  const [settled, setSettled] = useState("");
  useEffect(() => {
    const t = setTimeout(() => setSettled(value.trim()), PAUSE_MS);
    return () => clearTimeout(t);
  }, [value]);
  const typed = value.trim();
  const mine = useSaved();
  const local = active && typed.length >= 2 ? matchFoods(mine, typed, 3) : [];
  const remote = useQuery({
    queryKey: ["suggest", settled.toLowerCase()],
    queryFn: () => suggestProducts(settled),
    enabled: active && settled === typed && settled.length >= SUGGEST_MIN_LENGTH && !/^[\d\s-]+$/.test(settled),
    retry: false,
    refetchOnWindowFocus: false,
    staleTime: Infinity,
  });
  const known = new Set(local.map((f) => f.code));
  const found = settled === typed ? (remote.data ?? []).filter((h) => !known.has(h.code)).slice(0, 5) : [];
  return [
    ...local.map((f) => ({ code: f.code, name: f.name, sub: [f.brands, f.quantity].filter(Boolean).join(" · "), mine: true })),
    ...found.map((h) => ({ code: h.code, name: nameOf(h), sub: [h.brands, h.quantity].filter(Boolean).join(" · "), mine: false })),
  ];
}

export function SearchForm({ initial, onSubmit, onProduct }: { initial: string; onSubmit: (q: string) => void; onProduct: (code: string) => void }) {
  const [value, setValue] = useState(initial);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const id = useId();
  useEffect(() => setValue(initial), [initial]);
  const options = useSuggestions(value, open);
  const shown = open && options.length > 0;
  const current = shown ? options[active] : undefined;
  const close = () => {
    setOpen(false);
    setActive(-1);
  };
  const choose = (code: string) => {
    close();
    onProduct(code);
  };
  return (
    <form
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
        if (current) return choose(current.code);
        const text = value.trim();
        if (!text) return;
        const barcode = normalizeBarcode(text);
        if (barcode) return choose(barcode);
        close();
        onSubmit(text);
      }}
    >
      <label htmlFor={id} className="mb-2 block text-sm font-semibold">
        Search packaged foods
      </label>
      <div className="relative">
        <div className="flex gap-2">
          <Input
            id={id}
            type="search"
            role="combobox"
            aria-autocomplete="list"
            aria-expanded={shown}
            aria-controls={`${id}-list`}
            aria-activedescendant={current ? `${id}-${active}` : undefined}
            autoComplete="off"
            value={value}
            onChange={(e) => {
              setValue(e.target.value);
              setOpen(true);
              setActive(-1);
            }}
            onBlur={close}
            onKeyDown={(e) => {
              if (!shown) return;
              if (e.key === "ArrowDown" || e.key === "ArrowUp") {
                e.preventDefault();
                const step = e.key === "ArrowDown" ? 1 : -1;
                setActive((i) => (i < 0 ? (step > 0 ? 0 : options.length - 1) : (i + step + options.length) % options.length));
              } else if (e.key === "Escape") {
                e.preventDefault();
                close();
              }
            }}
            placeholder="Try Greek yogurt"
            className="market-input h-12 min-w-0 flex-1 text-base"
            aria-describedby={`${id}-help`}
          />
          <Button type="submit" className="h-11 px-5">Search</Button>
        </div>
        <ul
          id={`${id}-list`}
          role="listbox"
          aria-label="Suggestions"
          hidden={!shown}
          className="suggestion-list absolute inset-x-0 top-full z-20 mt-2"
          onMouseDown={(e) => e.preventDefault()}
        >
          {shown && options.map((o, i) => (
            <li
              key={o.code}
              id={`${id}-${i}`}
              role="option"
              aria-selected={i === active}
              onClick={() => choose(o.code)}
              className={`flex min-h-12 cursor-pointer items-center gap-3 border-b border-dashed border-border px-4 py-2 last:border-b-0 hover:bg-accent ${i === active ? "bg-accent" : ""}`}
            >
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-semibold">{o.name || "Name not available from source"}</span>
                {o.sub && <span className="block truncate text-xs text-muted-foreground">{o.sub}</span>}
              </span>
              {o.mine && <span className="shrink-0 text-xs text-muted-foreground">Viewed</span>}
            </li>
          ))}
        </ul>
      </div>
      <p id={`${id}-help`} className="mt-2 text-xs text-muted-foreground">Pick a suggestion, or press Search for all results.</p>
      <ScanButton onCode={choose} />
    </form>
  );
}

export function ExampleChips({ onPick, onProduct }: { onPick: (q: string) => void; onProduct: (code: string) => void }) {
  return (
    <div className="mt-5 flex flex-wrap gap-2">
      {EXAMPLES.map((e) => (
        <Button key={e.label} variant="outline" onClick={() => (e.code ? onProduct(e.code) : onPick(e.label))} className="example-chip rounded-full px-4 text-sm">
          {e.label}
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
