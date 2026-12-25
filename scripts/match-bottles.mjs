// Finds candidate product photos for each fragrance in the saved feeds, strictest title matches first.
import fs from "node:fs";
const root = new URL("../", import.meta.url);
const frags = JSON.parse(fs.readFileSync(new URL("src/data/fragrances.json", root)));
const norm = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/n[°º]\s*5/g, "no 5").replace(/[’'`´]/g, "").replace(/a\*men/g, "amen").replace(/&/g, " and ").replace(/[^a-z0-9]+/g, " ").trim();
const brandAlias = {
  "Dior": ["christian dior", "dior"], "Giorgio Armani": ["giorgio armani", "armani", "emporio armani"], "Yves Saint Laurent": ["yves saint laurent", "ysl", "saint laurent"],
  "Rabanne": ["paco rabanne", "rabanne"], "Viktor & Rolf": ["viktor and rolf", "viktor rolf", "victor and rolf"], "Mugler": ["thierry mugler", "mugler"],
  "Dolce & Gabbana": ["dolce and gabbana", "dolce gabbana", "d and g", "d g"], "Maison Francis Kurkdjian": ["maison francis kurkdjian", "mfk", "francis kurkdjian"],
  "Maison Margiela": ["maison martin margiela", "maison margiela", "margiela", "mmm"], "Jo Malone London": ["jo malone london", "jo malone"], "Parfums de Marly": ["parfums de marly", "parfum de marly"],
  "Kilian": ["by kilian", "kilian paris", "kilian"], "Initio": ["initio parfums prives", "initio"], "Hermès": ["hermes"], "Bvlgari": ["bvlgari", "bulgari"], "Kayali": ["kayali", "huda beauty"], "Jean Paul Gaultier": ["jean paul gaultier", "jpg"], "Calvin Klein": ["calvin klein"], "Versace": ["gianni versace", "versace"],
};
const alt = {
  "mugler-amen": ["amen", "a men", "angel men"], "chanel-no-5": ["no 5", "chanel no 5", "n 5"], "burberry-london-men": ["london", "london for men"], "calvin-klein-ck-one": ["ck one", "one"],
  "margiela-jazz-club": ["jazz club", "replica jazz club"], "margiela-lazy-sunday-morning": ["lazy sunday morning", "replica lazy sunday morning"], "chloe-eau-de-parfum": ["chloe", "signature", "chloe signature", ""],
  "dolce-gabbana-the-one-men": ["the one"], "ysl-y-edp": ["y"], "armani-code": ["code"], "ralph-lauren-polo": ["polo", "polo green", "polo classic"], "kayali-vanilla-28": ["vanilla 28", "vanilla"],
  "guerlain-lhomme-ideal-edp": ["lhomme ideal", "l homme ideal"], "givenchy-gentleman-edp": ["gentleman"], "rabanne-1-million": ["1 million", "one million"], "issey-miyake-leau-dissey-homme": ["leau dissey", "l eau dissey", "l eau d issey"],
  "dior-homme-intense": ["homme intense", "intense"], "narciso-rodriguez-for-her": ["for her", "her", "narciso rodriguez for her", ""], "burberry-her": ["her"], "ariana-grande-cloud": ["cloud"], "gucci-flora-gorgeous-gardenia": ["flora gorgeous gardenia", "gorgeous gardenia"],
  "bvlgari-man-in-black": ["man in black"], "ysl-la-nuit-de-lhomme": ["la nuit de lhomme", "la nuit de l homme"], "jpg-le-male": ["le male"], "jpg-le-male-le-parfum": ["le male le"], "tom-ford-black-orchid": ["black orchid"], "givenchy-linterdit": ["linterdit", "l interdit"], "prada-lhomme": ["lhomme", "l homme"],
};
const wants = { "ysl-y-edp": /edp|eau de parfum/, "guerlain-lhomme-ideal-edp": /edp|eau de parfum/, "givenchy-gentleman-edp": /edp|eau de parfum/, "jpg-le-male-le-parfum": /le parfum/, "burberry-london-men": /\bmen|homme/, "dolce-gabbana-the-one-men": /\bmen\b|homme|for him/ };
const avoid = { "jpg-le-male": /le parfum/, "ralph-lauren-polo": /women/, "burberry-her": /set/, "dolce-gabbana-the-one-women": /\bmen\b|homme/, "dolce-gabbana-light-blue": /\bmen\b|homme/, "armani-code": /women|femme/, "mugler-alien": /\bmen\b|\bman\b/, "mugler-angel": /\bmen\b/, "burberry-london-men": /women/ };
const filler = /\b(eau de parfum|eau de toilette|eau de|parfums?|toilette|edp|edt|spray|natural|vaporisateur|perfume|cologne|fragrance|for|men|women|man|woman|mens|womens|him|unisex|ladies|homme|femme|pour|tester|new|packaging|in|box|with|cap|by|original|refillable|refill|\d+ ?ml|\d+ \d+ ?(oz|fl oz)|\d+ ?oz|oz|ml|fl|m|w|u|size|the)\b/g;
const strip = (s) => s.replace(filler, " ").replace(/\s+/g, " ").trim();
const bad = /\b(clone|inspired|type|dupe|gift set|set|deodorant|lotion|shower|gel|balm|candle|body|hair|soap|cream|after shave|aftershave|mist|mini|impression|alternative|our version|coffret)\b/;
export const feedItems = () => ["perfumeonline.ca", "fragrancelord.com", "www.scentsplit.com"].flatMap((s) => JSON.parse(fs.readFileSync(new URL(`.cache/feeds/${s}.json`, root))).map((p) => ({ ...p, shop: s })));
export function candidates(items = feedItems()) {
  const prepared = items.map((p) => ({ p, v: norm(p.vendor), t: norm(p.title) }));
  const out = {};
  for (const f of frags) {
    const brands = (brandAlias[f.brand] || [norm(f.brand)]);
    const names = (alt[f.id] || [norm(f.name)]).map(strip);
    const list = [];
    for (const { p, v, t } of prepared) {
      const brandOk = brands.some((b) => v === b || t.startsWith(b + " ") || v.includes(b));
      if (!brandOk || bad.test(t)) continue;
      if (wants[f.id] && !wants[f.id].test(t)) continue;
      if (avoid[f.id]?.test(t)) continue;
      let r = ` ${t} `;
      for (let i = 0; i < 2; i++) for (const b of [...brands, v].sort((a, b) => b.length - a.length)) if (r.startsWith(` ${b} `) && strip(r) !== b) r = " " + r.slice(b.length + 2).trimStart();
      if (!names.includes(strip(r))) continue;
      for (const im of p.images.slice(0, 4)) {
        if (/coming_soon|decant/i.test(im.src)) continue;
        const m = Math.min(im.w, im.h);
        list.push({ shop: p.shop, handle: p.handle, title: p.title, src: im.src, w: im.w, h: im.h, score: Math.min(m, 1000) + (p.shop === "www.scentsplit.com" ? -300 : 0) + (/tester/.test(t) ? 40 : 0) });
      }
    }
    list.sort((a, b) => b.score - a.score);
    out[f.id] = list.filter((x, i) => list.findIndex((y) => y.src === x.src) === i);
  }
  return out;
}
if (process.argv[1]?.endsWith("match-bottles.mjs")) {
  const c = candidates();
  for (const id in c) console.log(id.padEnd(38), String(c[id].length).padStart(3), " ", c[id][0] ? `${c[id][0].w}x${c[id][0].h} ${c[id][0].title}` : "NONE");
  console.log("with candidates:", Object.values(c).filter((x) => x.length).length, "/ 100");
}
