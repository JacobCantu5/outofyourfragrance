// Trims the Blender bottle renders and adds them to the bank.
import fs from "node:fs"; import sharp from "sharp";
const src = JSON.parse(fs.readFileSync("src/data/bottle-sources.json"));
for (const f of fs.readdirSync(".cache/chanel").filter((x) => x.endsWith(".png"))) {
  const id = f.replace(".png", "");
  const cut = await sharp(`.cache/chanel/${f}`).trim({ threshold: 8 }).toBuffer();
  await sharp(cut).resize({ height: 640, width: 640, fit: "inside" }).png({ compressionLevel: 9 }).toFile(`public/images/bottles/${f}`);
  src[id] = { kind: "render", source: "render/bottle.py" };
}
fs.writeFileSync("src/data/bottle-sources.json", JSON.stringify(Object.fromEntries(Object.entries(src).sort()), null, 1) + "\n");
console.log("renders imported");
