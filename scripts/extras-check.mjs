// Checks the features added after launch, on a computer, a 360 px and a 375 px phone, and a phone on its side.
//   npm run build && npm run check:extras            screenshots land in .cache/shots/extra-*
import fs from "node:fs";
import { chromium } from "playwright-core";
import { preview } from "vite";
fs.mkdirSync(".cache/shots", { recursive: true });
const server = await preview({ preview: { port: 4220 }, logLevel: "error" }), url = server.resolvedUrls.local[0];
const browser = await chromium.launch({ channel: "chrome", args: ["--enable-gpu", "--use-angle=d3d11"] });
const touch = { deviceScaleFactor: 2, isMobile: true, hasTouch: true }, SIZES = { desktop: { viewport: { width: 1366, height: 768 } }, small: { viewport: { width: 360, height: 640 }, ...touch }, phone: { viewport: { width: 375, height: 667 }, ...touch }, side: { viewport: { width: 667, height: 340 }, ...touch } };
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
    // bottles drift along their ring, so press where one is right now, as a finger or mouse would
    touch: async (id) => { const r = await p.locator(`[data-bottle="${id}"]`).boundingBox(), x = r.x + r.width / 2, y = r.y + r.height / 2; await (ph ? p.touchscreen.tap(x, y) : p.mouse.click(x, y)); },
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
  "start from a perfume": async (size) => {
    const b = await open(size), { p } = b, asked = []; p.on("request", (r) => /Similar-/.test(r.url()) && asked.push(r.url())); await p.goto(url); await p.waitForSelector("[data-similar]"); await wait(1500); await b.shot("similar-hangar"); assert(!asked.length, "the new mode loaded before anyone asked for it");
    const over = await p.evaluate(() => { const s = document.querySelector("[data-similar]").getBoundingClientRect(); return [...document.querySelectorAll("[data-pad], [data-door], [data-tagline]")].filter((e) => { const r = e.getBoundingClientRect(), in2 = e.classList.contains("pad") ? r.width * 0.06 : 0; return Math.min(r.right, s.right) - Math.max(r.left, s.left) > in2 + 1 && Math.min(r.bottom, s.bottom) - Math.max(r.top, s.top) > 1; }).map((e) => e.textContent).concat(s.bottom > innerHeight ? ["off screen"] : []); }); assert(!over.length, `hangar button overlaps ${over}`);
    await b.press(p.locator("[data-similar]")); await p.waitForSelector("[data-flight=similar]"); await wait(1100); await b.shot("similar-flight"); await p.waitForSelector("[data-flight]", { state: "detached" }); await p.locator("main[data-realm=similar]").waitFor(); await wait(700); await b.shot("similar-empty");
    const box = p.getByRole("combobox"); if (!b.ph) assert(await box.evaluate((e) => e === document.activeElement), "the search box is not ready for typing"); await box.fill("bacarat"); await wait(200); await b.shot("similar-search"); await b.press(p.getByRole("option").first());
    await p.locator('[data-seed="mfk-baccarat-rouge-540"], [data-seed*="baccarat"]').waitFor(); await wait(2600); await b.shot("similar-map"); const n = await p.locator("[data-bottle]").count(); assert(n === (b.ph ? 12 : 24), `${n} bottles`);
    const r = await p.evaluate(() => { const c = document.querySelector("[data-seed]").getBoundingClientRect(), W = document.documentElement.clientWidth, H = document.documentElement.clientHeight; const l = [...document.querySelectorAll("[data-bottle]")].map((e) => { const q = e.getBoundingClientRect(); return { d: Math.hypot(q.x + q.width / 2 - c.x - c.width / 2, q.y + q.height / 2 - c.y - c.height / 2), out: q.left < 0 || q.right > W || q.top < 0 || q.bottom > H }; }); return { d: l.map((x) => x.d), out: l.filter((x) => x.out).length }; });
    assert(!r.out && r.d[0] < r.d.at(-1) && r.d.every((d, i) => i === 0 || d > r.d[i - 1] - 14), `distances ${r.d.map(Math.round)}, ${r.out} off screen`);
    const id = await p.locator("[data-bottle]").first().getAttribute("data-bottle"); await b.touch(id); await p.locator(`[data-card="${id}"]`).waitFor(); await wait(400); await b.shot("similar-card"); const why = await p.locator("[data-reason]").textContent(), hits = await p.locator("[data-card] [data-hit]").count(); assert(/^Shares .+/.test(why) && hits > 0, `reason "${why}", ${hits} lit notes`);
    await b.press(b.btn("Share this fragrance")); await p.getByText("Link copied").waitFor(); const link = await b.copied(); assert(link.endsWith(`&open=${id}`) && link.includes("?like="), link);
    await b.press(b.btn("Compare")); await p.getByRole("dialog", { name: /Baccarat Rouge 540 compared with/ }).waitFor(); await wait(500); await b.press(b.btn("Close comparison"));
    await b.press(p.locator("[data-results-button]")); await p.locator("[data-row]").first().waitFor(); await wait(400); await b.shot("similar-list"); assert((await p.locator("[data-row]").first().textContent()).includes(why), "the list gives another reason than the card"); await b.press(p.locator("[data-row]").nth(3)); await p.locator("[data-card]").waitFor(); await wait(500); await b.shot("similar-visit");
    const c = await open(size); await c.p.goto(link); await c.p.locator(`[data-card="${id}"]`).waitFor(); assert(await c.p.locator("[data-seed]").count(), "the link lost the perfume"); if (c.ph) await c.btn("Close card").tap(); else await c.p.keyboard.press("Escape");
    await c.press(c.btn("Return to hangar")); await c.p.waitForSelector("[data-pad=men]"); assert(!c.p.url().includes("?"), "the address kept the link"); await c.p.goto(`${url}?like=nothing&open=x`); await c.p.waitForSelector("[data-pad=men]"); return [b, c];
  },
  "in and out of the perfume map": async (size) => {
    const b = await open(size), { p } = b; await b.enter("men"); await wait(500); await b.shot("similar-button"); await b.notes(async (t) => b.press(t("Rose"))); await wait(300); await b.press(p.locator("[data-similar]")); await b.press(b.btn("Skip")); await p.locator("main[data-realm=similar]").waitFor(); await p.waitForSelector("[data-flight]", { state: "detached" }); await wait(400);
    const box = p.getByRole("combobox"); await box.focus(); await p.keyboard.type("creed"); await p.keyboard.press("ArrowDown"); await p.keyboard.press("ArrowDown"); assert(await box.getAttribute("aria-activedescendant"), "arrow keys do not move through the list"); await p.keyboard.press("Enter"); await p.locator("[data-seed]").waitFor(); const seed = await p.locator("[data-seed]").getAttribute("data-seed"); assert(seed.startsWith("creed"), seed); await wait(800);
    await b.press(p.getByRole("button", { name: /^My shelf/ })); await b.press(b.btn("Back to Similar Scents")); await p.locator(`[data-seed="${seed}"]`).waitFor(); await wait(400);
    await b.press(p.getByRole("group", { name: "Realm" }).getByRole("button", { name: /Women/ })); await b.press(b.btn("Skip")); await p.waitForSelector("main[data-realm=women] [data-bottle]"); await wait(300); assert((await b.look()).status.includes("fragrance"), "the chosen note was lost on the way"); return [b];
  },
  "find similar on a card": async (size) => {
    const b = await open(size), { p } = b, seed = () => p.locator("[data-seed]").getAttribute("data-seed"), inSimilar = async () => { await p.locator("main[data-realm=similar] [data-seed]").waitFor(); await p.waitForSelector("[data-flight]", { state: "detached" }); }, title = () => p.evaluate(() => document.activeElement.tagName + " " + document.activeElement.textContent);
    await b.enter("women"); await b.notes(async (t) => { await b.press(t("Rose")); await b.press(t("Vanilla")); }); await wait(2200); const was = (await b.look()).bottles, id = await p.locator("[data-bottle]").first().getAttribute("data-bottle"); await b.touch(id); await p.locator(`[data-card="${id}"]`).waitFor(); await wait(400); await b.shot("find-card");
    const labels = await p.locator("[data-card] button").evaluateAll((l) => l.map((e) => e.getAttribute("aria-label") ?? e.textContent)), old = b.ph ? ["Close card", "Owned", "Favorite", "Wishlist", "Copy Name", "Compare", "Share this fragrance"] : ["Share this fragrance", "Owned", "Favorite", "Wishlist", "Copy Name", "Compare"]; assert(labels.join() === [...old, "Find similar"].join(), `card buttons: ${labels}`); assert(!(await p.locator("[data-buy]").count()), "Where to buy shows without a link in the data");
    await b.press(b.btn("Find similar")); await p.waitForSelector("[data-flight=similar]"); await inSimilar(); await wait(2400); assert((await seed()) === id, `it opened ${await seed()} instead of ${id}`); assert(!(await p.locator("[data-card]").count()), "a card opened by itself"); assert(!p.url().includes("?"), p.url()); assert(/^H1 Fragrances similar to/.test(await title()), `focus is on ${await title()}`); await b.shot("find-map");
    const next = await p.locator("[data-bottle]").nth(4).getAttribute("data-bottle"); await b.touch(next); await p.locator(`[data-card="${next}"]`).waitFor(); await wait(400); await b.press(b.btn("Find similar")); await wait(250); await b.shot("find-glide"); await wait(2400); assert((await seed()) === next, "the bottle did not move to the middle"); assert(!(await p.locator("[data-card]").count()), "a card opened by itself after moving to the middle"); assert(!(await p.locator(`[data-bottle="${next}"]`).count()), "the chosen bottle is on the map twice"); assert(/^H1 /.test(await title()), `focus is on ${await title()}`); await b.shot("find-next");
    await b.press(p.getByRole("group", { name: "Realm" }).getByRole("button", { name: /Women/ })); await b.press(b.btn("Skip")); await p.waitForSelector("main[data-realm=women] [data-bottle]"); await wait(400); assert((await b.look()).bottles === was, "the notes were lost on the way back");
    // a shared link: its card must not come back once the visitor has moved on
    const c = await open(size); await c.p.goto(`${url}?like=${id}&open=${next}`); await c.p.locator(`[data-card="${next}"]`).waitFor(); await wait(400); await c.press(c.btn("Find similar")); await wait(700); assert(!c.p.url().includes("?"), "the address kept the old link"); await c.press(c.btn("Return to hangar")); await c.press(c.p.locator("[data-similar]")); await c.press(c.btn("Skip")); await c.p.locator("main[data-realm=similar] [data-bottle]").first().waitFor(); await wait(2600); assert(!(await c.p.locator("[data-card]").count()), "the shared card came back"); if (b.ph) return [b, c];
    // by keyboard alone
    const k = await open(size); await k.p.goto(`${url}?like=${id}`); await k.p.locator("[data-bottle]").first().waitFor(); await wait(2200); await k.p.locator(`[data-bottle="${next}"]`).focus(); await k.p.keyboard.press("Enter"); await k.p.locator("[data-card]").waitFor(); await k.p.locator("[data-find-similar]").focus(); await k.p.keyboard.press("Enter"); await wait(1500); assert((await k.p.locator("[data-seed]").getAttribute("data-seed")) === next, "Enter on the button did nothing"); await k.p.keyboard.press("Tab"); assert(await k.p.evaluate(() => document.activeElement !== document.body), "Tab is lost after the move"); return [b, c, k];
  },
  "where to buy needs a link": async (size) => {
    const b = await open(size), { p } = b; await p.route(/assets\/.*\.js/, async (r) => { const res = await r.fetch(), t = await res.text(); await r.fulfill({ response: res, body: t.replaceAll('"id":"dior-sauvage",', '"id":"dior-sauvage","buyUrl":"https://shop.example/sauvage",') }); }); // a made-up link, only inside this check
    await p.goto(`${url}?realm=men&notes=lavender&open=dior-sauvage`); await p.locator("[data-card=dior-sauvage]").waitFor(); await wait(400); await b.shot("buy"); const a = p.locator("[data-buy]"); assert((await a.getAttribute("href")) === "https://shop.example/sauvage" && (await a.getAttribute("target")) === "_blank" && /noopener/.test(await a.getAttribute("rel")), "the link is wrong");
    const fit = await p.evaluate(() => { const c = document.querySelector("[data-card]").getBoundingClientRect(), l = document.querySelector("[data-buy]").getBoundingClientRect(), s = document.querySelector("[data-find-similar]").getBoundingClientRect(); return { inside: l.right <= c.right && l.left >= s.right, h: l.height }; }); assert(fit.inside && fit.h >= (b.ph ? 44 : 30), JSON.stringify(fit)); return [b];
  },
  "fragrance and note pages": async (size) => {
    const b = await open(size), { p } = b, go = async (l, path) => { await b.press(l); await p.waitForURL((u) => u.pathname === path); }, fits = async () => { const f = await p.evaluate(() => ({ wide: document.documentElement.scrollWidth - document.documentElement.clientWidth, tiny: [...document.querySelectorAll(".go a, .chips a, .list a")].filter((e) => e.getBoundingClientRect().height < 40).length, h1: document.querySelectorAll("h1").length, main: !!document.querySelector("main") })); assert(f.wide <= 0 && !f.tiny && f.h1 === 1 && f.main, `${p.url()}: ${JSON.stringify(f)}`); };
    await p.goto(`${url}fragrances#dior-jadore`); assert(await p.evaluate(() => { const r = document.getElementById("dior-jadore").getBoundingClientRect(); return r.top < innerHeight && r.bottom > 0; }), "the old #anchor no longer jumps to its fragrance");
    await go(p.locator('#dior-jadore h3 a'), "/fragrances/dior-jadore"); await fits(); await b.shot("page-fragrance"); await go(p.locator('.pyramid a[href="/notes/jasmine"]'), "/notes/jasmine"); await fits(); await b.shot("page-note"); await p.goBack(); await go(p.locator(".list a").first(), new URL(await p.locator(".list a").first().getAttribute("href"), url).pathname);
    for (const q of ["fragrances/jpg-le-male-le-parfum", "fragrances/valentino-uomo-born-in-roma-intense", "fragrances/davidoff-cool-water", "notes/musk", "notes/lily-of-the-valley", "notes/iso-e-super"]) { await p.goto(url + q); await fits(); }
    // the map buttons land where they say
    await p.goto(`${url}fragrances/dior-jadore`); await b.press(p.getByRole("link", { name: "Find it on the star map" })); await p.locator("[data-card=dior-jadore]").waitFor(); await p.goto(`${url}fragrances/dior-jadore`); await b.press(p.getByRole("link", { name: "See similar scents in orbit" })); await p.locator("[data-seed=dior-jadore]").waitFor();
    await p.goto(`${url}notes/vanilla`); const say = await p.locator(".go .main").textContent(); await b.press(p.locator(".go .main")); await p.locator("[data-bottle]").first().waitFor(); assert(say.includes("Women's Realm") && (await b.look()).realm === "women", `"${say}" opened ${(await b.look()).realm}`);
    // no JavaScript, and an address that does not exist
    const plain = await browser.newContext({ ...SIZES[size], javaScriptEnabled: false }), q = await plain.newPage(); await q.goto(`${url}notes/oud`); const oud = JSON.parse(fs.readFileSync("src/data/fragrances.json")).flatMap((f) => Object.values(f.notes)).filter((l) => l.includes("Oud")).length; assert((await q.locator(".list a").count()) === oud, "the page needs JavaScript"); assert((await q.goto(`${url}notes/nope`)).status() === 404, "a wrong address does not say so"); await plain.close(); return [b];
  },
  "every perfume has a map": async (size) => {
    const b = await open(size), { p } = b; const ids = JSON.parse(fs.readFileSync("src/data/fragrances.json")).map((f) => f.id).filter((_, i) => i % 9 === 0); for (const id of ids) { await p.goto(`${url}?like=${id}`); await p.locator("[data-bottle]").first().waitFor(); await wait(500); const n = await p.locator("[data-bottle]").count(); assert(n === (b.ph ? 12 : 24), `${id} shows ${n}`); } return [b];
  },
  "the button covers nothing": async (size) => {
    const b = await open(size); for (const q of ["realm=men", "realm=men&notes=rose", "realm=women&notes=rose,vanilla", "realm=women&notes=rose,vanilla,musk", "realm=shared&notes=sandalwood,patchouli,rose", "realm=men&notes=bergamot,oud", "realm=shared&notes=iris,leather", "realm=women&notes=amber,saffron,neroli", "realm=men&notes=tobacco,lavender"]) {
      await b.p.goto(`${url}?${q}`); await b.p.waitForSelector("[data-share]"); await wait(2300); for (const sel of ["[data-share]", "[data-similar]"]) { const hit = await b.p.evaluate((SEL) => { const s = document.querySelector(SEL).getBoundingClientRect(), W = document.documentElement.clientWidth, out = []; if (s.left < 0 || s.right > W) out.push("off screen"); if (s.height < 34) out.push("too small");
        for (const e of document.querySelectorAll("[data-ui] button, [data-bottle], .sun")) { if (e.closest(SEL)) continue; const r = e.getBoundingClientRect(), x = Math.min(r.right, s.right) - Math.max(r.left, s.left), y = Math.min(r.bottom, s.bottom) - Math.max(r.top, s.top); if (x > 3 && y > 3) out.push(e.dataset.bottle ?? e.textContent ?? e.className); } return out; }, sel); assert(!hit.length, `${q}: ${sel} overlaps ${hit.join(", ")}`); } }
    return [b];
  },
};
const only = process.argv.slice(2), jobs = Object.keys(scenarios).filter((n) => !only.length || only.some((o) => n.includes(o))).flatMap((n) => Object.keys(SIZES).map((s) => [n, s]));
await Promise.all([0, 1, 2, 3].map(async () => { for (let j; (j = jobs.shift()); ) { const [n, s] = j; try { const used = await scenarios[n](s); const e = used.flatMap((h) => h.errors); assert(!e.length, `console: ${e[0]}`); if (used.length) results.push(`pass  ${s.padEnd(7)} ${n}`); for (const h of used) await h.ctx.close(); } catch (e) { results.push(`FAIL  ${s.padEnd(7)} ${n}: ${e.message.split("\n").slice(0, 3).join(" ")}`); process.exitCode = 1; } } }));
console.log(results.sort().join("\n")); await browser.close(); await server.close(); process.exit();
