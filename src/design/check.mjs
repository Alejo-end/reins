// Design book check for a site. Flags raw colours, font names, all caps and
// eyebrow text (a small label line directly above a heading).
// Usage: node check.mjs path/to/style.css path/to/index.html [more files ...]
// Exit code 1 when something is found. Lines with "token-ok" are skipped.

import { readFileSync } from "node:fs";

const CSS_RULES = [
  [/#[0-9a-f]{3,8}\b/i, "raw hex colour, use a colour token"],
  [/\b(rgb|rgba|hsl|hsla|oklch|lab|lch)\(\s*[\d.]/i, "raw colour function, use a colour token"],
  [/font-family:(?!\s*var\()/i, "font name, use var(--font-sans) or var(--font-mono)"],
  [/font:\s*[^;]*["'][A-Z]/i, "font name inside font shorthand"],
  [/\btext-transform:\s*uppercase/i, "all caps, use sentence case"],
  [/\.(eyebrow|kicker|overline|pre-?title|pre-?header)\b/i, "eyebrow style, a heading stands alone"],
];

// An element whose class looks like a small label, closed, then a heading.
const EYEBROW_HTML = /<(p|span|div|small)[^>]*class="[^"]*\b(label|eyebrow|kicker|overline|pretitle|preheader|tagline|sec-num)\b[^"]*"[^>]*>[^<]{0,60}(?:<[^>]+>[^<]{0,60})*<\/\1>\s*<h[1-3]\b/gi;

let found = 0;
const report = (file, line, why, text) => {
  found++;
  console.log(`${file}:${line}  ${why}\n    ${text.trim().slice(0, 120)}`);
};

for (const file of process.argv.slice(2)) {
  const text = readFileSync(file, "utf8");
  if (/\.html?$/i.test(file)) {
    for (const m of text.matchAll(EYEBROW_HTML)) {
      const line = text.slice(0, m.index).split("\n").length;
      report(file, line, "eyebrow text above a heading, remove it", m[0].replace(/\s+/g, " "));
    }
    continue;
  }
  const lines = text.split("\n");
  let inTokens = false;
  lines.forEach((line, i) => {
    if (/^\s*:root\b/.test(line)) inTokens = true; // token definitions may hold raw values
    if (inTokens && /^\s*}/.test(line)) { inTokens = false; return; }
    if (inTokens || line.includes("token-ok") || /^\s*(\/\*|\*)/.test(line) || /@font-face|src:/.test(line)) return;
    for (const [re, why] of CSS_RULES) if (re.test(line)) report(file, i + 1, why, line);
  });
}
console.log(found ? `\n${found} finding(s).` : "Clean: only tokens, no eyebrows.");
process.exit(found ? 1 : 0);
