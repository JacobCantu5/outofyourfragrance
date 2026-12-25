// Checks the features added after launch, on a computer, a 375 px phone and a phone on its side.
//   npm run build && npm run check:extras            screenshots land in .cache/shots/extra-*
import fs from "node:fs";
import { chromium } from "playwright-core";
import { preview } from "vite";
fs.mkdirSync(".cache/shots", { recursive: true });
const server = await preview({ preview: { port: 4220 }, logLevel: "error" }), url = server.resolvedUrls.local[0];
const browser = await chromium.launch({ channel: "chrome", args: ["--enable-gpu", "--use-angle=d3d11"] });
const touch = { deviceScaleFactor: 2, isMobile: true, hasTouch: true }, SIZES = { desktop: { viewport: { width: 1366, height: 768 } }, phone: { viewport: { width: 375, height: 667 }, ...touch }, side: { viewport: { width: 667, height: 340 }, ...touch } };
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), results = [], assert = (ok, m) => { if (!ok) throw new Error(m); };

async function open(size, { saved, sheet = false } = {}) {
  const ctx = await browser.newContext({ ...SIZES[size], permissions: ["clipboard-read", "clipboard-write"] }), p = await ctx.newPage(), errors = [], ph = size !== "desktop"; p.setDefaultTimeout(8000);
  await ctx.addInitScript(([saved, sheet]) => {
    if (saved && !localStorage.outofyourfragrance) localStorage.outofyourfragrance = JSON.stringify(saved);
    window.shares = []; window.copies = []; Object.defineProperty(navigator, "share", { configurable: true, value: sheet ? async (x) => { window.shares.push(x); } : undefined });
    navigator.clipboard.writeText = async (t) => { window.copies.push(t); };
  }, [saved ?? null, sheet]);
  p.on("pageerror", (e) => errors.push(e.message)); p.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  const h = { p, ph, ctx, errors, press: (l) => (ph ? l.tap() : l.click()), btn: (n) => p.getByRole("button", { name: n, exact: true }), shot: (n) => p.screenshot({ path: `.cache/shots/extra-${size}-${n}.png` }),
    copied: () => p.evaluate(() => window.copies.at(-1)), saved: () => p.evaluate(() => JSON.parse(localStorage.outofyourfragrance)),
    async enter(realm) { await p.goto(url); await h.press(p.locator(`[data-pad=${realm}]`)); await h.press(h.btn("Skip")); await p.waitForSelector(`main[data-realm=${realm}]`); await p.waitForSelector("[data-flight]", { state: "detached" }); await wait(300); },
    async notes(f) { if (ph) { await p.locator("[data-open-notes]").tap(); await wait(350); } await f((n) => (ph ? p.locator(`[data-note-tile="${n}"]`) : p.locator(`[data-note="${n}"] [data-pick]`))); if (ph) { await p.locator("[data-sheet]").getByRole("button", { name: "Close", exact: true }).tap(); await p.locator("[data-sheet]").waitFor({ state: "detached" }); } },
    // what is on the map, in words
    look: () => p.evaluate(() => ({ realm: document.querySelector("main").dataset.realm, status: document.querySelector("[data-results-button]")?.textContent, bottles: [...document.querySelectorAll("[data-bottle]")].map((e) => e.dataset.bottle).sort().join() })) };
  return h;
}

