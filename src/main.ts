import "./design/fonts.css";
import "./design/tokens.css";
import "./design/components.css";
import "./style.css";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import type { ReinsScene } from "./scene";
import { reins } from "./reins";
import { handDiagram } from "./diagrams";

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true });

const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const desktop = matchMedia("(min-width: 960px)");
if (reduce) document.documentElement.classList.add("reduce");
const $ = <T extends Element = HTMLElement>(s: string, root: ParentNode = document) => root.querySelector<T>(s)!;
const $$ = <T extends Element = HTMLElement>(s: string, root: ParentNode = document) => [...root.querySelectorAll<T>(s)];
// ---- the scene ------------------------------------------------------------------------------------
// three.js and the model come after the first paint. Until then the page shows a still of the first
// frame, and what the page asks of the scene waits here and is played in order once it is defined.
const sceneEl = $("reins-scene");
let live: ReinsScene | null = null;
const waiting = new Map<PropertyKey, () => void>();
const scene = new Proxy(sceneEl, {
  get(el, k) {
    const src = (live ?? el) as unknown as Record<PropertyKey, unknown>;
    if (k in src) {
      const v = src[k];
      return typeof v === "function" ? v.bind(src) : v;
    }
    return (...a: unknown[]) => waiting.set(k, () => (live as unknown as Record<PropertyKey, (...x: unknown[]) => void>)[k as string](...a));
  },
  set(_, k, v) {
    if (live) Reflect.set(live, k, v);
    else waiting.set(k, () => Reflect.set(live!, k, v));
    return true;
  },
}) as unknown as ReinsScene;
sceneEl.addEventListener("nowebgl", () => document.documentElement.classList.add("no-webgl"));
const loadScene = () =>
  import("./scene").then(async () => {
    await customElements.whenDefined("reins-scene");
    live = sceneEl as ReinsScene;
    waiting.forEach((f) => f());
    waiting.clear();
    await live.ready;
    document.documentElement.classList.add("scene-ready");
  });
let sceneAsked = false;
const askScene = () => {
  if (sceneAsked) return;
  sceneAsked = true;
  loadScene().catch((e) => (console.error(e), document.documentElement.classList.add("no-webgl")));
};
// on a wide screen a moment after the first paint; on a phone, where the still carries the hero,
// at the first touch or scroll, so the first seconds stay free for the page
const afterPaint = () => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(askScene, 250)));
if (!matchMedia("(pointer: coarse), (max-width: 959px)").matches) {
  if (document.readyState === "complete") afterPaint();
  else addEventListener("load", afterPaint, { once: true });
}
for (const ev of ["scroll", "pointerdown", "keydown", "wheel", "touchstart"]) addEventListener(ev, askScene, { once: true, passive: true });
scene.ring = (now) => reins.ringPixels(now);
scene.stick = (now) => reins.stickPixels(now);
if (import.meta.env.DEV) Object.assign(window, { reins, scene });

