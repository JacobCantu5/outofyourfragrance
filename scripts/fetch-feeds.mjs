// Saves each shop's public product feed once to .cache/feeds. Later runs reuse it (pass --refresh to renew).
import fs from "node:fs";
const shops = ["www.scentsplit.com", "perfumeonline.ca", "fragrancelord.com"];
const dir = new URL("../.cache/feeds/", import.meta.url);
fs.mkdirSync(dir, { recursive: true });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
await Promise.all(shops.map(async (shop) => {
  const file = new URL(`${shop}.json`, dir);
  if (fs.existsSync(file) && !process.argv.includes("--refresh")) return console.log(`${shop}: cached`);
  const out = [];
  for (let page = 1, tries = 0; page < 200; ) {
    const r = await fetch(`https://${shop}/products.json?limit=250&page=${page}`, {
      headers: { "user-agent": "asset-fetcher/1.0" }, signal: AbortSignal.timeout(25000),
    }).catch((e) => ({ ok: false, status: e.name }));
    if (!r.ok) {
      if (++tries > 3) throw new Error(`${shop} page ${page}: ${r.status}`);
      await wait(2000 * tries); continue;
    }
    tries = 0;
    const { products } = await r.json();
    if (!products.length) break;
    for (const p of products) out.push({ vendor: p.vendor, title: p.title, handle: p.handle, images: p.images.map((i) => ({ src: i.src, w: i.width, h: i.height })) });
    page++; await wait(300);
  }
  fs.writeFileSync(file, JSON.stringify(out));
  console.log(`${shop}: ${out.length} products`);
}));
