// Checks the data bank: count, ids, required fields, community votes, and note coverage in all three realms.
import fs from "node:fs";
import { buyLink } from "../src/lib/buy.js";
const read = (p) => JSON.parse(fs.readFileSync(new URL(p, import.meta.url)));
const frags = read("../src/data/fragrances.json");
const notes = read("../src/data/notes.json");
const perf = read("../src/data/performance.json");
const core = Object.keys(notes);
const errors = [];
const ids = new Set();
for (const f of frags) {
  if (ids.has(f.id)) errors.push(`duplicate id ${f.id}`);
  ids.add(f.id);
  if (!/^[a-z0-9-]+$/.test(f.id)) errors.push(`${f.id}: bad id`);
  if (!f.name || !f.brand || !(f.price > 0)) errors.push(`${f.id}: missing name, brand or price`);
  if (!["male", "female", "unisex"].includes(f.gender)) errors.push(`${f.id}: bad gender`);
  if (f.imageUrl !== `/images/bottles/${f.id}.png`) errors.push(`${f.id}: bad imageUrl`);
  for (const l of ["top", "heart", "base"]) if (!f.notes?.[l]?.length) errors.push(`${f.id}: empty ${l}`);
  if (f.buyUrl !== undefined && !buyLink(f)) errors.push(`${f.id}: buyUrl must be a full https address`);
  const all = new Set(Object.values(f.notes).flat());
  const p = perf[f.id], within = (v, lo, hi) => typeof v === "number" && v >= lo && v <= hi;
  if (!p) errors.push(`${f.id}: no votes`);
  else {
    if (!within(p.rating, 1, 5) || !within(p.longevity, 1, 5) || !within(p.sillage, 1, 4) || !within(p.value, 1, 5)) errors.push(`${f.id}: a vote score is out of range`);
    if (!(p.accords?.length > 0)) errors.push(`${f.id}: no accords`);
    if (!(p.votes > 0) || !p.source) errors.push(`${f.id}: no vote count or source`);
    if (["spring", "summer", "autumn", "winter"].some((s) => !within(p.seasons?.[s], 0, 1)) || !within(p.day, 0, 1) || !within(p.night, 0, 1)) errors.push(`${f.id}: bad season or time votes`);
    if (Math.max(...Object.values(p.seasons)) !== 1 || Math.max(p.day, p.night) !== 1) errors.push(`${f.id}: votes are not scaled to its best`);
    for (const n of Object.keys(p.strength ?? {})) if (!all.has(n) || !core.includes(n)) errors.push(`${f.id}: strength for ${n}, which it does not list`);
  }
  if (core.filter((n) => all.has(n)).length < 2) errors.push(`${f.id}: fewer than two core notes`);
}
for (const id of Object.keys(perf)) if (!ids.has(id)) errors.push(`votes for unknown ${id}`);
if (new Set(Object.values(perf).map((p) => p.source)).size !== Object.keys(perf).length) errors.push("two bottles share one vote source");
if (frags.length !== 100) errors.push(`expected 100 fragrances, found ${frags.length}`);
const count = (g) => frags.filter((f) => f.gender === g).length;
console.log(`male ${count("male")}, female ${count("female")}, unisex ${count("unisex")}`);
for (const n of core) {
  const has = (g) => frags.filter((f) => [g, "unisex"].includes(f.gender) && Object.values(f.notes).flat().includes(n)).length;
  const [m, w, s] = [has("male"), has("female"), has("unisex")];
  console.log(`${n.padEnd(12)} men ${String(m).padStart(2)}  women ${String(w).padStart(2)}  shared ${String(s).padStart(2)}`);
  if (!m || !w || !s) errors.push(`${n} missing from a realm`);
}
if (errors.length) { console.error(errors.join("\n")); process.exit(1); }
console.log("data ok");
