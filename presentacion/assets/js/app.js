/* RUTAPULSO — Presentación: navegación y animaciones */
(function () {
  "use strict";

  const slides = Array.from(document.querySelectorAll(".slide"));
  const total = slides.length;
  const fill = document.querySelector(".progress-fill");
  const counter = document.querySelector(".counter");
  const modules = Array.from(document.querySelectorAll(".rail-module"));

  // Construir dots del rail
  modules.forEach((mod, mi) => {
    const dots = mod.querySelector(".rail-dots");
    slides.forEach((s, si) => {
      if (Number(s.dataset.module) === mi) {
        const d = document.createElement("button");
        d.className = "rail-dot";
        d.setAttribute("aria-label", `Ir a la diapositiva ${si + 1}`);
        d.addEventListener("click", () => render(si));
        dots.appendChild(d);
      }
    });
    mod.querySelector(".rail-title").addEventListener("click", () => {
      const first = slides.findIndex((s) => Number(s.dataset.module) === mi);
      if (first >= 0) render(first);
    });
  });

  let current = 0;

  function render(index, opts = { animate: true }) {
    index = Math.max(0, Math.min(total - 1, index));
    const prev = current;
    current = index;

    slides.forEach((s, i) => {
      s.classList.remove("active", "leaving");
      if (i === index) {
        // reiniciar animaciones de revelado
        s.querySelectorAll("[data-reveal]").forEach((el) => {
          el.style.animation = "none";
          void el.offsetWidth;
          el.style.animation = "";
        });
        s.classList.add("active");
      } else if (i === prev && opts.animate && prev !== index) {
        s.classList.add("leaving");
        setTimeout(() => s.classList.remove("leaving"), 450);
      }
    });

    // Escalonar revelados
    slides[index].querySelectorAll("[data-reveal]").forEach((el, i) => {
      el.style.setProperty("--i", i);
    });

    // Rail
    modules.forEach((mod, mi) => {
      mod.classList.toggle("active", Number(slides[index].dataset.module) === mi);
    });
    document.querySelectorAll(".rail-dot").forEach((d) => d.classList.remove("active"));
    const activeMod = modules[Number(slides[index].dataset.module)];
    if (activeMod) {
      const dots = activeMod.querySelectorAll(".rail-dot");
      const pos = slides
        .slice(0, index)
        .filter((s) => Number(s.dataset.module) === Number(slides[index].dataset.module)).length;
      if (dots[pos]) dots[pos].classList.add("active");
    }

    fill.style.width = `${((index + 1) / total) * 100}%`;
    counter.textContent = `${String(index + 1).padStart(2, "0")} / ${String(total).padStart(2, "0")}`;
    try { localStorage.setItem("rutapulso-deck-slide", String(index)); } catch (_) {}
    animateCounters(slides[index]);
  }

  function next() { render(current + 1); }
  function prev() { render(current - 1); }

  // Teclado
  document.addEventListener("keydown", (e) => {
    if (["ArrowRight", "PageDown", " ", "Spacebar"].includes(e.key)) { e.preventDefault(); next(); }
    else if (["ArrowLeft", "PageUp"].includes(e.key)) { e.preventDefault(); prev(); }
    else if (e.key === "Home") { e.preventDefault(); render(0); }
    else if (e.key === "End") { e.preventDefault(); render(total - 1); }
    else if (e.key.toLowerCase() === "f") {
      document.querySelector(".deck-app").classList.toggle("focus");
    }
  });

  // Botones
  document.querySelector(".btn-prev").addEventListener("click", prev);
  document.querySelector(".btn-next").addEventListener("click", next);
  document.querySelector(".btn-focus").addEventListener("click", () => {
    document.querySelector(".deck-app").classList.toggle("focus");
  });

  // Swipe táctil
  let touchX = null;
  document.addEventListener("touchstart", (e) => { touchX = e.touches[0].clientX; }, { passive: true });
  document.addEventListener("touchend", (e) => {
    if (touchX === null) return;
    const dx = e.changedTouches[0].clientX - touchX;
    if (Math.abs(dx) > 60) (dx < 0 ? next : prev)();
    touchX = null;
  }, { passive: true });

  // Contadores animados ([data-count])
  function animateCounters(slide) {
    slide.querySelectorAll("[data-count]").forEach((el) => {
      const target = parseFloat(el.dataset.count);
      const prefix = el.dataset.prefix || "";
      const suffix = el.dataset.suffix || "";
      const decimals = (el.dataset.count.split(".")[1] || "").length;
      const dur = 1100;
      const t0 = performance.now();
      function tick(t) {
        const p = Math.min(1, (t - t0) / dur);
        const eased = 1 - Math.pow(1 - p, 3);
        el.textContent = prefix + (target * eased).toLocaleString("es", {
          minimumFractionDigits: decimals, maximumFractionDigits: decimals,
        }) + suffix;
        if (p < 1) requestAnimationFrame(tick);
      }
      requestAnimationFrame(tick);
    });
  }
  // Restaurar última posición
  let saved = 0;
  try { saved = Number(localStorage.getItem("rutapulso-deck-slide")) || 0; } catch (_) {}
  render(Math.min(saved, total - 1), { animate: false });
})();