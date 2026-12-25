// Downloads up to 4 candidate photos per fragrance into .cache/raw and draws labelled contact sheets for review.
import fs from "node:fs";
import sharp from "sharp";
import { candidates } from "./match-bottles.mjs";
const raw = ".cache/raw", sheets = ".cache/sheets";
fs.mkdirSync(raw, { recursive: true }); fs.mkdirSync(sheets, { recursive: true });
const c = candidates();
const variant = (t, id) => (/\b(cologne|absolu|elixir|parfum)\b/i.test(t.replace(/eau de parfum|parfums de marly|le parfum/gi, "")) && !/cologne|elixir/.test(id) ? 1 : 0);
const jobs = [];
const index = {};
for (const id in c) {
  const list = c[id].map((x) => ({ ...x, v: variant(x.title, id) })).sort((a, b) => a.v - b.v || b.score - a.score).slice(0, 4);
  index[id] = list;
  list.forEach((x, i) => jobs.push({ id, i, x }));
}
fs.writeFileSync(".cache/candidates.json", JSON.stringify(index, null, 1));
let failed = 0;
const worker = async () => {
  for (let j; (j = jobs.shift()); ) {
    const file = `${raw}/${j.id}--${j.i}.png`;
    if (fs.existsSync(file)) continue;
    try {
      const u = new URL(j.x.src); u.searchParams.set("width", "1000");
      const r = await fetch(u, { headers: { "user-agent": "asset-fetcher/1.0", accept: "image/png,image/jpeg,image/webp" }, signal: AbortSignal.timeout(25000) });
      if (!r.ok) throw new Error(r.status);
      await sharp(Buffer.from(await r.arrayBuffer())).png({ compressionLevel: 3 }).toFile(file);
    } catch (e) { failed++; console.log("failed", j.id, j.i, e.message); }
  }
};
await Promise.all(Array.from({ length: 6 }, worker));
// contact sheets: 9 fragrances per sheet (3 columns), 4 candidates each
const ids = Object.keys(index).filter((id) => index[id].length);
const T = 170, W = T * 4 + 20, H = T + 26;
for (let s = 0; s * 15 < ids.length; s++) {
  const part = ids.slice(s * 15, s * 15 + 15), comp = [];
  for (const [n, id] of part.entries()) {
    const x = (n % 3) * W, y = Math.floor(n / 3) * H;
    comp.push({ input: Buffer.from(`<svg width="${W}" height="24"><text x="4" y="17" font-size="15" font-family="Arial" font-weight="bold" fill="#b00">${id}</text></svg>`), left: x, top: y });
    for (let i = 0; i < 4; i++) {
      const f = `${raw}/${id}--${i}.png`;
      if (fs.existsSync(f)) comp.push({ input: await sharp(f).flatten({ background: "#fff" }).resize(T - 4, T - 4, { fit: "contain", background: "#fff" }).toBuffer(), left: x + i * T, top: y + 24 });
    }
  }
  await sharp({ create: { width: W * 3, height: H * 5, channels: 3, background: "#ddd" } }).composite(comp).jpeg({ quality: 88 }).toFile(`${sheets}/cand-${s}.jpg`);
}
console.log("downloaded", fs.readdirSync(raw).length, "failed", failed);
