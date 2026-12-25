// Downloads one photo per note into public/images/notes/<slug>.jpg from a fixed list (note-sources.json),
// checks it really is an image, crops it square, and falls back to the second choice when the first fails.
// Existing valid files are kept; pass --force to download again.
import fs from "node:fs";
import sharp from "sharp";
const root = new URL("../", import.meta.url);
const read = (p) => JSON.parse(fs.readFileSync(new URL(p, root)));
const notes = Object.values(read("src/data/notes.json"));
const sources = read("scripts/note-sources.json");
const dir = new URL("public/images/notes/", root);
fs.mkdirSync(dir, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const force = process.argv.includes("--force");
const valid = async (input) => { const m = await sharp(input).metadata(); return ["jpeg", "png", "webp"].includes(m.format) && Math.min(m.width, m.height) >= 300; };
async function download(url) {
  for (let t = 0; ; t++) {
    try {
      const r = await fetch(url, { headers: { "user-agent": "asset-fetcher/1.0" }, signal: AbortSignal.timeout(20000) });
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      const buf = Buffer.from(await r.arrayBuffer());
      if (!(r.headers.get("content-type") || "").startsWith("image/") || !(await valid(buf))) throw new Error("not a usable image");
      return buf;
    } catch (e) { if (t >= 2) throw e; await wait(1500 * (t + 1)); }
  }
}
const queue = [...notes], failed = [];
async function worker() {
  for (let n; (n = queue.shift()); ) {
    const file = new URL(`${n.slug}.jpg`, dir);
    if (!force && fs.existsSync(file) && (await valid(fs.readFileSync(file)).catch(() => false))) { console.log(`ok (kept)  ${n.slug}`); continue; }
    let done = false;
    for (const s of sources[n.slug] || []) {
      const url = s.url || `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(s.title)}?width=960`;
      try {
        const buf = await download(url);
        fs.writeFileSync(file, await sharp(buf).rotate().resize(480, 480, { fit: "cover", position: "centre" }).jpeg({ quality: 84 }).toBuffer());
        console.log(`ok         ${n.slug}  <- ${s.title}`); done = true; break;
      } catch (e) { console.log(`retry      ${n.slug}: ${s.title}: ${e.message}`); }
    }
    if (!done) failed.push(n.slug);
  }
}
await Promise.all([worker(), worker(), worker()]);
console.log(`${notes.length - failed.length} of ${notes.length} note photos ready`);
if (failed.length) console.log(`The app shows a gradient badge for: ${failed.join(", ")}`);
