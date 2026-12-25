// Second, looser search for the fragrances that had no usable photo in the first pass.
import fs from "node:fs"; import sharp from "sharp"; import { feedItems } from "./match-bottles.mjs";
const q = {
 "chanel-bleu-de-chanel": /bleu de chanel/i, "chanel-coco-mademoiselle": /coco mademoiselle/i, "chanel-no-5": /chanel.*(n°|no\.?) ?5/i, "chanel-chance-eau-tendre": /eau tendre/i,
 "xerjoff-naxos": /naxos/i, "jo-malone-velvet-rose-oud": /velvet rose/i, "mugler-amen": /a\*men|a-men|amen\b.*(mugler|men)|mugler.*a ?men\b/i, "issey-miyake-leau-dissey-homme": /issey.*(homme|men)/i,
 "armani-code": /armani code(?!.*(wom|femme|absolu|profumo|colonia|elixir))/i, "hermes-terre-dhermes": /terre d.?hermes(?!.*(givree|intense|vetiver))/i, "jpg-le-male": /le male(?!.*(parfum|elixir|blue|deo|ultra|lover|beau))/i,
 "valentino-uomo-born-in-roma-intense": /uomo born in roma intense|born in roma.*intense.*(uomo|men)/i, "davidoff-cool-water": /cool water(?!.*(wom|her|deo))/i, "dior-hypnotic-poison": /hypnotic poison/i,
 "gucci-guilty-pour-femme": /gucci guilty pour femme$/i,
 "ariana-grande-cloud": /(ariana.*cloud|cloud.*ariana)/i, "nishane-hacivat": /hacivat/i, "kayali-vanilla-28": /vanilla.{0,4}28/i, "givenchy-linterdit": /l.?interdit/i, "burberry-her": /burberry her\b/i, "ysl-black-opium": /black opium(?!.*(neon|glitter|over|extreme|illicit|parfum$))/i,
 "marc-jacobs-daisy": /marc jacobs daisy(?!.*(eau|love|dream|ever|wild))/i, "ysl-la-nuit-de-lhomme": /la nuit de l.?homme(?!.*(bleu|intense))/i,
};
const items = feedItems(), idx = {}, jobs = [];
fs.mkdirSync(".cache/raw2", { recursive: true });
for (const id in q) {
  const seen = new Set(); idx[id] = [];
  for (const p of items) if (q[id].test(p.vendor + " " + p.title)) for (const im of p.images.slice(0, 2)) if (!/coming_soon|Picture_Coming/i.test(im.src) && !seen.has(im.src)) { seen.add(im.src); idx[id].push({ shop: p.shop, handle: p.handle, title: p.title, src: im.src, w: im.w, h: im.h }); }
  idx[id].sort((a, b) => (/deo|lotion|gel|body|set\b/i.test(a.title) - /deo|lotion|gel|body|set\b/i.test(b.title)) || a.title.length - b.title.length);
  idx[id] = idx[id].slice(0, 10);
  idx[id].forEach((x, i) => jobs.push([id, i, x]));
}
fs.writeFileSync(".cache/candidates2.json", JSON.stringify(idx, null, 1));
await Promise.all(Array.from({ length: 6 }, async () => { for (let j; (j = jobs.shift()); ) { const [id, i, x] = j, f = `.cache/raw2/${id}--${i}.png`; if (fs.existsSync(f)) continue; try { const u = new URL(x.src); u.searchParams.set("width", "1000"); const r = await fetch(u, { headers: { "user-agent": "asset-fetcher/1.0" }, signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error(r.status); await sharp(Buffer.from(await r.arrayBuffer())).png({ compressionLevel: 3 }).toFile(f); } catch (e) { console.log("failed", id, i, e.message); } } }));
const ids = Object.keys(q), T = 150;
for (let s = 0; s * 7 < ids.length; s++) { const comp = [];
  for (const [n, id] of ids.slice(s * 7, s * 7 + 7).entries()) { comp.push({ input: Buffer.from(`<svg width="900" height="22"><text x="4" y="16" font-size="15" font-family="Arial" font-weight="bold" fill="#b00">${id} (${idx[id].length})</text></svg>`), left: 0, top: n * (T + 24) });
    for (let i = 0; i < 10; i++) { const f = `.cache/raw2/${id}--${i}.png`; if (fs.existsSync(f)) comp.push({ input: await sharp(f).flatten({ background: "#fff" }).resize(T - 4, T - 4, { fit: "contain", background: "#fff" }).toBuffer(), left: i * T, top: n * (T + 24) + 22 }); } }
  await sharp({ create: { width: T * 10, height: (T + 24) * 7, channels: 3, background: "#ddd" } }).composite(comp).jpeg({ quality: 88 }).toFile(`.cache/sheets/extra-${s}.jpg`); }
