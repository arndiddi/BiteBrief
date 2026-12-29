import { lookupCodes } from "./barcode";

export type SearchHit = {
  code: string;
  product_name?: string;
  product_name_en?: string;
  brands?: string;
  quantity?: string;
  image_front_small_url?: string;
};
export type Product = {
  code: string;
  product_name?: string;
  product_name_en?: string;
  brands?: string;
  quantity?: string;
  image_front_url?: string;
  serving_size?: string;
  serving_quantity?: number | string;
  nutriments?: Record<string, unknown>;
  ingredients_text_en?: string;
  ingredients_text?: string;
  allergens_tags?: string[];
};

export class OffError extends Error {
  constructor(public kind: "rate" | "network" | "notfound" | "http") {
    super(kind);
  }
}

function readCache<T>(key: string): T | undefined {
  try {
    const v = sessionStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : undefined;
  } catch {
    return undefined;
  }
}
function writeCache(key: string, v: unknown) {
  try {
    sessionStorage.setItem(key, JSON.stringify(v));
  } catch {
    /* storage full or blocked */
  }
}

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function getJsonOnce(url: string) {
  let res: Response;
  try {
    res = await fetch(url);
  } catch {
    // A busy Open Food Facts server often answers without CORS headers, which the browser reports as a network error.
    throw new OffError("network");
  }
  if (res.status === 429) throw new OffError("rate");
  if (res.status === 404) throw new OffError("notfound");
  if (!res.ok) throw new OffError("http");
  try {
    return await res.json();
  } catch {
    throw new OffError("http");
  }
}

/** One quiet retry for a busy server. Never retries after 429 or 404. */
async function getJson(url: string) {
  try {
    return await getJsonOnce(url);
  } catch (e) {
    if (e instanceof OffError && (e.kind === "network" || e.kind === "http")) {
      await wait(800);
      return getJsonOnce(url);
    }
    throw e;
  }
}

/** Brands may come as "the-greek-gods" or "xx:Chobani". Turn lowercase tags into readable names. */
function prettyBrand(name: string) {
  const n = name.replace(/^[a-z]{2}:/, "").trim();
  if (n !== n.toLowerCase()) return n; // already has capitals, keep as written
  return n
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .replace(/\b\p{L}/gu, (c) => c.toUpperCase());
}

export function cleanBrands(b: unknown): string | undefined {
  const list = Array.isArray(b) ? b : typeof b === "string" ? b.split(",") : [];
  const names = list.map((x) => prettyBrand(String(x))).filter(Boolean);
  const seen = new Set<string>();
  const unique = names.filter((n) => (seen.has(n.toLowerCase()) ? false : (seen.add(n.toLowerCase()), true)));
  return unique.length ? unique.join(", ") : undefined;
}

const SEARCH_FIELDS = "code,product_name,product_name_en,brands,quantity,image_front_small_url";

// Primary: Open Food Facts' search service, built for apps and much more reliable.
async function searchNew(q: string): Promise<SearchHit[]> {
  const query = `${q} countries:"en:united-states"`;
  const url = `https://search.openfoodfacts.org/search?q=${encodeURIComponent(query)}&langs=en&page_size=20&fields=${SEARCH_FIELDS}`;
  const data = await getJson(url);
  if (!Array.isArray(data?.hits)) throw new OffError("http");
  return data.hits;
}

// Fallback: the older search page, which can refuse anonymous visitors when busy.
async function searchOld(q: string): Promise<SearchHit[]> {
  const url = `https://us.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1&lc=en&page_size=20&fields=${SEARCH_FIELDS}`;
  const data = await getJsonOnce(url);
  return data.products ?? [];
}

function cleanHits(raw: SearchHit[]): SearchHit[] {
  return raw
    .filter((p) => p.code)
    .map((p) => {
      const { brands, ...rest } = p;
      const b = cleanBrands(brands);
      return b ? { ...rest, brands: b } : rest;
    });
}

