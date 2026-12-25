import { describe, expect, it } from "vitest";
import { balance, computeLayout, settle } from "../src/lib/layout.js";
import { stages, worstOverlap } from "./helpers.js";
const m = (id, pulls, quality = 0.5) => ({ id, weights: pulls, pulls, quality, count: pulls.filter(Boolean).length, full: pulls.every(Boolean) });
const at = (l, id) => l.nodes.find((n) => n.id === id), C = (l) => ({ x: (l.suns[0].x + l.suns[1].x + l.suns[2].x) / 3, y: (l.suns[0].y + l.suns[1].y + l.suns[2].y) / 3 });
const far = (l, id, c) => Math.hypot(at(l, id).x - c.x, at(l, id).y - c.y);

for (const [name, stage] of Object.entries(stages)) describe(name, () => {
  it("three notes: quality sets the distance, balance sets the direction", () => {
    const l = computeLayout([m("best", [0.9, 0.2, 0.2]), m("up", [0.9, 0.3, 0.3]), m("left", [0.3, 0.9, 0.3]), m("edge", [0.8, 0.8, 0]), m("solo", [0, 0, 0.6])], 3, stage), c = C(l);
    const d = [[0, 1], [1, 2], [2, 0]].map(([a, b]) => Math.hypot(l.suns[a].x - l.suns[b].x, l.suns[a].y - l.suns[b].y)); expect(Math.max(...d) - Math.min(...d)).toBeLessThan(1e-6);
    expect(far(l, "best", c)).toBeLessThan(1); expect(far(l, "up", c)).toBeCloseTo(far(l, "left", c), 6);
    expect(at(l, "up").y).toBeLessThan(c.y); expect(at(l, "left").x).toBeLessThan(c.x);
    expect(at(l, "edge").x).toBeLessThan(c.x); expect(at(l, "edge").y).toBeLessThan(c.y); expect(at(l, "solo").x).toBeGreaterThan(l.suns[2].x - 1);
    expect(at(l, "edge").size).toBeLessThan(at(l, "best").size); expect(at(l, "solo").size).toBeLessThan(at(l, "edge").size);
  });
  it("three notes: tied fragrances stand on separate rings instead of piling up", () => {
    const l = computeLayout(Array.from({ length: 16 }, (_, i) => m(`t${i}`, [0.5, 0.5, 0.5])), 3, stage), c = C(l), rings = new Set(l.nodes.map((n) => Math.round(Math.hypot(n.x - c.x, n.y - c.y))));
    expect(rings.size).toBe(3); expect(worstOverlap(l.nodes, l.suns)).toBeLessThanOrEqual(0);
  });
  it("two notes: x follows the balance, y follows the match", () => {
    const l = computeLayout([m("top", [0.6, 0.6]), m("a", [0.9, 0.3]), m("b", [0.3, 0.9]), m("low", [0.4, 0.4]), m("onlyA", [0.9, 0]), m("onlyB", [0, 0.9])], 2, stage), [L, R] = l.suns, x = (t) => L.x + (R.x - L.x) * t;
    expect(at(l, "top").x).toBeCloseTo(x(0.5), 6); expect(at(l, "a").x).toBeLessThan(x(0.5)); expect(at(l, "b").x).toBeGreaterThan(x(0.5));
    const ys = ["top", "a", "b", "low"].map((id) => at(l, id).y); expect(ys).toEqual([...ys].sort((p, q) => p - q)); expect(balance([0.9, 0.3])).toBeCloseTo(0.25);
    expect(at(l, "onlyA").x).toBeLessThan(L.x); expect(at(l, "onlyB").x).toBeGreaterThan(R.x);
  });
  it("two notes: partial matches use two arcs, stronger ones inside and higher up", () => {
    const l = computeLayout(Array.from({ length: 14 }, (_, i) => m(`p${String(i).padStart(2, "0")}`, [0.9 - i * 0.05, 0])), 2, stage), [L] = l.suns, r = l.nodes.map((n) => Math.round(Math.hypot(n.x - L.x, n.y - L.y)));
    expect(new Set(r).size).toBe(2); expect(r).toEqual([...r].sort((a, b) => a - b));
    for (const ring of new Set(r)) { const y = l.nodes.filter((_, i) => r[i] === ring).map((n) => n.y); expect(y).toEqual([...y].sort((a, b) => a - b)); }
  });
  it("one note: better matches never sit further out", () => {
    const l = computeLayout(Array.from({ length: 30 }, (_, i) => m(`o${i}`, [0.9 - i * 0.01])), 1, stage), r = l.nodes.map((n) => n.orbit.r); expect(r).toEqual([...r].sort((a, b) => a - b)); expect(new Set(r).size).toBeGreaterThan(1);
  });
  it("holds 118 matches without overlaps, however they are divided", () => {
    for (const n of [1, 2, 3]) for (const share of [0, 0.15, 0.45]) {
      const list = Array.from({ length: 118 }, (_, i) => { const p = Array.from({ length: n }, (_, k) => 0.15 + ((i * 37 + k * 53) % 80) / 100); if (i >= 118 * share && n > 1) { p[i % n] = 0; if (n === 3 && i % 5 < 2) p[(i + 1) % 3] = 0; } return m(`x${i}`, p); });
      const l = computeLayout(list, n, stage); expect(worstOverlap(settle(l), l.suns), `${n} notes, ${share}`).toBeLessThanOrEqual(0.001); expect(l.nodes.length, `${n} notes, ${share} full`).toBe(118);
    }
  });
});
