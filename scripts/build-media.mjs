// Converts the Blender renders into the web files the app loads.
import fs from "node:fs"; import sharp from "sharp";
fs.mkdirSync("public/media/launch", { recursive: true });
const src = [".cache/hangar-4k-v2.png", ".cache/hangar-4k.png", ".cache/hangar-draft.png"].find((f) => fs.existsSync(f));
await Promise.all([1920, 2560, 3840].map((w) => sharp(src).resize({ width: w }).webp({ quality: w > 3000 ? 78 : 84 }).toFile(`public/media/hangar-${w}.webp`)));
if (fs.existsSync(".cache/shelf-4k.png")) await Promise.all([1920, 2560, 3840].map((w) => sharp(".cache/shelf-4k.png").resize({ width: w }).webp({ quality: w > 3000 ? 78 : 84 }).toFile(`public/media/shelf-${w}.webp`)));
const dir = fs.existsSync(".cache/launch") ? fs.readdirSync(".cache/launch") : [];
await Promise.all(dir.map((f) => sharp(`.cache/launch/${f}`).webp({ quality: 74 }).toFile(`public/media/launch/${f.replace(/_0(\d\d)\.png/, "-$1.webp")}`)));
console.log(`hangar from ${src}, ${dir.length} launch frames`);
