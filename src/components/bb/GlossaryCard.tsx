import { X } from "lucide-react";
import type { GlossaryEntry } from "@/data/glossary";
import { useIsMobile } from "@/hooks/use-mobile";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Drawer, DrawerContent, DrawerTitle, DrawerDescription } from "@/components/ui/drawer";
import { Button } from "@/components/ui/button";

function Body({ entry, onClose, Title, Desc }: { entry: GlossaryEntry; onClose: () => void; Title: typeof DialogTitle; Desc: typeof DialogDescription }) {
  return (
    <div className="relative space-y-4 p-1">
      <Button variant="ghost" size="icon" aria-label="Close explanation" onClick={onClose} className="absolute right-0 top-0">
        <X className="h-5 w-5" />
      </Button>
      <div className="pr-12">
        <Title className="text-xl font-bold">{entry.name}</Title>
        <span className="mt-2 inline-block rounded-full bg-muted px-3 py-1 text-xs font-medium">{entry.category}</span>
      </div>
      <Desc asChild>
        <div className="space-y-3 text-sm text-foreground">
          <p><span className="font-semibold">What it is:</span> {entry.whatItIs}</p>
          <p><span className="font-semibold">Why it is used:</span> {entry.whyUsed}</p>
          {entry.aliases.length > 0 && (
            <p><span className="font-semibold">Also listed as:</span> {entry.aliases.join(", ")}</p>
          )}
        </div>
      </Desc>
    </div>
  );
}

export function GlossaryCard({ entry, onClose }: { entry: GlossaryEntry | null; onClose: () => void }) {
  const mobile = useIsMobile();
  const open = !!entry;
  if (mobile)
    return (
      <Drawer open={open} onOpenChange={(o) => !o && onClose()}>
        <DrawerContent data-category={entry?.category} className="glossary-panel category-label px-5 pb-8 pt-2">
          {entry && <Body entry={entry} onClose={onClose} Title={DrawerTitle as typeof DialogTitle} Desc={DrawerDescription as typeof DialogDescription} />}
        </DrawerContent>
      </Drawer>
    );
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent data-category={entry?.category} className="glossary-panel category-label [&>button:last-child]:hidden">
        {entry && <Body entry={entry} onClose={onClose} Title={DialogTitle} Desc={DialogDescription} />}
      </DialogContent>
    </Dialog>
  );
}
