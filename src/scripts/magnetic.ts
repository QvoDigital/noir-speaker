import gsap from "gsap";
import { isTouchDevice } from "./utils";

/**
 * Magnetic pull for anything marked [data-magnetic]: the element leans
 * toward the cursor within its own bounds, then springs back on leave.
 * Strength is tunable per-element via [data-magnetic-strength] (0–1).
 */
export function initMagnetic(): void {
  if (isTouchDevice()) return;

  const els = document.querySelectorAll<HTMLElement>("[data-magnetic]");

  els.forEach((el) => {
    const strength = parseFloat(el.dataset.magneticStrength || "0.35");
    const xTo = gsap.quickTo(el, "x", { duration: 0.5, ease: "power3.out" });
    const yTo = gsap.quickTo(el, "y", { duration: 0.5, ease: "power3.out" });

    el.addEventListener("pointermove", (e) => {
      const rect = el.getBoundingClientRect();
      const relX = e.clientX - (rect.left + rect.width / 2);
      const relY = e.clientY - (rect.top + rect.height / 2);
      xTo(relX * strength);
      yTo(relY * strength);
    });

    el.addEventListener("pointerleave", () => {
      xTo(0);
      yTo(0);
    });
  });
}

/**
 * Subtle cursor-tracked tilt for cards marked [data-tilt] — a light
 * perspective rotation, capped and eased, that reads as a physical object
 * catching light rather than a gimmick.
 */
export function initTilt(): void {
  if (isTouchDevice()) return;

  const cards = document.querySelectorAll<HTMLElement>("[data-tilt]");

  cards.forEach((card) => {
    const rotX = gsap.quickTo(card, "rotateX", { duration: 0.6, ease: "power3.out" });
    const rotY = gsap.quickTo(card, "rotateY", { duration: 0.6, ease: "power3.out" });
    const lift = gsap.quickTo(card, "y", { duration: 0.6, ease: "power3.out" });

    card.style.transformPerspective = "900px";
    card.style.transformStyle = "preserve-3d";

    card.addEventListener("pointermove", (e) => {
      const rect = card.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width - 0.5;
      const py = (e.clientY - rect.top) / rect.height - 0.5;
      rotY(px * 8);
      rotX(py * -8);
      lift(-4);
    });

    card.addEventListener("pointerleave", () => {
      rotX(0);
      rotY(0);
      lift(0);
    });
  });
}
