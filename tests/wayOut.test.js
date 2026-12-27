import { describe, expect, it } from "vitest";
import perf from "../src/data/performance.json";
import { REALMS } from "../src/config.js";
import { passesFilter } from "../src/lib/fit.js";
import { matchFragrances } from "../src/lib/matching.js";
import { waysOut } from "../src/lib/wayOut.js";
import { fragrances, notes } from "./helpers.js";

const realms = Object.keys(REALMS), LAYERS = ["top", "heart", "base"], found = (q) => matchFragrances(q.pool, q.realm, q.selected, q).length;
/** What the button does, done here by hand. */
const after = (q, s) => ({ realm: { ...q, realm: s.realm }, layer: { ...q, layers: { ...q.layers, [s.note]: undefined } }, allow: { ...q, excluded: q.excluded.filter((n) => n !== s.note) }, layers: { ...q, layers: {} }, allowed: { ...q, excluded: [] }, both: { ...q, layers: {}, excluded: [] } })[s.kind];
const check = (q) => { const steps = waysOut(q); for (const s of steps) { expect(s.count).toBeGreaterThan(0); expect(found(after(q, s)), JSON.stringify([q.realm, q.selected, q.layers, s])).toBe(s.count); } return steps; };

describe("help when nothing fits", () => {
  it("every note has matches in every realm on its own", () => { for (const realm of realms) for (const n of notes) expect(found({ pool: fragrances, realm, selected: [n] }), `${n} in ${realm}`).toBeGreaterThan(0); });
  it("every note in every position and realm has matches or a way out that works", () => {
    let empty = 0, elsewhere = 0;
    for (const realm of realms) for (const n of notes) for (const l of LAYERS) {
      const q = { pool: fragrances, realm, selected: [n], layers: { [n]: l }, excluded: [] }; if (found(q)) continue; empty++;
      const steps = check(q), others = realms.filter((r) => found({ ...q, realm: r })); expect(steps.length, `${n} ${l} ${realm}`).toBeGreaterThan(0);
      if (others.length) { elsewhere++; expect(steps.every((s) => s.kind === "realm")).toBe(true); expect(steps.map((s) => s.realm).sort()).toEqual(others.sort()); } else expect(steps[0]).toMatchObject({ kind: "layer", note: n });
    }
    expect(empty).toBeGreaterThan(40); expect(elsewhere).toBeGreaterThan(5);
  });
  it("holds for two and three notes, left out notes and filters together", () => {
    const seen = new Set(); let empty = 0;
    for (let i = 0; i < 6000; i++) {
      const at = (k) => Math.abs(Math.imul(i * 7919 + k * 104729 + 13, 2654435761) >> 8), selected = [...new Set([0, 1, 2].slice(0, 1 + (at(1) % 3)).map((k) => notes[at(k + 2) % notes.length]))], layers = Object.fromEntries(selected.filter((_, k) => at(k + 6) % 4).map((n, k) => [n, LAYERS[at(k + 10) % 3]]));
      const excluded = notes.filter((n, k) => !selected.includes(n) && at(k + 20) % 10 < (i % 7)), filter = i % 3 ? {} : { budget: "low", lasting: i % 2 === 0 }, pool = fragrances.filter((f) => passesFilter(f, perf[f.id], filter, () => true)), q = { pool, realm: realms[i % 3], selected, layers, excluded };
      if (found(q)) continue; empty++; const steps = check(q); steps.forEach((s) => seen.add(s.kind)); expect(steps.length).toBeLessThanOrEqual(3); if (!(i % 3 === 0)) expect(steps.length, JSON.stringify(q.selected)).toBeGreaterThan(0); // without filters there is always a way out
    }
    expect(empty).toBeGreaterThan(300); expect([...seen].sort()).toEqual(expect.arrayContaining(["allow", "layer", "realm"]));
  });
  it("says nothing when no note is chosen", () => expect(waysOut({ pool: fragrances, realm: "men", selected: [], layers: {}, excluded: [] })).toEqual([]));
});
