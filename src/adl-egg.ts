// The ADL monogram in 3D, shown over the page. Shared file: keep it byte
// identical next to adl-mark.ts in four-site, h2h-site, reins-site and the
// portfolio. It loads only when it is opened (adl-press.ts), so the first
// load of a page does not carry it or three.js.
//
// The strokes follow the points of the mark (adl-mark.ts): a tube along each
// smooth run and a ball at each end and sharp corner, which gives the round
// caps and joins of the drawing. They are polished steel under a clear coat, with fine brushed
// lines, in a dark studio of soft boxes and strip lights. Now and then the
// picture glitches for a moment, and more when it opens. With reduced motion
// it neither turns nor glitches.
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { adlPoints } from "./adl-mark";
import "./adl-egg.css";

export type EggHooks = { lock?: () => void; unlock?: () => void; closed?: () => void };

// half the width of a stroke, in the mark's own units (2.22 across)
const R = 0.055;
// the centre of the mark in its own units
const MID = 1.11;
// radians a second of the idle turn
const TURN = 0.32;

// Any CSS colour in sRGB, read back from a 2D canvas (the pages use oklch and hsl).
function cssRgb(css: string): [number, number, number] {
  const c = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
  if (!c) return [0.05, 0.05, 0.05];
  c.fillStyle = css;
  c.fillRect(0, 0, 1, 1);
  const [r, g, b] = c.getImageData(0, 0, 1, 1).data;
  return [r / 255, g / 255, b / 255];
}

// The room the steel reflects: soft boxes above and in front, two tall strip
// lights at the sides and a thin one behind, all pure white, in a near black
// room. The strips draw
// the bright lines that run along the tubes and slide over them as it turns.
function studio(): THREE.Scene {
  const s = new THREE.Scene();
  const room = new THREE.Mesh(
    new THREE.SphereGeometry(60, 32, 16),
    new THREE.MeshBasicMaterial({ color: 0x0a0b0c, side: THREE.BackSide }),
  );
  s.add(room);
  const panel = (w: number, h: number, k: number, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k, k), side: THREE.DoubleSide }));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    s.add(m);
  };
  panel(24, 12, 2.4, -6, 30, 14); // the soft box overhead, a little to the front left
  panel(3, 40, 6.0, -30, 4, -8); // strip, left
  panel(3, 40, 5.0, 30, 2, -12); // strip, right
  panel(60, 1.4, 4.0, 0, 9, -34); // a thin line light behind
  panel(40, 10, 1.1, 0, -12, 34); // a dim card low in front, so faces turned to you are not black
  return s;
}

// A tileable patch of brushed metal: fine lines along the stroke (the u of a
// tube runs along it, the v around it), as roughness and as a faint relief.
function brushed(): { rough: THREE.CanvasTexture; normal: THREE.CanvasTexture } {
  const W = 8;
  const H = 128;
  const h = new Float32Array(H);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  // three octaves of noise across the lines
  for (const [step, gain] of [[1, 0.5], [3, 0.3], [9, 0.2]] as const) {
    const n = Math.ceil(H / step);
    const v = Array.from({ length: n }, rnd);
    for (let j = 0; j < H; j++) {
      const a = Math.floor(j / step);
      const t = (j % step) / step;
      h[j] += gain * (v[a % n] * (1 - t) + v[(a + 1) % n] * t);
    }
  }
  const canvas = (fill: (j: number) => [number, number, number]) => {
    const c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    const g = c.getContext("2d")!;
    const img = g.createImageData(W, H);
    for (let j = 0; j < H; j++) {
      const [r, gg, b] = fill(j);
      for (let i = 0; i < W; i++) img.data.set([r, gg, b, 255], (j * W + i) * 4);
    }
    g.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 4;
    return t;
  };
  const rough = canvas((j) => {
    const v = Math.round(255 * (0.6 + 0.3 * h[j]));
    return [v, v, v];
  });
  const normal = canvas((j) => {
    const dy = (h[(j + 1) % H] - h[(j + H - 1) % H]) * 2;
    const len = Math.hypot(dy, 1);
    return [128, Math.round(255 * (0.5 - (0.5 * dy) / len)), Math.round(255 * (0.5 + 0.5 / len))];
  });
  normal.colorSpace = THREE.NoColorSpace;
  return { rough, normal };
}

// A soft shadow on an unseen floor under the mark.
function shadowTexture(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const g = c.getContext("2d")!;
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  grad.addColorStop(0, "rgba(0,0,0,1)");
  grad.addColorStop(0.45, "rgba(0,0,0,0.45)");
  grad.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}

