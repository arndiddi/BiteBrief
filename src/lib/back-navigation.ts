export function hasPreviousPage(length: number, routerIndex: number, referrer: string) {
  // Chromium can count its initial blank tab as an entry on direct navigation.
  return routerIndex > 0 || length > 2 || (length > 1 && referrer !== "");
}