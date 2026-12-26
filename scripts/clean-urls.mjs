// On this computer, open the plain pages at the same addresses as on the live site, where Vercel's cleanUrls does this.
import fs from "node:fs";
const PLAIN = /^\/(?:fragrances|notes)(?:\/([^/]+))?\/?$/;
const send = (res, html) => { res.statusCode = html ? 200 : 404; res.setHeader("Content-Type", "text/html; charset=utf-8"); res.end(html ?? "Page not found"); };

export default function cleanUrls() {
  return {
    name: "clean-urls",
    // while developing, pages are written on request, so no build is needed first
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => {
        const path = req.url.split("?")[0].replace(/\/$/, ""), m = path.match(PLAIN); if (!m) return next();
        try { if (!m[1]) return path === "/fragrances" ? send(res, fs.readFileSync("public/fragrances.html", "utf8")) : next(); const { pages } = await import("./pages.mjs"); send(res, pages().get(path)); } catch (e) { next(e); }
      });
    },
    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) => {
        const path = req.url.split("?")[0].replace(/\/$/, ""), m = path.match(PLAIN); if (!m || (!m[1] && path === "/notes") || /\.html$/.test(path)) return next();
        const file = `dist${path}.html`; send(res, /^[a-z0-9-]*$/.test(m[1] ?? "") && fs.existsSync(file) ? fs.readFileSync(file, "utf8") : undefined);
      });
    },
  };
}
