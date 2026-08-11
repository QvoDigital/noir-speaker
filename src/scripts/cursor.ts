import { clamp, isTouchDevice, prefersReducedMotion } from "./utils";

interface Ember {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
}

/**
 * The site's signature interaction: a single warm "key light" that follows
 * the cursor, stretching into a directional streak with speed and easing
 * into a soft pool at rest — echoing the film-noir single-source lighting
 * used throughout the product photography. Built on Canvas2D (not WebGL)
 * for broad reliability; still fully reactive to position, velocity and
 * direction, and layered with a lagged ring + tight dot for precision.
 */
export function initCursor(): void {
  if (isTouchDevice()) return;

  const canvas = document.getElementById("cursor-light") as HTMLCanvasElement | null;
  const dot = document.getElementById("cursor-dot");
  const ring = document.getElementById("cursor-ring");
  if (!canvas || !dot || !ring) return;

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const reduced = prefersReducedMotion();

  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  let width = window.innerWidth;
  let height = window.innerHeight;

  const resize = () => {
    width = window.innerWidth;
    height = window.innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  window.addEventListener("resize", resize);

  // Raw pointer state
  let mx = width / 2;
  let my = height / 2;
  let hasMoved = false;

  // Smoothed / lagged positions for each layer (different lag = depth)
  let lightX = mx, lightY = my;
  let ringX = mx, ringY = my;
  let vx = 0, vy = 0;
  let prevMx = mx, prevMy = my;
  let speed = 0;

  const embers: Ember[] = [];

  document.addEventListener(
    "pointermove",
    (e) => {
      mx = e.clientX;
      my = e.clientY;
      hasMoved = true;
    },
    { passive: true }
  );

  document.addEventListener(
    "pointerdown",
    () => ring.classList.add("is-pressed"),
    { passive: true }
  );
  document.addEventListener(
    "pointerup",
    () => ring.classList.remove("is-pressed"),
    { passive: true }
  );

  // Hover-state detection for interactive elements
  const interactiveSelector =
    "a, button, [data-magnetic], .swatch, input[type='range'], [data-tilt]";
  document.addEventListener(
    "pointerover",
    (e) => {
      const target = e.target as Element | null;
      if (target?.closest(interactiveSelector)) {
        ring.classList.add("is-active");
      }
    },
    { passive: true }
  );
  document.addEventListener(
    "pointerout",
    (e) => {
      const target = e.target as Element | null;
      const related = (e as PointerEvent).relatedTarget as Element | null;
      if (target?.closest(interactiveSelector) && !related?.closest(interactiveSelector)) {
        ring.classList.remove("is-active");
      }
    },
    { passive: true }
  );

  document.body.classList.add("cursor-ready");

  function spawnEmber(x: number, y: number, sp: number) {
    if (embers.length > 40) return;
    const angle = Math.atan2(vy, vx) + Math.PI + (Math.random() - 0.5) * 0.9;
    const force = clamp(0.3, sp * 0.04, 3.2);
    embers.push({
      x,
      y,
      vx: Math.cos(angle) * force * (0.4 + Math.random() * 0.6),
      vy: Math.sin(angle) * force * (0.4 + Math.random() * 0.6) - 0.15,
      life: 0,
      maxLife: 40 + Math.random() * 30,
      size: 1 + Math.random() * 2.2,
    });
  }

  function frame() {
    // velocity from raw pointer deltas (direction + speed)
    vx = mx - prevMx;
    vy = my - prevMy;
    prevMx = mx;
    prevMy = my;
    speed = Math.min(Math.hypot(vx, vy), 90);

    // layered easing = parallax depth: light lags most, ring less, dot none
    lightX += (mx - lightX) * 0.11;
    lightY += (my - lightY) * 0.11;
    ringX += (mx - ringX) * 0.22;
    ringY += (my - ringY) * 0.22;

    dot.style.transform = `translate3d(${mx}px, ${my}px, 0)`;
    ring.style.transform = `translate3d(${ringX}px, ${ringY}px, 0)`;

    ctx.clearRect(0, 0, width, height);

    if (hasMoved) {
      const baseRadius = 190 + Math.min(speed * 2.2, 160);
      const stretch = 1 + Math.min(speed * 0.018, 1.3);
      const angle = Math.atan2(vy, vx);

      ctx.save();
      ctx.translate(lightX, lightY);
      ctx.rotate(angle);
      ctx.scale(stretch, 1 / Math.sqrt(stretch));

      const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, baseRadius);
      grad.addColorStop(0, "rgba(230, 196, 115, 0.32)");
      grad.addColorStop(0.35, "rgba(201, 162, 75, 0.16)");
      grad.addColorStop(0.7, "rgba(138, 74, 46, 0.05)");
      grad.addColorStop(1, "rgba(138, 74, 46, 0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, baseRadius, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // tight hot core
      const core = ctx.createRadialGradient(lightX, lightY, 0, lightX, lightY, 26);
      core.addColorStop(0, "rgba(255, 238, 200, 0.35)");
      core.addColorStop(1, "rgba(255, 238, 200, 0)");
      ctx.fillStyle = core;
      ctx.beginPath();
      ctx.arc(lightX, lightY, 26, 0, Math.PI * 2);
      ctx.fill();

      if (!reduced && speed > 6 && Math.random() < 0.7) {
        spawnEmber(mx, my, speed);
      }
    }

    for (let i = embers.length - 1; i >= 0; i--) {
      const em = embers[i];
      em.life++;
      em.x += em.vx;
      em.y += em.vy;
      em.vy += 0.01;
      const t = em.life / em.maxLife;
      if (t >= 1) {
        embers.splice(i, 1);
        continue;
      }
      const alpha = (1 - t) * 0.55;
      ctx.beginPath();
      ctx.fillStyle = `rgba(230, 196, 115, ${alpha})`;
      ctx.arc(em.x, em.y, em.size * (1 - t * 0.4), 0, Math.PI * 2);
      ctx.fill();
    }

    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}
