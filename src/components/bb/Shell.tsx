import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { ArrowLeft, Bookmark } from "lucide-react";
import { Button } from "@/components/ui/button";
import { GetApp } from "@/components/bb/GetApp";
import { hasPreviousPage } from "@/lib/back-navigation";

export function Shell({ children, tagline = false, back = false }: { children: ReactNode; tagline?: boolean; back?: boolean }) {
  return (
    <div className="flex min-h-screen w-full flex-col">
      <header className="market-header">
        <div className="mx-auto flex w-full max-w-[680px] items-center gap-3 px-5 py-5 max-[379px]:gap-2">
          {back && <Button variant="ghost" size="icon" aria-label="Back" title="Back" onClick={() => {
            const index: unknown = window.history.state?.__TSR_index;
            if (hasPreviousPage(window.history.length, typeof index === "number" ? index : 0, document.referrer)) window.history.back();
            else window.location.assign("/");
          }}><ArrowLeft aria-hidden /></Button>}
          <div>
            <Link to="/" search={{ q: undefined }} className="wordmark inline-flex min-h-11 items-center text-3xl font-extrabold text-foreground">
              <span>Bite</span><span className="text-primary">Brief</span>
            </Link>
            {tagline && <p className="text-sm text-muted-foreground">Food labels, in plain English</p>}
          </div>
          <div className="ml-auto flex shrink-0 items-center gap-2 max-[379px]:gap-1">
            <GetApp />
            <Button asChild variant="outline">
              <Link to="/saved" activeProps={{ "aria-current": "page", className: "bg-foreground text-card" }}><Bookmark aria-hidden /><span className="max-[379px]:sr-only">Saved</span></Link>
            </Button>
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-[680px] flex-1 px-5 py-7">{children}</main>
      <footer className="mx-auto w-full max-w-[680px] space-y-2 border-t border-dashed border-border px-5 py-6 text-xs text-muted-foreground">
        <p>
          Data © <a className="text-link underline" href="https://world.openfoodfacts.org" target="_blank" rel="noreferrer">Open Food Facts</a> contributors, available under the{" "}
          <a className="text-link underline" href="https://opendatacommons.org/licenses/odbl/" target="_blank" rel="noreferrer">ODbL</a>.
        </p>
        <p>Informational only. Not medical or dietary advice.</p>
      </footer>
    </div>
  );
}

export function Missing({ children = "Not available from source" }: { children?: ReactNode }) {
  return <span className="italic text-muted-foreground">{children}</span>;
}

export function Thumb({ src, alt, size = "md" }: { src?: string | undefined; alt: string; size?: "md" | "lg" }) {
  const cls = size === "lg" ? "h-40 w-40" : "h-16 w-16";
  if (!src)
    return (
      <div className={`${cls} flex shrink-0 items-center justify-center rounded-lg bg-muted text-xs text-muted-foreground`}>
        No image
      </div>
    );
  return <img src={src} alt={alt} loading="lazy" className={`${cls} shrink-0 rounded-lg border border-border bg-background object-contain`} />;
}

export function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
}) {
  return (
    <div role="group" aria-label={label} className="inline-flex rounded-full bg-secondary p-1">
      {options.map((o) => (
        <Button
          key={o.value}
          variant="ghost"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={`min-h-11 rounded-full px-4 text-sm font-medium transition-colors ${
            value === o.value ? "bg-foreground text-card hover:bg-foreground hover:text-card" : "text-muted-foreground"
          }`}
        >
          {o.label}
        </Button>
      ))}
    </div>
  );
}

export function StateBox({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="market-card p-5">
      <h2 className="text-lg font-semibold">{title}</h2>
      <div className="mt-2 space-y-3 text-sm text-muted-foreground">{children}</div>
    </div>
  );
}
