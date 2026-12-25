import { describe, expect, it } from "vitest";
import { EXAMPLES, pickExample } from "../src/lib/example.js";
import { matchFragrances } from "../src/lib/matching.js";
import { fragrances, notes } from "./helpers.js";
describe("Try an example", () => {
  it("only offers pairs with at least five full matches in every realm", () => { for (const pair of EXAMPLES) for (const realm of ["men", "women", "shared"]) { expect(pair.every((n) => notes.includes(n))).toBe(true); expect(matchFragrances(fragrances, realm, pair).filter((m) => m.full).length, `${pair} ${realm}`).toBeGreaterThanOrEqual(5); } });
  it("skips excluded notes, and offers nothing when every pair is out", () => { expect(pickExample([])).toEqual(EXAMPLES[0]); expect(pickExample(["Jasmine"])).toEqual(EXAMPLES[1]); expect(pickExample(["Jasmine", "Sandalwood", "Musk"])).toBeNull(); });
});
