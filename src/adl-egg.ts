// The ADL monogram in 3D, shown over the page. It is loaded only when it is
// opened (src/main.ts), so the first load of the page does not carry it.
// The strokes are the same points as the mark in the header and the footer
// (src/adl-mark.ts): a tube for each segment and a ball at each point, which
// gives the round caps and joins of the SVG. The light and the reflections are
// those of the scene of the two units (src/scene.ts, src/studio.ts).
import * as THREE from "three";
import { adlPoints } from "./adl-mark";
import { studio } from "./studio";
import "./adl-egg.css";

// half the width of a stroke, in the mark's own units (2.22 across)
const R = 0.055;
// the centre of the mark in its own units
const MID = 1.11;
// radians a second of the idle turn
const TURN = 0.35;

// The tokens are oklch, which THREE.Color does not read: a 2D canvas turns any CSS colour into sRGB
function cssRgb(css: string): [number, number, number] {
  const c = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  if (!c) return [0.92, 0.91, 0.89];
  c.fillStyle = css;
  c.fillRect(0, 0, 1, 1);
  const [r, g, b] = c.getImageData(0, 0, 1, 1).data;
  return [r / 255, g / 255, b / 255];
}

export type EggHooks = { lock?: () => void; unlock?: () => void; closed?: () => void };

