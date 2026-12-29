import { beforeEach, describe, expect, it, vi } from "vitest";
import { expandUpcE, lookupCodes, normalizeBarcode, shortenUpcA } from "@/lib/barcode";

const store = "bb:saved:v1";
const read = () => JSON.parse(localStorage.getItem(store) ?? "null");
const product = (code: string, name = `Food ${code}`) => ({ code, product_name: name });

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  vi.resetModules();
  vi.restoreAllMocks();
});

describe("Barcodes", () => {
  it("accepts the 12 digits on a US package in the source's 13 digit form", () => {
    expect(normalizeBarcode("0 16000 43509 4")).toBe("0016000435094");
    expect(normalizeBarcode("0016000435094")).toBe("0016000435094");
  });
  it("rejects wrong digits, wrong lengths and words", () => {
    for (const bad of ["016000435095", "1234", "", "cheerios", "7up"]) expect(normalizeBarcode(bad)).toBeNull();
  });
  it("looks up a small can code in both its short and long form", () => {
    expect(normalizeBarcode("01201303")).toBe("01201303");
    expect(expandUpcE("01201303")).toBe("012000000133");
    expect(lookupCodes("01201303")).toEqual(["01201303", "0012000000133"]);
    expect(lookupCodes("0012000000133")).toEqual(["0012000000133", "01201303"]);
    expect(lookupCodes("0016000435094")).toEqual(["0016000435094"]);
  });
  it("shortens every kind of long code back to where it came from", () => {
    for (const body of ["123450", "123451", "123452", "123453", "123454", "123455", "123459"]) {
      const short = [..."0123456789"].map((c) => `0${body}${c}`).find((c) => expandUpcE(c))!;
      expect(shortenUpcA(expandUpcE(short)!)).toBe(short);
    }
  });
});

describe("Saved foods", () => {
  it("keeps history newest first, without repeats, up to the limit", async () => {
    const s = await import("@/lib/saved");
    for (let i = 0; i < s.HISTORY_LIMIT + 5; i++) s.recordView(product(String(i)));
    s.recordView(product("20"));
    const codes = read().history.map((h: { code: string }) => h.code);
    expect(codes).toHaveLength(s.HISTORY_LIMIT);
    expect(codes[0]).toBe("20");
    expect(new Set(codes).size).toBe(codes.length);
  });
  it("keeps the note and folders when a food is saved twice", async () => {
    const s = await import("@/lib/saved");
    s.saveFood(product("1"));
    s.setNote("1", "After leg day");
    s.toggleFolder("1", s.addFolder(" Gym ")!);
    s.saveFood(product("1"));
    expect(read().saved).toMatchObject([{ note: "After leg day", folders: ["Gym"] }]);
  });
  it("treats folder names as the same whatever the capitals", async () => {
    const s = await import("@/lib/saved");
    s.addFolder("Gym");
    expect(s.addFolder("gym")).toBe("Gym");
    s.addFolder("Snacks");
    expect(s.renameFolder("Snacks", "GYM")).toBeNull();
    expect(read().folders).toEqual(["Gym", "Snacks"]);
  });
  it("renames a folder on its foods, and deleting it keeps them", async () => {
    const s = await import("@/lib/saved");
    s.saveFood(product("1"));
    s.toggleFolder("1", s.addFolder("Gym")!);
    s.renameFolder("Gym", "Training");
    expect(read().saved[0].folders).toEqual(["Training"]);
    s.deleteFolder("Training");
    expect(read()).toMatchObject({ folders: [], saved: [{ code: "1", folders: [] }] });
  });
  it("does not overwrite changes made in another tab", async () => {
    const s = await import("@/lib/saved");
    s.saveFood(product("1"));
    const other = read();
    other.saved.push({ code: "2", name: "Other tab", at: 1, note: "", folders: [] });
    localStorage.setItem(store, JSON.stringify(other));
    s.recordView(product("3"));
    expect(read().saved).toHaveLength(2);
  });
  it("starts empty instead of crashing on damaged data", async () => {
    localStorage.setItem(store, '{"history":"broken"}');
    const s = await import("@/lib/saved");
    s.recordView(product("1"));
    expect(read().history).toHaveLength(1);
  });
});

describe("Suggestions", () => {
  it("matches an unfinished last word and drops search symbols", async () => {
    const { suggestTerms } = await import("@/lib/off");
    expect(suggestTerms("Greek yog")).toBe("greek yog*");
    expect(suggestTerms('mac & "chee')).toBe("mac chee*");
    expect(suggestTerms("lay's")).toBe("lay's");
  });
  it("uses at most 6 requests a minute and never repeats one", async () => {
    const fetch = vi.fn(async () => new Response(JSON.stringify({ hits: [{ code: "1", product_name: "A" }] })));
    vi.stubGlobal("fetch", fetch);
    const { suggestProducts } = await import("@/lib/off");
    for (const q of ["oat", "oat", "oats", "rice", "corn", "milk", "soda"]) await suggestProducts(q);
    expect(fetch).toHaveBeenCalledTimes(6);
    await expect(suggestProducts("bread")).rejects.toMatchObject({ kind: "rate" });
    expect(fetch).toHaveBeenCalledTimes(6);
  });
});
