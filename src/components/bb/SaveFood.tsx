import { useId, useState } from "react";
import { Bookmark, BookmarkCheck, Check, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useInstall } from "@/lib/install";
import type { Product } from "@/lib/off";
import { addFolder, FOLDER_NAME_LIMIT, NOTE_LIMIT, saveFood, setNote, toggleFolder, unsaveFood, useSaved, type SavedFood } from "@/lib/saved";
import { Confirm } from "./Confirm";

const IDEAS = ["Gym", "Breakfast", "Snacks"];

export function SaveButton({ product }: { product: Product }) {
  const saved = useSaved().saved.find((f) => f.code === product.code);
  const cls = "h-12 w-full text-base";
  if (!saved) return <Button className={cls} onClick={() => saveFood(product)}><Bookmark aria-hidden />Save this food</Button>;
  const label = <><BookmarkCheck aria-hidden />Saved. Tap to remove</>;
  if (!saved.note.trim() && !saved.folders.length)
    return <Button variant="secondary" className={cls} onClick={() => unsaveFood(product.code)}>{label}</Button>;
  return (
    <Confirm title="Remove this saved food?" text="Its note and folder choices will be deleted from this device." action="Remove" onConfirm={() => unsaveFood(product.code)}>
      <Button variant="secondary" className={cls}>{label}</Button>
    </Confirm>
  );
}

/** Tells people where their saved foods live. */
export function SaveNotice() {
  const { mode } = useInstall();
  return (
    <p className="text-xs leading-relaxed text-muted-foreground">
      Saves to this device only.
      {mode === "ios" && " To keep your list long term, add BiteBrief to your Home Screen and save there. This browser may clear it after about a week without a visit."}
    </p>
  );
}

/** Folders and note, shown once a food is saved. */
export function SavedDetails({ code }: { code: string }) {
  const { saved, folders, stored } = useSaved();
  const food = saved.find((f) => f.code === code);
  if (!food) return null;
  return (
    <section aria-labelledby="mine" className="market-card space-y-5 p-5">
      <h2 id="mine" className="text-xl font-bold">Your folders and note</h2>
      {!stored && <NotStored />}
      <FolderPicker food={food} folders={folders} />
      <Note food={food} />
    </section>
  );
}

export function NotStored() {
  return <p role="alert" className="text-sm font-semibold">This browser is not letting BiteBrief store anything, so your changes will be gone when you close the page.</p>;
}

function FolderPicker({ food, folders }: { food: SavedFood; folders: string[] }) {
  const id = useId();
  const [name, setName] = useState("");
  const ideas = IDEAS.filter((i) => !folders.some((f) => f.toLowerCase() === i.toLowerCase()));
  const put = (folder: string) => {
    const made = addFolder(folder);
    if (made && !food.folders.includes(made)) toggleFolder(food.code, made);
    if (made) setName("");
  };
  return (
    <div>
      <p className="mb-2 text-sm font-semibold">Folders</p>
      <div className="flex flex-wrap gap-2">
        {folders.map((f) => {
          const on = food.folders.includes(f);
          return (
            <Button key={f} variant="outline" aria-pressed={on} onClick={() => toggleFolder(food.code, f)} className={on ? "bg-foreground text-card hover:bg-foreground hover:text-card" : ""}>
              {on && <Check aria-hidden />}{f}
            </Button>
          );
        })}
        {folders.length < 3 && ideas.map((f) => (
          <Button key={f} variant="outline" onClick={() => put(f)} aria-label={`Add to a new folder called ${f}`} className="border-dashed"><Plus aria-hidden />{f}</Button>
        ))}
      </div>
      <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); put(name); }}>
        <label htmlFor={id} className="sr-only">New folder name</label>
        <Input id={id} value={name} maxLength={FOLDER_NAME_LIMIT} onChange={(e) => setName(e.target.value)} placeholder="New folder name" autoComplete="off" className="market-input h-11 min-w-0 flex-1 text-base" />
        <Button type="submit" variant="outline" disabled={!name.trim()}>Add</Button>
      </form>
    </div>
  );
}

function Note({ food }: { food: SavedFood }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-semibold">Note</label>
      <textarea id={id} rows={3} value={food.note} maxLength={NOTE_LIMIT} onChange={(e) => setNote(food.code, e.target.value)} placeholder="For example: quick snack after the gym" className="note-input w-full px-4 py-3 text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring" />
      <p className="mt-1 text-xs text-muted-foreground">Saved on this device as you type.</p>
    </div>
  );
}
