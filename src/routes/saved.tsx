import { createFileRoute, Link } from "@tanstack/react-router";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Confirm } from "@/components/bb/Confirm";
import { FoodCard } from "@/components/bb/FoodList";
import { NotStored } from "@/components/bb/SaveFood";
import { Segmented, Shell, StateBox } from "@/components/bb/Shell";
import { clearHistory, deleteFolder, FOLDER_NAME_LIMIT, removeFromHistory, renameFolder, useSaved } from "@/lib/saved";

export const Route = createFileRoute("/saved")({
  head: () => ({
    meta: [
      { title: "Saved foods | BiteBrief" },
      { name: "description", content: "Your saved foods, folders, notes and recently viewed products, kept on this device." },
      { property: "og:title", content: "Saved foods | BiteBrief" },
      { property: "og:description", content: "Your saved foods, folders, notes and recently viewed products, kept on this device." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: SavedPage,
});

type Tab = "saved" | "history";

function SavedPage() {
  const [tab, setTab] = useState<Tab>("saved");
  const { stored } = useSaved();
  return (
    <Shell back>
      <h1 className="mb-5 text-3xl font-extrabold">Your foods</h1>
      {!stored && <div className="mb-5"><NotStored /></div>}
      <Segmented label="Show" value={tab} onChange={setTab} options={[{ value: "saved", label: "Saved" }, { value: "history", label: "History" }]} />
      <div className="mt-5">{tab === "saved" ? <SavedTab /> : <HistoryTab />}</div>
      <p className="mt-8 text-xs leading-relaxed text-muted-foreground">
        Your list is saved on this device and is still here when you come back. Clearing your browser data removes it. On iPhone, Safari may also clear it after about a week without a visit. The Home Screen app keeps its own separate list and is the best place to save.
      </p>
    </Shell>
  );
}

function SavedTab() {
  const { saved, folders } = useSaved();
  const [picked, setPicked] = useState<string | null>(null);
  const folder = picked !== null && folders.includes(picked) ? picked : null;
  const foods = folder === null ? saved : saved.filter((f) => f.folders.includes(folder));
  if (!saved.length && !folders.length)
    return (
      <StateBox title="Nothing saved yet">
        <p>Open a product and tap Save this food. You can add a note and sort foods into folders such as Gym.</p>
        <Button asChild><Link to="/" search={{ q: undefined }}>Find a food</Link></Button>
      </StateBox>
    );
  return (
    <>
      {folders.length > 0 && (
        <div role="group" aria-label="Folder" className="mb-5 flex flex-wrap gap-2">
          {[null, ...folders].map((f) => {
            const on = f === folder;
            const count = f === null ? saved.length : saved.filter((x) => x.folders.includes(f)).length;
            return (
              <Button key={f ?? ""} variant="outline" aria-pressed={on} onClick={() => setPicked(f)} className={on ? "bg-foreground text-card hover:bg-foreground hover:text-card" : ""}>
                {f ?? "All"} ({count})
              </Button>
            );
          })}
        </div>
      )}
      {foods.length ? (
        <ul className="space-y-3">
          {foods.map((f) => (
            <FoodCard key={f.code} food={f}>
              {(f.note.trim() || f.folders.length > 0) && (
                <div className="space-y-2 border-t border-dashed border-border px-4 py-3 text-sm">
                  {f.note.trim() && <p className="whitespace-pre-wrap break-words">{f.note}</p>}
                  {f.folders.length > 0 && <p className="text-xs text-muted-foreground">In {f.folders.join(", ")}</p>}
                </div>
              )}
            </FoodCard>
          ))}
        </ul>
      ) : (
        <StateBox title={folder === null ? "No saved foods" : `${folder} is empty`}>
          <p>Open a product, save it, then choose a folder.</p>
        </StateBox>
      )}
      {folder !== null && <FolderTools key={folder} folder={folder} onRenamed={setPicked} />}
    </>
  );
}

function FolderTools({ folder, onRenamed }: { folder: string; onRenamed: (name: string) => void }) {
  const id = useId();
  const [name, setName] = useState<string | null>(null);
  const [wrong, setWrong] = useState(false);
  if (name === null)
    return (
      <div className="mt-5 flex flex-wrap gap-2">
        <Button variant="link" className="px-2" onClick={() => setName(folder)}>Rename folder</Button>
        <Confirm title={`Delete ${folder}?`} text="The foods inside stay saved." action="Delete folder" onConfirm={() => deleteFolder(folder)}>
          <Button variant="link" className="px-2">Delete folder</Button>
        </Confirm>
      </div>
    );
  return (
    <form
      className="mt-5"
      onSubmit={(e) => {
        e.preventDefault();
        const next = renameFolder(folder, name);
        if (next === null) return setWrong(true);
        onRenamed(next);
        setName(null);
      }}
    >
      <label htmlFor={id} className="mb-2 block text-sm font-semibold">Folder name</label>
      <div className="flex gap-2">
        <Input id={id} autoFocus value={name} maxLength={FOLDER_NAME_LIMIT} onChange={(e) => { setName(e.target.value); setWrong(false); }} className="market-input h-11 min-w-0 flex-1 text-base" />
        <Button type="submit">Save</Button>
        <Button variant="ghost" type="button" onClick={() => setName(null)}>Cancel</Button>
      </div>
      {wrong && <p role="alert" className="mt-2 text-sm">Use a name that is not blank and not already taken.</p>}
    </form>
  );
}

function HistoryTab() {
  const { history } = useSaved();
  if (!history.length)
    return <StateBox title="No history yet"><p>Products you open show up here.</p></StateBox>;
  return (
    <>
      <ul className="space-y-3">
        {history.map((f) => (
          <FoodCard key={f.code} food={f}>
            <div className="border-t border-dashed border-border px-2">
              <Button variant="link" className="px-2" aria-label={`Remove ${f.name || "this product"} from history`} onClick={() => removeFromHistory(f.code)}>Remove</Button>
            </div>
          </FoodCard>
        ))}
      </ul>
      <Confirm title="Clear your history?" text="Your saved foods are not affected." action="Clear history" onConfirm={clearHistory}>
        <Button variant="outline" className="mt-5">Clear history</Button>
      </Confirm>
    </>
  );
}
