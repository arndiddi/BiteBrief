import { prepareZXingModule, readBarcodes } from "zxing-wasm/reader";
import wasmUrl from "zxing-wasm/reader/zxing_reader.wasm?url";
import { normalizeBarcode } from "./barcode";

// Serve the reader from our own site instead of the package's default CDN.
prepareZXingModule({
  overrides: { locateFile: (path: string, prefix: string) => (path.endsWith(".wasm") ? wasmUrl : prefix + path) },
});

const PAUSE_MS = 150;
const MAX_WIDTH = 1280;

/** Reads barcodes from a playing video until one is confirmed or the signal aborts. Frames never leave the device. */
export async function scanVideo(video: HTMLVideoElement, signal: AbortSignal): Promise<string | null> {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("Canvas is not available");
  let previous = "";
  while (!signal.aborted) {
    if (video.videoWidth > 0) {
      const scale = Math.min(1, MAX_WIDTH / video.videoWidth);
      canvas.width = Math.round(video.videoWidth * scale);
      canvas.height = Math.round(video.videoHeight * scale);
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const found = await readBarcodes(ctx.getImageData(0, 0, canvas.width, canvas.height), {
        formats: ["EAN13", "EAN8", "UPCA", "UPCE"],
        maxNumberOfSymbols: 1,
        tryHarder: true,
      });
      const code = found[0] ? normalizeBarcode(found[0].text) : null;
      // Two matching reads in a row guard against a misread digit.
      if (code && code === previous) return signal.aborted ? null : code;
      if (code) previous = code;
    }
    await new Promise((r) => setTimeout(r, PAUSE_MS));
  }
  return null;
}
