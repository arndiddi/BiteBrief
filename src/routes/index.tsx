import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { zodValidator, fallback } from "@tanstack/zod-adapter";
import { useEffect } from "react";
import { z } from "zod";
import { Shell } from "@/components/bb/Shell";
import { PhoneCode } from "@/components/bb/PhoneCode";
import { RecentFoods } from "@/components/bb/FoodList";
import { ExampleChips, SearchForm, SearchResults } from "@/components/bb/Search";
import { rememberQuery } from "@/lib/off";

export const Route = createFileRoute("/")({
  validateSearch: zodValidator(z.object({ q: fallback(z.string(), "").optional() })),
  head: () => ({
    meta: [
      { title: "BiteBrief | Food labels, in plain English" },
      { name: "description", content: "Search or scan packaged foods and read their nutrition and ingredients explained in plain English." },
      { property: "og:title", content: "BiteBrief | Food labels, in plain English" },
      { property: "og:description", content: "Search or scan packaged foods and read their nutrition and ingredients explained in plain English." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SearchPage,
});

function SearchPage() {
  const { q = "" } = Route.useSearch();
  const navigate = useNavigate({ from: "/" });
  const run = (query: string) => navigate({ search: { q: query } });
  const open = (barcode: string) => navigate({ to: "/product/$barcode", params: { barcode } });
  useEffect(() => {
    if (q) rememberQuery(q);
  }, [q]);
  return (
    <Shell tagline>
      <SearchForm initial={q} onSubmit={run} onProduct={open} />
      {q ? (
        <SearchResults query={q} />
      ) : (
        <>
          <ExampleChips onPick={run} onProduct={open} />
          <RecentFoods title="Recently viewed" source="history" />
          <PhoneCode />
        </>
      )}
    </Shell>
  );
}
