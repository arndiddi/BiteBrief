/** Shown on computers only (see .phone-code in styles.css). The code opens the live site on a phone. */
export function PhoneCode() {
  return (
    <aside aria-labelledby="phone-code" className="phone-code market-card mt-8 items-center gap-5 p-5">
      <img src="/qr-bitebrief.svg" width={128} height={128} alt="QR code that opens bitebrief.lovable.app" className="shrink-0" />
      <div>
        <h2 id="phone-code" className="text-lg font-bold">Use BiteBrief on your phone</h2>
        <p className="mt-1 text-sm text-muted-foreground">Barcode scanning works best on a phone. Point your phone camera at this code to open BiteBrief there.</p>
      </div>
    </aside>
  );
}
