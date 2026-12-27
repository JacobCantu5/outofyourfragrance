// Drives the built app in installed Chrome. Scenarios run four at a time; frame rate is measured alone (--fps).
//   npm run build && npm run check:visual            behaviour checks + screenshots in .cache/shots
//   npm run build && npm run check:visual -- --fps   frame rate only
import fs from "node:fs";
import sharp from "sharp";
import { chromium } from "playwright-core";
import { preview } from "vite";
fs.mkdirSync(".cache/shots", { recursive: true });
const server = await preview({ preview: { port: 4180, strictPort: false }, logLevel: "error" });
const url = server.resolvedUrls.local[0];
const fpsOnly = process.argv.includes("--fps");
const browser = await chromium.launch({ channel: "chrome", headless: !fpsOnly, args: ["--enable-gpu", "--use-angle=d3d11"] });
const SIZES = { wide: { width: 1920, height: 1200 }, laptop: { width: 1366, height: 768 } };
const results = [];
const assert = (ok, msg) => { if (!ok) throw new Error(msg); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const note = (p, n) => p.getByRole("button", { name: n, exact: true }).click();
const bottle = (p, id) => p.locator(`[data-bottle="${id}"]`);
const center = async (l) => { const b = await l.boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2, w: b.width }; };
const card = (p) => p.locator("[data-card]");
const skipTo = async (p, realm) => { await p.click(`[data-pad=${realm}]`); await p.getByRole("button", { name: "Skip" }).click(); await p.waitForSelector(`main[data-realm=${realm}]`); await p.waitForFunction(() => !document.querySelector("[data-pad]")); };