/** Opens the monogram. Returns false, and changes nothing, without WebGL. */
export function openEgg(trigger: HTMLElement, hooks: EggHooks = {}): boolean {
  const canvas = document.createElement("canvas");
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  } catch {
    return false;
  }
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const touch = matchMedia("(pointer: coarse)").matches;
  renderer.setPixelRatio(Math.min(devicePixelRatio, touch ? 1.75 : 2));

  // the overlay: a modal dialog, so focus stays in it and the page behind is inert
  const dialog = document.createElement("dialog");
  dialog.className = "adl-egg";
  dialog.setAttribute("aria-label", "ADL monogram");
  dialog.setAttribute("data-lenis-prevent", "");
  dialog.tabIndex = -1;
  canvas.setAttribute("aria-hidden", "true");
  const close = document.createElement("button");
  close.type = "button";
  close.className = "adl-egg-close";
  close.setAttribute("aria-label", "Close");
  close.innerHTML =
    '<svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><path d="M3.5 3.5l9 9M12.5 3.5l-9 9"/></svg>';
  dialog.append(canvas, close);
  document.body.appendChild(dialog);

  // the scene: the tone, the room and the lights of the page's own 3D scene
  const scene = new THREE.Scene();
  const { env } = studio(renderer, scene);

  // the strokes take the page's ink, so the mark reads on a dark or a light page
  const ink = new THREE.Color().setRGB(...cssRgb(getComputedStyle(dialog).color), THREE.SRGBColorSpace);
  const material = new THREE.MeshPhysicalMaterial({
    color: ink,
    metalness: 0,
    roughness: 0.42,
    specularIntensity: 0.8,
    sheen: 0.4,
    sheenRoughness: 0.6,
    sheenColor: 0xb8bec6,
  });

  // one tube per segment and one ball per point, each an instance of one shape
  const segs: [THREE.Vector3, THREE.Vector3][] = [];
  const dots: THREE.Vector3[] = [];
  const at = ([x, y]: [number, number]) => new THREE.Vector3(x - MID, MID - y, 0);
  for (const line of adlPoints()) {
    const pts = line.map(at);
    pts.forEach((p, i) => {
      if (!dots.some((d) => d.distanceToSquared(p) < 1e-8)) dots.push(p);
      const q = pts[i + 1];
      if (q && q.distanceToSquared(p) > 1e-8) segs.push([p, q]);
    });
  }
  const tubeGeo = new THREE.CylinderGeometry(R, R, 1, 20, 1, true);
  const ballGeo = new THREE.SphereGeometry(R, 20, 14);
  const tubes = new THREE.InstancedMesh(tubeGeo, material, segs.length);
  const balls = new THREE.InstancedMesh(ballGeo, material, dots.length);
  const m = new THREE.Matrix4();
  const up = new THREE.Vector3(0, 1, 0);
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3();
  segs.forEach(([a, b], i) => {
    const d = b.clone().sub(a);
    q.setFromUnitVectors(up, d.clone().normalize());
    s.set(1, d.length(), 1);
    m.compose(a.clone().add(b).multiplyScalar(0.5), q, s);
    tubes.setMatrixAt(i, m);
  });
  dots.forEach((p, i) => balls.setMatrixAt(i, m.makeTranslation(p)));
  const mark = new THREE.Group();
  mark.add(tubes, balls);
  scene.add(mark);
  // a click outside this sphere closes the overlay
  const bounds = new THREE.Sphere(new THREE.Vector3(), Math.hypot(MID, MID) + R);

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  const fit = () => {
    const w = innerWidth;
    const h = innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    // the whole mark fits the shorter side, with room around it
    const half = THREE.MathUtils.degToRad(camera.fov / 2);
    const dist = (bounds.radius * 1.35) / Math.sin(half) / Math.min(1, camera.aspect);
    camera.position.set(0, 0, dist);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
    draw();
  };

  // turn: a slow idle turn, and the pointer or the arrow keys turn it by hand
  let yaw = reduce ? 0 : -0.5;
  let pitch = 0;
  let raf = 0;
  let last = 0;
  let dragging = false;
  let moved = 0;
  let px = 0;
  let py = 0;
  const draw = () => {
    mark.rotation.set(pitch, yaw, 0);
    renderer.render(scene, camera);
  };
  const tick = (t: number) => {
    raf = requestAnimationFrame(tick);
    const dt = last ? Math.min(0.05, (t - last) / 1000) : 0;
    last = t;
    if (!dragging) yaw += dt * TURN;
    draw();
  };
  const ask = () => {
    // without the idle turn a frame is drawn only when something changed
    if (reduce) draw();
  };

  const ac = new AbortController();
  const on = { signal: ac.signal };
  const ray = new THREE.Raycaster();
  const hits = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
    return ray.ray.intersectsSphere(bounds);
  };
  canvas.addEventListener(
    "pointerdown",
    (e) => {
      dragging = true;
      moved = 0;
      px = e.clientX;
      py = e.clientY;
      canvas.setPointerCapture(e.pointerId);
    },
    on,
  );
  canvas.addEventListener(
    "pointermove",
    (e) => {
      if (!dragging) return;
      const dx = e.clientX - px;
      const dy = e.clientY - py;
      px = e.clientX;
      py = e.clientY;
      moved += Math.abs(dx) + Math.abs(dy);
      yaw += dx * 0.008;
      pitch = THREE.MathUtils.clamp(pitch + dy * 0.008, -1.2, 1.2);
      ask();
    },
    on,
  );
  const release = (e: PointerEvent) => {
    if (!dragging) return;
    dragging = false;
    last = 0;
    // a click, not a drag, outside the mark closes it
    if (e.type === "pointerup" && moved < 6 && !hits(e)) end();
  };
  canvas.addEventListener("pointerup", release, on);
  canvas.addEventListener("pointercancel", release, on);
  dialog.addEventListener(
    "keydown",
    (e) => {
      const step = 0.15;
      if (e.key === "ArrowLeft") yaw -= step;
      else if (e.key === "ArrowRight") yaw += step;
      else if (e.key === "ArrowUp") pitch = Math.max(-1.2, pitch - step);
      else if (e.key === "ArrowDown") pitch = Math.min(1.2, pitch + step);
      else return;
      e.preventDefault();
      ask();
    },
    on,
  );
  // Esc: the dialog's own cancel, closed the same way as the button
  dialog.addEventListener(
    "cancel",
    (e) => {
      e.preventDefault();
      end();
    },
    on,
  );
  // a dialog the browser closes on its own is cleaned up the same way
  dialog.addEventListener("close", () => end(), on);
  close.addEventListener("click", () => end(), on);
  addEventListener("resize", fit, on);

  // the page stays where it is while the overlay is open
  const html = document.documentElement;
  const overflow = html.style.overflow;
  html.style.overflow = "hidden";
  hooks.lock?.();

  let done = false;
  function end() {
    if (done) return;
    done = true;
    cancelAnimationFrame(raf);
    ac.abort();
    dialog.close();
    dialog.remove();
    tubeGeo.dispose();
    ballGeo.dispose();
    tubes.dispose();
    balls.dispose();
    material.dispose();
    env.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    html.style.overflow = overflow;
    hooks.unlock?.();
    trigger.focus({ preventScroll: true });
    hooks.closed?.();
  }

  dialog.showModal();
  // focus the dialog, not the close button, so a key press that opened it does not close it
  dialog.focus();
  fit();
  if (!reduce) raf = requestAnimationFrame(tick);
  return true;
}
