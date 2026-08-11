import { gsap } from "./scroll-engine";

export function initFinishSelector(): void {
  const swatches = document.querySelectorAll<HTMLButtonElement>(".swatch");
  const img = document.getElementById("finish-img") as HTMLImageElement | null;
  const glow = document.querySelector<HTMLElement>(".finish-glow");
  const nameEl = document.getElementById("finish-current-name");
  const descEl = document.getElementById("finish-current-desc");
  if (!swatches.length || !img) return;

  let switching = false;

  swatches.forEach((swatch) => {
    swatch.addEventListener("click", () => {
      if (switching || swatch.getAttribute("aria-checked") === "true") return;
      switching = true;

      swatches.forEach((s) => s.setAttribute("aria-checked", "false"));
      swatch.setAttribute("aria-checked", "true");

      const newSrc = swatch.dataset.img;
      const swatchColor = swatch.style.getPropertyValue("--swatch");

      if (glow) glow.style.setProperty("--swatch-glow", swatchColor);

      gsap.to(img, {
        opacity: 0,
        duration: 0.25,
        ease: "power2.in",
        onComplete: () => {
          if (newSrc) img.src = newSrc;
          if (nameEl) nameEl.textContent = swatch.dataset.name || "";
          if (descEl) descEl.textContent = swatch.dataset.desc || "";
          gsap.to(img, {
            opacity: 1,
            duration: 0.4,
            ease: "power2.out",
            onComplete: () => {
              switching = false;
            },
          });
        },
      });
    });
  });
}
