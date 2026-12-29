// The line drawing of the hand demo: thin grey lines, full ink where something happens, labels
// in the mono face. It reads the demo in reins.ts.
import { NEAR, FAR, RING, type Rgb } from "./reins";

const NS = "http://www.w3.org/2000/svg";

function svg(host: HTMLElement, vb: string, label: string) {
  const el = document.createElementNS(NS, "svg");
  el.setAttribute("viewBox", vb);
  el.setAttribute("role", "img");
  el.setAttribute("aria-label", label);
  el.setAttribute("class", "line");
  host.appendChild(el);
  return el;
}
function mk<K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string | number>, parent: Element, text?: string) {
  const e = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v));
  if (text != null) e.textContent = text;
  parent.appendChild(e);
  return e;
}
const rgb = (c: Rgb | number[]) => `rgb(${c.map((x) => Math.round(x)).join(" ")})`;
// a light as the eye sees it: lifted, so a dim one still reads
const lift = (c: Rgb) => c.map((x) => 255 * Math.pow(Math.min(1, x / 255), 0.55)) as Rgb;
const isOff = (c: Rgb) => c[0] + c[1] + c[2] < 3;

// ---- the hand over the guitar's sensor, in section, and the ring from above -------------------
export function handDiagram(host: HTMLElement) {
  const el = svg(host, "0 0 400 226", "Section view of a hand over the pickguard sensor, with a height scale and the 16 LED ring seen from above");
  const Y0 = 196, K = 0.29; // the body top, px per mm
  const X = 150; // the sensor's axis
  const yOf = (mm: number) => Y0 - 6 - mm * K;
  // the scale: 0 to 600 mm, the effect's range marked
  const sc = mk("g", { class: "scale" }, el);
  mk("line", { x1: 40, y1: yOf(0), x2: 40, y2: yOf(600), class: "rule" }, sc);
  for (let mm = 0; mm <= 600; mm += 100) {
    mk("line", { x1: 36, y1: yOf(mm), x2: 40, y2: yOf(mm), class: "rule" }, sc);
    mk("text", { x: 31, y: yOf(mm) + 3.5, "text-anchor": "end", class: "small" }, sc, String(mm));
  }
  mk("line", { x1: 44, y1: yOf(NEAR), x2: 44, y2: yOf(FAR), class: "range-bar" }, sc);
  mk("text", { x: 50, y: yOf(FAR) + 3.5, class: "small o" }, sc, "Full");
  mk("text", { x: 50, y: yOf(NEAR) + 3.5, class: "small o" }, sc, "0");
  mk("text", { x: 40, y: yOf(600) - 10, "text-anchor": "middle", class: "cap" }, sc, "mm");
  // the body, the plate with the eye, the sensor under it
  mk("path", { d: `M60 ${Y0}H112M188 ${Y0}H240M60 ${Y0 - 4}H112M188 ${Y0 - 4}H240M112 ${Y0 - 4}V${Y0 + 10}H188V${Y0 - 4}`, class: "ink" }, el);
  mk("rect", { x: X - 9, y: Y0 + 6, width: 18, height: 4, class: "ink" }, el);
  mk("text", { x: 248, y: Y0 + 1, class: "cap" }, el, "Pickguard");
  // the cone the sensor sees, and the hand
  const cone = mk("path", { class: "beam" }, el);
  const hand = mk("g", { class: "hand" }, el);
  // a relaxed hand, palm down, from the side: the wrist on the left, the knuckles, the fingers
  // curling down at their two joints, the thumb under the palm
  mk("path", {
    d: "M-84 -14C-60 -18 -36 -22 -14 -22C-4 -22 4 -20 10 -17C20 -15 30 -14 40 -12C46 -11 50 -10 54 -7C60 -4 64 0 66 5C67 9 66 12 62 12C58 12 56 8 54 5C50 0 44 -2 36 -3C24 -4 12 -3 2 -1C-14 2 -34 2 -52 1C-66 0 -76 -2 -84 -2",
    class: "ink",
  }, hand);
  mk("path", { d: "M8 -17C9 -12 8 -6 5 -2M52 -8C51 -5 50 -2 47 0M-30 1C-20 8 -4 10 8 6", class: "ink thin" }, hand);
  // the lead runs under the scale labels, so a high hand never draws through them
  const lead = mk("line", { x1: 44, x2: X - 64, class: "lead" }, el);
  el.insertBefore(lead, sc);
  const val = mk("text", { x: X + 84, class: "num" }, el);
  // the ring from above
  const RC = [338, 96], RR = 40;
  mk("circle", { cx: RC[0], cy: RC[1], r: 48, class: "ink" }, el);
  mk("circle", { cx: RC[0], cy: RC[1], r: 32, class: "ink" }, el);
  mk("text", { x: RC[0], y: RC[1] + 72, "text-anchor": "middle", class: "cap" }, el, "Ring");
  const px: SVGRectElement[] = [];
  for (let i = 0; i < RING; i++) {
    const a = ((11.25 + 22.5 * i) * Math.PI) / 180;
    const x = RC[0] + RR * Math.cos(a), y = RC[1] - RR * Math.sin(a);
    px.push(mk("rect", { x: x - 3.6, y: y - 3.6, width: 7.2, height: 7.2, rx: 1, transform: `rotate(${-(11.25 + 22.5 * i)} ${x} ${y})`, class: "px" }, el));
  }
  return (mm: number | null, ring: Rgb[]) => {
    const on = mm != null;
    hand.style.opacity = on ? "1" : "0";
    lead.style.opacity = val.style.opacity = on ? "1" : "0";
    cone.style.opacity = on ? "1" : "0.25";
    const h = Math.min(600, mm ?? 600);
    const y = yOf(h);
    const r = Math.tan((14 * Math.PI) / 180) * (Y0 + 6 - y);
    cone.setAttribute("d", `M${X - 4} ${Y0 + 6}L${X - 4 - r} ${y + 4}M${X + 4} ${Y0 + 6}L${X + 4 + r} ${y + 4}`);
    hand.setAttribute("transform", `translate(${X} ${y})`);
    lead.setAttribute("y1", String(y));
    lead.setAttribute("y2", String(y));
    val.setAttribute("y", String(Math.max(14, y - 16))); // kept inside the drawing for a high hand
    val.textContent = `${Math.round(h)} mm`;
    ring.forEach((c, i) => {
      const l = lift(c);
      px[i].style.fill = isOff(c) ? "" : rgb(l);
      px[i].classList.toggle("on", !isOff(c));
    });
  };
}
