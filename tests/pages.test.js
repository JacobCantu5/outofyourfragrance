import fs from "node:fs";
import { describe, expect, it } from "vitest";
import { allNotes, noteSlug, pages, SITE } from "../scripts/pages.mjs";
import core from "../src/data/notes.json";
import perf from "../src/data/performance.json";
import { matchFragrances } from "../src/lib/matching.js";
import { readLike, readLink } from "../src/lib/shareLink.js";
import { fragrances } from "./helpers.js";

const all = pages(), html = [...all.values()], pick = (h, re) => h.match(re)?.[1], text = (s) => s.replaceAll("&amp;", "&");
const title = (h) => pick(h, /<title>([^<]+)</), about = (h) => pick(h, /name="description" content="([^"]+)"/);

describe("a page for every fragrance and note", () => {
  it("makes one for each, at a clean address of its own", () => {
    expect(all.size).toBe(fragrances.length + allNotes.length); expect(new Set(allNotes.map(noteSlug)).size).toBe(allNotes.length);
    for (const path of all.keys()) expect(path).toMatch(/^\/(fragrances|notes)\/[a-z0-9]+(-[a-z0-9]+)*$/);
    for (const [name, n] of Object.entries(core)) expect(noteSlug(name)).toBe(n.slug);
  });
  it("gives each a title and description that no other page has", () => {
    expect(new Set(html.map(title)).size).toBe(all.size); expect(new Set(html.map(about)).size).toBe(all.size);
    for (const h of html) { const a = text(about(h)); expect(a.length, a).toBeGreaterThan(60); expect(a.length, a).toBeLessThanOrEqual(160); expect(h.match(/<h1>/g).length).toBe(1); }
  });
  it("names its own address as the official one", () => { for (const [path, h] of all) { expect(h).toContain(`<link rel="canonical" href="${SITE}${path}">`); expect(() => JSON.parse(pick(h, /ld\+json">(.*?)<\/script>/))).not.toThrow(); } });
  it("has no broken links or pictures", () => {
    const list = fs.readFileSync("public/fragrances.html", "utf8"), ids = new Set([...list.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]));
    for (const [path, h] of [...all, ["/fragrances", list]]) for (const [, raw] of h.matchAll(/(?:href|src)="([^"]+)"/g)) {
      const u = text(raw); if (/^(https:|mailto:)/.test(u) || u === "/" || u === "/fragrances") continue;
      if (u.startsWith("/fragrances#note-")) { const n = u.slice(12); expect(ids.has(n) || !Object.values(core).some((c) => n === `note-${c.slug}`), `${path}: ${u}`).toBe(true); } else if (u.startsWith("/fragrances#")) expect(ids.has(u.slice(12)), `${path}: ${u}`).toBe(true);
      else if (u.startsWith("#")) expect(ids.has(u.slice(1)), `${path}: ${u}`).toBe(true);
      else if (u.startsWith("/?like=")) expect(readLike(u.slice(1)), `${path}: ${u}`).toBeTruthy();
      else if (u.startsWith("/?realm=")) { const v = readLink(u.slice(1)); expect(v?.selected.length, `${path}: ${u}`).toBeGreaterThan(0); const found = matchFragrances(fragrances, v.realm, v.selected, { perf }); expect(found.length, `${path}: ${u}`).toBeGreaterThan(0); if (path.startsWith("/notes/")) expect(h).toMatch(new RegExp(`${v.realm === "men" ? "Men's" : v.realm === "women" ? "Women's" : "Shared"} Realm, ${found.length}<`)); if (u.includes("open=")) expect(found.some((m) => m.id === v.open), `${path}: ${u}`).toBe(true); }
      else if (/^\/(fragrances|notes)\//.test(u)) expect(all.has(u), `${path}: ${u}`).toBe(true);
      else expect(fs.existsSync(`public${u}`), `${path}: ${u}`).toBe(true);
    }
  });
  it("says who built the site on every page", () => { for (const h of [...html, fs.readFileSync("public/fragrances.html", "utf8")]) expect(h).toContain("Built by "); });
  it("counts are the real ones", () => { for (const n of allNotes) { const c = fragrances.filter((f) => Object.values(f.notes).flat().includes(n)).length; expect(about(all.get(`/notes/${noteSlug(n)}`))).toContain(`is in ${c} of ${fragrances.length}`); } });
  it("keeps the anchors of the list page", () => { const list = fs.readFileSync("public/fragrances.html", "utf8"); for (const f of fragrances) expect(list).toContain(`<li id="${f.id}">`); for (const c of Object.values(core)) expect(list).toContain(`id="note-${c.slug}"`); });
  it("lists every page in the sitemap", () => { const s = fs.readFileSync("public/sitemap.xml", "utf8"), locs = [...s.matchAll(/<loc>([^<]+)</g)].map((m) => m[1]); expect(locs.sort()).toEqual(["/", "/fragrances", ...all.keys()].map((p) => SITE + p).sort()); });
});
