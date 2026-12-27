// One plain page per fragrance (/fragrances/<id>) and per note (/notes/<slug>), written from the data. No scripts, so they open fast and work everywhere.
import fs from "node:fs";
import { AUTHOR } from "../src/lib/author.js";
import { lastingWord, projectionWord, SEASONS } from "../src/lib/fit.js";
import { noteScores } from "../src/lib/matching.js";
import { noteWeights, plain, sharesText, similarTo } from "../src/lib/similar.js";

export const SITE = "https://outofyourfragrance.vercel.app";
const read = (p) => JSON.parse(fs.readFileSync(new URL(`../src/data/${p}.json`, import.meta.url)));
const all = read("fragrances"), core = read("notes"), perf = read("performance"), weights = noteWeights(all);
const LAYERS = ["top", "heart", "base"], WHO = { male: "men's", female: "women's", unisex: "unisex" }, REALM = { male: "men", female: "women", unisex: "shared" }, PLAIN = "#c9d3ff";
const TINT = { spring: "#9be8a4", summer: "#ffd55e", autumn: "#ff9a58", winter: "#a5d4ff" };

export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
export const builtBy = `Built by ${AUTHOR.url ? `<a href="${esc(AUTHOR.url)}" rel="me">${esc(AUTHOR.name)}</a>` : esc(AUTHOR.name)}.`;
export const noteSlug = (n) => core[n]?.slug ?? n.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const listed = (f) => [...new Set(LAYERS.flatMap((l) => f.notes[l]))], sentence = (w) => (w.length < 2 ? w.join("") : `${w.slice(0, -1).join(", ")} and ${w.at(-1)}`), cap = (s) => s[0].toUpperCase() + s.slice(1), many = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
const known = [...all].sort((a, b) => perf[b.id].votes - perf[a.id].votes); // best known first
export const allNotes = [...new Set(all.flatMap(listed))].sort((a, b) => a.localeCompare(b));
const having = new Map(allNotes.map((n) => [n, known.filter((f) => listed(f).includes(n))]));
/** The notes the star map can light, the most telling of this fragrance first. */
const mapNotes = (f) => { const s = noteScores(f); return Object.keys(s).filter((n) => core[n]).sort((a, b) => s[b] - s[a]); };
const tint = (f) => core[mapNotes(f)[0]]?.color ?? PLAIN;

/** The longest version that still fits in a search result. */
const fitting = (versions, max = 158) => versions.find((v) => v.length <= max) ?? versions.at(-1);

