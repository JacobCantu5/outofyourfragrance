import { describe, expect, it } from "vitest";
import perf from "../src/data/performance.json";
import { scentProfile } from "../src/lib/profile.js";
import { cleanShelf, EMPTY_SHELF, SHELVES } from "../src/lib/shelf.js";
import { exportName, exportShelf, mergeShelf, readShelfFile, removeAdded } from "../src/lib/shelfFile.js";
import { rankToday, seasonOf, timeOf, wearReason } from "../src/lib/wear.js";
import { fragrances } from "./helpers.js";

const byId = Object.fromEntries(fragrances.map((f) => [f.id, f])), known = new Set(Object.keys(byId)), ids = [...known], day = new Date(2026, 11, 26, 9), shelf = (o) => ({ ...EMPTY_SHELF, ...o });
const count = (s) => SHELVES.reduce((n, { id }) => n + s[id].length, 0);

describe("what to wear today", () => {
  it("knows the season on both halves of the world, and day from night", () => {
    const m = (i) => new Date(2026, i, 15); expect([0, 2, 5, 8, 11].map((i) => seasonOf(m(i), "Europe/Paris"))).toEqual(["winter", "spring", "summer", "autumn", "winter"]); expect([0, 2, 5, 8, 11].map((i) => seasonOf(m(i), "Australia/Sydney"))).toEqual(["summer", "autumn", "winter", "spring", "summer"]); expect(seasonOf(m(1), "")).toBe("winter");
    expect([5, 6, 17, 18, 23].map((h) => timeOf(new Date(2026, 5, 1, h)))).toEqual(["night", "day", "day", "night", "night"]);
  });
  it("picks only from owned bottles, best fits first, and stays the same all day", () => {
    const owned = ids.filter((_, i) => i % 7 === 0), sky = { season: "winter", time: "night" }, list = rankToday(owned, perf, sky, day);
    expect(list.map((x) => x.id).sort()).toEqual([...owned].sort()); expect(rankToday([...owned].reverse(), perf, sky, new Date(2026, 11, 26, 22))).toEqual(list);
    const firstMiss = list.findIndex((x) => !x.fits); expect(list.slice(firstMiss).every((x) => !x.fits) || firstMiss < 0).toBe(true); expect(list[0].score).toBeGreaterThanOrEqual(Math.max(...list.filter((x) => x.fits).map((x) => x.score)) - 0.12);
  });
  it("changes from day to day when several bottles suit equally well", () => { const seen = new Set(); for (let d = 1; d < 29; d++) seen.add(rankToday(ids, perf, { season: "winter", time: "night" }, new Date(2026, 0, d))[0].id); expect(seen.size).toBeGreaterThan(3); });
  it("handles nothing owned, and always gives a true reason", () => {
    expect(rankToday([], perf, { season: "summer", time: "day" }, day)).toEqual([]);
    for (const id of ids) for (const season of ["spring", "summer", "autumn", "winter"]) for (const time of ["day", "night"]) { const [x] = rankToday([id], perf, { season, time }, day), t = wearReason(perf[id], { season, time }, x.fits), p = perf[id]; expect(t).not.toMatch(/undefined|null/); if (/is its best season/.test(t)) expect(p.seasons[season]).toBe(1); if (x.fits) expect(p.seasons[season] >= 0.6 && p[time] >= 0.6).toBe(true); else expect(t).toMatch(/^Not a natural fit/); }
  });
});

describe("scent profile", () => {
  it("counts each owned or favorite bottle once and leaves the wishlist out", () => {
    const p = scentProfile(shelf({ owned: ["dior-sauvage", "creed-aventus"], favorite: ["creed-aventus", "dior-jadore"], wish: ["dior-fahrenheit"] }), byId, perf); expect(p.total).toBe(3); expect(p.from).toBe("loved");
    for (const a of p.accords) expect(a.count).toBe(["dior-sauvage", "creed-aventus", "dior-jadore"].filter((id) => perf[id].accords.includes(a.name)).length);
    for (const n of p.notes) expect(n.count).toBe(["dior-sauvage", "creed-aventus", "dior-jadore"].filter((id) => Object.values(byId[id].notes).flat().includes(n.name)).length);
  });
  it("uses the wishlist only when there is nothing else, and is empty for an empty shelf", () => { expect(scentProfile(shelf({ wish: ["dior-fahrenheit"] }), byId, perf)).toMatchObject({ from: "wish", total: 1 }); expect(scentProfile(EMPTY_SHELF, byId, perf)).toBe(null); });
});

describe("export and import", () => {
  const mine = shelf({ owned: ["dior-sauvage"], favorite: ["dior-jadore"], wish: ["dior-fahrenheit"] });
  it("brings back exactly what was exported", () => { const got = readShelfFile(exportShelf(mine, day), known); expect(got).toEqual({ shelf: mine, unknown: 0 }); expect(mergeShelf(EMPTY_SHELF, got.shelf).shelf).toEqual(mine); expect(exportName(day)).toBe("outofyourfragrance-shelf-2026-12-26.json"); });
  it("also reads what the browser has stored, so the saved format is still the same", () => { const stored = JSON.stringify({ shelf: mine, explored: ["a"], excluded: [] }); expect(readShelfFile(stored, known).shelf).toEqual(mine); expect(cleanShelf(JSON.parse(stored).shelf, known)).toEqual(mine); });
  it("never removes or moves a bottle, whatever the file holds", () => {
    for (let i = 0; i < 300; i++) {
      const some = (k) => ids.filter((_, j) => (i * 31 + j * 17 + k * 7) % 11 < 2), a = cleanShelf({ owned: some(1), favorite: some(2), wish: some(3).filter((x) => !some(1).includes(x)) }, known), b = cleanShelf({ owned: some(i), favorite: some(i + 1), wish: some(i + 2) }, known), was = JSON.stringify(a), { shelf: out, added } = mergeShelf(a, b);
      for (const { id } of SHELVES) expect(out[id].slice(0, a[id].length)).toEqual(a[id]); expect(count(out)).toBe(count(a) + added.length); expect(out.owned.some((x) => out.wish.includes(x))).toBe(false); expect(JSON.stringify(a)).toBe(was); expect(removeAdded(out, added)).toEqual(a);
      const all = Object.values(out).flat(); for (const x of Object.values(b).flat()) expect(all).toContain(x);
    }
  });
  it("refuses other files and skips bottles it does not know", () => { for (const bad of ["", "hello", "null", "[]", "{}", '{"shelf":3}', '{"shelf":{}}', '{"shelf":{"owned":"x"}}']) expect(readShelfFile(bad, known), bad).toBe(null); expect(readShelfFile('{"shelf":{"owned":["dior-sauvage","gone",5,null],"wish":["gone"]}}', known)).toEqual({ shelf: shelf({ owned: ["dior-sauvage"] }), unknown: 3 }); });
});
