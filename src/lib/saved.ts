import { useSyncExternalStore } from "react";
import { z } from "zod";
import { nameOf, type Product } from "./off";

/**
 * History, saved foods, notes and folders. Everything lives in this browser's
 * localStorage. Nothing is sent anywhere.
 */
const KEY = "bb:saved:v1";
export const HISTORY_LIMIT = 50;
export const NOTE_LIMIT = 500;
export const FOLDER_NAME_LIMIT = 30;

const foodSchema = z.object({
  code: z.string(),
  name: z.string(),
  brands: z.string().optional(),
  quantity: z.string().optional(),
  image: z.string().optional(),
  at: z.number(),
});
const savedSchema = foodSchema.extend({ note: z.string(), folders: z.array(z.string()) });
const stateSchema = z.object({
  history: z.array(foodSchema),
  saved: z.array(savedSchema),
  folders: z.array(z.string()),
});

export type Food = z.infer<typeof foodSchema>;
export type SavedFood = z.infer<typeof savedSchema>;
export type SavedState = z.infer<typeof stateSchema> & { stored: boolean };

const EMPTY: SavedState = { history: [], saved: [], folders: [], stored: true };
let state: SavedState | null = null;
const listeners = new Set<() => void>();

function load(): SavedState {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return EMPTY;
    const parsed = stateSchema.safeParse(JSON.parse(raw));
    return parsed.success ? { ...parsed.data, stored: true } : EMPTY;
  } catch {
    return EMPTY;
  }
}

function current(): SavedState {
  return (state ??= load());
}

function commit(change: (s: SavedState) => Partial<SavedState>) {
  // Read again first so another open tab's changes are not overwritten.
  const base = state && !state.stored ? state : load();
  const next = { ...base, ...change(base) };
  let stored = true;
  try {
    localStorage.setItem(KEY, JSON.stringify({ history: next.history, saved: next.saved, folders: next.folders }));
  } catch {
    stored = false; // storage full or blocked; keep it for this visit and tell the user
  }
  state = { ...next, stored };
  listeners.forEach((l) => l());
}

function onStorage(e: StorageEvent) {
  if (e.key !== KEY && e.key !== null) return;
  state = load();
  listeners.forEach((l) => l());
}

function subscribe(listener: () => void) {
  if (listeners.size === 0) {
    window.addEventListener("storage", onStorage);
    if (!state || state.stored) state = load(); // another tab may have changed it since
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) window.removeEventListener("storage", onStorage);
  };
}

export function useSaved(): SavedState {
  return useSyncExternalStore(subscribe, current, () => EMPTY);
}

export function foodOf(p: Product): Food {
  return {
    code: p.code,
    name: nameOf(p),
    ...(p.brands ? { brands: p.brands } : {}),
    ...(p.quantity ? { quantity: p.quantity } : {}),
    ...(p.image_front_url ? { image: p.image_front_url } : {}),
    at: Date.now(),
  };
}

export function recordView(p: Product) {
  const food = foodOf(p);
  commit((s) => ({ history: [food, ...s.history.filter((h) => h.code !== food.code)].slice(0, HISTORY_LIMIT) }));
}
export function removeFromHistory(code: string) {
  commit((s) => ({ history: s.history.filter((h) => h.code !== code) }));
}
export function clearHistory() {
  commit(() => ({ history: [] }));
}

export function saveFood(p: Product) {
  const food = foodOf(p);
  commit((s) => (s.saved.some((f) => f.code === food.code) ? {} : { saved: [{ ...food, note: "", folders: [] }, ...s.saved] }));
  // Asks the browser not to clear this data when space runs low.
  void navigator.storage?.persist?.().catch(() => false);
}
export function unsaveFood(code: string) {
  commit((s) => ({ saved: s.saved.filter((f) => f.code !== code) }));
}
export function setNote(code: string, note: string) {
  const text = note.slice(0, NOTE_LIMIT);
  commit((s) => ({ saved: s.saved.map((f) => (f.code === code ? { ...f, note: text } : f)) }));
}

const same = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
const cleanName = (name: string) => name.replace(/\s+/g, " ").trim().slice(0, FOLDER_NAME_LIMIT);

/** Creates the folder if needed and returns its name, or null for a blank name. */
export function addFolder(name: string): string | null {
  const clean = cleanName(name);
  if (!clean) return null;
  const existing = load().folders.find((f) => same(f, clean)) ?? current().folders.find((f) => same(f, clean));
  if (existing) return existing;
  commit((s) => ({ folders: [...s.folders, clean] }));
  return clean;
}
export function toggleFolder(code: string, folder: string) {
  commit((s) => ({
    saved: s.saved.map((f) =>
      f.code !== code
        ? f
        : { ...f, folders: f.folders.includes(folder) ? f.folders.filter((x) => x !== folder) : [...f.folders, folder] },
    ),
  }));
}
/** Returns the new name, or null when it is blank or already used by another folder. */
export function renameFolder(from: string, to: string): string | null {
  const clean = cleanName(to);
  if (!clean || current().folders.some((f) => f !== from && same(f, clean))) return null;
  const swap = (list: string[]) => list.map((f) => (f === from ? clean : f));
  commit((s) => ({ folders: swap(s.folders), saved: s.saved.map((f) => ({ ...f, folders: swap(f.folders) })) }));
  return clean;
}
/** Foods in the folder stay saved. */
export function deleteFolder(name: string) {
  commit((s) => ({
    folders: s.folders.filter((f) => f !== name),
    saved: s.saved.map((f) => ({ ...f, folders: f.folders.filter((x) => x !== name) })),
  }));
}

/** Foods on this device whose name or brand contains every typed word. Saved foods come first. */
export function matchFoods(s: Pick<SavedState, "saved" | "history">, query: string, limit: number): Food[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const seen = new Set<string>();
  return [...s.saved, ...s.history]
    .filter((f) => {
      const text = `${f.name} ${f.brands ?? ""}`.toLowerCase();
      if (seen.has(f.code) || !words.every((w) => text.includes(w))) return false;
      seen.add(f.code);
      return true;
    })
    .slice(0, limit);
}