const CSS = `
* { box-sizing: border-box; }
body { margin: 0; color: #d3d8ee; font: 16px/1.55 "Hanken Grotesk", system-ui, sans-serif; background: #0b0c1e; }
body::before { content: ""; position: fixed; inset: 0; z-index: -1; background: radial-gradient(60% 50% at 78% 8%, color-mix(in srgb, var(--tint) 16%, transparent), transparent), radial-gradient(1.2px 1.2px at 40px 60px, #fff9, transparent), radial-gradient(1px 1px at 170px 210px, #fff7, transparent), radial-gradient(1.4px 1.4px at 260px 110px, #cfd6ff99, transparent), radial-gradient(1px 1px at 90px 280px, #fff6, transparent), #0b0c1e; background-size: auto, 310px 330px, 290px 310px, 370px 350px, 230px 330px, auto; }
main { max-width: 1040px; margin: 0 auto; padding: 24px 20px 64px; } a { color: #f3c48b; } a:focus-visible { outline: 3px solid #fff; outline-offset: 3px; border-radius: 6px; }
nav ol { display: flex; flex-wrap: wrap; gap: 0 10px; margin: 0; padding: 0; list-style: none; font-size: 15px; } nav li + li::before { content: "/"; margin-right: 10px; color: #7f88ac; } nav li { padding: 8px 0; } nav a { display: inline-block; margin: -8px 0; padding: 8px 0; }
h1 { margin: 0 0 12px; font-size: clamp(30px, 5.5vw, 46px); line-height: 1.12; color: #fff; text-wrap: balance; } h1 span { display: block; margin-top: 4px; font-size: .52em; font-weight: 500; color: #b8c0de; } h2 { margin: 52px 0 14px; font-size: 24px; line-height: 1.25; color: #fff; } h3 { margin: 0; font-size: 17px; line-height: 1.25; }
.hero { display: grid; gap: 20px 56px; align-items: center; margin-top: 20px; } .lead { max-width: 60ch; margin: 0 0 22px; font-size: 17px; } .soft { max-width: 66ch; margin: 0 0 16px; color: #a9b1d2; font-size: 15px; }
.stand { position: relative; display: grid; justify-items: center; height: 300px; padding-bottom: 26px; } .stand img { position: relative; height: 270px; max-width: 240px; object-fit: contain; }
.stand::before { content: ""; position: absolute; bottom: 0; width: min(270px, 80%); height: 64px; border-radius: 50%; border: 2px solid color-mix(in srgb, var(--tint) 80%, #fff); background: radial-gradient(closest-side, color-mix(in srgb, var(--tint) 46%, transparent), transparent); box-shadow: 0 0 34px 2px color-mix(in srgb, var(--tint) 55%, transparent), inset 0 0 22px color-mix(in srgb, var(--tint) 40%, transparent); }
.sun { position: relative; justify-self: center; width: min(230px, 56vw); aspect-ratio: 1; border-radius: 50%; overflow: hidden; background: radial-gradient(circle at 36% 30%, #fff, var(--tint) 38%, color-mix(in srgb, var(--tint) 34%, #0b0c1e)); box-shadow: 0 0 0 2px color-mix(in srgb, var(--tint) 70%, #fff), 0 0 70px 4px color-mix(in srgb, var(--tint) 60%, transparent); } .sun img { width: 100%; height: 100%; object-fit: cover; display: block; } .sun::after { content: ""; position: absolute; inset: 0; border-radius: 50%; background: radial-gradient(circle at 32% 26%, #ffffff8c, transparent 24%), radial-gradient(circle at 50% 45%, transparent 48%, color-mix(in srgb, var(--tint) 45%, #0b0c1ee6) 100%); }
.go { display: flex; flex-wrap: wrap; gap: 10px; margin: 0; } .go a { display: inline-flex; align-items: center; min-height: 46px; padding: 8px 20px; border-radius: 999px; border: 1px solid #ffffff38; color: #fff; font-weight: 600; text-decoration: none; } .go a:hover { background: #ffffff14; } .go a.main { background: #f3c48b; border-color: #f3c48b; color: #14102a; } .go a.main:hover { background: #ffd9a8; }
.pyramid { display: grid; gap: 14px; margin: 0; } .pyramid > div { display: grid; grid-template-columns: 64px 1fr; gap: 12px; } .pyramid dt { padding-top: 9px; color: #a9b1d2; } .pyramid dd { margin: 0; }
.chips { display: flex; flex-wrap: wrap; gap: 8px; margin: 0; padding: 0; list-style: none; } .chips a { display: inline-flex; align-items: center; gap: 8px; min-height: 42px; padding: 4px 15px 4px 6px; border-radius: 999px; background: #ffffff12; color: #eef1ff; text-decoration: none; } .chips a:hover { background: #ffffff24; } .chips img { width: 32px; height: 32px; border-radius: 50%; object-fit: cover; } .chips a.bare { padding-left: 15px; } .chips small { color: #a9b1d2; font-size: 14px; }
.facts { display: grid; gap: 10px 40px; margin: 0; } .facts > div { display: grid; grid-template-columns: 118px 1fr; gap: 12px; align-items: baseline; } .facts dt { color: #a9b1d2; } .facts dd { margin: 0; color: #fff; } .bar { display: block; height: 5px; margin-top: 6px; max-width: 240px; border-radius: 9px; background: #ffffff1f; overflow: hidden; } .bar i { display: block; height: 100%; border-radius: 9px; background: var(--tint); } .dot { display: inline-block; width: 9px; height: 9px; margin-right: 6px; border-radius: 50%; } .season { margin-right: 14px; white-space: nowrap; }
.list { display: grid; gap: 12px 28px; margin: 0; padding: 0; list-style: none; grid-template-columns: repeat(auto-fill, minmax(min(300px, 100%), 1fr)); } .list a { display: flex; gap: 16px; align-items: center; height: 100%; padding: 8px; border-radius: 14px; color: inherit; text-decoration: none; } .list a:hover { background: #ffffff0f; } .list img { flex: none; width: 58px; height: 76px; object-fit: contain; } .list h3 { color: #fff; text-decoration: underline; text-decoration-color: #ffffff45; text-underline-offset: 3px; } .list p { margin: 3px 0 0; font-size: 15px; color: #a9b1d2; }
footer { margin-top: 60px; color: #a9b1d2; font-size: 14px; max-width: 66ch; }
@media (min-width: 760px) { .hero { grid-template-columns: 1fr 320px; } .hero > :first-child { order: 2; } .stand { height: 380px; } .stand img { height: 348px; max-width: 300px; } .facts { grid-template-columns: 1fr 1fr; } }
@media (max-width: 400px) { .facts > div { grid-template-columns: 96px 1fr; } }`;

