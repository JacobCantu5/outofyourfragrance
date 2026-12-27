import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { noteWeights, sharesText, similarity, similarTo } from "../src/lib/similar.js";
import { buildIndex, edits, search, words } from "../src/lib/search.js";
import { similarLayout } from "../src/lib/similarLayout.js";
import { settle } from "../src/lib/layout.js";
import { similarStage } from "../src/lib/stage.js";
import { fragrances, worstOverlap } from "./helpers.js";

const perf = JSON.parse(fs.readFileSync("src/data/performance.json")), W = noteWeights(fragrances), byId = Object.fromEntries(fragrances.map((f) => [f.id, f]));
const f = (id, top, heart, base) => ({ id, notes: { top, heart, base } });

describe("similarity", () => {
  const w = new Map([["Rare", 4], ["Common", 1], ["X", 1], ["Y", 1], ["Z", 1]]), a = f("a", ["Rare"], ["Common"], ["X"]);
  it("is 1 for the same notes, 0 for none in common, and the same both ways", () => {
    expect(similarity(a, a, w).score).toBeCloseTo(1); expect(similarity(a, f("b", ["Y"], ["Z"], []), w)).toEqual({ score: 0, shared: [] });
    for (const [x, y] of [["dior-sauvage", "creed-aventus"], ["dior-jadore", "chanel-n5"]]) if (byId[x] && byId[y]) expect(similarity(byId[x], byId[y], W).score).toBeCloseTo(similarity(byId[y], byId[x], W).score, 10);
  });
  it("counts a rare shared note for more than a common one", () => { expect(similarity(a, f("r", ["Rare"], ["Y"], ["Z"]), w).shared[0].value).toBeGreaterThan(similarity(a, f("c", ["Y"], ["Common"], ["Z"]), w).shared[0].value); expect(W.get("Oud")).toBeGreaterThan(W.get("Vanilla")); expect([...W.values()].every((v) => v > 0)).toBe(true); });
  it("counts a note in the same layer for more than one in another layer", () => { const same = similarity(a, f("s", ["Rare"], ["Y"], ["Z"]), w), moved = similarity(a, f("m", ["Y"], ["Rare"], ["Z"]), w); expect(same.score).toBeGreaterThan(moved.score); expect(moved.score).toBeGreaterThan(0); expect(same.shared[0].same).toBe(true); expect(moved.shared[0].same).toBe(false); });
  it("does not reward a fragrance just for listing many notes", () => { expect(similarity(a, f("short", ["Rare"], ["Common"], []), w).score).toBeGreaterThan(similarity(a, f("long", ["Rare", "Y", "Z"], ["Common", "Y2"], ["Z2"]), new Map([...w, ["Y2", 4], ["Z2", 4]])).score); });
  it("ranks every fragrance best first, never itself, and only with notes in common", () => {
    for (const x of fragrances) { const l = similarTo(x.id, fragrances, W); expect(l.length, x.id).toBeGreaterThanOrEqual(24); expect(l.some((m) => m.id === x.id)).toBe(false); expect(l.map((m) => m.score)).toEqual(l.map((m) => m.score).sort((p, q) => q - p)); const own = new Set(Object.values(x.notes).flat()); expect(l.flatMap((m) => { const theirs = Object.values(m.fragrance.notes).flat(); return m.shared.filter((s) => !own.has(s.note) || !theirs.includes(s.note)).map((s) => `${m.id}: ${s.note}`); }), x.id).toEqual([]); }
    expect(similarTo("nope", fragrances, W)).toEqual([]);
  });
  it("explains itself in plain words", () => { const s = (...n) => n.map((note) => ({ note })); expect(sharesText(s("Oud", "Vanilla", "Amber"))).toBe("Shares oud, vanilla and amber"); expect(sharesText(s("Tonka Bean"))).toBe("Shares tonka bean"); expect(sharesText(s("Oud", "Rose", "Iso E Super", "Musk", "Cedar"))).toBe("Shares oud, rose, Iso E Super and 2 more"); });
});

describe("search", () => {
  const index = buildIndex(fragrances, (id) => perf[id].votes), first = (q) => { const id = search(index, q)[0]; return id && byId[id].name; };
  it("reads names without accents or signs", () => { expect(words("J’adore N°5 Hermès")).toEqual(["jadore", "no", "5", "hermes"]); expect(edits("suavage", "sauvage", 1)).toBe(1); expect(edits("abc", "xyz", 2)).toBe(Infinity); });
  it.each([["sauvage", "Sauvage"], ["Sauvage by Dior", "Sauvage"], ["suavage", "Sauvage"], ["sauvge", "Sauvage"], ["jadore", "J'adore"], ["j'adore", "J'adore"], ["terre d'hermes", "Terre d'Hermès"], ["terre d hermes", "Terre d'Hermès"], ["idole", "Idôle"], ["orpheon", "Orphéon"], ["no 5", "N°5"], ["n5", "N°5"], ["chanel no5", "N°5"], ["bacarat", "Baccarat Rouge 540"], ["br540", "Baccarat Rouge 540"], ["one million", "1 Million"], ["million", "1 Million"], ["aventus", "Aventus"], ["creed aven", "Aventus"], ["aqua di gio", "Acqua di Giò"], ["bleu", "Bleu de Chanel"], ["lost chery", "Lost Cherry"], ["santal", "Santal 33"], ["black opi", "Black Opium"], ["la vie est bele", "La Vie Est Belle"], ["shalimr", "Shalimar"], ["libre ysl", "Libre"]])("%s finds %s", (q, name) => expect(first(q)).toBe(name));
  it("finds every fragrance by its own full name", () => { for (const x of fragrances) expect(byId[search(index, `${x.name} ${x.brand}`)[0]].name, x.name).toBe(x.name); });
  it("lists a whole brand, also by initials", () => { const all = (q) => search(index, q).map((id) => byId[id].brand); expect(all("tom ford").slice(0, 9).every((b) => b === "Tom Ford")).toBe(true); expect(all("ysl").slice(0, 5).every((b) => b === "Yves Saint Laurent")).toBe(true); expect(all("hermes")[0]).toBe("Hermès"); });
  it("shows everything for an empty box and nothing for nonsense", () => { expect(search(index, "  ")).toHaveLength(250); for (const q of ["zzzzqq", "!!!", "xqwv 99"]) expect(search(index, q)).toEqual([]); });
});

describe("the map around one perfume", () => {
  const sizes = { wide: [1920, 1200, 48], laptop: [1366, 768, 48], tablet: [768, 1024, 24], phone: [375, 667, 24], small: [360, 560, 24], side: [667, 340, 24] };
  it.each(Object.entries(sizes))("%s: closer means more alike, nothing overlaps", (_, [width, height, most]) => {
    const stage = similarStage({ width, height });
    for (const id of ["dior-sauvage", "dior-jadore"]) for (const n of [12, 24, most]) {
      const m = similarTo(id, fragrances, W).slice(0, n), l = similarLayout(m, stage), r = l.nodes.map((x) => x.orbit.r); expect(l.nodes.map((x) => x.id)).toEqual(m.map((x) => x.id)); expect(r).toEqual([...r].sort((a, b) => a - b)); expect(worstOverlap(settle(l), l.suns), `${id} ${n}`).toBeLessThanOrEqual(0.001);
      for (const x of l.nodes) expect(x.x - x.size / 2 >= stage.x0 && x.x + x.size / 2 <= stage.x1 && x.y - x.size / 2 >= stage.y0 && x.y + x.size / 2 <= stage.y1).toBe(true);
    }
  });
});
