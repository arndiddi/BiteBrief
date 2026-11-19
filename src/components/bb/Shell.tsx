import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

export function Shell({ children, tagline = false }: { children: ReactNode; tagline?: boolean }) {
  return (
    <div className="mx-auto flex min-h-screen w-full max-w-[640px] flex-col px-4">
      <header className="border-b border-border py-4">
        <Link to="/" search={{ q: undefined }} className="inline-flex min-h-11 items-center text-2xl font-extrabold tracking-tight text-foreground">
          BiteBrief
        </Link>
        {tagline && <p className="text-sm text-muted-foreground">Food labels, in plain English</p>}
      </header>
      <main className="flex-1 py-5">{children}</main>
      <footer className="space-y-1 border-t border-border py-5 text-xs text-muted-foreground">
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
    <div role="group" aria-label={label} className="inline-flex rounded-lg bg-muted p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={`min-h-11 rounded-md px-4 text-sm font-medium transition-colors ${
            value === o.value ? "bg-background text-foreground shadow-sm" : "text-muted-foreground"
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function StateBox({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="rounded-xl border border-border bg-muted p-5">
      <h2 className="text-lg font-semibold">{title}</h2>
      <div className="mt-2 space-y-3 text-sm text-muted-foreground">{children}</div>
    </div>
  );
}
