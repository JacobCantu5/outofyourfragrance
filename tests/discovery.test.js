import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { hasNote, inRealm, matchFragrances } from "../src/lib/matching.js";
import { BUDGETS, fitsSky, inBudget, passesFilter, ringOf, sortMatches } from "../src/lib/fit.js";
import { evenMix, mixFit, setShare } from "../src/lib/mix.js";
import { layeringPairs, pairReason } from "../src/lib/layering.js";
import { comboKey, openCombos, surprise } from "../src/lib/surprise.js";
import { PRESETS } from "../src/lib/presets.js";
import { cleanShelf, EMPTY_SHELF, toggleShelf } from "../src/lib/shelf.js";
import { fragrances, notes } from "./helpers.js";
const perf = JSON.parse(fs.readFileSync("src/data/performance.json")), core = JSON.parse(fs.readFileSync("src/data/notes.json"));
const REALMS = ["men", "women", "shared"], by = Object.fromEntries(fragrances.map((f) => [f.id, f]));

describe("layers, exclusions and realms", () => {
  it("counts a note only in the chosen layer", () => {
    for (const layer of ["top", "heart", "base"]) for (const m of matchFragrances(fragrances, "men", ["Vanilla"], { layers: { Vanilla: layer } })) expect(m.fragrance.notes[layer]).toContain("Vanilla");
    const any = matchFragrances(fragrances, "men", ["Vanilla"]).length, base = matchFragrances(fragrances, "men", ["Vanilla"], { layers: { Vanilla: "base" } }).length;
    expect(base).toBeGreaterThan(0); expect(base).toBeLessThanOrEqual(any);
  });
  it("turns a full match into a partial one when the layer is wrong", () => {
    const f = [{ id: "a", gender: "male", notes: { top: ["Rose"], heart: ["Oud"], base: ["Musk"] } }];
    expect(matchFragrances(f, "men", ["Rose", "Oud"])[0].full).toBe(true);
    expect(matchFragrances(f, "men", ["Rose", "Oud"], { layers: { Rose: "base" } })[0]).toMatchObject({ full: false, count: 1 });
  });
  it("removes every fragrance with an excluded note", () => {
    for (const r of REALMS) { const m = matchFragrances(fragrances, r, ["Vanilla", "Rose"], { excluded: ["Patchouli", "Oud"] }); expect(m.length).toBeGreaterThan(0); for (const x of m) expect(hasNote(x.fragrance, "Patchouli") || hasNote(x.fragrance, "Oud")).toBe(false); }
  });
  it("puts only the 53 unisex fragrances in the Shared realm, and keeps them in the others", () => {
    expect(fragrances.filter((f) => inRealm(f, "shared")).map((f) => f.gender)).toEqual(Array(53).fill("unisex"));
    for (const [r, n] of [["men", 138], ["women", 165]]) expect(fragrances.filter((f) => inRealm(f, r))).toHaveLength(n);
    for (const n of notes) expect(matchFragrances(fragrances, "shared", [n]).length, n).toBeGreaterThan(0);
  });
});

describe("community data", () => {
  it("covers all fragrances with sane values", () => {
    for (const f of fragrances) { const p = perf[f.id]; expect(p, f.id).toBeTruthy(); expect(p.votes).toBeGreaterThan(1000); expect(Math.max(...Object.values(p.seasons))).toBe(1); expect(Math.max(p.day, p.night)).toBe(1); const r = ringOf(p); expect(r.lasts >= 0 && r.lasts <= 1 && r.projects >= 0 && r.projects <= 1).toBe(true); }
  });
  it("matches seasons and time of day by vote share", () => {
    const p = { seasons: { spring: 0.2, summer: 0.1, autumn: 0.9, winter: 1 }, day: 0.3, night: 1 };
    expect(fitsSky(p, { season: null, time: null })).toBe(true); expect(fitsSky(p, { season: "winter", time: "night" })).toBe(true);
    expect(fitsSky(p, { season: "summer", time: null })).toBe(false); expect(fitsSky(p, { season: "winter", time: "day" })).toBe(false);
  });
  it("leaves every season and time with plenty that fits", () => {
    for (const r of REALMS) for (const sky of [["spring"], ["summer"], ["autumn"], ["winter"], [null, "day"], [null, "night"]]) expect(fragrances.filter((f) => inRealm(f, r) && fitsSky(perf[f.id], { season: sky[0], time: sky[1] })).length, `${r} ${sky}`).toBeGreaterThan(5);
  });
  it("puts every price in exactly one budget, with bottles for each in every realm", () => {
    const at = (price) => BUDGETS.filter((b) => inBudget({ price }, b.id)).map((b) => b.id);
    expect([1, 100, 101, 299, 300, 900].map(at)).toEqual([["low"], ["low"], ["mid"], ["mid"], ["high"], ["high"]]);
    for (const f of fragrances) expect(at(f.price), f.id).toHaveLength(1);
    for (const r of REALMS) for (const b of BUDGETS) expect(fragrances.filter((f) => inRealm(f, r) && inBudget(f, b.id)).length, `${r} ${b.id}`).toBeGreaterThan(5);
    expect(inBudget({ price: 500 }, null)).toBe(true);
  });
  it("filters and sorts", () => {
    const f = { id: "x", price: 200 }, p = { longevity: 4 };
    expect(passesFilter(f, p, { budget: "low" }, () => true)).toBe(false); expect(passesFilter(f, p, { lasting: true, shelf: true }, () => true)).toBe(true); expect(passesFilter(f, p, { shelf: true }, () => false)).toBe(false);
    const s = sortMatches(matchFragrances(fragrances, "men", ["Cedar"]), perf, "price").map((m) => m.fragrance.price); expect(s).toEqual([...s].sort((a, b) => a - b));
  });
});

