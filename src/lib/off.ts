export type SearchHit = {
  code: string;
  product_name?: string;
  brands?: string;
  quantity?: string;
  image_front_small_url?: string;
};
export type Product = {
  code: string;
  product_name?: string;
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

async function getJson(url: string) {
  let res: Response;
  try {
    res = await fetch(url);
  } catch {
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

export async function searchProducts(query: string): Promise<SearchHit[]> {
  const q = query.trim().toLowerCase();
  const key = `bb:search:${q}`;
  const cached = readCache<SearchHit[]>(key);
  if (cached) return cached;
  const url = `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1&page_size=20&fields=code,product_name,brands,quantity,image_front_small_url`;
  const data = await getJson(url);
  const hits: SearchHit[] = (data.products ?? []).filter((p: SearchHit) => p.code);
  writeCache(key, hits);
  return hits;
}

export async function getProduct(barcode: string): Promise<Product> {
  const key = `bb:product:${barcode}`;
  const cached = readCache<Product>(key);
  if (cached) return cached;
  const url = `https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(barcode)}.json?fields=code,product_name,brands,quantity,image_front_url,serving_size,serving_quantity,nutriments,ingredients_text_en,ingredients_text,allergens_tags`;
  const data = await getJson(url);
  if (data.status === 0 || !data.product) throw new OffError("notfound");
  const p: Product = { ...data.product, code: data.product.code ?? barcode };
  writeCache(key, p);
  return p;
}

export function ingredientsOf(p: Product) {
  return p.ingredients_text_en?.trim() || p.ingredients_text?.trim() || "";
}

export function rememberQuery(q: string) {
  writeCache("bb:lastQuery", q);
}
export function lastQuery() {
  return readCache<string>("bb:lastQuery") ?? "";
}
