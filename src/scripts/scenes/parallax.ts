import { gsap, ScrollTrigger } from "../scroll-engine";
import { prefersReducedMotion } from "../utils";

/** Generic gentle parallax + fade-in for section media that isn't part of
 * a dedicated pinned scene (benefit textures, CTA background, press). */
export function initParallax(): void {
  if (prefersReducedMotion()) return;

  gsap.utils.toArray<HTMLElement>(".cta-bg").forEach((el) => {
    gsap.to(el, {
      yPercent: 12,
      ease: "none",
      scrollTrigger: {
        trigger: el.closest(".cta"),
        start: "top bottom",
        end: "bottom top",
        scrub: true,
      },
    });
  });

  gsap.utils.toArray<HTMLElement>(".benefit-media").forEach((el) => {
    gsap.fromTo(
      el,
      { yPercent: -6 },
      {
        yPercent: 6,
        ease: "none",
        scrollTrigger: {
          trigger: el.closest(".benefit-card"),
          start: "top bottom",
          end: "bottom top",
          scrub: true,
        },
      }
    );
  });

  // Section-level fade/rise entrances for content that isn't pinned.
  const fadeGroups = [
    ".benefit-card",
    ".spec-row",
    ".press-quote",
    ".finish-stage",
    ".sound-stage",
  ];

  fadeGroups.forEach((sel) => {
    const els = gsap.utils.toArray<HTMLElement>(sel);
    els.forEach((el, i) => {
      gsap.fromTo(
        el,
        { opacity: 0, y: 36 },
        {
          opacity: 1,
          y: 0,
          duration: 0.9,
          ease: "power3.out",
          delay: (i % 3) * 0.06,
          scrollTrigger: {
            trigger: el,
            start: "top 88%",
            toggleActions: "play none none reverse",
          },
        }
      );
    });
  });
}