export async function searchProducts(query: string): Promise<SearchHit[]> {
  const q = query.trim().toLowerCase();
  const key = `bb:v4:search:${q}`;
  const cached = readCache<SearchHit[]>(key);
  if (cached) return cached;
  let raw: SearchHit[];
  try {
    raw = await searchNew(q);
  } catch (e) {
    if (e instanceof OffError && e.kind === "rate") throw e;
    raw = await searchOld(q);
  }
  const hits = cleanHits(raw);
  writeCache(key, hits);
  return hits;
}

export const SUGGEST_MIN_LENGTH = 3;
const SUGGEST_PER_MINUTE = 6; // of the source's 10 searches a minute, so pressing Search still works
const suggestTimes: number[] = [];

function takeSuggestTurn(now = Date.now()) {
  while (suggestTimes.length && now - suggestTimes[0]! >= 60_000) suggestTimes.shift();
  if (suggestTimes.length >= SUGGEST_PER_MINUTE) return false;
  suggestTimes.push(now);
  return true;
}

/** "greek yog" becomes "greek yog*", so the unfinished last word still matches. */
export function suggestTerms(query: string) {
  const words = query.toLowerCase().replace(/[^\p{L}\p{N}'’\s]/gu, " ").trim().split(/\s+/).filter(Boolean);
  const last = words.at(-1);
  if (last && /^[\p{L}\p{N}]{2,}$/u.test(last)) words[words.length - 1] = `${last}*`;
  return words.join(" ");
}

/** Product suggestions while typing. Throws when the minute's share is used up; callers show nothing rather than an error. */
export async function suggestProducts(query: string): Promise<SearchHit[]> {
  const terms = suggestTerms(query);
  if (terms.length < SUGGEST_MIN_LENGTH) return [];
  const key = `bb:v4:suggest:${terms}`;
  const cached = readCache<SearchHit[]>(key);
  if (cached) return cached;
  if (!takeSuggestTurn()) throw new OffError("rate");
  const q = `${terms} countries:"en:united-states"`;
  const url = `https://search.openfoodfacts.org/search?q=${encodeURIComponent(q)}&langs=en&page_size=8&fields=${SEARCH_FIELDS}`;
  const data = await getJsonOnce(url);
  const hits = cleanHits(Array.isArray(data?.hits) ? data.hits : []).filter((h) => nameOf(h));
  writeCache(key, hits);
  return hits;
}

export async function getProduct(barcode: string): Promise<Product> {
  const [first = barcode, ...others] = lookupCodes(barcode);
  try {
    return await getProductByCode(first);
  } catch (e) {
    if (!(e instanceof OffError) || e.kind !== "notfound" || !others[0]) throw e;
    return getProductByCode(others[0]);
  }
}

async function getProductByCode(barcode: string): Promise<Product> {
  const key = `bb:v4:product:${barcode}`;
  const cached = readCache<Product>(key);
  if (cached) return cached;
  const url = `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(barcode)}.json?fields=code,product_name,product_name_en,brands,quantity,image_front_url,serving_size,serving_quantity,nutriments,ingredients_text_en,ingredients_text,allergens_tags`;
  const data = await getJson(url);
  if (data.status === 0 || !data.product) throw new OffError("notfound");
  const { brands, ...rest } = data.product as Product;
  const b = cleanBrands(brands);
  const p: Product = { ...rest, ...(b ? { brands: b } : {}), code: rest.code ?? barcode };
  writeCache(key, p);
  return p;
}

/** English ingredients only. Other languages are never shown. */
export function ingredientsOf(p: Product) {
  return p.ingredients_text_en?.trim() || "";
}

/** English product name when the source has one, otherwise the main name. */
export function nameOf(p: { product_name?: string; product_name_en?: string }) {
  return p.product_name_en?.trim() || p.product_name?.trim() || "";
}

export function rememberQuery(q: string) {
  writeCache("bb:lastQuery", q);
}
export function lastQuery() {
  return readCache<string>("bb:lastQuery") ?? "";
}
