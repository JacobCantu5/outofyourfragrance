import { afterEach, describe, expect, it, vi } from "vitest";
import { readLink, sentence, shareOrCopy, withBottle, writeLink } from "../src/lib/shareLink.js";

const view = { realm: "women", selected: ["Vanilla", "Amber", "Jasmine"], layers: { Vanilla: "base" }, excluded: ["Oud", "Tonka Bean"], mix: [50, 30, 20], mood: "date-night", sky: { season: "autumn", time: "night" }, open: "dior-jadore" };
describe("share links", () => {
  it("bring back exactly the view they were made from", () => {
    expect(readLink(writeLink(view))).toEqual(view);
    const bare = { realm: "men", selected: [], layers: {}, excluded: [], mix: null, mood: null, sky: { season: null, time: null }, open: null };
    expect(writeLink(bare)).toBe("?realm=men"); expect(readLink("?realm=men")).toEqual(bare);
  });
  it("survive a trip through a messaging app that escapes the address", () => {
    const [, q] = writeLink(view).split("?"); expect(readLink(`?${q.replaceAll(",", "%2C")}&utm_source=chat`)).toEqual(view);
  });
  it("open the hangar when there is no valid realm", () => { for (const s of ["", "?", "?realm=", "?realm=moon", "?realm=constructor", "?realm=__proto__", "?notes=rose"]) expect(readLink(s), s).toBeNull(); });
  it("skip values that make no sense and keep the rest", () => {
    const l = readLink("?realm=shared&notes=rose.middle,banana,rose,__proto__,oud.top,musk,iris&not=oud,leather,leather,%3Cscript%3E&mix=90,20,1&mood=date-night&season=monsoon&time=noon&open=../../etc");
    expect(l).toEqual({ realm: "shared", selected: ["Rose", "Oud", "Musk"], layers: { Oud: "top" }, excluded: ["Leather"], mix: null, mood: null, sky: { season: null, time: null }, open: null });
    for (const mix of ["50,50,0,0", "50", "-10,110", "1e2,0", "33.3,66.7", "NaN,100"]) expect(readLink(`?realm=men&notes=rose,oud&mix=${mix}`).mix, mix).toBeNull();
    expect(readLink("?realm=men&notes=rose,oud&mix=0,100").mix).toEqual([0, 100]); expect(readLink("?realm=men&open=dior-sauvage").open).toBeNull();
    expect(() => readLink(`?realm=men&notes=${"rose,".repeat(5000)}&not=%E0%A4%A`)).not.toThrow();
  });
  it("always put the shared bottle on the map, in its proper place", () => {
    const all = "abcdef".split("").map((id) => ({ id })), shown = all.slice(0, 3);
    expect(withBottle(shown, all, "e").map((m) => m.id)).toEqual(["a", "b", "e"]); expect(withBottle(shown, all, "b")).toBe(shown); expect(withBottle(shown, all, "zzz")).toBe(shown); expect(withBottle(shown, all, null)).toBe(shown);
  });
  it("name the notes in plain words", () => { expect(sentence(["Rose"])).toBe("Rose"); expect(sentence(["Rose", "Oud", "Musk"])).toBe("Rose, Oud and Musk"); });
});
describe("sharing", () => {
  afterEach(() => vi.unstubAllGlobals());
  const go = async (nav) => { vi.stubGlobal("navigator", nav); return shareOrCopy({ url: "u", title: "t", text: "x" }); }, copy = vi.fn(async () => {}), fail = (name) => async () => { throw Object.assign(new Error(), { name }); };
  it("uses the share sheet when there is one", async () => { const share = vi.fn(async () => {}); expect(await go({ share, clipboard: { writeText: copy } })).toBe("shared"); expect(share).toHaveBeenCalledWith({ url: "u", title: "t", text: "x" }); expect(copy).not.toHaveBeenCalled(); });
  it("does nothing when the visitor closes the sheet", async () => { expect(await go({ share: fail("AbortError"), clipboard: { writeText: copy } })).toBe("cancelled"); expect(copy).not.toHaveBeenCalled(); });
  it("copies when there is no sheet or it refuses", async () => { expect(await go({ clipboard: { writeText: copy } })).toBe("copied"); expect(await go({ share: fail("NotAllowedError"), clipboard: { writeText: copy } })).toBe("copied"); expect(await go({ clipboard: { writeText: fail("NotAllowedError") } })).toBe("failed"); });
});