// The glitch: rows torn sideways, cool ghosts pulled apart, scanlines and
// a little grain. It only acts while amount is above zero.
const Glitch = {
  uniforms: { tDiffuse: { value: null }, amount: { value: 0 }, seed: { value: 0 } },
  vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform float amount; uniform float seed; varying vec2 vUv;
    float h(float n) { return fract(sin(n) * 43758.5453); }
    float h2(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main() {
      vec4 c = texture2D(tDiffuse, vUv);
      if (amount <= 0.0) { gl_FragColor = c; return; }
      vec2 uv = vUv;
      float rows = 14.0 + floor(h(seed) * 40.0);
      float row = floor(uv.y * rows);
      float r = h(row * 1.31 + seed * 7.7);
      uv.x += step(0.78, r) * (h(row * 2.17 + seed) - 0.5) * 0.05 * amount;
      float band = step(0.93, h(floor(uv.y * 120.0) + seed * 3.3));
      uv.x += band * (h(seed * 5.1) - 0.5) * 0.02 * amount;
      float split = (0.0015 + 0.004 * h(seed * 3.1)) * amount;
      vec4 g = texture2D(tDiffuse, uv);
      // two ghosts pulled apart, tinted cool blue and violet only, behind the picture
      vec4 ga = texture2D(tDiffuse, uv + vec2(split, 0.0)) * vec4(0.45, 0.75, 1.0, 1.0);
      vec4 gb = texture2D(tDiffuse, uv - vec2(split, 0.0)) * vec4(0.7, 0.55, 1.0, 1.0);
      vec4 o = g + (1.0 - g.a) * 0.55 * (ga + gb * (1.0 - ga.a));
      o.rgb *= 1.0 - 0.18 * amount * (0.5 + 0.5 * sin(gl_FragCoord.y * 3.14159));
      o.rgb += (h2(gl_FragCoord.xy + seed * 91.0) - 0.5) * 0.08 * amount * o.a;
      gl_FragColor = o;
    }`,
};

/** Opens the monogram. Returns false, and changes nothing, without WebGL. */
export function openEgg(trigger: HTMLElement, hooks: EggHooks = {}): boolean {
  // The context is asked for first, so a browser without WebGL 2 gets
  // nothing and three.js has no failure to log.
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("webgl2", { antialias: false, alpha: true });
  if (!context) return false;
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, context, antialias: false, alpha: true });
  } catch {
    return false;
  }
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const touch = matchMedia("(pointer: coarse)").matches;
  renderer.setPixelRatio(Math.min(devicePixelRatio, touch ? 1.5 : 2));
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x000000, 0);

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

  // a light page gets a softer shadow
  const [br, bg, bb] = cssRgb(getComputedStyle(dialog).backgroundColor);
  const light = 0.2126 * br + 0.7152 * bg + 0.0722 * bb > 0.5;

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = studio();
  const env = pmrem.fromScene(room, 0.03).texture;
  pmrem.dispose();
  room.traverse((o) => {
    if (o instanceof THREE.Mesh) {
      o.geometry.dispose();
      (o.material as THREE.Material).dispose();
    }
  });
  scene.environment = env;
  const key = new THREE.DirectionalLight(0xffffff, 2.2);
  key.position.set(-3, 4, 5);
  const rim = new THREE.DirectionalLight(0xffffff, 2.6);
  rim.position.set(3, 1.5, -3);
  scene.add(key, rim);

  // polished steel under a clear coat, the brushed lines running along each stroke
  const { rough, normal } = brushed();
  const material = new THREE.MeshPhysicalMaterial({
    color: 0xd2d5da,
    metalness: 1,
    roughness: 0.4,
    roughnessMap: rough,
    normalMap: normal,
    normalScale: new THREE.Vector2(0.06, 0.06),
    clearcoat: 1,
    clearcoatRoughness: 0.04,
    anisotropy: 0.5,
    anisotropyRotation: 0,
    envMapIntensity: 1.15,
  });

  // One tube along each smooth run of a line, so the brushed lines and the
  // highlights flow through the curves, and a ball at each end and at each
  // sharp corner for the round caps and joins of the drawing.
  const at = ([x, y]: [number, number]) => new THREE.Vector3(x - MID, MID - y, 0);
  const runs: THREE.Vector3[][] = [];
  const joints: THREE.Vector3[] = [];
  for (const line of adlPoints()) {
    const pts = line.map(at).filter((p, i, a) => i === 0 || p.distanceToSquared(a[i - 1]) > 1e-8);
    let run = [pts[0]];
    joints.push(pts[0]);
    for (let i = 1; i < pts.length; i++) {
      run.push(pts[i]);
      const next = pts[i + 1];
      // a turn of more than 25 degrees ends the run
      const sharp = next && pts[i].clone().sub(pts[i - 1]).normalize().dot(next.clone().sub(pts[i]).normalize()) < Math.cos(THREE.MathUtils.degToRad(25));
      if (!next || sharp) {
        runs.push(run);
        joints.push(pts[i]);
        run = [pts[i]];
      }
    }
  }
  const tubeGeos = runs.map((run) => {
    const path = new THREE.CurvePath<THREE.Vector3>();
    for (let i = 1; i < run.length; i++) path.add(new THREE.LineCurve3(run[i - 1], run[i]));
    return new THREE.TubeGeometry(path, Math.max(8, (run.length - 1) * 6), R, 40, false);
  });
  const ballGeo = new THREE.SphereGeometry(R, 40, 24);
  // the balls are too small for the brushed lines, so they are plain polished steel
  const ballMat = material.clone();
  ballMat.roughnessMap = null;
  ballMat.normalMap = null;
  ballMat.roughness = 0.22;
  const balls = new THREE.InstancedMesh(ballGeo, ballMat, joints.length);
  const m = new THREE.Matrix4();
  joints.forEach((p, i) => balls.setMatrixAt(i, m.makeTranslation(p)));
  const mark = new THREE.Group();
  mark.add(...tubeGeos.map((g) => new THREE.Mesh(g, material)), balls);
  scene.add(mark);

  const shadowTex = shadowTexture();
  const shadowGeo = new THREE.PlaneGeometry(3.4, 1.1);
  const shadowMat = new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: light ? 0.22 : 0.6, color: 0x000000 });
  const shadow = new THREE.Mesh(shadowGeo, shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = -MID - 0.32;
  scene.add(shadow);

  // a click outside this sphere closes the overlay
  const bounds = new THREE.Sphere(new THREE.Vector3(), Math.hypot(MID, MID) + R);

  // the picture: drawn with 4x multisampling, toned, then the glitch on top
  const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples: 4 });
  const composer = new EffectComposer(renderer, target);
  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
  const output = new OutputPass();
  const glitch = new ShaderPass(Glitch);
  composer.addPass(new RenderPass(scene, camera));
  composer.addPass(output);
  composer.addPass(glitch);

  const fit = () => {
    const w = innerWidth;
    const h = innerHeight;
    renderer.setSize(w, h, false);
    composer.setPixelRatio(renderer.getPixelRatio());
    composer.setSize(w, h);
    camera.aspect = w / h;
    // the whole mark fits the shorter side, with room around it, seen a little from above
    const half = THREE.MathUtils.degToRad(camera.fov / 2);
    const dist = (bounds.radius * 1.4) / Math.sin(half) / Math.min(1, camera.aspect);
    const tilt = THREE.MathUtils.degToRad(7);
    camera.position.set(0, Math.sin(tilt) * dist, Math.cos(tilt) * dist);
    camera.lookAt(0, -0.08, 0);
    camera.updateProjectionMatrix();
    draw();
  };

  // turn: a slow idle turn, and the pointer or the arrow keys turn it by hand
  let yaw = reduce ? 0 : -0.55;
  let pitch = 0;
  let raf = 0;
  let last = 0;
  let clock = 0;
  let dragging = false;
  let moved = 0;
  let px = 0;
  let py = 0;
  const draw = () => {
    mark.rotation.set(pitch + (reduce ? 0 : Math.sin(clock * 0.5) * 0.06), yaw, 0);
    composer.render();
  };

  // glitch timing: a strong burst as it opens, then a short one every few seconds
  const rand = (a: number, b: number) => a + Math.random() * (b - a);
  let burst = { from: 0, len: 520, strength: 0.85, opening: true };
  let next = rand(3500, 7000);
  let step = -1;
  const glitchAt = (t: number) => {
    if (t > next) {
      burst = { from: t, len: rand(120, 320), strength: rand(0.35, 0.7), opening: false };
      next = t + burst.len + rand(4000, 9000);
    }
    const p = (t - burst.from) / burst.len;
    if (p < 0 || p >= 1) return 0;
    // a new tear every 50 ms, some of them quiet
    const k = Math.floor((t - burst.from) / 50);
    if (k !== step) {
      step = k;
      glitch.uniforms.seed.value = Math.random() * 100;
    }
    const flicker = Math.sin(k * 12.9898 + burst.from) > -0.3 ? 1 : 0.2;
    return burst.strength * flicker * (burst.opening ? (1 - p) ** 1.4 : 1);
  };
  const tick = (t: number) => {
    raf = requestAnimationFrame(tick);
    const dt = last ? Math.min(0.05, (t - last) / 1000) : 0;
    last = t;
    clock += dt;
    if (!dragging) yaw += dt * TURN;
    const a = glitchAt(t - t0);
    glitch.uniforms.amount.value = a;
    if ((a > 0) !== (dialog.dataset.glitch === "1")) dialog.dataset.glitch = a > 0 ? "1" : "0";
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
    for (const g of tubeGeos) g.dispose();
    ballGeo.dispose();
    balls.dispose();
    material.dispose();
    ballMat.dispose();
    rough.dispose();
    normal.dispose();
    shadowGeo.dispose();
    shadowMat.dispose();
    shadowTex.dispose();
    env.dispose();
    glitch.dispose();
    output.dispose();
    composer.dispose();
    target.dispose();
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
  const t0 = performance.now();
  fit();
  if (!reduce) raf = requestAnimationFrame(tick);
  return true;
}