const scenarios = {
  "full flight to men": async (p, shot) => {
    await shot("hangar");
    await p.waitForTimeout(1500);
    const ms = await p.evaluate(() => new Promise((done) => {
      const t = performance.now(); let seen = false; document.querySelector("[data-pad=men]").click();
      const look = () => { const on = !!document.querySelector("[data-flight]"); seen ||= on; if (seen && !on) done(performance.now() - t); else requestAnimationFrame(look); }; look();
    }));
    assert(ms > 2300 && ms < 3400, `flight took ${Math.round(ms)} ms`);
    assert(await p.locator("main[data-realm=men]").count(), "did not arrive in the men's realm");
  },
  "flight frames": async (p, shot) => {
    await p.waitForTimeout(1800);
    await p.click("[data-pad=women]");
    for (const t of [350, 700, 1300, 1700, 2050]) { const n = await p.evaluate((x) => new Promise((r) => { window.t0 ??= performance.now(); const f = () => (performance.now() - window.t0 >= x ? r(1) : requestAnimationFrame(f)); f(); }), t - 250); await shot(`flight-${t}`); }
    // hyperspace must contain bright streaks away from the central glow, not just a dark screen
    await p.waitForSelector("[data-flight]", { state: "detached", timeout: 6000 });
    let best = 0;
    for (const t of [1300, 1700, 2050]) {
      const { data, info } = await sharp(`.cache/shots/${p.viewportSize().width > 1500 ? "wide" : "laptop"}-flight-${t}.png`).greyscale().raw().toBuffer({ resolveWithObject: true });
      let lit = 0, n = 0;
      for (let y = Math.round(info.height * 0.12); y < info.height * 0.7; y += 2) for (let x = Math.round(info.width * 0.15); x < info.width * 0.3; x += 2) { n++; if (data[y * info.width + x] > 70) lit++; }
      best = Math.max(best, lit / n);
    }
    assert(best > 0.02, `no streaks visible (${(best * 100).toFixed(1)}% lit)`);
  },
  "skip, switch realm, return": async (p, shot) => {
    await skipTo(p, "women"); await shot("empty");
    await note(p, "Oud");
    await p.getByRole("button", { name: "Men's Realm", exact: true }).click();
    assert(await p.locator("[data-flight=men]").count(), "switching realms did not fly");
    await p.waitForSelector("[data-flight]", { state: "detached", timeout: 6000 });
    assert(await p.locator("main[data-realm=men]").count(), "did not switch");
    assert(await p.locator('button[aria-pressed=true]:has-text("Oud")').count(), "chosen note was lost");
    assert(await bottle(p, "tom-ford-oud-wood").count(), "unisex Oud Wood missing in men's realm");
    await p.getByRole("button", { name: "Return to hangar" }).click();
    await p.waitForSelector("[data-pad=men]");
  },
  "note limits and layouts": async (p, shot) => {
    await skipTo(p, "women");
    const inView = async () => { const v = p.viewportSize(); const out = await p.$$eval("[data-bottle]", (els, v) => els.filter((e) => { const b = e.getBoundingClientRect(); return b.left < 192 || b.top < 60 || b.right > v.width + 1 || b.bottom > v.height + 1; }).length, v); assert(!out, `${out} bottles off the stage`); };
    await note(p, "Jasmine"); await p.waitForTimeout(3000); await inView(); await shot("one-crowded");
    await note(p, "Vanilla"); await p.waitForTimeout(3000); await inView(); await shot("two-crowded");
    await note(p, "Musk"); await p.waitForTimeout(3000); await inView(); await shot("three-crowded");
    assert(await p.getByRole("button", { name: "Rose", exact: true }).isDisabled(), "a fourth note can be picked");
    await note(p, "Musk"); assert(!(await p.getByRole("button", { name: "Rose", exact: true }).isDisabled()), "notes stay locked after removing one");
  },
  "no overlaps": async (p, shot) => {
    // measured on the real page: bottles are round for spacing, so two overlap when their centers are closer than their radii allow
    const crowd = () => p.evaluate(() => { const s = [...document.querySelectorAll("[data-bottle],[data-sun]")].map((e) => { const r = e.getBoundingClientRect(); return { id: e.dataset.bottle ?? "sun", x: r.left + r.width / 2, y: r.top + r.height / 2, r: (e.offsetWidth || r.width) / 2 }; }); const bad = []; for (let i = 0; i < s.length; i++) for (let j = i + 1; j < s.length; j++) if (Math.hypot(s[i].x - s[j].x, s[i].y - s[j].y) < s[i].r + s[j].r - 1) bad.push(`${s[i].id}/${s[j].id}`); return { bad, n: s.length }; });
    let key = "";
    for (const [realm, ...sets] of [["women", ["Jasmine"], ["Vanilla", "Jasmine"], ["Vanilla", "Jasmine", "Musk"]], ["men", ["Cedar"], ["Leather", "Vanilla"], ["Lavender", "Vanilla", "Rose"], ["Oud", "Iris", "Neroli"]]]) {
      if (key) { await p.getByRole("button", { name: "Return to hangar" }).click(); await p.waitForSelector(`[data-pad=${realm}]`); await wait(600); await p.getByRole("button", { name: "Clear" }).click({ timeout: 300 }).catch(() => {}); }
      await skipTo(p, realm);
      for (const set of sets) {
        if (await p.getByRole("button", { name: "Clear" }).count()) await p.getByRole("button", { name: "Clear" }).click();
        for (const n of set) await note(p, n);
        await p.mouse.move(400, p.viewportSize().height - 6); await p.waitForTimeout(3600); key = set.join("+");
        for (const more of [false, true]) {
          if (more) { if (!(await p.locator("[data-more]").count())) break; await p.click("[data-more]"); await p.waitForTimeout(3000); }
          const c = await crowd(); assert(!c.bad.length, `${key}${more ? " (all)" : ""}: ${c.bad.slice(0, 4)}`);
        }
      }
    }
  },
  "cutoff and counter": async (p, shot) => {
    await skipTo(p, "women"); for (const n of ["Vanilla", "Jasmine"]) await note(p, n); await p.waitForTimeout(2500); await shot("bridge");
    const said = async () => (await p.locator("[data-results-button]").textContent()).match(/\d+/g).map(Number).reduce((a, b) => a + b), shown = () => p.locator("[data-bottle]").count(), more = p.locator("[data-more]");
    assert((await shown()) === 38 && (await said()) === 38, `${await shown()} shown, counter says ${await said()}`); const extra = +(await more.textContent()).match(/\d+/)[0];
    const at = async (l) => l.evaluate((e) => { const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top, b: r.bottom }; });
    const top = await p.locator("[data-bottle]").evaluateAll((e) => { const t = document.querySelector(".top-tag").parentElement.parentElement.querySelector("[data-bottle]"); return { id: t.dataset.bottle, highest: e.sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top)[0].dataset.bottle }; }), tag = await at(p.locator(".top-tag")), b = await at(bottle(p, top.id));
    assert(top.id === top.highest && Math.abs(tag.x - b.x) < 3 && tag.b <= b.y + 6 && b.y - tag.b < 14, `the badge is not attached to the highest bottle: ${JSON.stringify({ top, tag, b })}`);
    const suns = await p.$$eval("[data-sun]", (e) => e.map((x) => { const r = x.getBoundingClientRect(); return r.left + r.width / 2; })), ticks = await p.$$eval("[data-tick]", (e) => e.map((x) => { const r = x.getBoundingClientRect(); return r.left + r.width / 2; }));
    [0.25, 0.5, 0.75].forEach((t, i) => assert(Math.abs(ticks[i] - (suns[0] + (suns[1] - suns[0]) * t)) < 2, "a balance mark is off"));
    await more.click(); await wait(900); assert((await shown()) === 38 + extra && (await said()) === 38 + extra, "show more"); for (let i = 0, was = 38 + extra; i < 5 && !/fewer/.test(await more.textContent()); i++) { await more.click(); await wait(900); const now = await shown(); assert(now > was && (await said()) === now, `show more went from ${was} to ${now}`); was = now; } assert(/fewer/.test(await more.textContent()), "no way back"); await more.click(); await wait(900); assert((await shown()) === 38, "show fewer");
    await more.click(); await note(p, "Musk"); await wait(1200); assert((await shown()) === 38, "the cutoff did not come back with new notes");
  },
  "hover, card, pin, copy": async (p, shot, ctx) => {
    await ctx.grantPermissions(["clipboard-read", "clipboard-write"]);
    await skipTo(p, "men"); await note(p, "Vetiver"); await p.waitForTimeout(2500);
    const b = bottle(p, "tom-ford-oud-wood"), other = bottle(p, "le-labo-rose-31");
    const a0 = await center(b); await wait(700); const a1 = await center(b);
    assert(Math.hypot(a1.x - a0.x, a1.y - a0.y) > 0.5, "bottles are not orbiting");
    await p.mouse.move(a1.x, a1.y); await card(p).waitFor(); await wait(500);
    const h0 = await center(b), o0 = await center(other); await wait(900); const h1 = await center(b), o1 = await center(other);
    assert(Math.hypot(h1.x - h0.x, h1.y - h0.y) < 0.2, "hovered bottle still moves");
    assert(Math.hypot(o1.x - o0.x, o1.y - o0.y) < 6, "orbit did not pause");
    assert(h1.w > a0.w * 1.25, "hovered bottle did not enlarge");
    await shot("card");
    // walk slowly from the bottle into the card, then to its far corner
    const cb = await card(p).boundingBox(), to = { x: cb.x + cb.width * 0.7, y: cb.y + cb.height * 0.5 };
    for (let i = 1; i <= 30; i++) { await p.mouse.move(h1.x + ((to.x - h1.x) * i) / 30, h1.y + ((to.y - h1.y) * i) / 30); await wait(20); }
    await wait(350); assert(await card(p).getAttribute("data-card") === "tom-ford-oud-wood", "card closed or changed on the way in");
    await p.evaluate(() => { let on = 0; new MutationObserver(() => { const now = document.querySelector("[data-copy]")?.textContent === "Copied!"; if (now && !on) on = performance.now(); if (!now && on && !window.copiedMs) window.copiedMs = performance.now() - on; }).observe(document.body, { subtree: true, childList: true, characterData: true }); });
    await p.getByRole("button", { name: "Copy Name" }).click();
    await p.getByRole("button", { name: "Copied!" }).waitFor({ timeout: 800 });
    assert((await p.evaluate(() => navigator.clipboard.readText())) === "Tom Ford Oud Wood", "wrong text copied");
    await p.getByRole("button", { name: "Copy Name" }).waitFor({ timeout: 2500 });
    const flash = Math.round(await p.evaluate(() => window.copiedMs)); assert(flash > 1400 && flash < 1700, `"Copied!" lasted ${flash} ms`);
    await p.mouse.move(400, p.viewportSize().height - 40); await card(p).waitFor({ state: "detached", timeout: 1500 });
    // pin, wander off, release three ways
    const pinIt = async (l) => { const c = await center(l); await p.mouse.move(c.x, c.y); await p.mouse.down(); await p.mouse.up(); await wait(200); };
    const off = async () => { await p.mouse.move(400, p.viewportSize().height - 40); await wait(500); };
    await pinIt(b); await off(); assert(await card(p).count(), "pinned card closed on leave");
    await p.keyboard.press("Escape"); await wait(400); assert(!(await card(p).count()), "Esc did not release");
    await pinIt(b); await off(); await p.mouse.down(); await p.mouse.up(); await wait(400); assert(!(await card(p).count()), "outside click did not release");
    await pinIt(b); await off();
    // the open card may cover some bottles, so pick one that is actually clickable
    const free = await p.$$eval("[data-bottle]", (els) => { const ok = (e) => { const r = e.getBoundingClientRect(); return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)?.closest("[data-bottle]") === e; }; return { rose: ok(els.find((e) => e.dataset.bottle === "le-labo-rose-31")), id: els.find((e) => e.dataset.bottle !== "tom-ford-oud-wood" && ok(e)).dataset.bottle }; });
    if (!free.rose) console.log("note: the card covers le-labo-rose-31 at", p.viewportSize().width);
    await pinIt(bottle(p, free.id)); await wait(300);
    const ids = await card(p).evaluateAll((e) => e.map((x) => x.dataset.card)); assert(ids.length === 1 && ids[0] === free.id, `clicking another bottle left ${ids}`);
  },
  "cards stay on screen": async (p) => {
    await skipTo(p, "women"); await note(p, "Vanilla"); await p.waitForTimeout(2500);
    const v = p.viewportSize(), ids = await p.$$eval("[data-bottle]", (e) => e.map((x) => x.dataset.bottle));
    for (const id of ids.filter((_, i) => i % 3 === 0)) {
      const c = await center(bottle(p, id)); await p.mouse.move(c.x, c.y); await p.waitForSelector(`[data-card="${id}"]`, { timeout: 2000 }); await wait(60);
      const r = await p.locator(`[data-card="${id}"] > div`).boundingBox();
      assert(r.x >= 0 && r.y >= 0 && r.x + r.width <= v.width && r.y + r.height <= v.height, `${id} card leaves the screen`);
      await p.mouse.move(300, v.height - 6); await p.waitForSelector("[data-card]", { state: "detached", timeout: 2000 });
    }
  },
  "missing images fall back": async (p, shot) => {
    await p.route(/notes\/vetiver\.jpg|bottles\/(tom-ford-oud-wood|hermes-terre-dhermes)\.png/, (r) => r.abort());
    await skipTo(p, "men"); await note(p, "Vetiver"); await p.waitForTimeout(2000);
    assert((await p.locator("[data-bottle=tom-ford-oud-wood] [data-fallback]").count()) && (await p.locator("[data-bottle=hermes-terre-dhermes] [data-fallback]").count()), "no fallback bottle");
    assert((await p.locator("[data-sun] [data-fallback]").count()) === 1, "no fallback sun");
    assert((await p.$$eval("img", (e) => e.filter((x) => x.complete && !x.naturalWidth).length)) === 0, "a broken image is showing");
    await shot("fallback");
  },
  "layer switch": async (p) => {
    await skipTo(p, "women"); await note(p, "Rose"); await wait(500);
    const ids = () => p.$$eval("[data-bottle]", (e) => e.map((x) => x.dataset.bottle)), any = (await ids()).length;
    await p.getByRole("group", { name: "Where Rose must sit" }).getByRole("button", { name: "Top" }).click(); await wait(900);
    const top = await ids(), data = JSON.parse(fs.readFileSync("src/data/fragrances.json"));
    assert(top.length > 0 && top.length < any, `top layer shows ${top.length} of ${any}`);
    assert(top.every((id) => data.find((f) => f.id === id).notes.top.includes("Rose")), "a bottle without a Rose top note stayed");
  },
  "exclude a note": async (p, shot) => {
    await skipTo(p, "men"); await note(p, "Vetiver"); await p.waitForTimeout(1500);
    await p.locator('[data-note="Oud"]').click({ button: "right" }); await p.waitForSelector(".black-hole"); await wait(350); await shot("black-hole");
    await p.waitForSelector(".black-hole", { state: "detached" }); assert(!(await bottle(p, "tom-ford-oud-wood").count()), "Oud Wood is still there");
    await p.locator('[data-note="Tobacco"] button').first().dblclick(); await wait(300);
    const out = () => p.$$eval("[data-note]", (e) => e.filter((x) => x.querySelector('[aria-label$="excluded"]')).map((x) => x.dataset.note).join());
    assert((await out()) === "Oud,Tobacco", `excluded: ${await out()}`);
    assert((await p.$$eval("[data-pick][aria-pressed=true]", (e) => e.map((x) => x.textContent))).join() === "Vetiver", "double-click also picked a note");
    await p.getByRole("button", { name: "Oud, excluded" }).click(); await p.waitForTimeout(500); assert(await bottle(p, "tom-ford-oud-wood").count(), "allowing Oud again did not bring Oud Wood back");
    await p.reload(); await p.waitForSelector("[data-pad=men]"); await skipTo(p, "men"); assert((await out()) === "Tobacco", "excluded notes were not remembered");
  },
  "star dial": async (p, shot) => {
    await skipTo(p, "women"); await note(p, "Bergamot"); await p.waitForTimeout(1200);
    const perf = JSON.parse(fs.readFileSync("src/data/performance.json")), lit = () => p.$$eval("[data-bottle]:not([data-dim])", (e) => e.map((x) => x.dataset.bottle)), all = await lit();
    await p.getByRole("button", { name: "Winter", exact: true }).click(); await p.locator(".dial-time[aria-label=Night] .dial-sky").click(); await wait(700); await shot("dial");
    const fit = await lit(); assert(fit.length && fit.length < all.length && fit.every((id) => perf[id].seasons.winter >= 0.6 && perf[id].night >= 0.6), `${fit.length} of ${all.length} lit`);
    assert((await p.locator("[data-bottle]").count()) === all.length, "bottles disappeared instead of dimming");
    await p.getByRole("button", { name: "Winter", exact: true }).click(); await p.locator(".dial-time[aria-label=Night] .dial-sky").click(); await wait(900); assert((await lit()).length === all.length, "the dial did not unlock");
  },
  "moods": async (p, shot) => {
    await skipTo(p, "shared");
    for (const m of ["Date Night", "Office Safe", "Rainy Day", "Summer Fresh"]) {
      await p.getByRole("button", { name: m }).click(); await p.waitForTimeout(700);
      assert((await p.locator("[data-sun]").count()) >= 3 && (await p.locator(".top-tag").count()) === 1, `${m}: no top match`);
      assert(await p.getByRole("button", { name: m }).getAttribute("aria-pressed") === "true", `${m} is not lit`);
    }
    await p.waitForTimeout(1200); await shot("mood");
    await p.getByRole("button", { name: "Summer Fresh" }).click(); await wait(700); assert(!(await p.locator("[data-bottle]").count()), "clicking a lit mood did not clear it");
  },
  "surprise me": async (p, shot) => {
    await skipTo(p, "women"); const seen = [];
    for (let i = 0; i < 2; i++) {
      await p.getByRole("button", { name: "Surprise me" }).click(); await p.waitForSelector("[data-card]", { state: "detached", timeout: 1500 }).catch(() => {});
      await card(p).waitFor({ timeout: 6000 }); await wait(200);
      seen.push(await p.$$eval("[data-note] [aria-pressed=true]", (e) => e.map((x) => x.closest("[data-note]").dataset.note).filter((x, i, a) => a.indexOf(x) === i).join("+")));
      const id = await card(p).getAttribute("data-card"), b = await center(bottle(p, id)), v = p.viewportSize();
      assert(b.w > 130 && Math.abs(b.x / v.width - 0.46) < 0.12, `camera did not land on ${id} (${Math.round(b.x)}, ${Math.round(b.w)} wide)`);
    }
    await shot("surprise"); assert(seen[0] !== seen[1] && seen.every((s) => s.split("+").length === 3), `sets: ${seen}`);
    await p.getByRole("button", { name: "Full view" }).click(); await wait(1500);
    assert((await p.locator("[data-world]").evaluate((e) => new DOMMatrix(getComputedStyle(e).transform).a)) === 1, "Full view did not reset the zoom");
  },
  "compare": async (p, shot) => {
    await skipTo(p, "men"); await note(p, "Vetiver"); await p.waitForTimeout(2300);
    const a = await center(bottle(p, "tom-ford-oud-wood")); await p.mouse.move(a.x, a.y); await wait(450);
    const b = await center(bottle(p, "hermes-terre-dhermes")); await p.mouse.down(); await p.mouse.move((a.x + b.x) / 2, (a.y + b.y) / 2, { steps: 8 }); await p.mouse.move(b.x, b.y, { steps: 8 }); await wait(250);
    assert(/Let go to compare/.test(await p.locator("[role=status]").textContent()), "no hint while dragging"); await p.mouse.up(); await wait(500); await shot("lock");
    const view = p.locator("[data-compare]"); await view.waitFor({ timeout: 3000 }); await wait(700); await shot("compare");
    assert(await view.getAttribute("data-compare") === "tom-ford-oud-wood+hermes-terre-dhermes", "wrong pair");
    const box = await view.boundingBox(), v = p.viewportSize(); assert(box.y >= 0 && box.y + box.height <= v.height && await view.evaluate((e) => e.scrollHeight - e.clientHeight) < 2, "comparison does not fit");
    await p.keyboard.press("Escape"); await view.waitFor({ state: "detached" }); await wait(1300);
    // again from the card's button
    const c = await center(bottle(p, "tom-ford-oud-wood")); await p.mouse.move(c.x, c.y); await card(p).waitFor(); await p.getByRole("button", { name: "Compare", exact: true }).click(); await wait(300);
    const free = await p.$$eval("[data-bottle]", (els) => els.find((e) => { const r = e.getBoundingClientRect(); return e.dataset.bottle !== "tom-ford-oud-wood" && document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2)?.closest("[data-bottle]") === e; }).dataset.bottle);
    const d = await center(bottle(p, free)); await p.mouse.move(d.x, d.y); await p.mouse.down(); await p.mouse.up(); await view.waitFor({ timeout: 3000 }); assert(await view.getAttribute("data-compare") === `tom-ford-oud-wood+${free}`, "card button compared the wrong pair");
  },
  "shelf": async (p, shot) => {
    await skipTo(p, "men"); await note(p, "Vetiver"); await p.waitForTimeout(2000);
    const a = await center(bottle(p, "tom-ford-oud-wood")); await p.mouse.move(a.x, a.y); await p.mouse.down(); await p.mouse.up(); await card(p).waitFor(); await wait(250);
    await card(p).getByRole("button", { name: "Wishlist" }).click(); await card(p).getByRole("button", { name: "Owned" }).click(); await card(p).getByRole("button", { name: "Favorite" }).click(); await wait(200);
    assert(await card(p).count(), "saving a bottle closed its card"); assert(await card(p).getByRole("button", { name: "Wishlist" }).getAttribute("aria-pressed") === "false", "owned and wished for at once"); await shot("owned");
    await p.reload(); await p.waitForSelector("[data-door]"); await p.click("[data-door]"); await p.waitForSelector("[data-shelf]"); await wait(900); await shot("shelf");
    for (const k of ["owned", "favorite"]) assert(await p.locator(`[data-row-shelf=${k}] [data-shelf-bottle=tom-ford-oud-wood]`).count(), `not on the ${k} shelf after a reload`);
    await p.locator("[data-row-shelf=owned] [data-shelf-bottle]").click(); await p.getByRole("dialog").getByRole("button", { name: "Owned" }).click(); await wait(200); assert(!(await p.locator("[data-row-shelf=owned] [data-shelf-bottle]").count()), "could not take it off the shelf");
    await p.getByRole("button", { name: "Return to hangar" }).click(); await p.waitForSelector("[data-pad=men]");
  },
  "note mix": async (p, shot) => {
    await skipTo(p, "women"); for (const n of ["Vanilla", "Jasmine", "Musk"]) await note(p, n); await p.getByRole("button", { name: "Mix", exact: true }).click(); await wait(300);
    const sliders = p.locator(".mix-slider input"), values = () => sliders.evaluateAll((e) => e.map((x) => +x.value));
    await sliders.nth(0).fill("60"); await sliders.nth(2).fill("10"); await wait(200); const v = await values();
    assert(v[2] === 10 && v.reduce((a, b) => a + b) === 100, `shares ${v}`); await p.waitForTimeout(2200); await shot("mix"); assert(await p.locator(".blend").count(), "no blend marker");
    await p.getByRole("button", { name: "Mix", exact: true }).click(); await wait(200); assert(!(await sliders.count()) && !(await p.locator(".blend").count()), "mix did not switch off");
  },
  "layering lines": async (p, shot) => {
    await skipTo(p, "men"); for (const n of ["Vanilla", "Rose", "Lavender"]) await note(p, n); await p.getByRole("button", { name: "Layering" }).click(); await p.waitForTimeout(2200);
    const rows = p.locator("[data-pair]"), n = await rows.count(); assert(n > 1 && n <= 5, `${n} pairs`); await shot("layering");
    await rows.first().hover(); await wait(500); assert((await p.locator("[data-bottle]:not([data-dim])").count()) === 2, "pointing at a pair did not single it out");
    const key = await rows.first().getAttribute("data-pair"); await rows.first().click(); await p.locator("[data-compare]").waitFor({ timeout: 3000 }); assert(await p.locator("[data-compare]").getAttribute("data-compare") === key, "opened another pair");
  },
  "results, filter, sort": async (p, shot) => {
    await skipTo(p, "women"); await note(p, "Vanilla"); await note(p, "Rose"); await p.waitForTimeout(1200); await p.click("[data-results-button]"); await wait(900);
    const prices = () => p.$$eval("[data-row]", (e) => e.map((x) => +x.innerText.match(/\$(\d+)/)[1])), all = (await prices()).length; assert(all === await p.locator("[data-bottle]").count(), "list and map differ");
    await p.getByLabel("Sort by").selectOption("price"); const s = await prices(); assert(s.every((x, i) => !i || x >= s[i - 1]), "not sorted by price");
    await p.getByLabel("Price").selectOption("low"); await wait(900); const f = await prices(); assert(f.length && f.length <= all && f.every((x) => x <= 100) && s.some((x) => x > 100), "price filter"); await shot("results");
    await p.getByRole("button", { name: "On my shelf" }).click(); await wait(300); assert(await p.getByText("Nothing passes these filters.").count(), "no message for an empty list"); await p.getByRole("button", { name: "Reset filters" }).first().click(); await wait(900); assert((await prices()).length === all, "reset");
    const id = await p.locator("[data-row]").nth(3).getAttribute("data-row"); await p.locator("[data-row]").nth(3).click(); await p.locator(`[data-card="${id}"]`).waitFor({ timeout: 4000 }); await wait(400); assert(await card(p).getAttribute("data-card") === id, "opened another card");
  },
  "budget mode": async (p, shot) => {
    const cost = Object.fromEntries(JSON.parse(fs.readFileSync("src/data/fragrances.json")).map((f) => [f.id, f.price])), button = p.locator("[data-budget-button]"), range = (id) => p.locator(`[data-budget-range=${id}]`);
    const shown = () => p.$$eval("[data-bottle]", (e) => e.map((x) => x.dataset.bottle)).then((ids) => ids.map((id) => cost[id])), RANGES = { low: [0, 100], mid: [101, 299], high: [300, Infinity] };
    const each = async (where) => { for (const [id, [a, b]] of Object.entries(RANGES)) { await button.click(); await range(id).click(); await wait(1300); const v = await shown(); assert(v.length && v.every((x) => x >= a && x <= b), `${where} ${id}: ${v}`); } };
    await skipTo(p, "women"); await note(p, "Vanilla"); await wait(1200); const all = (await shown()).length; await button.click(); await wait(300); await shot("budget-open"); await p.keyboard.press("Escape"); assert(!(await range("low").count()), "Escape did not close the ranges");
    await each("map"); await shot("budget"); assert(/300/.test(await button.getAttribute("aria-label")), "the button does not say which range is on");
    await button.focus(); await p.keyboard.press("Enter"); for (let i = 0; i < 3; i++) await p.keyboard.press("Tab"); assert(await range("high").evaluate((e) => e === document.activeElement && e.getAttribute("aria-pressed") === "true"), "the keyboard does not reach the ranges"); await p.keyboard.press("Enter"); await wait(1300);
    assert((await shown()).length === all && !(await range("high").count()), "choosing the range again did not bring every price back");
    await p.locator("[data-similar]").click(); await p.waitForSelector("main[data-realm=similar]"); await p.waitForSelector("[data-flight]", { state: "detached" }); await p.getByRole("option").first().click(); await wait(2200); await each("perfume map"); await shot("budget-similar");
  },
  "zoom, pan, hover": async (p, shot) => {
    await skipTo(p, "men"); for (const n of ["Vanilla", "Rose", "Lavender"]) await note(p, n); await p.waitForTimeout(2300);
    const k = () => p.locator("[data-world]").evaluate((e) => { const m = new DOMMatrix(getComputedStyle(e).transform); return [m.a, m.e, m.f]; }), id = await p.locator("[data-bottle]").nth(2).getAttribute("data-bottle"), b = await center(bottle(p, id));
    await p.mouse.move(b.x, b.y); for (let i = 0; i < 4; i++) { await p.mouse.wheel(0, -120); await wait(60); } await wait(900); const z = await k(); assert(z[0] > 1.5, `zoom ${z[0]}`);
    const n = await center(bottle(p, id)); assert(Math.hypot(n.x - b.x, n.y - b.y) < 40, "zoom did not stay on the pointer");
    await p.mouse.move(n.x + 4, n.y); await p.mouse.move(n.x, n.y); await card(p).waitFor(); await wait(400); await shot("zoomed"); const c = await card(p).boundingBox(), v = p.viewportSize(); assert(c.x >= 0 && c.x + c.width <= v.width && c.y >= 0 && c.y + c.height <= v.height, "card off screen when zoomed");
    const e = await p.evaluate(() => { for (let y = 150; y < innerHeight - 40; y += 20) for (let x = 230; x < innerWidth - 60; x += 20) { const t = document.elementFromPoint(x, y); if (!t.closest("[data-ui],[data-bottle],[data-card]")) return { x, y }; } });
    await p.mouse.move(e.x, e.y); await wait(300); await p.mouse.down(); await p.mouse.move(e.x + 90, e.y + 40, { steps: 6 }); await p.mouse.up(); await wait(700); const m = await k(); assert(Math.abs(m[1] - z[1] - 90) < 12 && Math.abs(m[2] - z[2] - 40) < 12, `pan moved ${m[1] - z[1]}, ${m[2] - z[2]}`);
  },
  "shared realm flight": async (p, shot) => {
    await p.waitForTimeout(1500); await p.click("[data-pad=shared]"); await wait(330); await shot("shared-launch"); await p.waitForSelector("[data-flight]", { state: "detached", timeout: 6000 }); assert(await p.locator("main[data-realm=shared]").count(), "did not arrive");
    const u = new Set(JSON.parse(fs.readFileSync("src/data/fragrances.json")).filter((f) => f.gender === "unisex").map((f) => f.id)); await note(p, "Musk"); await wait(600); assert((await p.$$eval("[data-bottle]", (e) => e.map((x) => x.dataset.bottle))).every((id) => u.has(id)), "a non-unisex bottle is in the Shared realm");
  },
  "works without 3D": async (p, shot) => {
    await p.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a); }; }); await p.reload(); await p.waitForSelector("[data-pad=men]");
    await p.click("[data-pad=men]"); await p.waitForSelector("[data-flight]", { state: "detached" }); await note(p, "Cedar"); await p.waitForTimeout(1500); await shot("flat");
    assert(await p.locator("[data-space=flat]").count(), "claims to be 3D"); assert(await p.locator("[data-bottle]").count(), "no bottles");
  },
  "reduced motion": async (p) => {
    await p.emulateMedia({ reducedMotion: "reduce" }); await p.reload(); await p.waitForSelector("[data-pad=women]");
    // timed inside the page, so the test tool's own delays do not count
    const ms = await p.evaluate(() => new Promise((done) => { let on = 0; document.querySelector("[data-pad=women]").click(); const f = () => { const v = !!document.querySelector("[data-flight]"); if (v && !on) on = performance.now(); if (on && !v) done(performance.now() - on); else requestAnimationFrame(f); }; f(); }));
    await p.waitForSelector("main[data-realm=women]"); assert(ms < 1200, `reduced motion still plays a long flight (${Math.round(ms)} ms)`);
  },
};

