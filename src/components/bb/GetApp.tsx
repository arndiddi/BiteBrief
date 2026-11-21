import { useState } from "react";
import { Download, Share, X } from "lucide-react";
import { useInstall } from "@/lib/install";
import { useIsMobile } from "@/hooks/use-mobile";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Drawer, DrawerContent, DrawerTitle, DrawerDescription } from "@/components/ui/drawer";

function Steps({ ios, onClose, Title, Desc }: { ios: boolean; onClose: () => void; Title: typeof DialogTitle; Desc: typeof DialogDescription }) {
  return (
    <div className="relative space-y-4 p-1">
      <Button variant="ghost" size="icon" aria-label="Close" onClick={onClose} className="absolute right-0 top-0">
        <X className="h-5 w-5" />
      </Button>
      <Title className="pr-12 text-xl font-bold">Add BiteBrief to your Home Screen</Title>
      <Desc asChild>
        <div className="space-y-3 text-sm text-foreground">
          {ios ? (
            <ol className="list-decimal space-y-2 pl-5">
              <li>Open this page in Safari.</li>
              <li>
                Tap the Share button <Share aria-label="Share icon" className="inline h-4 w-4 align-text-bottom" /> at the bottom of the screen.
              </li>
              <li>Scroll down, tap <span className="font-semibold">Add to Home Screen</span>, then tap <span className="font-semibold">Add</span>.</li>
            </ol>
          ) : (
            <ol className="list-decimal space-y-2 pl-5">
              <li>Open your browser menu.</li>
              <li>Tap <span className="font-semibold">Install app</span> or <span className="font-semibold">Add to Home screen</span>.</li>
            </ol>
          )}
          <p className="text-muted-foreground">BiteBrief then opens full screen from your Home Screen, like an app. Nothing to download from an app store.</p>
        </div>
      </Desc>
    </div>
  );
}

export function GetApp() {
  const { mode, promptInstall } = useInstall();
  const [open, setOpen] = useState(false);
  const mobile = useIsMobile();
  if (mode === "hidden") return null;

  const onClick = async () => {
    if (mode === "prompt" && (await promptInstall())) return;
    setOpen(true);
  };
  const close = () => setOpen(false);
  const ios = mode === "ios";

  return (
    <>
      <Button variant="outline" onClick={onClick} className="ml-auto min-h-11 rounded-full border-2 border-foreground bg-card px-4 font-semibold">
        <Download aria-hidden className="h-4 w-4" />
        Get the app
      </Button>
      {mobile ? (
        <Drawer open={open} onOpenChange={setOpen}>
          <DrawerContent className="glossary-panel px-5 pb-8 pt-2">
            <Steps ios={ios} onClose={close} Title={DrawerTitle as typeof DialogTitle} Desc={DrawerDescription as typeof DialogDescription} />
          </DrawerContent>
        </Drawer>
      ) : (
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogContent className="glossary-panel [&>button:last-child]:hidden">
            <Steps ios={ios} onClose={close} Title={DialogTitle} Desc={DialogDescription} />
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