const page = ({ path, title, about, tint: t, crumb, parent, body }) => `<!doctype html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} | outofyourfragrance</title>
<meta name="description" content="${esc(about)}">
<link rel="canonical" href="${SITE}${path}"><link rel="icon" href="/favicon.svg" type="image/svg+xml"><meta name="theme-color" content="#0b0c1e">
<meta property="og:type" content="website"><meta property="og:site_name" content="outofyourfragrance"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(about)}"><meta property="og:url" content="${SITE}${path}"><meta property="og:image" content="${SITE}/share.jpg"><meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [["outofyourfragrance", "/"], ["All fragrances", "/fragrances"], [crumb, path]].map(([name, p], i) => ({ "@type": "ListItem", position: i + 1, name, item: SITE + p })) }).replace(/</g, "\\u003c")}</script>
<style>${CSS}</style></head><body style="--tint:${t}"><main>
<nav aria-label="Breadcrumb"><ol><li><a href="/">outofyourfragrance</a></li><li><a href="/fragrances${parent}">All fragrances</a></li><li aria-current="page">${esc(crumb)}</li></ol></nav>
${body}
<footer>${builtBy} This is an independent project. It sells nothing and is not connected to any brand or shop shown here. Brand names and product photos belong to their owners. Notes and votes come from the Fragrantica community, by way of a public dataset. Questions, or a photo you own that should come down? Email <a href="mailto:jacobcantu06@gmail.com">jacobcantu06@gmail.com</a>.</footer>
</main></body></html>
`;

const noteChip = (n, count) => `<li><a href="/notes/${noteSlug(n)}"${core[n] ? "" : ' class="bare"'}>${core[n] ? `<img src="${core[n].image}" alt="" width="32" height="32" loading="lazy" decoding="async">` : ""}<span>${esc(n)}${count ? ` <small>${count}</small>` : ""}</span></a></li>`;
const row = (f, line) => `<li><a href="/fragrances/${f.id}"><img src="${f.imageUrl}" alt="" width="58" height="76" loading="lazy" decoding="async"><div><h3>${esc(f.name)}</h3><p>${esc(line)}</p></div></a></li>`;
const by = (f) => `${f.brand}, ${WHO[f.gender]}`;

export function fragrancePage(f) {
  const p = perf[f.id], who = `${f.name} by ${f.brand}`, like = similarTo(f.id, all, weights).slice(0, 6), lit = mapNotes(f).slice(0, 3), says = (l) => sentence(f.notes[l].map(plain));
  const times = ["day", "night"].filter((t) => p[t] >= 0.6), good = SEASONS.filter((s) => p.seasons[s] >= 0.6), bar = (v, max) => `<span class="bar" aria-hidden="true"><i style="width:${Math.round(((v - 1) / (max - 1)) * 100)}%"></i></span>`;
  const brief = (k, tail) => `${who}: ${LAYERS.map((l) => `${sentence(f.notes[l].slice(0, k).map(plain))} ${l === "heart" ? "in the heart" : l === "top" ? "on top" : "in the base"}`).join(", ")}.${tail}`, MORE = " See how long it lasts, its best seasons and similar scents.";
  return page({
    path: `/fragrances/${f.id}`, title: `${who}: notes and similar scents`, crumb: f.name, parent: `#${f.id}`, tint: tint(f),
    about: fitting([brief(3, MORE), brief(2, MORE), brief(1, MORE), brief(2, " See similar scents."), brief(1, " See similar scents."), brief(1, "")]),
    body: `<div class="hero"><div class="stand"><img src="${f.imageUrl}" alt="A bottle of ${esc(who)}" decoding="async" fetchpriority="high"></div>
<div><h1>${esc(f.name)} <span>by ${esc(f.brand)}</span></h1>
<p class="lead">A ${WHO[f.gender]} fragrance that opens with ${esc(says("top"))}, moves on to ${esc(says("heart"))}, and settles on ${esc(says("base"))}.</p>
<p class="go"><a class="main" href="/?like=${f.id}">See similar scents in orbit</a><a href="/?realm=${REALM[f.gender]}&amp;notes=${lit.map(noteSlug).join(",")}&amp;open=${f.id}">Find it on the star map</a></p></div></div>
<h2>Notes in ${esc(f.name)}</h2>
<dl class="pyramid">${LAYERS.map((l) => `<div><dt>${cap(l)}</dt><dd><ul class="chips">${f.notes[l].map((n) => noteChip(n)).join("")}</ul></dd></div>`).join("")}</dl>
<h2>How it wears</h2>
<p class="soft">From ${p.votes.toLocaleString("en-US")} community votes. The price is an estimate.</p>
<dl class="facts"><div><dt>Rating</dt><dd>${p.rating.toFixed(1)} of 5</dd></div><div><dt>Price</dt><dd>About $${f.price}</dd></div><div><dt>Lasts</dt><dd>${lastingWord(p.longevity)}${bar(p.longevity, 5)}</dd></div><div><dt>Projects</dt><dd>${projectionWord(p.sillage)}${bar(p.sillage, 4)}</dd></div><div><dt>Best in</dt><dd>${good.map((s) => `<span class="season"><span class="dot" style="background:${TINT[s]}"></span>${cap(s)}</span>`).join(" ")}</dd></div><div><dt>Best time</dt><dd>${cap(times.join(" and "))}</dd></div><div><dt>Smells mainly</dt><dd>${esc(cap(p.accords.join(", ")))}</dd></div></dl>
<h2>Fragrances most like ${esc(f.name)}</h2>
<p class="soft">Judged by the notes they share. Rare notes count for more.</p>
<ul class="list">${like.map((m) => row(m.fragrance, `${m.fragrance.brand}. ${sharesText(m.shared)}`)).join("")}</ul>`,
  });
}

