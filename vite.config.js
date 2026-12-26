import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import cleanUrls from "./scripts/clean-urls.mjs";

export default defineConfig({
  plugins: [react(), tailwindcss(), cleanUrls()],
  server: { watch: { ignored: ["**/.cache/**"] } }, // scratch files must not reload the page
  build: { chunkSizeWarningLimit: 1000 },
  test: { include: ["tests/**/*.test.js"], environment: "node" },
});
