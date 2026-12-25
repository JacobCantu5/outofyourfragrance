// Draws every bottle on both realm backgrounds for review: .cache/sheets/bank-N.jpg
import fs from "node:fs"; import sharp from "sharp";
const ids = JSON.parse(fs.readFileSync("src/data/fragrances.json")).map((f) => f.id).filter((id) => fs.existsSync(`public/images/bottles/${id}.png`));
const T = 200, C = 10, R = 5;
await Promise.all([...Array(Math.ceil(ids.length / (C * R))).keys()].map(async (s) => {
  const comp = [];
  for (const [n, id] of ids.slice(s * C * R, (s + 1) * C * R).entries()) { const x = (n % C) * T, y = Math.floor(n / C) * T;
    comp.push({ input: { create: { width: T, height: T, channels: 3, background: n % 2 ? "#2a1526" : "#0b1730" } }, left: x, top: y });
    comp.push({ input: await sharp(`public/images/bottles/${id}.png`).resize(T - 24, T - 34, { fit: "contain", background: "#0000" }).toBuffer(), left: x + 12, top: y + 4 });
    comp.push({ input: Buffer.from(`<svg width="${T}" height="20"><text x="4" y="14" font-size="11" font-family="Arial" fill="#fff">${id}</text></svg>`), left: x, top: y + T - 22 }); }
  await sharp({ create: { width: T * C, height: T * R, channels: 3, background: "#000" } }).composite(comp).jpeg({ quality: 90 }).toFile(`.cache/sheets/bank-${s}.jpg`);
}));
