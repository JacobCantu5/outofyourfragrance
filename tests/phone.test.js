import { describe, expect, it } from "vitest";
import data from "../src/data/fragrances.json";
import { SHOWN_PHONE } from "../src/config.js";
import { computeLayout, settle } from "../src/lib/layout.js";
import { stageFor } from "../src/lib/stage.js";
import { worstOverlap } from "./helpers.js";

const phones = { small: [360, 560], iphone: [390, 664], tall: [412, 780], side: [750, 342], sideSmall: [640, 320], tablet: [768, 1024] };
const m = (id, pulls) => ({ id, weights: pulls, pulls, quality: Math.max(0.1, 0.9 - id.slice(1) * 0.015), count: pulls.filter(Boolean).length, full: pulls.every(Boolean) });

for (const [name, [width, height]] of Object.entries(phones)) describe(`phone ${name}`, () => {
  const stage = stageFor({ width, height });
  it("shows every match of the first view and of the fullest view, without overlaps", () => {
    expect(data.length).toBe(100);
    for (const count of [SHOWN_PHONE.first, SHOWN_PHONE.first + SHOWN_PHONE.more, SHOWN_PHONE.most]) for (const n of [1, 2, 3]) for (const share of [0, 0.4, 1]) {
      const list = Array.from({ length: count }, (_, i) => { const p = Array.from({ length: n }, (_, k) => 0.15 + ((i * 37 + k * 53) % 80) / 100); if (i >= count * share && n > 1) { p[i % n] = 0; if (n === 3 && i % 5 < 2) p[(i + 1) % 3] = 0; } return m(`x${i}`, p); });
      const l = computeLayout(list, n, stage), tag = `${count} bottles, ${n} notes, ${share} full`;
      expect.soft(l.nodes.length, tag).toBe(count);
      expect.soft(worstOverlap(settle(l), l.suns), tag).toBeLessThanOrEqual(0.001);
      if (name !== "small") expect.soft(l.stage.solids.length, `${tag}: the round buttons lost their space`).toBe(2);
      if (n > 1) for (const b of settle(l)) for (const o of l.stage.solids) expect.soft(Math.hypot(b.x - o.x, b.y - o.y), `${tag}: a button covers a bottle`).toBeGreaterThan(o.r + b.size * 0.36);
      for (const s of l.suns) expect.soft(s.x - s.r >= 0 && s.x + s.r <= width && s.y - s.r >= stage.y0 && s.y + s.r <= stage.y1, `${tag}: suns on screen`).toBe(true);
    }
  });
});