// ---- smooth scroll -----------------------------------------------------------------------------
const lenis = reduce ? null : new Lenis({ lerp: 0.085, wheelMultiplier: 0.9, anchors: true });
if (lenis) {
  lenis.on("scroll", ScrollTrigger.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}

// ---- the monogram in the bar ----------------------------------------------------------------------
// Four presses within two seconds open it in 3D. The code loads only then.
const adl = $(".adl");
let presses: number[] = [];
let adlOpen = false;
const press = () => {
  const now = performance.now();
  presses = presses.filter((t) => now - t < 2000);
  presses.push(now);
  if (presses.length < 4 || adlOpen) return;
  presses = [];
  adlOpen = true;
  const closed = () => (adlOpen = false);
  import("./adl-egg")
    .then((m) => m.openEgg(adl, { lock: () => lenis?.stop(), unlock: () => lenis?.start(), closed }) || closed())
    .catch(closed);
};
adl.addEventListener("click", press);
adl.addEventListener("keydown", (e) => {
  if ((e.key !== "Enter" && e.key !== " ") || e.repeat) return;
  e.preventDefault();
  press();
});

// ---- the stage: apart, together, linked -----------------------------------------------------------
const note = $("#stage-note");
note.textContent = "Two parts, connected without a cable.";
let stageHand = false;
const stage = (p: number) => {
  scene.progress = p;
  scene.fieldOn = p > 0.8 ? Math.min(1, (p - 0.8) / 0.08) : 0;
  // at the end a hand comes down over the guitar; each step it takes is a packet
  const h = p > 0.86 ? 380 - Math.min(1, (p - 0.86) / 0.12) * 230 : null;
  if (h != null || stageHand) {
    stageHand = h != null;
    reins.setHand(h);
    scene.hand(h);
  }
};
if (reduce) stage(1);
else {
  ScrollTrigger.create({ trigger: "#stage", start: "top top", end: "bottom bottom", onUpdate: (st) => stage(st.progress) });
  const tl = gsap.timeline({ scrollTrigger: { trigger: "#stage", start: "top top", end: "bottom bottom", scrub: true } });
  tl.to(".hero-copy", { autoAlpha: 0, y: -24, duration: 0.07, ease: "power1.in" }, 0.03)
    .fromTo(".note-on", { autoAlpha: 0, y: 16 }, { autoAlpha: 1, y: 0, duration: 0.05 }, 0.84)
    .to(".note-on", { autoAlpha: 0, duration: 0.04 }, 0.96)
    .set({}, {}, 1);
}
const bar = () => document.documentElement.classList.toggle("scrolled", scrollY > innerHeight * 0.5);
addEventListener("scroll", bar, { passive: true });
bar();

// the sections: the units move beside the words (desktop) or above them (phone)
ScrollTrigger.create({ trigger: "#features", start: "top bottom", end: "top 30%", onUpdate: (st) => (scene.shift = st.progress) });
// past the sections the scene fades for the specifications
let fade = 1;
const sceneOn = () => (scene.paused = fade === 0 || document.documentElement.classList.contains("scene-off"));
ScrollTrigger.create({
  trigger: "#work", start: "top bottom", end: "top 60%",
  onUpdate: (st) => {
    fade = Math.max(0, 1 - st.progress);
    scene.style.setProperty("--fade", String(fade));
    sceneOn();
  },
});
// the made section takes the pickguard apart
ScrollTrigger.create({ trigger: "#made", start: "top 75%", end: "bottom 60%", onUpdate: (st) => (scene.explodeGuitar = Math.sin(Math.PI * Math.min(1, st.progress * 1.25)) ** 0.6) });

let current: HTMLElement | null = null;
const sideOf = (el: HTMLElement) => (el.dataset.side === "left" ? -1 : el.dataset.side === "right" ? 1 : 0);
const io = new IntersectionObserver(
  (entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      const el = e.target as HTMLElement;
      if (el === current) continue;
      current?.removeAttribute("aria-current");
      current = el;
      el.setAttribute("aria-current", "true");
      scene.view = el.dataset.view ?? "hero";
      scene.side = sideOf(el);
      // the ghost hand belongs to the guitar's sections
      const handHere = el.id === "guitar";
      // the drawing, the chain and the scene all start from the slider's height
      if (handHere) setHand();
      else scene.hand(null);
      scene.handBox(null);
      scene.fieldOn = el.id === "inside" ? 0 : 1;
      // a centred section draws its own picture: the scene steps back
      document.documentElement.classList.toggle("scene-off", el.dataset.scene === "off");
      sceneOn();
    }
  },
  { rootMargin: "-40% 0px -50% 0px" },
);
$$(".feature").forEach((el) => io.observe(el));
ScrollTrigger.create({
  trigger: "#features", start: "top 60%",
  onLeaveBack: () => {
    scene.view = "hero";
    scene.side = 0;
    current = null;
    document.documentElement.classList.remove("scene-off");
    sceneOn();
  },
});

