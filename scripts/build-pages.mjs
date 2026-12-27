// Writes the plain list page, a page per fragrance and per note, and the sitemap from the fragrance data. Runs before every build.
import fs from "node:fs";
import { builtBy, noteSlug, pages } from "./pages.mjs";
const SITE = "https://outofyourfragrance.vercel.app";
const all = JSON.parse(fs.readFileSync("src/data/fragrances.json")), notes = Object.keys(JSON.parse(fs.readFileSync("src/data/notes.json")));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]), WHO = { male: "Men's", female: "Women's", unisex: "Unisex" };
const list = [...all].sort((a, b) => a.brand.localeCompare(b.brand) || a.name.localeCompare(b.name));
const has = (f, n) => Object.values(f.notes).flat().includes(n), slug = (n) => n.toLowerCase().replace(/ /g, "-");
const card = (f) => `<li id="${f.id}"><img src="${f.imageUrl}" alt="${esc(`${f.name} by ${f.brand}`)}" width="72" height="92" loading="lazy" decoding="async"><div><h3><a class="quiet" href="/fragrances/${f.id}">${esc(f.name)}</a></h3><p class="by">${esc(f.brand)}, ${WHO[f.gender].toLowerCase()}</p><dl>${["top", "heart", "base"].filter((k) => f.notes[k]?.length).map((k) => `<dt>${k[0].toUpperCase() + k.slice(1)}</dt><dd>${f.notes[k].map((n) => `<a class="quiet" href="/notes/${noteSlug(n)}">${esc(n)}</a>`).join(", ")}</dd>`).join("")}</dl></div></li>`;
const html = `<!doctype html>
<html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${all.length} perfumes and colognes and their notes | outofyourfragrance</title>
<meta name="description" content="Top, heart and base notes for ${all.length} popular perfumes and colognes, plus which ones contain vanilla, oud, bergamot, rose, amber and 13 other notes.">
<link rel="canonical" href="${SITE}/fragrances"><link rel="icon" href="/favicon.svg" type="image/svg+xml"><meta name="theme-color" content="#0b0c1e">
<meta property="og:title" content="${all.length} perfumes and colognes and their notes"><meta property="og:image" content="${SITE}/share.jpg"><meta property="og:url" content="${SITE}/fragrances"><meta name="twitter:card" content="summary_large_image">
<style>
body { margin: 0; background: #0b0c1e; color: #d3d8ee; font: 16px/1.55 "Hanken Grotesk", system-ui, sans-serif; }
main { max-width: 1080px; margin: 0 auto; padding: 32px 20px 64px; }
a { color: #f3c48b; } h1 { margin: 24px 0 8px; font-size: clamp(28px, 5vw, 40px); line-height: 1.15; color: #fff; } h2 { margin: 48px 0 12px; font-size: 24px; color: #fff; }
.lead { max-width: 62ch; margin: 0 0 24px; } .go { display: inline-block; padding: 12px 20px; border-radius: 999px; background: #f3c48b; color: #14102a; font-weight: 600; text-decoration: none; }
.notes { display: grid; gap: 12px 32px; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); margin: 0; } .notes dt { font-weight: 600; color: #fff; } .notes dd { margin: 0; color: #a9b1d2; }
ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 28px 32px; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); } li { display: flex; gap: 16px; } li img { object-fit: contain; flex: none; }
h3 { margin: 0; font-size: 18px; line-height: 1.25; color: #fff; } .by { margin: 2px 0 8px; color: #a9b1d2; } li dl { display: grid; grid-template-columns: 48px 1fr; gap: 2px 8px; margin: 0; font-size: 14px; } li dt { color: #a9b1d2; } li dd { margin: 0; }
.quiet { color: inherit; text-decoration-color: #ffffff40; text-underline-offset: 3px; } .quiet:hover { text-decoration-color: currentColor; }
footer { margin-top: 56px; color: #a9b1d2; font-size: 14px; max-width: 66ch; }
</style></head><body><main>
<a href="/">outofyourfragrance</a>
<h1>${all.length} fragrances and their notes</h1>
<p class="lead">Every perfume and cologne on the star map, with its top, heart and base notes. To see which ones fit two or three notes at once, use the map.</p>
<a class="go" href="/">Open the star map</a>
<h2>Which fragrances contain each note</h2>
<dl class="notes">${notes.map((n) => { const x = list.filter((f) => has(f, n)); return `<div><dt id="note-${slug(n)}"><a class="quiet" href="/notes/${noteSlug(n)}">${n}</a>, in ${x.length}</dt><dd>${x.slice(0, 8).map((f) => `<a href="#${f.id}">${esc(f.name)}</a>`).join(", ")}${x.length > 8 ? ` and ${x.length - 8} more` : ""}</dd></div>`; }).join("")}</dl>
<h2>All ${all.length}, by brand</h2>
<ul>${list.map(card).join("\n")}</ul>
<footer>${builtBy} This is an independent project. It sells nothing and is not connected to any brand or shop shown here. Brand names and product photos belong to their owners. Note lists come from the Fragrantica community, by way of a public dataset. Questions, or a photo you own that should come down? Email <a href="mailto:jacobcantu06@gmail.com">jacobcantu06@gmail.com</a>.</footer>
</main></body></html>
`;
fs.writeFileSync("public/fragrances.html", html);
// these two folders hold nothing but generated pages, so they are written fresh each time
const extra = pages();
for (const dir of ["public/fragrances", "public/notes"]) { fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir); }
for (const [path, page] of extra) fs.writeFileSync(`public${path}.html`, page);
const urls = ["/", "/fragrances", ...extra.keys()];
fs.writeFileSync("public/sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `<url><loc>${SITE}${u}</loc></url>`).join("\n")}\n</urlset>\n`);
console.log(`list page with ${list.length} fragrances, ${extra.size} more pages, sitemap with ${urls.length}`);