async function run(name, sizeName) {
  const ctx = await browser.newContext({ viewport: SIZES[sizeName] }), p = await ctx.newPage(), errors = []; p.setDefaultTimeout(9000);
  p.on("console", (m) => m.type() === "error" && !((name.includes("missing") && /ERR_FAILED/.test(m.text())) || (name.includes("without 3D") && /WebGL/i.test(m.text()))) && errors.push(m.text())); p.on("pageerror", (e) => errors.push(e.message));
  const t = Date.now();
  try {
    await p.goto(url); await p.waitForSelector("[data-pad=men]");
    await scenarios[name](p, (s) => p.screenshot({ path: `.cache/shots/${sizeName}-${s}.png` }), ctx);
    assert(!errors.length, `console: ${errors[0]}`);
    results.push(`pass  ${sizeName.padEnd(7)} ${name}  (${((Date.now() - t) / 1000).toFixed(1)}s)`);
  } catch (e) { results.push(`FAIL  ${sizeName.padEnd(7)} ${name}: ${e.message.split("\n")[0]}`); process.exitCode = 1; }
  await ctx.close();
}

async function fps() {
  const ctx = await browser.newContext({ viewport: SIZES.wide }), p = await ctx.newPage(); await p.goto(url); await p.waitForTimeout(2500);
  const measure = (ms) => p.evaluate((ms) => new Promise((done) => { const t = []; let last; const s = performance.now(); const f = (n) => { if (last) t.push(n - last); last = n; n - s < ms ? requestAnimationFrame(f) : done(t); }; requestAnimationFrame(f); }), ms);
  const say = (label, t) => { const a = t.slice().sort((x, y) => x - y); console.log(`${label.padEnd(24)} ${(1000 / (t.reduce((x, y) => x + y, 0) / t.length)).toFixed(0)} fps average, slowest 5% of frames ${a[Math.floor(a.length * 0.95)].toFixed(1)} ms`); };
  say("hangar", await measure(1500));
  for (const r of ["men", "women"]) { await p.click(`[data-pad=${r}]`); say(`flight to ${r}`, await measure(2400)); await p.waitForSelector("[data-flight]", { state: "detached" }); if (r === "men") { await p.getByRole("button", { name: "Return to hangar" }).click(); await p.waitForTimeout(800); } }
  await note(p, "Jasmine"); await p.waitForTimeout(1500); say(`one note, ${await p.locator("[data-bottle]").count()} bottles`, await measure(3000));
  await note(p, "Vanilla"); await p.waitForTimeout(1500); say("two notes", await measure(2500));
  await note(p, "Musk"); await p.waitForTimeout(1500); say("three notes", await measure(2500));
  await p.getByRole("button", { name: "Mix", exact: true }).click(); await p.getByRole("button", { name: "Layering" }).click(); await p.getByRole("button", { name: "Winter", exact: true }).click(); await p.waitForTimeout(1200); say(`everything on, ${await p.locator("[data-bottle]").count()} bottles`, await measure(3000));
  await p.mouse.move(700, 500); const spin = (async () => { for (let i = 0; i < 24; i++) { await p.mouse.wheel(0, i % 12 < 6 ? -90 : 90); await wait(90); } })(); say("while zooming", await measure(2300)); await spin;
}

if (fpsOnly) await fps();
else {
  const only = process.argv.slice(2).filter((a) => !a.startsWith("--"));
  const jobs = Object.keys(scenarios).filter((n) => !only.length || only.some((o) => n.includes(o))).flatMap((n) => Object.keys(SIZES).map((s) => [n, s]));
  await Promise.all([0, 1, 2, 3].map(async () => { for (let j; (j = jobs.shift()); ) await run(...j); }));
  console.log(results.sort().join("\n"));
}
await browser.close(); await server.close(); process.exit();
