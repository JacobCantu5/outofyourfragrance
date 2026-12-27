// Turns the picked shop photos into transparent, trimmed PNGs of equal height.
// Background = near-white pixels connected to the photo edge, with a soft alpha ramp at the bottle outline.
import fs from "node:fs";
import sharp from "sharp";
import { picks } from "./bottle-picks.mjs";
const OUT = "public/images/bottles", H = 640;
const c1 = JSON.parse(fs.readFileSync(".cache/candidates.json")), c2 = JSON.parse(fs.readFileSync(".cache/candidates2.json")), c3 = JSON.parse(fs.readFileSync(".cache/candidates3.json"));
const only = process.argv.slice(2);
const inside = (poly, x, y) => { let r = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) r = !r; } return r; };
async function cut(id) {
  const p = picks[id];
  const { data, info } = await sharp(`.cache/${p.s}/${p.id || id}--${p.i}.png`).flatten({ background: "#fff" }).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width: W, height: Hh } = info, M = Math.max(W, Hh), ox = (M - W) / 2, oy = (M - Hh) / 2;
  const n = W * Hh, bgv = new Uint8Array(n), out = new Uint8Array(n); // out: 1 = excluded by crop
  const [x0, x1] = p.x || [0, 1], [y0, y1] = p.y || [0, 1];
  for (let y = 0, k = 0; y < Hh; y++) for (let x = 0; x < W; x++, k++) {
    const fx = (x + ox) / M, fy = (y + oy) / M;
    if (fx < x0 || fx > x1 || fy < y0 || fy > y1 || (p.poly && !inside(p.poly, fx, fy))) out[k] = 1;
    const m = Math.min(data[k * 3], data[k * 3 + 1], data[k * 3 + 2]);
    bgv[k] = m;
  }
  const HARD = p.t ?? 243;
  const bg = new Uint8Array(n), stack = [];
  const push = (k) => { if (!bg[k] && (out[k] || bgv[k] >= HARD)) { bg[k] = 1; stack.push(k); } };
  for (let k = 0; k < n; k++) if (out[k]) { bg[k] = 1; stack.push(k); }
  for (let x = 0; x < W; x++) { push(x); push(n - 1 - x); }
  for (let y = 0; y < Hh; y++) { push(y * W); push(y * W + W - 1); }
  while (stack.length) { const k = stack.pop(), x = k % W; if (x) push(k - 1); if (x < W - 1) push(k + 1); if (k >= W) push(k - W); if (k < n - W) push(k + W); }
  // keep the largest remaining shape plus sizeable neighbours (charms, caps)
  const lab = new Int32Array(n), sizes = [0];
  for (let s = 0; s < n; s++) if (!bg[s] && !lab[s]) { const L = sizes.length; let c = 0; stack.push(s); lab[s] = L; while (stack.length) { const k = stack.pop(), x = k % W; c++; for (const q of [x ? k - 1 : -1, x < W - 1 ? k + 1 : -1, k - W, k + W]) if (q >= 0 && q < n && !bg[q] && !lab[q]) { lab[q] = L; stack.push(q); } } sizes.push(c); }
  const big = Math.max(...sizes);
  // smooth the mask, pull it in by about a pixel, then un-mix leftover white from the outline
  const mask = Buffer.alloc(n);
  for (let k = 0; k < n; k++) mask[k] = !bg[k] && sizes[lab[k]] > big * 0.02 ? 255 : 0;
  const soft = await sharp(mask, { raw: { width: W, height: Hh, channels: 1 } }).median(5).blur(1.6).extractChannel(0).raw().toBuffer();
  const deep = await sharp(mask, { raw: { width: W, height: Hh, channels: 1 } }).blur(3).extractChannel(0).raw().toBuffer();
  const rgba = Buffer.alloc(n * 4);
  let minX = W, minY = Hh, maxX = 0, maxY = 0;
  for (let k = 0; k < n; k++) {
    const x = k % W, y = (k / W) | 0;
    let al = Math.max(0, Math.min(1, (soft[k] / 255 - 0.55) / 0.4));
    let r = data[k * 3], g = data[k * 3 + 1], b = data[k * 3 + 2];
    if (al > 0 && deep[k] < 235 && !p.pale) {
      const a = Math.max(0.3, Math.min(1, (255 - bgv[k]) / 80));
      [r, g, b] = [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round((v - 255 * (1 - a)) / a))));
      al *= a;
    }
    al = Math.round(al * 255);
    if (al > 40) { if (x < minX) minX = x; if (x > maxX) maxX = x; if (y < minY) minY = y; if (y > maxY) maxY = y; }
    rgba[k * 4] = r; rgba[k * 4 + 1] = g; rgba[k * 4 + 2] = b; rgba[k * 4 + 3] = al;
  }
  // A mirror image under the bottle is pale: drop rows from the bottom until the glass starts. If the glass is pale too, cut where the shape is narrowest.
  if (p.trim) {
    const tall = maxY - minY, wide = (y, test) => { let c = 0; for (let x = minX; x <= maxX; x++) if (rgba[(y * W + x) * 4 + 3] > 40 && test(y * W + x)) c++; return c; }, any = () => true;
    let y = maxY; const least = maxY - tall * 0.13;
    while (y > least) { const solid = wide(y, any); if (solid > (maxX - minX) * 0.3 && wide(y, (k) => bgv[k] > 165) < solid * 0.35) break; y--; }
    if (y <= least) { let best = Infinity; y = maxY; for (let q = maxY - Math.round(tall * 0.015); q > maxY - tall * 0.09; q--) { const c = wide(q, any); if (c < best) { best = c; y = q; } } if (best > wide(Math.round(maxY - tall * 0.12), any) * 0.85) y = maxY; }
    maxY = y;
  }
  const w = maxX - minX + 1, h = maxY - minY + 1;
  await sharp(rgba, { raw: { width: W, height: Hh, channels: 4 } }).extract({ left: minX, top: minY, width: w, height: h })
    .resize({ height: H, width: H, fit: "inside" }).png({ compressionLevel: 9, palette: true, quality: 92 }).toFile(`${OUT}/${id}.png`);
  const c = ({ raw: c1, raw2: c2, raw3: c3 })[p.s][p.id || id][p.i];
  return [id, { kind: "photo", shop: c.shop, title: c.title, source: c.src }];
}
const srcFile = "src/data/bottle-sources.json";
const src = fs.existsSync(srcFile) ? JSON.parse(fs.readFileSync(srcFile)) : {};
const ids = (only.length ? only : Object.keys(picks)).slice();
const work = async () => { for (let id; (id = ids.shift()); ) { try { const [k, v] = await cut(id); src[k] = v; } catch (e) { console.log("FAILED", id, e.message); } } };
await Promise.all([work(), work(), work(), work()]);
fs.writeFileSync(srcFile, JSON.stringify(Object.fromEntries(Object.entries(src).sort()), null, 1) + "\n");
console.log(fs.readdirSync(OUT).length, "bottles in the bank");
