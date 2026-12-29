// The demo of the page: a toy REINS. A hand over the guitar sets the effect, the light ring
// shows it, each change goes over the radio as a pulse in the field, and the receiver's light
// shows that it hears the guitar. The numbers are the page's own, chosen to read well.

export type Rgb = [number, number, number];
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const BLACK: Rgb = [0, 0, 0];

const STEP_MS = 25; // how often the toy reads the hand
const SMOOTH = 0.25; // how quickly it follows the hand
export const NEAR = 10, FAR = 500; // mm: the effect runs from 0 at NEAR to full at FAR
const STILL = 100; // mm/s: slower than this is a still hand
const FAST = 1200; // mm/s: faster than this lights the tip of the ring white
export const RING = 16; // lights on the guitar's ring
const RAMP = [76, 255]; // the ring's lights, dim at the start to bright at the end
const STICK = 8; // lights on the receiver
const HEARD_MS = 1600; // the receiver shows the guitar for this long after the last change
const LINK_BREATH_MS = 750;
const IDLE_BREATH_MS = 2500;

export class Reins extends EventTarget {
  hand: number | null = null; // mm above the sensor, or no hand
  dist = 0; // the effect, 0 to 127
  private ema = -1;
  private prev = -1;
  private sent = "";
  private fast = false;
  private lastHeard = -1e9;

  constructor() {
    super();
    window.setInterval(() => this.step(), STEP_MS);
  }

  private step() {
    if (this.hand == null) return;
    this.prev = this.ema < 0 ? this.hand : this.ema;
    this.ema = this.ema < 0 ? this.hand : this.ema + SMOOTH * (this.hand - this.ema);
    this.dist = Math.round(clamp((this.ema - NEAR) / (FAR - NEAR), 0, 1) * 127);
    const speed = (Math.abs(this.ema - this.prev) * 1000) / STEP_MS;
    this.fast = speed > FAST;
    const sig = `${this.dist}:${speed < STILL ? 0 : Math.round(clamp(speed / 1500, 0, 1) * 127)}`;
    if (sig === this.sent) return;
    this.sent = sig;
    this.lastHeard = performance.now();
    this.dispatchEvent(new Event("packet"));
    this.dispatchEvent(new Event("change"));
  }
  setHand(mm: number | null) {
    this.hand = mm;
    if (mm == null) this.ema = -1;
  }

  /** The lights of the guitar's ring now. */
  ringPixels(_now = performance.now()): Rgb[] {
    const out: Rgb[] = Array.from({ length: RING }, () => BLACK);
    const lit = clamp(Math.floor((this.dist * RING + 63) / 127), 0, RING);
    for (let i = 0; i < lit; i++) {
      const b = lit > 1 ? RAMP[0] + ((RAMP[1] - RAMP[0]) * i) / (lit - 1) : 255;
      out[i] = [b, b, b];
    }
    if (this.fast && lit > 0) out[lit - 1] = [255, 255, 255];
    return out;
  }

  /** The lights of the receiver now: blue while it hears the guitar, a dim white at rest. */
  stickPixels(now = performance.now()): Rgb[] {
    const fill = (c: Rgb) => Array.from({ length: STICK }, () => c);
    if (now - this.lastHeard < HEARD_MS) {
      const b = 6 + (24 * (1 + Math.sin((now * 2 * Math.PI) / LINK_BREATH_MS))) / 2;
      return fill([0, b / 3, b]);
    }
    const b = 3 + (10 * (1 + Math.sin((now * 2 * Math.PI) / IDLE_BREATH_MS))) / 2;
    return fill([b, b, b]);
  }
}

export const reins = new Reins();
