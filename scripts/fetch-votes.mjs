// Community votes and note lists for our 100 fragrances, from the "Decant" dataset (collected from Fragrantica pages).
//   node scripts/fetch-votes.mjs            writes src/data/performance.json and updates the notes in fragrances.json
// The 30 MB database is kept in .cache/votes; only our 100 rows go into the app.
import fs from "node:fs"; import { gunzipSync } from "node:zlib"; import { DatabaseSync } from "node:sqlite"; import { voteIds } from "./vote-ids.mjs";
const URL_DB = "https://codeberg.org/decant/pages/raw/branch/pages/perfumes.db.gz", FILE = ".cache/votes/perfumes.db";
if (!fs.existsSync(FILE)) {
  const r = await fetch(URL_DB, { headers: { "user-agent": "asset-fetcher/1.0" } }); if (!r.ok) throw new Error(`download failed: ${r.status}`);
  fs.mkdirSync(".cache/votes", { recursive: true }); fs.writeFileSync(FILE, gunzipSync(Buffer.from(await r.arrayBuffer())));
}
const RENAME = {
  "Agarwood (Oud)": "Oud", "Lavender Extract": "Lavender", "Orris Root": "Iris", "Red Cedar": "Cedar", "Tobacco Blossom": "Tobacco", "Ambrette (Musk Mallow)": "Ambrette",
  "Black Currant": "Blackcurrant", "Mandarin Orange": "Mandarin", "Lily-of-the-Valley": "Lily of the Valley", Citruses: "Citrus", "Brazilian Rosewood": "Rosewood", "Juniper Berries": "Juniper",
  Hiacynth: "Hyacinth", "Coton candy": "Cotton Candy", "Candy apple": "Candy Apple", "Brown sugar": "Brown Sugar", Cloves: "Clove", "Metallic notes": "Metallic Notes", "Oriental notes": "Oriental Notes",
  "Elemi resin": "Elemi", "Cypriol Oil or Nagarmotha": "Nagarmotha", "Mastic or Lentisque": "Mastic", "Buchu or Agathosma": "Buchu", "Ambermax™": "Ambermax", "Pepperwood™": "Pepperwood", "Pine Tree Needles": "Pine Needle", "African Marigold": "Marigold",
  "Mineral notes": "Mineral Notes", "Animal notes": "Animal Notes", "Silk Tree blossom": "Silk Tree Blossom", "Night blooming Cereus": "Night-Blooming Cereus", "Ambrofix™": "Ambrofix", "Lime (Linden) Blossom": "Linden Blossom", "Carambola (Star Fruit)": "Star Fruit", "Black locust": "Black Locust", "Palisander Rosewood": "Rosewood",
};
// Notes the pages leave out, though the name or listed ingredients say otherwise (Helvetolide and Ambrettolide are musks).
const ADD = { "kayali-vanilla-28": { base: "Vanilla" }, "le-labo-another-13": { base: "Musk" } };
const db = new DatabaseSync(FILE, { readOnly: true }), core = Object.keys(JSON.parse(fs.readFileSync("src/data/notes.json")));
const frags = JSON.parse(fs.readFileSync("src/data/fragrances.json")), perf = {}, changes = [];
const round = (x, d = 2) => +x.toFixed(d), LAYERS = ["top", "heart", "base"];
for (const f of frags) {
  const id = voteIds[f.id], p = db.prepare("select * from perfumes where id = ?").get(id);
  const rows = db.prepare("select n.name, x.tier, x.weight from perfume_notes x join notes n on n.id = x.note_id where x.perfume_id = ? order by x.tier, x.ord").all(id).map((r) => ({ ...r, name: RENAME[r.name] ?? r.name }));
  const strength = {}; for (const r of rows) if (core.includes(r.name)) strength[r.name] = Math.max(strength[r.name] ?? 0, r.weight);
  const accords = db.prepare("select a.name from perfume_accords x join accords a on a.id = x.accord_id where x.perfume_id = ? order by x.strength desc, a.name limit 5").all(id).map((r) => r.name);
  const s = [p.spring, p.summer, p.autumn, p.winter], sm = Math.max(...s), dm = Math.max(p.day, p.night);
  perf[f.id] = { source: id, rating: round(p.rating_avg), votes: p.vote_count, longevity: round(p.longevity_avg), sillage: round(p.sillage_avg), value: round(p.price_value_avg),
    seasons: { spring: round(s[0] / sm), summer: round(s[1] / sm), autumn: round(s[2] / sm), winter: round(s[3] / sm) }, day: round(p.day / dm), night: round(p.night / dm), strength, accords };
  // a few pages list notes without layers: keep our layer for those, and put anything new in the heart
  const mine = (n) => LAYERS.find((l) => f.notes[l].includes(n)) ?? "heart";
  const next = { top: [], heart: [], base: [] };
  for (const r of rows) { const l = r.tier === 3 ? mine(r.name) : LAYERS[r.tier]; if (!next[l].includes(r.name)) next[l].push(r.name); }
  for (const [l, n] of Object.entries(ADD[f.id] ?? {})) next[l].push(n);
  for (const l of LAYERS) if (!next[l].length) next[l] = f.notes[l].filter((n) => !LAYERS.some((k) => next[k].includes(n)));
  const flat = (n) => core.filter((c) => LAYERS.some((l) => n[l].includes(c))), a = flat(f.notes), b = flat(next);
  const plus = b.filter((n) => !a.includes(n)), minus = a.filter((n) => !b.includes(n)); if (plus.length || minus.length) changes.push(`${f.id}: ${plus.map((n) => "+" + n).concat(minus.map((n) => "-" + n)).join(" ")}`);
  f.notes = next;
}
fs.writeFileSync("src/data/fragrances.json", "[\n" + frags.map((f) => "  " + JSON.stringify(f)).join(",\n") + "\n]\n");
fs.writeFileSync("src/data/performance.json", "{\n" + Object.entries(perf).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(",\n") + "\n}\n");
console.log(`${Object.keys(perf).length} fragrances have community data. Sun notes changed on ${changes.length}:\n${changes.join("\n")}`);
