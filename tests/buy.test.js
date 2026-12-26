import { describe, expect, it } from "vitest";
import { buyLink } from "../src/lib/buy.js";
import { fragrances } from "./helpers.js";

describe("where to buy", () => {
  it("is off for every fragrance until a link is added", () => expect(fragrances.filter(buyLink)).toEqual([]));
  it("accepts a full https address", () => expect(buyLink({ buyUrl: "https://shop.example/rose?size=50" })).toBe("https://shop.example/rose?size=50"));
  it("refuses anything else", () => { for (const buyUrl of [undefined, null, "", 5, "shop.example", "http://shop.example/a", "javascript:alert(1)", "https://localhost/a", "https://me:pw@shop.example/"]) expect(buyLink({ buyUrl })).toBe(null); });
});
