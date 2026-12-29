import { readFileSync, readdirSync } from "node:fs";
import { defineConfig, type Plugin } from "vite";

// The fonts come from the design book (src/design/fonts). Their SIL OFL texts ship next to them.
const fontLicences = (): Plugin => ({
  name: "font-licences",
  generateBundle() {
    const dir = new URL("./src/design/fonts/", import.meta.url);
    for (const f of readdirSync(dir).filter((n) => n.endsWith(".txt"))) {
      this.emitFile({ type: "asset", fileName: `fonts/${f}`, source: readFileSync(new URL(f, dir)) });
    }
  },
});

// BASE is the path the site is served from: "/" locally, "/reins/" on GitHub Pages.
export default defineConfig({
  base: process.env.BASE ?? "/",
  plugins: [fontLicences()],
  server: { port: 5210, strictPort: true },
  preview: { port: 5210, strictPort: true },
  build: { target: "es2022", assetsInlineLimit: 0, chunkSizeWarningLimit: 900 }, // three.js is most of it
});