describe("note mix", () => {
  it("always totals 100", () => {
    for (const n of [1, 2, 3]) expect(evenMix(n).reduce((a, b) => a + b)).toBe(100);
    let m = evenMix(3); for (const [i, v] of [[0, 60], [2, 10], [1, 100], [0, 33], [2, 0], [1, 0], [0, 47]]) { m = setShare(m, i, v); expect(m[i]).toBe(v); expect(m.reduce((a, b) => a + b)).toBe(100); expect(Math.min(...m)).toBeGreaterThanOrEqual(0); }
  });
  it("scores the closest balance highest", () => { expect(mixFit([3, 1, 1], [60, 20, 20])).toBeCloseTo(1); expect(mixFit([3, 1, 1], [60, 20, 20])).toBeGreaterThan(mixFit([1, 3, 1], [60, 20, 20])); });
});

describe("layering", () => {
  it("only pairs partial matches that together hold all three notes", () => {
    let seen = 0;
    for (const r of REALMS) for (const c of [["Vanilla", "Rose", "Lavender"], ["Oud", "Neroli", "Iris"], ["Leather", "Jasmine", "Tobacco"]]) {
      const m = matchFragrances(fragrances, r, c, { perf }), pairs = layeringPairs(m, c, perf, core), full = new Set(m.filter((x) => x.full).map((x) => x.id)), use = {};
      expect(pairs.length).toBeLessThanOrEqual(5);
      for (const p of pairs) { seen++; expect(full.has(p.a) || full.has(p.b)).toBe(false); for (const n of c) expect(hasNote(by[p.a], n) || hasNote(by[p.b], n)).toBe(true); for (const x of [p.a, p.b]) use[x] = (use[x] ?? 0) + 1; expect(pairReason(p, (id) => by[id].name)).toMatch(/brings \w+.* brings \w+/); }
      expect(Math.max(0, ...Object.values(use))).toBeLessThanOrEqual(2);
    }
    expect(seen).toBeGreaterThan(20);
    expect(layeringPairs(matchFragrances(fragrances, "men", ["Rose"]), ["Rose"], perf, core)).toEqual([]);
  });
});

describe("surprise and presets", () => {
  it("never repeats, never lands on an empty result, and says when it runs out", () => {
    const all = openCombos(fragrances, "shared", notes), seen = []; expect(all.length).toBeGreaterThan(30);
    for (let i = 0; i < all.length; i++) { const c = surprise(fragrances, "shared", notes, seen, {}, () => (i * 0.37) % 1); expect(seen).not.toContain(comboKey(c)); seen.push(comboKey(c)); }
    expect(new Set(seen).size).toBe(all.length); expect(surprise(fragrances, "shared", notes, seen)).toBe(null);
  });
  it("respects excluded notes", () => { for (const c of openCombos(fragrances, "men", notes, { excluded: ["Oud"] })) expect(c).not.toContain("Oud"); });
  it("gives every preset a full match that suits its dial, in every realm", () => {
    for (const p of PRESETS) for (const r of REALMS) expect(matchFragrances(fragrances, r, p.notes).filter((m) => m.full && fitsSky(perf[m.id], p)).length, `${p.id} in ${r}`).toBeGreaterThan(0);
  });
});

describe("shelf", () => {
  it("adds, removes, and never both owns and wishes", () => {
    let s = toggleShelf(EMPTY_SHELF, "wish", "a"); s = toggleShelf(s, "favorite", "a"); s = toggleShelf(s, "owned", "a"); expect(s).toEqual({ owned: ["a"], favorite: ["a"], wish: [] });
    expect(toggleShelf(s, "owned", "a").owned).toEqual([]); expect(EMPTY_SHELF.owned).toEqual([]);
  });
  it("survives broken saved data", () => { const k = new Set(["a"]); for (const bad of [null, 3, "x", { owned: 5 }, { owned: ["a", "a", "zzz"] }]) expect(cleanShelf(bad, k).wish).toEqual([]); expect(cleanShelf({ owned: ["a", "a", "zzz"] }, k).owned).toEqual(["a"]); });
});
