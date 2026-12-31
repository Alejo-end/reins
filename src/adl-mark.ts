// The ADL monogram. Shared file: keep it byte identical in
//   four-site/src/adl-mark.ts
//   h2h-site/src/adl-mark.ts
//   reins-site/src/adl-mark.ts
//   portfolio/src/components/adl-mark.ts
// with adl-press.ts, adl-egg.ts, adl.css and adl-egg.css next to it.
//
// ADL_LINES are the five polylines of the mark in its own units (viewBox
// -0.090 -0.090 2.400 2.400, y pointing down), as in the footers. The 3D
// monogram (adl-egg.ts) is built from them. The mark at the top of the page
// (adlSvg) is the same shape fitted to the pixel grid, once for each device
// pixel ratio, so every straight stroke has sharp edges at 1x, 2x and 3x.
export const ADL_VIEWBOX = "-0.090 -0.090 2.400 2.400";

export const ADL_LINES: readonly string[] = [
  "0.250,1.570 0.670,0.570 1.090,1.570 0.250,1.570",
  "0.810,0.950 0.810,1.950",
  "0.810,0.950 1.060,0.950 1.060,0.950 1.125,0.954 1.189,0.967 1.251,0.988 1.310,1.017 1.364,1.053 1.414,1.096 1.457,1.146 1.493,1.200 1.522,1.259 1.543,1.321 1.556,1.385 1.560,1.450 1.556,1.515 1.543,1.579 1.522,1.641 1.493,1.700 1.457,1.754 1.414,1.804 1.364,1.847 1.310,1.883 1.251,1.912 1.189,1.933 1.125,1.946 1.060,1.950 0.810,1.950",
  "1.370,0.270 1.370,1.270 1.970,1.270",
  "1.920,0.000 1.940,0.001 1.959,0.003 1.979,0.006 1.998,0.010 2.016,0.016 2.035,0.023 2.053,0.031 2.070,0.040 2.087,0.051 2.103,0.062 2.118,0.074 2.132,0.088 2.146,0.102 2.158,0.117 2.169,0.133 2.180,0.150 2.189,0.167 2.197,0.185 2.204,0.204 2.210,0.222 2.214,0.241 2.217,0.261 2.219,0.280 2.220,0.300 2.220,1.920 2.219,1.940 2.217,1.959 2.214,1.979 2.210,1.998 2.204,2.016 2.197,2.035 2.189,2.053 2.180,2.070 2.169,2.087 2.158,2.103 2.146,2.118 2.132,2.132 2.118,2.146 2.103,2.158 2.087,2.169 2.070,2.180 2.053,2.189 2.035,2.197 2.016,2.204 1.998,2.210 1.979,2.214 1.959,2.217 1.940,2.219 1.920,2.220 0.300,2.220 0.280,2.219 0.261,2.217 0.241,2.214 0.222,2.210 0.204,2.204 0.185,2.197 0.167,2.189 0.150,2.180 0.133,2.169 0.117,2.158 0.102,2.146 0.088,2.132 0.074,2.118 0.062,2.103 0.051,2.087 0.040,2.070 0.031,2.053 0.023,2.035 0.016,2.016 0.010,1.998 0.006,1.979 0.003,1.959 0.001,1.940 0.000,1.920 0.000,0.300 0.001,0.280 0.003,0.261 0.006,0.241 0.010,0.222 0.016,0.204 0.023,0.185 0.031,0.167 0.040,0.150 0.051,0.133 0.062,0.117 0.074,0.102 0.088,0.088 0.102,0.074 0.117,0.062 0.133,0.051 0.150,0.040 0.167,0.031 0.185,0.023 0.204,0.016 0.222,0.010 0.241,0.006 0.261,0.003 0.280,0.001 0.300,0.000 1.920,0.000",
];

/** The points of each line as [x, y] pairs. */
export const adlPoints = (): [number, number][][] =>
  ADL_LINES.map((l) => l.split(" ").map((p) => p.split(",").map(Number) as [number, number]));

/** The mark at the top of every page, in CSS px. */
export const ADL_SIZE = 32;

// The stroke for each device pixel ratio, in CSS px: 1, 3 and 5 device
// pixels. Each is a whole number of device pixels, which is what keeps the
// edges sharp, and all three look about the same weight.
export const ADL_STROKES: readonly [dpr: number, stroke: number][] = [
  [1, 1],
  [2, 1.5],
  [3, 5 / 3],
];

// The straight strokes and the outer edge of the D, per axis, in the mark's
// units. Each lands on a device pixel centre; the points between two keys
// are spread evenly between them.
const KEY_X = [0, 0.81, 1.37, 1.56, 2.22];
const KEY_Y = [0, 0.95, 1.27, 1.57, 1.95, 2.22];

function grid(keys: number[], size: number, stroke: number, dpr: number) {
  const scale = (size - stroke) / 2.22;
  const half = (Math.round(stroke * dpr) % 2) / 2;
  const to = keys.map((k) => (Math.round((stroke / 2 + k * scale) * dpr - half) + half) / dpr);
  return (u: number) => {
    let i = 0;
    while (i < keys.length - 2 && u > keys[i + 1]) i++;
    return to[i] + ((u - keys[i]) / (keys[i + 1] - keys[i])) * (to[i + 1] - to[i]);
  };
}

/** The mark drawn for one device pixel ratio: a path and the rounded frame, in px. */
export function adlFitted(size: number, stroke: number, dpr: number): string {
  const x = grid(KEY_X, size, stroke, dpr);
  const y = grid(KEY_Y, size, stroke, dpr);
  const n = (v: number) => String(Math.round(v * 1000) / 1000);
  const p = (u: number, v: number) => `${n(x(u))} ${n(y(v))}`;
  // A, a closed triangle; D, the stem and the bowl (a half ellipse); L
  const rx = x(1.56) - x(1.06);
  const ry = (y(1.95) - y(0.95)) / 2;
  const d =
    `M${p(0.25, 1.57)}L${p(0.67, 0.57)}L${p(1.09, 1.57)}Z` +
    `M${p(0.81, 0.95)}V${n(y(1.95))}` +
    `M${p(0.81, 0.95)}H${n(x(1.06))}A${n(rx)} ${n(ry)} 0 0 1 ${p(1.06, 1.95)}H${n(x(0.81))}` +
    `M${p(1.37, 0.27)}V${n(y(1.27))}H${n(x(1.97))}`;
  const x0 = x(0);
  const y0 = y(0);
  const r = 0.3 * ((x(2.22) - x0) / 2.22);
  return `<path d="${d}"/><rect x="${n(x0)}" y="${n(y0)}" width="${n(x(2.22) - x0)}" height="${n(y(2.22) - y0)}" rx="${n(r)}"/>`;
}

/** The mark as an inline SVG in currentColor, with one drawing per pixel ratio (adl.css picks one). */
export const adlSvg = (size = ADL_SIZE): string =>
  `<svg class="adl-svg" viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round">` +
  ADL_STROKES.map(([dpr, s]) => `<g class="adl-x${dpr}" stroke-width="${n3(s)}">${adlFitted(size, s, dpr)}</g>`).join("") +
  `</svg>`;

const n3 = (v: number) => String(Math.round(v * 1000) / 1000);
