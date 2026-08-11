import { gsap, ScrollTrigger } from "./scroll-engine";
import { prefersReducedMotion } from "./utils";

/** Simple word-splitter that doesn't depend on the SplitText plugin, so it
 * works identically whether or not that plugin is present in the bundle.
 * Walks child nodes directly (rather than flattening via textContent) so
 * <br> line breaks in the markup survive the split intact. */
function splitWords(el: Element): HTMLSpanElement[] {
  const originalNodes = Array.from(el.childNodes);
  el.textContent = "";
  const spans: HTMLSpanElement[] = [];

  const appendWord = (word: string) => {
    const outer = document.createElement("span");
    outer.style.display = "inline-block";
    outer.style.overflow = "hidden";
    outer.style.verticalAlign = "top";
    const inner = document.createElement("span");
    inner.style.display = "inline-block";
    inner.textContent = word;
    outer.appendChild(inner);
    el.appendChild(outer);
    spans.push(inner);
  };

  originalNodes.forEach((node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const parts = (node.textContent || "").split(/(\s+)/).filter((w) => w.length > 0);
      parts.forEach((part) => {
        if (/^\s+$/.test(part)) {
          el.appendChild(document.createTextNode(part));
        } else {
          appendWord(part);
        }
      });
    } else if (node.nodeType === Node.ELEMENT_NODE && (node as Element).tagName === "BR") {
      el.appendChild(document.createElement("br"));
    }
  });

  return spans;
}

/** Reveal headings word-by-word as they scroll into view. */
export function initSplitWordReveal(): void {
  const targets = document.querySelectorAll("[data-split-words]");
  if (prefersReducedMotion()) {
    targets.forEach((t) => t.classList.add("is-visible"));
    return;
  }

  targets.forEach((el) => {
    const inners = splitWords(el);
    gsap.set(inners, { yPercent: 110, opacity: 0 });

    ScrollTrigger.create({
      trigger: el,
      start: "top 85%",
      once: true,
      onEnter: () => {
        gsap.to(inners, {
          yPercent: 0,
          opacity: 1,
          duration: 0.9,
          ease: "power4.out",
          stagger: 0.045,
        });
      },
    });
  });
}

/** Fade/rise-in reveal for hero content, run once the loader finishes. */
export function revealHero(): void {
  const items = document.querySelectorAll("[data-reveal-text]");
  if (prefersReducedMotion()) {
    items.forEach((i) => ((i as HTMLElement).style.opacity = "1"));
    return;
  }
  gsap.set(items, { opacity: 0, y: 28 });
  gsap.to(items, {
    opacity: 1,
    y: 0,
    duration: 1.1,
    ease: "power3.out",
    stagger: 0.12,
    delay: 0.1,
  });

  // hero title lines specifically clip-reveal from below
  const lines = document.querySelectorAll(".hero-title .line");
  gsap.set(lines, { yPercent: 100 });
  gsap.to(lines, {
    yPercent: 0,
    duration: 1.2,
    ease: "power4.out",
    stagger: 0.1,
    delay: 0.15,
  });
}
