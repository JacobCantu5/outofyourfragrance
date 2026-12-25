// Compares public/images/bottles with the data bank: prints present / missing and writes BOTTLE_LIST.md.
import fs from "node:fs";
import sharp from "sharp";
const root = new URL("../", import.meta.url);
const frags = JSON.parse(fs.readFileSync(new URL("src/data/fragrances.json", root)));
const srcFile = new URL("src/data/bottle-sources.json", root);
const sources = fs.existsSync(srcFile) ? JSON.parse(fs.readFileSync(srcFile)) : {};
const dir = new URL("public/images/bottles/", root);
const rows = await Promise.all(frags.map(async (f) => {
  const file = new URL(`${f.id}.png`, dir);
  if (!fs.existsSync(file)) return { f, state: "missing" };
  try {
    const { channels, isOpaque } = await sharp(fs.readFileSync(file)).stats();
    return { f, state: channels.length === 4 && !isOpaque ? "present" : "no transparent background" };
  } catch { return { f, state: "unreadable" }; }
}));
for (const { f, state } of rows) console.log(`${state === "present" ? "[x]" : "[ ]"} ${f.id}${state === "present" ? "" : `  <- ${state}`}`);
const ok = rows.filter((r) => r.state === "present").length;
const extra = fs.readdirSync(dir).filter((n) => n.endsWith(".png") && !frags.some((f) => `${f.id}.png` === n));
console.log(`\n${ok} of ${frags.length} present, ${frags.length - ok} missing or unusable`);
if (extra.length) console.log(`Not in the data bank: ${extra.join(", ")}`);
fs.writeFileSync(new URL("BOTTLE_LIST.md", root), `# Bottle images

${ok} of ${frags.length} ready. To replace one, save a transparent PNG under the filename shown, in \`public/images/bottles/\`.

| id | brand | name | suggested filename | status |
|---|---|---|---|---|
${rows.map(({ f, state }) => `| ${f.id} | ${f.brand} | ${f.name} | ${f.id}.png | ${state === "present" ? sources[f.id]?.kind ?? "present" : state} |`).join("\n")}
`);
if (ok < frags.length) process.exitCode = 1;
