import { useEffect, useId, useRef, useState } from "react";
import { ScanBarcode } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { normalizeBarcode } from "@/lib/barcode";

type CameraState = "starting" | "looking" | "denied" | "missing" | "failed";

const MESSAGES: Record<CameraState, string> = {
  starting: "Starting the camera. Your browser may ask for permission.",
  looking: "Hold the barcode inside the frame. It opens on its own.",
  denied: "Camera access is off for BiteBrief. Allow it in your browser settings, or type the number below.",
  missing: "No camera was found on this device. Type the number below instead.",
  failed: "The camera could not start. Try again, or type the number below.",
};

function Camera({ onCode }: { onCode: (code: string) => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const [state, setState] = useState<CameraState>("starting");
  const [attempt, setAttempt] = useState(0);
  const done = useRef(onCode);
  useEffect(() => {
    done.current = onCode;
  });

  useEffect(() => {
    const stop = new AbortController();
    let stream: MediaStream | undefined;
    const run = async () => {
      setState("starting");
      try {
        if (!navigator.mediaDevices?.getUserMedia) return setState("missing");
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: "environment" }, width: { ideal: 1280 }, height: { ideal: 960 } },
          audio: false,
        });
        const el = video.current;
        if (stop.signal.aborted || !el) return stream.getTracks().forEach((t) => t.stop());
        el.srcObject = stream;
        await el.play();
        const { scanVideo } = await import("@/lib/scanner");
        if (stop.signal.aborted) return;
        setState("looking");
        const code = await scanVideo(el, stop.signal);
        if (code) {
          navigator.vibrate?.(60);
          done.current(code);
        }
      } catch (e) {
        stream?.getTracks().forEach((t) => t.stop());
        if (stop.signal.aborted) return;
        const name = e instanceof DOMException ? e.name : "";
        setState(name === "NotAllowedError" ? "denied" : name === "NotFoundError" ? "missing" : "failed");
      }
    };
    void run();
    return () => {
      stop.abort();
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, [attempt]);

  const live = state === "starting" || state === "looking";
  return (
    <div className="space-y-3">
      <div className="scan-view" hidden={!live}>
        <video ref={video} muted playsInline className="h-full w-full object-cover" aria-label="Camera view" />
        <div className="scan-frame" aria-hidden />
      </div>
      <p role="status" className="text-sm">{MESSAGES[state]}</p>
      {(state === "failed" || state === "denied") && <Button variant="outline" onClick={() => setAttempt((n) => n + 1)}>Try the camera again</Button>}
    </div>
  );
}

function TypeNumber({ onCode }: { onCode: (code: string) => void }) {
  const id = useId();
  const [value, setValue] = useState("");
  const [wrong, setWrong] = useState(false);
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        e.stopPropagation(); // the dialog sits inside the search form in React's tree
        const code = normalizeBarcode(value);
        if (code) onCode(code);
        else setWrong(true);
      }}
    >
      <label htmlFor={id} className="mb-2 block text-sm font-semibold">Or type the number under the barcode</label>
      <div className="flex gap-2">
        <Input id={id} inputMode="numeric" autoComplete="off" value={value} onChange={(e) => { setValue(e.target.value); setWrong(false); }} aria-invalid={wrong} aria-describedby={wrong ? `${id}-error` : undefined} className="market-input h-12 min-w-0 flex-1 text-base" />
        <Button type="submit" className="h-11">Open</Button>
      </div>
      {wrong && <p id={`${id}-error`} role="alert" className="mt-2 text-sm">That number does not look complete. Check every digit, including the small ones at each end.</p>}
    </form>
  );
}

export function ScanButton({ onCode }: { onCode: (code: string) => void }) {
  const [open, setOpen] = useState(false);
  const finish = (code: string) => {
    setOpen(false);
    onCode(code);
  };
  return (
    <>
      <Button type="button" variant="outline" onClick={() => setOpen(true)} className="mt-4 h-12 w-full text-base">
        <ScanBarcode aria-hidden />Scan a barcode
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="glossary-panel w-[calc(100%-2rem)] p-5 [&>button:last-child]:hidden" onOpenAutoFocus={(e) => e.preventDefault()}>
          <div className="flex items-center justify-between gap-3">
            <DialogTitle className="text-xl font-bold">Scan a barcode</DialogTitle>
            <Button variant="ghost" onClick={() => setOpen(false)}>Close</Button>
          </div>
          <Camera onCode={finish} />
          <TypeNumber onCode={finish} />
          <DialogDescription className="text-xs">The camera picture stays on your device. Only the barcode number is looked up.</DialogDescription>
        </DialogContent>
      </Dialog>
    </>
  );
}