// ---- 01 the hand over the guitar ----------------------------------------------------------------
const drawHand = handDiagram($("[data-diagram=hand]"));
const handIn = $<HTMLInputElement>("[data-hand]");
const handRead = $("[data-hand-read]");
// the signal chain under the drawing: effect level, wireless, MIDI value
const chain = $("[data-chain]");
const cell = (k: string) => $(`[data-c=${k}]`, chain);
const chainSteps = $$(".chain-step", chain);
const pulse = document.createElement("span");
pulse.className = "chain-pulse";
pulse.setAttribute("aria-hidden", "true");
chain.appendChild(pulse);
let lastSent = -1e9;
let chainSeen = false;
new IntersectionObserver(([e]) => (chainSeen = e.isIntersecting)).observe(chain);
let lastPulse = -1e9;
// the chain's timing comes from the book's motion tokens
const css = getComputedStyle(document.documentElement);
const ms = (name: string) => parseFloat(css.getPropertyValue(name));
const SENDING_MS = 300; // the toy shows "Sending" this long after the last message
// each message the guitar sends runs once along the chain; at most one light at a time
const sendPulse = () => {
  const now = performance.now();
  lastSent = now;
  const D = ms("--d-slow");
  if (reduce || !chainSeen || now - lastPulse < D) return;
  lastPulse = now;
  const w = chain.clientWidth;
  const xs = chainSteps.map((el) => el.offsetLeft);
  pulse.animate(
    [
      { transform: "translateX(0)", opacity: 0 },
      { opacity: 1, offset: 0.08 },
      { opacity: 1, offset: 0.92 },
      { transform: `translateX(${xs[xs.length - 1]}px)`, opacity: 0 },
    ],
    { duration: D, easing: css.getPropertyValue("--ease-in-out").trim() },
  );
  chainSteps.forEach((el, i) => {
    setTimeout(() => {
      el.classList.add("lit");
      setTimeout(() => el.classList.remove("lit"), ms("--d-fast"));
    }, (xs[i] / Math.max(1, w)) * D);
  });
};
const setHand = () => {
  const mm = Number(handIn.value);
  handIn.setAttribute("aria-valuetext", `${mm} mm`);
  reins.setHand(mm);
  scene.hand(mm);
};
handIn.addEventListener("input", setHand);
handIn.addEventListener("focus", setHand);
$("#guitar").addEventListener("pointerenter", () => reins.hand == null && setHand(), { once: true });

// ---- the radio: each packet lights the field on the table ------------------------------------------
reins.addEventListener("packet", () => {
  scene.pulse("guitar");
  sendPulse();
});

// ---- every view follows the model ------------------------------------------------------------------
function update() {
  const now = performance.now();
  drawHand(reins.hand, reins.ringPixels(now));
  if (reins.hand == null) return;
  const level = Math.round((reins.dist / 127) * 100);
  const sending = now - lastSent < SENDING_MS;
  cell("level").textContent = `${level}%`;
  cell("radio").textContent = sending ? "Sending" : "Quiet";
  cell("radio").classList.toggle("quiet", !sending);
  cell("midi").textContent = String(reins.dist);
  const said = `Effect level ${level}%, MIDI value ${reins.dist}`;
  if (handRead.textContent !== said && !sending) handRead.textContent = said;
}
reins.addEventListener("change", update);
// the lights breathe on their own: the drawings follow them while the page shows them
const tick = () => {
  update();
  setTimeout(() => requestAnimationFrame(tick), 60);
};
tick();

// where the project stands
const STEPS: [string, string, string][] = [
  ["done", "Guitar unit", "Works over USB and wireless."],
  ["done", "First receiver", "Built and working with the guitar."],
  ["now", "Two new receivers", "New boards are being ordered, with firmware to match."],
  ["next", "Pickguard and case", "Designed and ready to print. Next is the first complete set."],
];
const STEP_WORD: Record<string, string> = { done: "Done", now: "Now", next: "Next" };
const STEP_TAG: Record<string, string> = { done: "tag tag-ok", now: "tag tag-accent", next: "tag" };
$("[data-steps]").innerHTML = STEPS.map(([k, t, d]) => `<li class="step step-${k}"><span class="${STEP_TAG[k]}">${STEP_WORD[k]}</span><span class="step-t">${t}</span><span class="step-d">${d}</span></li>`).join("");

desktop.addEventListener("change", () => ScrollTrigger.refresh());
