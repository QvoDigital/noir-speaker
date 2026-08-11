import { gsap, ScrollTrigger } from "../scroll-engine";
import { prefersReducedMotion } from "../utils";

/**
 * Pinned "reveal" scene. Sticky positioning (CSS) holds the layout in
 * place while a scrubbed timeline ties the product image and headline
 * directly to scroll position — scrolling back up runs the whole sequence
 * in reverse, exactly as it does forward.
 */
export function initRevealScene(): void {
  const section = document.querySelector(".reveal");
  const img = document.getElementById("reveal-img");
  const lines = document.querySelectorAll(".reveal-title span[data-split-line]");
  if (!section || !img) return;

  if (prefersReducedMotion()) {
    lines.forEach((l) => ((l as HTMLElement).style.transform = "none"));
    return;
  }

  gsap.set(lines, { yPercent: 100 });

  const tl = gsap.timeline({
    scrollTrigger: {
      trigger: section,
      start: "top top",
      end: "bottom bottom",
      scrub: 0.6,
    },
  });

  tl.fromTo(
    img,
    { scale: 1.16, filter: "brightness(0.4) saturate(0.75)" },
    { scale: 1.0, filter: "brightness(1) saturate(1)", ease: "none" },
    0
  ).fromTo(
    lines,
    { yPercent: 100 },
    { yPercent: 0, ease: "none", stagger: 0.35 },
    0.05
  );
}
