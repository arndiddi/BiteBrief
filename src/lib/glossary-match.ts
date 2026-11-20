import { GLOSSARY, type GlossaryEntry } from "@/data/glossary";

function escape(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function termPattern(term: string): string {
  const e = /^E(\d+)(?:\(([ivx]+)\)|([a-z]))?$/i.exec(term);
  if (e) {
    let p = `E\\s?${e[1]}`;
    if (e[2]) p += `\\s?(?:\\(${e[2]}\\)|${e[2]})`;
    if (e[3]) p += e[3];
    return p;
  }
  return escape(term).replace(/\s+/g, "\\s+");
}

type Term = { term: string; entry: GlossaryEntry };
const TERMS: Term[] = GLOSSARY.flatMap((entry) =>
  [entry.name, ...entry.aliases].map((term) => ({ term, entry })),
).sort((a, b) => b.term.length - a.term.length);

const PATTERNS = TERMS.map((t) => termPattern(t.term));
const REGEX_SOURCE = `(?<![\\p{L}\\p{N}])(?:${PATTERNS.map((p) => `(${p})`).join("|")})(?![\\p{L}\\p{N}])`;

export type Segment = { text: string; entry?: GlossaryEntry };

export function segmentIngredients(text: string): Segment[] {
  const re = new RegExp(REGEX_SOURCE, "giu");
  const out: Segment[] = [];
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    const idx = m.slice(1).findIndex((g) => g !== undefined);
    if (m.index > last) out.push({ text: text.slice(last, m.index) });
    const term = TERMS[idx];
    out.push(term ? { text: m[0], entry: term.entry } : { text: m[0] });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last) });
  return out;
}
