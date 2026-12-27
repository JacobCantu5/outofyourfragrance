// Uses the built app the way a phone does: real touch events at phone and tablet sizes.
//   npm run build && npm run check:phone            screenshots land in .cache/shots/phone-*
//   npm run check:phone -- --url=https://...        the same checks against the live site
import fs from "node:fs";
import { chromium, devices } from "playwright-core";
import { preview } from "vite";
fs.mkdirSync(".cache/shots", { recursive: true });
const live = process.argv.find((a) => a.startsWith("--url="))?.slice(6), server = live ? null : await preview({ preview: { port: 4190 }, logLevel: "error" }), url = live ?? server.resolvedUrls.local[0];
const browser = await chromium.launch({ channel: "chrome", args: ["--enable-gpu", "--use-angle=d3d11"] });
const { defaultBrowserType, ...iphone } = devices["iPhone 13"], touch = { deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const SIZES = { iphone, small: { viewport: { width: 360, height: 640 }, ...touch }, side: { viewport: { width: 750, height: 342 }, ...touch }, tablet: { viewport: { width: 768, height: 1024 }, ...touch, deviceScaleFactor: 1 } };
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), results = [], assert = (ok, m) => { if (!ok) throw new Error(m); };

async function open(size) {
  const ctx = await browser.newContext(SIZES[size]), p = await ctx.newPage(), errors = []; p.setDefaultTimeout(8000);
  p.on("pageerror", (e) => errors.push(e.message)); p.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  const cdp = await ctx.newCDPSession(p), send = (type, pts) => cdp.send("Input.dispatchTouchEvent", { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
  const h = {
    p, ctx, errors, send, view: SIZES[size].viewport,
    shot: (n) => p.screenshot({ path: `.cache/shots/phone-${size}-${n}.png` }),
    tap: (name) => p.getByRole("button", { name, exact: true }).tap(),
    shut: async () => { await p.locator("[data-sheet]").getByRole("button", { name: "Close", exact: true }).tap(); await p.locator("[data-sheet]").waitFor({ state: "detached" }); },
    async pick(...names) { await p.locator("[data-open-notes]").tap(); for (const n of names) await p.locator(`[data-note-tile="${n}"]`).tap(); await h.shut(); await wait(2600); },
    async enter(realm = "men") { await p.goto(url); await p.locator(`[data-pad=${realm}]`).tap(); await p.getByRole("button", { name: "Skip" }).tap(); await p.waitForSelector("[data-open-notes]"); await p.waitForSelector("[data-flight]", { state: "detached" }); await wait(400); },
    k: () => p.locator("[data-world]").evaluate((e) => +(/scale\(([\d.]+)/.exec(e.style.transform)?.[1] ?? 1)),
    at: () => p.locator("[data-world]").evaluate((e) => /translate\((-?[\d.]+)px, (-?[\d.]+)px/.exec(e.style.transform)?.slice(1).map(Number) ?? [0, 0]),
    // bottles whose middle can really be touched
    free: () => p.$$eval("[data-bottle]", (els) => els.map((e) => { const b = e.getBoundingClientRect(), x = b.x + b.width / 2, y = b.y + b.height / 2; return { id: e.dataset.bottle, x, y, ok: document.elementFromPoint(x, y)?.closest("[data-bottle]") === e }; }).filter((b) => b.ok)),
    async move(from, to, steps = 10) { for (let i = 1; i <= steps; i++) { await send("touchMove", [[from[0] + ((to[0] - from[0]) * i) / steps, from[1] + ((to[1] - from[1]) * i) / steps]]); await wait(16); } },
    async fits(what) { // nothing sticks out of the screen, and buttons are big enough for a thumb
      const bad = await p.evaluate(() => { const W = document.documentElement.clientWidth, H = document.documentElement.clientHeight, out = [];
        if (window.scrollX || window.scrollY) out.push("the page itself scrolled");
        for (const e of document.querySelectorAll("[data-ui] button, [data-card] button, [role=dialog] button")) { if (e.closest("svg")) continue; const b = e.getBoundingClientRect(); if (!b.width) continue; const n = e.getAttribute("aria-label") || e.textContent; if (b.left < -1 || b.right > W + 1) out.push(`${n} runs off the side`); if (!e.closest(".overflow-y-auto") && (b.top < -1 || b.bottom > H + 1)) out.push(`${n} runs off the top or bottom`); if (b.height < 34 || b.width < 34) out.push(`${n} is only ${Math.round(b.width)}x${Math.round(b.height)}`); }
        return out; });
      assert(!bad.length, `${what}: ${[...new Set(bad)].slice(0, 4).join("; ")}`);
    },
  };
  return h;
}

const scenarios = {
  "notes, cards and leaving notes out": async (h) => {
    const { p } = h; await h.shot("hangar"); await h.enter("women"); await h.fits("empty map"); await p.locator("[data-open-notes]").tap(); await wait(500); await h.fits("notes"); await h.shut();
    await h.pick("Rose"); const total = await p.locator("[data-bottle]").count(); assert(total >= 12, `only ${total} bottles`); await h.fits("one note");
    const [b] = await h.free(); await p.touchscreen.tap(b.x, b.y); await p.locator(`[data-card="${b.id}"]`).waitFor(); await wait(400); await h.fits("card"); await h.shot("card"); await h.tap("Close card"); await p.locator("[data-card]").waitFor({ state: "detached" });
    await h.pick("Vanilla", "Musk"); assert(await p.locator("[data-bottle]").count() >= 12, "three notes show too few bottles"); await h.shot("three");
    await p.locator("[data-open-notes]").tap(); await h.tap("Leave out"); await p.locator('[data-note-tile="Oud"]').tap(); assert(await p.locator('[data-note-tile="Oud"][aria-label="Oud, left out"]').count(), "Oud was not left out");
    await p.locator("[data-sheet]").getByRole("group", { name: "Where Vanilla must sit" }).getByRole("button", { name: "Base" }).tap(); await h.shut(); await wait(1500);
    const saved = await p.evaluate(() => localStorage.getItem("outofyourfragrance")); assert(saved, "nothing was saved");
  },
  "pinch, pan and tap": async (h) => {
    const { p, send, view } = h; await h.enter(); await h.pick("Cedar"); const cx = view.width / 2, cy = view.height / 2;
    await send("touchStart", [[cx - 30, cy], [cx + 30, cy]]); for (let i = 1; i <= 12; i++) { await send("touchMove", [[cx - 30 - i * 5, cy], [cx + 30 + i * 5, cy]]); await wait(16); } await send("touchEnd", []); await wait(500);
    const k = await h.k(); assert(k > 2 && k < 4, `pinching out gave zoom ${k}`); assert(!(await p.locator("[data-card]").count()), "a pinch opened a card"); await h.fits("zoomed"); await h.shot("zoomed");
    const b = (await h.free()).sort((a, c) => Math.hypot(a.x - cx, a.y - cy) - Math.hypot(c.x - cx, c.y - cy))[0], before = await h.at();
    await send("touchStart", [[b.x, b.y]]); await h.move([b.x, b.y], [b.x - 70, b.y - 30]); await send("touchEnd", []); await wait(500);
    const after = await h.at(); assert(Math.abs(after[0] - before[0] + 70) < 12, `dragging from a bottle moved the map ${Math.round(after[0] - before[0])} px instead of -70`); assert(!(await p.locator("[data-card]").count()), "a pan opened a card");
    await h.tap("Full view"); await wait(1500); assert(Math.abs((await h.k()) - 1) < 0.01, "Full view did not reset the zoom");
    const [c] = await h.free(); await p.touchscreen.tap(c.x, c.y); await p.locator(`[data-card="${c.id}"]`).waitFor();
  },
  "hold and drag to compare": async (h) => {
    const { p, send } = h; await h.enter(); await h.pick("Bergamot"); const [a, ...rest] = await h.free(), b = rest.sort((x, y) => Math.hypot(y.x - a.x, y.y - a.y) - Math.hypot(x.x - a.x, x.y - a.y))[0], was = await h.at();
    await send("touchStart", [[a.x, a.y]]); await wait(480);
    const to = await p.locator(`[data-bottle="${b.id}"]`).evaluate((e) => { const r = e.getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }); await h.move([a.x, a.y], to, 16); await wait(120); await send("touchEnd", []);
    await p.getByRole("dialog").waitFor(); await wait(900); assert((await h.at()).every((v, i) => Math.abs(v - was[i]) < 2), "the map moved while a bottle was dragged"); await h.fits("comparison"); await h.shot("compare");
    const wide = await p.getByRole("dialog").evaluate((e) => [...e.querySelectorAll("*")].some((x) => x.scrollWidth > x.clientWidth + 2 && getComputedStyle(x).overflowX === "auto")); assert(!wide, "the comparison scrolls sideways");
  },
  "moods, seasons, mix, layering, results": async (h) => {
    const { p } = h; await h.enter("shared"); await h.tap("Moods and seasons"); await wait(500); await h.fits("sky"); await h.shot("sky"); await p.getByRole("button", { name: /^Rainy Day/ }).tap(); await wait(2600); assert(await p.locator("[data-bottle]").count() > 5, "the mood shows too few bottles");
    await h.tap("Mix"); await wait(500); await h.fits("mix"); await h.shot("mix"); const s = p.locator(".phone-range").first(), old = await s.inputValue(); await s.fill("80"); assert((await s.inputValue()) !== old, "the mix slider does not move"); await p.getByRole("button", { name: "Turn mix off" }).tap(); await wait(400);
    await h.tap("Layering"); await wait(1200); await h.fits("layering"); await h.shot("layering"); await p.getByRole("button", { name: /^Close/ }).first().tap(); await wait(400);
    await p.locator("[data-results-button]").tap(); await wait(600); await h.fits("results"); await h.shot("results"); await p.getByRole("button", { name: /^Close/ }).first().tap(); await wait(400);
    await h.tap("Surprise me"); await p.locator("[data-card]").waitFor(); await wait(1500); await h.fits("surprise"); await h.shot("surprise");
  },
  "budget mode": async (h) => {
    const { p } = h, cost = Object.fromEntries(JSON.parse(fs.readFileSync("src/data/fragrances.json")).map((f) => [f.id, f.price])); await h.enter("women"); await h.fits("before notes"); await h.pick("Vanilla");
    for (const [id, a, b] of [["low", 0, 100], ["mid", 101, 299], ["high", 300, Infinity]]) {
      await p.locator("[data-budget-button]").tap(); await wait(600); await h.fits("budget"); if (id === "low") await h.shot("budget-sheet"); await p.locator(`[data-budget-range=${id}]`).tap(); await p.locator("[data-sheet]").waitFor({ state: "detached" }); await wait(1300);
      const v = (await p.$$eval("[data-bottle]", (e) => e.map((x) => x.dataset.bottle))).map((x) => cost[x]); assert(v.length && v.every((x) => x >= a && x <= b), `${id}: ${v}`);
    }
    await h.fits("budget on"); await h.shot("budget");
  },
  "shelf, realms and turning the phone": async (h) => {
    const { p, view } = h; await h.enter(); await h.pick("Amber"); const [b] = await h.free(); await p.touchscreen.tap(b.x, b.y); await p.locator("[data-card]").getByRole("button", { name: "Favorite" }).tap(); await h.tap("Close card");
    await p.getByRole("button", { name: /^My shelf/ }).tap(); await p.locator(`[data-shelf-bottle="${b.id}"]`).waitFor(); await wait(900); await h.fits("shelf"); await h.shot("shelf"); await p.locator(`[data-shelf-bottle="${b.id}"]`).tap(); await wait(500); await h.shot("shelf-open"); await p.locator(`[data-shelf-bottle="${b.id}"]`).count();
    await p.getByRole("button", { name: /^(Back|Return) to/ }).tap(); await wait(1500);
    if (await p.locator("[data-pad=men]").count()) { await p.locator("[data-pad=men]").tap(); await p.getByRole("button", { name: "Skip" }).tap(); await p.waitForSelector("[data-flight]", { state: "detached" }); }
    await p.locator("[data-ui] [role=group][aria-label=Realm]").getByRole("button", { name: "Women's" }).tap(); await p.waitForSelector("main[data-realm=women]"); await p.waitForSelector("[data-flight]", { state: "detached" }); await wait(1500);
    await p.setViewportSize({ width: view.height, height: view.width }); await wait(3000); await h.fits("after turning"); await h.shot("turned");
    const off = await p.$$eval("[data-bottle]", (e) => e.filter((x) => { const r = x.getBoundingClientRect(); return r.right < 4 || r.left > innerWidth - 4 || r.bottom < 4 || r.top > innerHeight - 4; }).length); assert(!off, `${off} bottles are off screen after turning`);
    await h.tap("Return to hangar"); await p.waitForSelector("[data-pad=men]"); await wait(600); await h.tap("About"); await p.getByRole("dialog").waitFor(); await wait(300); await h.fits("about"); await h.shot("about");
  },
};

const only = process.argv.slice(2).filter((a) => !a.startsWith("--")), jobs = Object.keys(scenarios).filter((n) => !only.length || only.some((o) => n.includes(o))).flatMap((n) => Object.keys(SIZES).map((s) => [n, s]));
await Promise.all([0, 1, 2, 3].map(async () => { for (let j; (j = jobs.shift()); ) { const [n, s] = j, h = await open(s); try { await scenarios[n](h); assert(!h.errors.length, `console: ${h.errors[0]}`); results.push(`pass  ${s.padEnd(7)} ${n}`); } catch (e) { await h.shot(`FAIL-${n.slice(0, 5)}`); results.push(`FAIL  ${s.padEnd(7)} ${n}: ${e.message.split("\n").slice(0, 1)}`); process.exitCode = 1; } await h.ctx.close(); } }));
console.log(results.sort().join("\n")); await browser.close(); await server?.close(); process.exit();
