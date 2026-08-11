import { gsap, ScrollTrigger } from "../scroll-engine";
import { prefersReducedMotion } from "../utils";

/**
 * Pinned "anatomy" scene. The generated exploded-view image scales in as
 * the seven-item component list lights up sequentially, keyed to scroll
 * progress in both directions — this is a genuine bidirectional sequence,
 * not a one-shot entrance animation.
 */
export function initExplodedScene(): void {
  const section = document.querySelector(".exploded");
  const img = document.getElementById("exploded-img");
  const items = Array.from(document.querySelectorAll<HTMLElement>("#exploded-list li"));
  if (!section || !img) return;

  if (prefersReducedMotion()) {
    items.forEach((li) => li.classList.add("is-active"));
    return;
  }

  gsap.fromTo(
    img,
    { scale: 0.8, y: 50, filter: "brightness(0.7)" },
    {
      scale: 1,
      y: 0,
      filter: "brightness(1)",
      ease: "none",
      scrollTrigger: {
        trigger: section,
        start: "top top",
        end: "bottom bottom",
        scrub: 0.6,
      },
    }
  );

  ScrollTrigger.create({
    trigger: section,
    start: "top top",
    end: "bottom bottom",
    scrub: true,
    onUpdate: (self) => {
      const activeIdx = Math.min(items.length - 1, Math.floor(self.progress * items.length));
      items.forEach((li, i) => li.classList.toggle("is-active", i <= activeIdx));
    },
  });
}
