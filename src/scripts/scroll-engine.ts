import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { prefersReducedMotion } from "./utils";

gsap.registerPlugin(ScrollTrigger);

let lenis: Lenis | null = null;

/**
 * Sets up Lenis smooth scroll wired into GSAP's ticker, so ScrollTrigger
 * and Lenis share one animation frame instead of fighting over scroll
 * position. Fully skipped under prefers-reduced-motion — the page falls
 * back to native scrolling and simple, short fades (handled per-section).
 */
export function initScrollEngine(): void {
  if (prefersReducedMotion()) {
    ScrollTrigger.config({ ignoreMobileResize: true });
    return;
  }

  lenis = new Lenis({
    duration: 1.1,
    easing: (t: number) => 1 - Math.pow(1 - t, 3),
    smoothWheel: true,
    touchMultiplier: 1.4,
  });

  lenis.on("scroll", ScrollTrigger.update);

  gsap.ticker.add((time) => {
    lenis?.raf(time * 1000);
  });
  gsap.ticker.lagSmoothing(0);

  // Any in-page anchor should route through Lenis, not native jump-scroll.
  document.querySelectorAll('a[href^="#"]').forEach((a) => {
    a.addEventListener("click", (e) => {
      const href = a.getAttribute("href");
      if (!href || href === "#") return;
      const target = document.querySelector(href);
      if (!target) return;
      e.preventDefault();
      lenis?.scrollTo(target as HTMLElement, { offset: -20, duration: 1.4 });
    });
  });
}

export function getLenis(): Lenis | null {
  return lenis;
}

export { gsap, ScrollTrigger };
