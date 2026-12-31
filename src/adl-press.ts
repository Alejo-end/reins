// The trigger of the 3D monogram. Shared file: keep it byte identical next
// to adl-mark.ts in four-site, h2h-site, reins-site and the portfolio.
//
// Four presses on the mark within two seconds open it in 3D: a click, a tap,
// Enter or Space. The 3D code and three.js load only then (adl-egg.ts).
import type { EggHooks } from "./adl-egg";

/** Listens on the mark. Returns a function that stops listening. */
export function adlPress(mark: HTMLElement, hooks: EggHooks = {}): () => void {
  let presses: number[] = [];
  let open = false;
  const closed = () => {
    open = false;
    hooks.closed?.();
  };
  const press = () => {
    const now = performance.now();
    presses = presses.filter((t) => now - t < 2000);
    presses.push(now);
    if (presses.length < 4 || open) return;
    presses = [];
    open = true;
    import("./adl-egg")
      .then((m) => m.openEgg(mark, { ...hooks, closed }) || closed())
      .catch(closed);
  };
  const key = (e: KeyboardEvent) => {
    if ((e.key !== "Enter" && e.key !== " ") || e.repeat) return;
    e.preventDefault();
    press();
  };
  mark.addEventListener("click", press);
  mark.addEventListener("keydown", key);
  return () => {
    mark.removeEventListener("click", press);
    mark.removeEventListener("keydown", key);
  };
}