export function notePage(n) {
  const found = having.get(n), name = plain(n), c = found.length, one = c === 1, at = LAYERS.map((l) => [l, found.filter((f) => f.notes[l].includes(n))]).filter(([, x]) => x.length), first = found[0];
  const beside = new Map(); for (const f of found) for (const x of listed(f)) if (x !== n) beside.set(x, (beside.get(x) ?? 0) + 1);
  const pairs = [...beside].sort((a, b) => b[1] - a[1] || having.get(b[0]).length - having.get(a[0]).length || a[0].localeCompare(b[0])).slice(0, 12);
  const where = sentence(at.map(([l, x]) => (one ? `the ${l}` : `${x.length} in the ${l}`))), names = (k) => sentence(found.slice(0, k).map((f) => `${f.name} by ${f.brand}`));
  const realms = [["men", "Men's", (f) => f.gender !== "female"], ["women", "Women's", (f) => f.gender !== "male"], ["shared", "Shared", (f) => f.gender === "unisex"]].map(([id, label, ok]) => [id, label, found.filter(ok).length]).filter((r) => r[2]).sort((a, b) => b[2] - a[2]);
  const list = c <= 3 ? names(3) : `${names(2)} and ${c - 2} more`;
  return page({
    path: `/notes/${noteSlug(n)}`, title: `Perfumes and colognes with ${name}`, crumb: n, parent: `#note-${noteSlug(n)}`, tint: core[n]?.color ?? tint(first),
    about: fitting([`${cap(name)} is in ${c} of ${all.length} popular fragrances here: ${list}. See where it sits in each one and which notes go with it.`, `${cap(name)} is in ${c} of ${all.length} popular fragrances here, such as ${names(1)}. See where it sits in each and which notes go with it.`, `${cap(name)} is in ${c} of ${all.length} popular fragrances here, such as ${names(1)}. See which notes go with it.`]),
    body: `<div class="hero"><div class="sun">${core[n] ? `<img src="${core[n].image}" alt="${esc(n)}" width="480" height="480" decoding="async">` : ""}</div>
<div><h1>Fragrances with ${esc(name)}</h1>
<p class="lead">${one ? `Of the ${all.length} fragrances here, only ${esc(names(1))} lists ${esc(name)}, in ${where}.` : `${c} of the ${all.length} fragrances here list ${esc(name)}: ${where}.`}</p>
<p class="go">${core[n] ? realms.map(([id, label, k], i) => `<a${i ? "" : ' class="main"'} href="/?realm=${id}&amp;notes=${noteSlug(n)}">${i ? `${label} Realm, ${k}` : `See ${esc(name)} in the ${label} Realm, ${k}`}</a>`).join("") : `<a class="main" href="/?like=${first.id}">See scents like ${esc(first.name)} in orbit</a>`}</p></div></div>
${at.map(([l, x]) => `<h2>${esc(n)} in the ${l}</h2>
<p class="soft">${many(x.length, "fragrance")}${x.length > 1 ? ", best known first" : ""}. ${{ top: "Top notes are what you smell first.", heart: "Heart notes appear once the top has faded.", base: "Base notes stay the longest." }[l]}</p>
<ul class="list">${x.map((f) => row(f, by(f))).join("")}</ul>`).join("\n")}
<h2>${one ? "Notes listed with it" : "Notes it appears with most"}</h2>
<ul class="chips">${pairs.map(([x, k]) => noteChip(x, one ? 0 : `in ${k}`)).join("")}</ul>`,
  });
}

/** Every new page: address -> html. */
export const pages = () => new Map([...all.map((f) => [`/fragrances/${f.id}`, fragrancePage(f)]), ...allNotes.map((n) => [`/notes/${noteSlug(n)}`, notePage(n)])]);
