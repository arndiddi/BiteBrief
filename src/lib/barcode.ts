/** Mod 10 check digit used by EAN 8, UPC A, EAN 13 and GTIN 14. */
function hasValidCheckDigit(code: string) {
  const digits = [...code].map(Number);
  const check = digits.pop();
  const sum = digits.reverse().reduce((s, d, i) => s + d * (i % 2 === 0 ? 3 : 1), 0);
  return check === (10 - (sum % 10)) % 10;
}

/** Small packages (many cans) carry an 8 digit UPC E, a squeezed form of a 12 digit UPC A. */
export function expandUpcE(code: string): string | null {
  if (!/^[01]\d{7}$/.test(code)) return null;
  const [system, a, b, c, d, e, last, check] = code;
  let body: string;
  if (last === "0" || last === "1" || last === "2") body = `${a}${b}${last}0000${c}${d}${e}`;
  else if (last === "3") body = `${a}${b}${c}00000${d}${e}`;
  else if (last === "4") body = `${a}${b}${c}${d}00000${e}`;
  else body = `${a}${b}${c}${d}${e}0000${last}`;
  const full = `${system}${body}${check}`;
  return hasValidCheckDigit(full) ? full : null;
}

/** The reverse of expandUpcE, for codes that have a short form. */
export function shortenUpcA(code: string): string | null {
  if (!/^[01]\d{11}$/.test(code)) return null;
  const m = code.slice(1, 6);
  const p = code.slice(6, 11);
  const bodies = [
    `${m.slice(0, 2)}${p.slice(2)}${m[2]}`,
    `${m.slice(0, 3)}${p.slice(3)}3`,
    `${m.slice(0, 4)}${p[4]}4`,
    `${m}${p[4]}`,
  ];
  return bodies.map((b) => `${code[0]}${b}${code[11]}`).find((short) => expandUpcE(short) === code) ?? null;
}

/**
 * Turns a scanned or typed number into the form Open Food Facts uses,
 * or null when it is not a real product barcode.
 */
export function normalizeBarcode(raw: string): string | null {
  const code = raw.replace(/[\s-]/g, "");
  if (!/^\d+$/.test(code)) return null;
  if (code.length === 8) return hasValidCheckDigit(code) || expandUpcE(code) ? code : null;
  if (![12, 13, 14].includes(code.length) || !hasValidCheckDigit(code)) return null;
  if (code.length === 12) return `0${code}`;
  if (code.length === 14 && code.startsWith("0")) return code.slice(1);
  return code;
}

/** Codes to look up, in order. Small packages may be filed under either their short or long form. */
export function lookupCodes(code: string): string[] {
  const long = expandUpcE(code);
  if (long) return [code, `0${long}`];
  const short = code.length === 13 && code.startsWith("0") ? shortenUpcA(code.slice(1)) : null;
  return short ? [code, short] : [code];
}
