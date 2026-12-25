import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { watch: { ignored: ["**/.cache/**"] } }, // scratch files must not reload the page
  build: { chunkSizeWarningLimit: 1000 },
  test: { include: ["tests/**/*.test.js"], environment: "node" },
});
