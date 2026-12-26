// Takes the still that the page shows before three.js and the model have loaded: the first frame
// of the scene, rendered by the page itself on a clear ground, for a phone (portrait) and a wide
// screen (landscape). Written to public/img/hero-*.avif and .webp.
//
//   npm run dev &
//   node tools/hero-still.mjs http://localhost:5210/
//
// Needs Playwright (run from a folder that has it; CHROME may name the browser), avifenc and cwebp.
// Run it again after a new public/model/reins.glb or a change to the hero view in src/scene.ts.
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';

const URL_ = process.argv[2] ?? 'http://localhost:5210/';
const req = createRequire(path.join(process.cwd(), 'noop.js'));
const { chromium } = req('playwright');
const OUT = path.join(path.dirname(new URL(import.meta.url).pathname), '../public/img');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'reins-hero-'));
const SHOTS = { portrait: { width: 390, height: 844, dpr: 2 }, landscape: { width: 1440, height: 900, dpr: 1.5 } };

const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const [name, s] of Object.entries(SHOTS)) {
  const page = await browser.newPage({ viewport: { width: s.width, height: s.height }, deviceScaleFactor: s.dpr, isMobile: name === 'portrait', hasTouch: name === 'portrait' });
  await page.goto(URL_);
  await page.evaluate(() => window.dispatchEvent(new Event('scroll'))); // load the model now
  await page.waitForFunction(() => document.documentElement.classList.contains('scene-ready'), null, { timeout: 90000 });
  await page.addStyleTag({ content: 'html,body{background:transparent!important} main,.bar,.hero-still{visibility:hidden!important} reins-scene canvas{transition:none!important;opacity:1!important}' });
  await page.waitForTimeout(1500);
  const png = path.join(TMP, `${name}.png`);
  await page.screenshot({ path: png, omitBackground: true, timeout: 180000 });
  execFileSync('avifenc', ['-q', '58', '-s', '6', png, path.join(OUT, `hero-${name}.avif`)], { stdio: 'ignore' });
  execFileSync('cwebp', ['-quiet', '-q', '78', '-alpha_q', '90', png, '-o', path.join(OUT, `hero-${name}.webp`)]);
  console.log(name, ['avif', 'webp'].map((e) => `${e} ${(fs.statSync(path.join(OUT, `hero-${name}.${e}`)).size / 1024).toFixed(0)} kB`).join(', '));
  await page.close();
}
await browser.close();
fs.rmSync(TMP, { recursive: true });
