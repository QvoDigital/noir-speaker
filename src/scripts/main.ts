import "../styles/main.css";

import { applyEnvironmentClasses, prefersReducedMotion } from "./utils";
import { initLoader } from "./loader";
import { initCursor } from "./cursor";
import { initNav } from "./nav";
import { initMagnetic, initTilt } from "./magnetic";
import { initScrollEngine, ScrollTrigger } from "./scroll-engine";
import { initRevealScene } from "./scenes/reveal-scene";
import { initExplodedScene } from "./scenes/exploded-scene";
import { initParallax } from "./scenes/parallax";
import { initSplitWordReveal, revealHero } from "./text-reveal";
import { initFinishSelector } from "./finish-selector";
import { initSound } from "./sound";

document.body.classList.add("is-loading");
applyEnvironmentClasses();
initCursor();

function setupHeroVideo(): void {
  const video = document.getElementById("hero-video") as HTMLVideoElement | null;
  const fallback = document.querySelector<HTMLElement>(".hero-fallback");
  if (!video) return;

  if (prefersReducedMotion()) {
    // Respect the user's preference: show the still frame, never autoplay.
    video.pause();
    video.removeAttribute("autoplay");
    video.style.display = "none";
    if (fallback) fallback.style.zIndex = "0";
    return;
  }

  video.addEventListener("error", () => {
    video.style.display = "none";
    if (fallback) fallback.style.zIndex = "0";
  });

  // Video is set to preload="none" in markup to avoid competing with the
  // loader for bandwidth; kick off the real load once the loader is done.
  video.preload = "auto";
  video.load();
  video.play().catch(() => {
    // Autoplay blocked (rare with muted+playsinline, but handle gracefully)
    video.style.display = "none";
    if (fallback) fallback.style.zIndex = "0";
  });
}

function bootExperience(): void {
  initNav();
  initScrollEngine();
  revealHero();
  initSplitWordReveal();
  initMagnetic();
  initTilt();
  initRevealScene();
  initExplodedScene();
  initParallax();
  initFinishSelector();
  initSound();
  setupHeroVideo();

  window.addEventListener("load", () => ScrollTrigger.refresh());
  window.setTimeout(() => ScrollTrigger.refresh(), 600);
}

initLoader(bootExperience);
