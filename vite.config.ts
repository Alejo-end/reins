import { readFileSync, readdirSync } from "node:fs";
import { defineConfig, type Plugin } from "vite";
import { adlSvg } from "./src/adl-mark";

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

// The monogram in the bar, drawn from the same points as the 3D one (src/adl-egg.ts)
const adlMark = (): Plugin => ({
  name: "adl-mark",
  transformIndexHtml: (html) => html.replace("<!--adl-mark-->", adlSvg("adl-svg", 24)),
});

// BASE is the path the site is served from: "/" locally, "/reins/" on GitHub Pages.
export default defineConfig({
  base: process.env.BASE ?? "/",
  plugins: [adlMark(), fontLicences()],
  server: { port: 5210, strictPort: true },
  preview: { port: 5210, strictPort: true },
  build: {
    target: "es2022",
    assetsInlineLimit: 0,
    chunkSizeWarningLimit: 900, // three.js is most of it
    // three.js and the light, shared by the scene and the 3D monogram (src/adl-egg.ts), in one chunk named for them
    rollupOptions: { output: { manualChunks: (id) => (/node_modules\/three\/build\/|RoomEnvironment\.js$|src\/studio\.ts$/.test(id) ? "three" : undefined) } },
  },
});
