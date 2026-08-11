import { clamp } from "./utils";

const COPY_STEPS = [
  "Tuning the dark",
  "Seating the driver",
  "Polishing the brass",
  "Finding the light",
];

/**
 * Drives the loading screen. Tracks real progress against the assets the
 * page actually needs (hero poster + hero image), with a floor/ceiling so
 * the sequence never flashes instantly nor hangs indefinitely on a slow
 * network or a failed video request.
 */
export function initLoader(onDone: () => void): void {
  const loader = document.getElementById("loader");
  const fill = document.getElementById("loader-fill");
  const pct = document.getElementById("loader-pct");
  const copyEl = document.getElementById("loader-copy");

  if (!loader || !fill || !pct || !copyEl) {
    onDone();
    return;
  }

  let progress = 0;
  let realProgress = 0;
  let finished = false;
  let copyIndex = 0;

  const setProgress = (val: number) => {
    progress = clamp(0, val, 100);
    fill.style.width = `${progress}%`;
    pct.textContent = String(Math.round(progress)).padStart(2, "0");
  };

  const copyTimer = window.setInterval(() => {
    copyIndex = (copyIndex + 1) % COPY_STEPS.length;
    copyEl.textContent = COPY_STEPS[copyIndex];
  }, 900);

  // Track real network progress of the assets the hero needs first.
  const assets = [
    "/assets/images/product-hero-34.webp",
    "/assets/video/hero-reveal-poster.jpg",
  ];

  const trackedTotal = assets.length;
  let trackedLoaded = 0;

  assets.forEach((src) => {
    const img = new Image();
    const mark = () => {
      trackedLoaded += 1;
      realProgress = (trackedLoaded / trackedTotal) * 100;
    };
    img.onload = mark;
    img.onerror = mark; // don't block the experience on one bad asset
    img.src = src;
  });

  // Smoothly animate the visible bar toward whatever the real progress is,
  // with a gentle minimum crawl so it never looks frozen.
  let raf = 0;
  const tick = () => {
    const target = Math.max(realProgress, progress + 0.6);
    setProgress(lerpTo(progress, Math.min(target, 97), 0.09));
    if (progress < 97 && !finished) {
      raf = requestAnimationFrame(tick);
    }
  };
  raf = requestAnimationFrame(tick);

  const finish = () => {
    if (finished) return;
    finished = true;
    cancelAnimationFrame(raf);
    window.clearInterval(copyTimer);
    setProgress(100);
    copyEl.textContent = "Welcome in";

    window.setTimeout(() => {
      loader.classList.add("is-hidden");
      document.body.classList.remove("is-loading");
      onDone();
      window.setTimeout(() => loader.remove(), 1000);
    }, 420);
  };

  // Minimum stage time (cinematic pacing) + hard ceiling (never trap the user).
  const minTimer = window.setTimeout(() => {
    if (trackedLoaded >= trackedTotal) finish();
    else {
      const poll = window.setInterval(() => {
        if (trackedLoaded >= trackedTotal) {
          window.clearInterval(poll);
          finish();
        }
      }, 100);
    }
  }, 1400);

  const maxTimer = window.setTimeout(finish, 4500);

  window.addEventListener(
    "beforeunload",
    () => {
      window.clearTimeout(minTimer);
      window.clearTimeout(maxTimer);
    },
    { once: true }
  );
}

function lerpTo(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}
