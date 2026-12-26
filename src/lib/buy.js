/**
 * "Where to buy" on the fragrance card. It is off until a fragrance in fragrances.json gets a `buyUrl`, a full https address of a real retailer page.
 * Returns the address, or null when there is none or it is not a proper https link.
 */
export function buyLink(fragrance) {
  if (typeof fragrance.buyUrl !== "string") return null;
  try { const u = new URL(fragrance.buyUrl); return u.protocol === "https:" && u.hostname.includes(".") && !u.username ? u.href : null; } catch { return null; }
}
