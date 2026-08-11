export const prefersReducedMotion = (): boolean =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export const isTouchDevice = (): boolean =>
  window.matchMedia("(hover: none), (pointer: coarse)").matches;

export const clamp = (min: number, val: number, max: number): number =>
  Math.max(min, Math.min(max, val));

export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/** Fires a callback once, on first genuine user interaction (needed to unlock AudioContext). */
export function onFirstInteraction(cb: () => void): void {
  const events = ["pointerdown", "keydown", "touchstart"];
  const handler = () => {
    events.forEach((e) => window.removeEventListener(e, handler));
    cb();
  };
  events.forEach((e) => window.addEventListener(e, handler, { once: true, passive: true }));
}

export function applyEnvironmentClasses(): void {
  const root = document.documentElement;
  if (isTouchDevice()) document.body.classList.add("is-touch");
  if (prefersReducedMotion()) document.body.classList.add("reduced-motion");

  window.matchMedia("(prefers-reduced-motion: reduce)").addEventListener("change", (e) => {
    document.body.classList.toggle("reduced-motion", e.matches);
  });

  root.classList.add("js-ready");
}