const scenarios = {
  "a link brings back the whole view": async (size) => {
    const a = await open(size); await a.enter("women"); await a.notes(async (t) => { await a.press(t("Vanilla")); await a.press(t("Amber")); });
    await a.notes(async () => { await a.press(a.ph ? a.p.getByRole("group", { name: "Where Vanilla must sit" }).getByRole("button", { name: "Base" }) : a.p.getByRole("group", { name: /Vanilla/ }).getByRole("button", { name: "Base" })); if (a.ph) await a.btn("Leave out").tap(); if (a.ph) await a.p.locator('[data-note-tile="Oud"]').tap(); else await a.p.locator('[data-note="Oud"]').click({ button: "right" }); });
    await wait(1800); const id = await a.p.locator("[data-bottle]").first().getAttribute("data-bottle"); await a.p.locator(`[data-bottle="${id}"]`).evaluate((e) => e.click()); await a.p.locator(`[data-card="${id}"]`).waitFor(); await wait(300); await a.shot("card");
    await a.press(a.btn("Share this fragrance")); await a.p.getByText("Link copied").waitFor(); await a.shot("copied"); assert(await a.p.locator("[data-card]").count(), "sharing closed the card");
    const link = await a.copied(), was = await a.look(); assert(link.includes(`open=${id}`) && link.includes("vanilla.base") && link.includes("not=oud"), `the link is ${link}`);
    const b = await open(size, { saved: { shelf: { owned: ["dior-sauvage"], favorite: [], wish: [] }, explored: [], excluded: ["Leather"] } }); await b.p.goto(link); await b.p.locator(`[data-card="${id}"]`).waitFor(); await wait(400); await b.shot("opened");
    const now = await b.look(); assert(JSON.stringify(now) === JSON.stringify(was), `opened as ${JSON.stringify(now).slice(0, 140)} instead of ${JSON.stringify(was).slice(0, 140)}`);
    const s = await b.saved(); assert(s.excluded.join() === "Leather" && s.shelf.owned.join() === "dior-sauvage", "the link replaced what the visitor had saved");
    assert(b.p.url() === link, "the address lost the link before anything changed"); await b.press(b.p.locator("[data-card]").getByRole("button", { name: "Owned" })); if (b.ph) await b.btn("Close card").tap(); else await b.p.keyboard.press("Escape");
    await b.notes(async (t) => b.press(t("Musk"))); await wait(500); assert(!b.p.url().includes("?"), "the address still holds the old view after a change");
    await b.press(b.btn("Return to hangar")); await b.press(b.p.locator("[data-pad=men]")); await b.press(b.btn("Skip")); await b.p.waitForSelector("[data-flight]", { state: "detached" }); await wait(400);
    const back = b.ph ? (await b.p.locator("[data-open-notes]").tap(), await b.p.locator('[data-note-tile="Leather"]').getAttribute("aria-label")) : await b.p.locator('[data-note="Leather"]').innerHTML(); assert(b.ph ? back === "Leather, left out" : /line-through|excluded|include/i.test(back), "the visitor's own excluded notes did not come back");
    return [a, b];
  },
  "mood, mix and season travel too": async (size) => {
    const b = await open(size, { sheet: true }); await b.p.goto(`${url}?realm=women&notes=vanilla,amber,jasmine&mix=60,25,15&mood=date-night&time=night`); await b.p.locator("[data-bottle]").first().waitFor(); await wait(1500); await b.shot("mixed"); assert(await b.p.locator(".blend").count(), "the mix is missing");
    if (!b.ph) assert((await b.btn("Mix").getAttribute("aria-pressed")) === "true", "Mix is not on"); await b.press(b.p.locator("[data-share]")); await wait(200); const [s] = await b.p.evaluate(() => window.shares);
    assert(s?.url.endsWith("?realm=women&notes=vanilla,amber,jasmine&mix=60,25,15&mood=date-night&time=night"), `share sheet got ${s?.url}`); assert(s.text === "Fragrances with Vanilla, Amber and Jasmine", s.text); assert(!(await b.p.evaluate(() => window.copies.length)), "it also copied"); return [b];
  },
  "bad links are harmless": async (size) => {
    const b = await open(size); for (const q of ["?realm=moon&notes=rose", "?notes=rose", "?realm=%E0%A4%A", "?foo=1"]) { await b.p.goto(url + q); await b.p.waitForSelector("[data-pad=men]"); }
    await b.p.goto(`${url}?realm=shared&notes=banana,rose.sideways&mix=1,2,3&mood=x&season=y&open=nope`); await b.p.locator("[data-bottle]").first().waitFor(); assert((await b.look()).status.includes("fragrance"), "the valid part was not used");
    await b.p.goto(url); await b.p.waitForSelector("[data-pad=men]"); assert(!(await b.p.locator("[data-share]").count()), "the hangar shows a Share button"); return [b];
  },
  "share by keyboard": async (size) => {
    if (size !== "desktop") return []; const b = await open(size); await b.enter("men"); await b.p.locator("[data-share]").focus(); await b.p.keyboard.press("Enter"); await b.p.getByRole("status").filter({ hasText: "Link copied" }).waitFor(); assert((await b.copied()).endsWith("?realm=men"), await b.copied()); return [b];
  },
  "tagline and example": async (size) => {
    const b = await open(size, { saved: { shelf: { owned: [], favorite: [], wish: [] }, explored: [], excluded: ["Jasmine"] } }), { p } = b; await p.goto(url); await p.waitForSelector("[data-tagline]"); await wait(900); await b.shot("tagline");
    const line = await p.evaluate(() => { const r = document.querySelector("[data-tagline]").getBoundingClientRect(); return { text: document.querySelector("[data-tagline]").textContent, ok: r.left >= 0 && r.right <= document.documentElement.clientWidth && r.top > 0, over: [...document.querySelectorAll("button")].filter((e) => { const q = e.getBoundingClientRect(); return q.left < r.right && q.right > r.left && q.top < r.bottom && q.bottom > r.top; }).map((e) => e.textContent) }; });
    assert(line.text === "Pick three notes. Find your scent." && line.ok && !line.over.length, `tagline: ${JSON.stringify(line)}`);
    for (const realm of ["men", "women", "shared"]) {
      await b.enter(realm); assert(!(await p.locator("[data-bottle]").count()), "bottles showed before the button was pressed"); await wait(700); if (realm === "men") await b.shot("example-button");
      const hit = await p.evaluate(() => { const r = document.querySelector("[data-example]").getBoundingClientRect(); return { h: r.height, over: [...document.querySelectorAll("[data-ui], main p")].filter((e) => !e.matches("[data-example]") && getComputedStyle(e).pointerEvents !== "x").filter((e) => { const q = e.getBoundingClientRect(); return q.width && q.left < r.right && q.right > r.left && q.top < r.bottom - 1 && q.bottom > r.top + 1; }).map((e) => e.textContent.slice(0, 30)) }; }); assert(!hit.over.length && hit.h >= 34, `example button: ${JSON.stringify(hit)}`);
      if (b.ph) await p.locator("[data-example]").tap(); else { await p.locator("[data-example]").focus(); await p.keyboard.press("Enter"); }
      await p.locator(".top-tag").waitFor(); assert((await b.saved()).excluded.join() === "Jasmine", "the example changed the excluded notes"); assert(!(await p.locator("[data-example]").count()), "the button stayed"); if (realm === "men") { await wait(1800); await b.shot("example"); }
    }
    return [b];
  },
  "the button covers nothing": async (size) => {
    const b = await open(size); for (const q of ["realm=men", "realm=men&notes=rose", "realm=women&notes=rose,vanilla", "realm=women&notes=rose,vanilla,musk", "realm=shared&notes=sandalwood,patchouli,rose"]) {
      await b.p.goto(`${url}?${q}`); await b.p.waitForSelector("[data-share]"); await wait(2300); const hit = await b.p.evaluate(() => { const s = document.querySelector("[data-share]").getBoundingClientRect(), W = document.documentElement.clientWidth, out = []; if (s.left < 0 || s.right > W) out.push("off screen"); if (s.height < 34) out.push("too small");
        for (const e of document.querySelectorAll("[data-ui] button, [data-bottle], .sun")) { if (e.closest("[data-share]")) continue; const r = e.getBoundingClientRect(), x = Math.min(r.right, s.right) - Math.max(r.left, s.left), y = Math.min(r.bottom, s.bottom) - Math.max(r.top, s.top); if (x > 3 && y > 3) out.push(e.dataset.bottle ?? e.textContent ?? e.className); } return out; }); assert(!hit.length, `${q}: overlaps ${hit.join(", ")}`); }
    return [b];
  },
};
const only = process.argv.slice(2), jobs = Object.keys(scenarios).filter((n) => !only.length || only.some((o) => n.includes(o))).flatMap((n) => Object.keys(SIZES).map((s) => [n, s]));
await Promise.all([0, 1, 2, 3].map(async () => { for (let j; (j = jobs.shift()); ) { const [n, s] = j; try { const used = await scenarios[n](s); const e = used.flatMap((h) => h.errors); assert(!e.length, `console: ${e[0]}`); if (used.length) results.push(`pass  ${s.padEnd(7)} ${n}`); for (const h of used) await h.ctx.close(); } catch (e) { results.push(`FAIL  ${s.padEnd(7)} ${n}: ${e.message.split("\n").slice(0, 3).join(" ")}`); process.exitCode = 1; } } }));
console.log(results.sort().join("\n")); await browser.close(); await server.close(); process.exit();
