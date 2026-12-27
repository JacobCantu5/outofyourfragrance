import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { RELATED } from "../src/lib/accords.js";
import { closePull, inRealm, matchFragrances, noteScore, topMatches } from "../src/lib/matching.js";
import { fragrances, notes } from "./helpers.js";
const perf = JSON.parse(fs.readFileSync("src/data/performance.json"));
const f = (id, gender, top, heart, base) => ({ id, gender, notes: { top, heart, base } });
const FULL = 1.6 * 1.2;

describe("note score", () => {
  const x = f("a", "male", ["Rose", "Mint"], ["Oud", "Iris", "Musk"], ["Amber", "Cedar"]);
  it("is tier weight x 1 / log2(rank + 1)", () => {
    expect(noteScore(x, "Rose")).toBeCloseTo(1 / FULL); expect(noteScore(x, "Oud")).toBeCloseTo(1.4 / FULL); expect(noteScore(x, "Amber")).toBeCloseTo(1.6 / FULL);
    expect(noteScore(x, "Iris")).toBeCloseTo(1.4 / Math.log2(3) / FULL); expect(noteScore(x, "Musk")).toBeCloseTo(1.4 / 2 / FULL); expect(noteScore(x, "Vanilla")).toBe(0);
  });
  it("adds 0.15 for every extra layer", () => {
    expect(noteScore(f("a", "male", ["Rose"], ["Rose"], ["x"]), "Rose")).toBeCloseTo(1.55 / FULL); expect(noteScore(f("a", "male", ["Rose"], ["Rose"], ["Rose"]), "Rose")).toBeCloseTo(1.9 / FULL);
  });
  it("adds 20% when the note is part of the main character", () => {
    expect(noteScore(x, "Rose", { accords: ["rose", "woody"] })).toBeCloseTo(1.2 / FULL); expect(noteScore(x, "Rose", { accords: ["citrus"] })).toBeCloseTo(1 / FULL);
    expect(noteScore(f("a", "male", ["y"], ["z"], ["Vanilla", "Benzoin"]), "Vanilla")).toBeCloseTo(1); // no accord data: a close note speaks for it
  });
  it("counts only the chosen layer when one is set", () => { expect(noteScore(x, "Rose", { layer: "base" })).toBe(0); expect(noteScore(x, "Amber", { layer: "base" })).toBeGreaterThan(0); });
  it("stays within 0 and 1, and spreads real fragrances out instead of tying them", () => {
    const all = fragrances.flatMap((x) => notes.map((n) => noteScore(x, n, { accords: perf[x.id].accords }))).filter(Boolean);
    expect(Math.max(...all)).toBeLessThanOrEqual(1); expect(Math.min(...all)).toBeGreaterThan(0.1); expect(new Set(all.map((v) => v.toFixed(3))).size).toBeGreaterThan(20);
  });
  it("gives similar notes a pull of 0.15 to 0.25, but never a match", () => {
    const near = f("near", "male", ["x"], ["Rose"], ["Tonka Bean"]), nearer = f("nearer", "male", ["x"], ["Rose"], ["Tonka Bean", "Benzoin", "Caramel", "Praline"]);
    expect(closePull(near, "Vanilla")).toBeCloseTo(0.15); expect(closePull(nearer, "Vanilla")).toBeCloseTo(0.25); expect(closePull(near, "Oud")).toBe(0);
    expect(matchFragrances([near], "men", ["Vanilla"])).toEqual([]);
    const m = matchFragrances([near], "men", ["Rose", "Vanilla"])[0]; expect(m.full).toBe(false); expect(m.weights[1]).toBe(0); expect(m.pulls[1]).toBeCloseTo(0.15);
  });
  it("knows relatives and accords for every sun note", () => { const known = new Set(Object.values(perf).flatMap((p) => p.accords)); for (const n of notes) { expect(RELATED[n]?.close.length, n).toBeGreaterThan(2); expect(RELATED[n].accords.some((a) => known.has(a)), n).toBe(true); expect(RELATED[n].close).not.toContain(n); } });
});

describe("matching", () => {
  it("shows every unisex fragrance in both realms and no one else's", () => {
    for (const x of fragrances) { expect(inRealm(x, "men")).toBe(x.gender !== "female"); expect(inRealm(x, "women")).toBe(x.gender !== "male"); }
    const uni = fragrances.filter((x) => x.gender === "unisex" && noteScore(x, "Oud")).map((x) => x.id);
    for (const realm of ["men", "women"]) expect(matchFragrances(fragrances, realm, ["Oud"]).map((m) => m.id)).toEqual(expect.arrayContaining(uni));
  });
  it("includes partial matches and marks full ones", () => {
    const list = [f("part", "male", ["Rose"], ["y"], ["x"]), f("full", "male", ["Rose"], ["Oud"], ["x"]), f("none", "male", ["z"], ["y"], ["x"])];
    expect(matchFragrances(list, "men", ["Rose", "Oud"]).map((x) => [x.id, x.full])).toEqual([["full", true], ["part", false]]);
  });
  it("orders by coverage, then quality, and uses rating and votes for ties", () => {
    const list = ["b", "a", "c"].map((id) => f(id, "male", ["x"], ["Rose"], ["y"])), p = { a: { rating: 3.6, votes: 900 }, b: { rating: 4.6, votes: 20000 }, c: { rating: 4.1, votes: 5000 } };
    expect(matchFragrances(list, "men", ["Rose"], { perf: p }).map((m) => m.id)).toEqual(["b", "c", "a"]);
    expect(matchFragrances(list, "men", ["Rose"]).map((m) => m.id)).toEqual(matchFragrances([...list].reverse(), "men", ["Rose"]).map((m) => m.id)); // no data: steady order
    for (const m of matchFragrances(fragrances, "women", ["Vanilla", "Rose", "Musk"], { perf })) expect(m.quality > 0 && m.quality <= 1).toBe(true);
  });
  it("returns nothing with no notes, and something for every single note", () => {
    expect(matchFragrances(fragrances, "men", [])).toEqual([]);
    for (const n of notes) for (const r of ["men", "women"]) expect(matchFragrances(fragrances, r, [n]).length).toBeGreaterThan(0);
  });
  it("keeps the best when cutting, and drops what the dial dims first", () => {
    const m = matchFragrances(fragrances, "women", ["Leather", "Jasmine", "Neroli"], { perf }); expect(m.length).toBeGreaterThan(38);
    expect(topMatches(m, 38)).toEqual(m.slice(0, 38)); expect(topMatches(m, 500)).toBe(m);
    const odd = new Set(m.filter((_, i) => i % 5 === 1).map((x) => x.id)), cut = topMatches(m, 38, (id) => odd.has(id)); expect(cut).toHaveLength(38); expect(cut.filter((x) => odd.has(x.id))).toHaveLength(odd.size);
  });
  it("never drops a full match to make room for a partial one that suits the season better", () => {
    const m = [{ id: "whole", full: true }, ...Array.from({ length: 30 }, (_, i) => ({ id: `part${i}`, full: false }))];
    expect(topMatches(m, 16, (id) => id !== "whole")[0].id).toBe("whole");
  });
});
