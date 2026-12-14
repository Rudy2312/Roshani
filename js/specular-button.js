/**
 * Roshani Technologies – SpecularButton Component (Vanilla JS)
 */

(function (RT) {
  "use strict";

  const trackedButtons = new Map();
  let pointerListenerAttached = false;
  let pendingMove = null;
  let moveRaf = 0;

  function flushPointerMove() {
    moveRaf = 0;
    const e = pendingMove;
    pendingMove = null;
    if (!e) return;

    const gateOn = document.body && document.body.classList.contains("gate-on");
    const gateEl = gateOn ? document.getElementById("gate") : null;

    trackedButtons.forEach((opts, el) => {
      if (!el.isConnected) {
        trackedButtons.delete(el);
        return;
      }
      if (!opts.followMouse) return;
      if (gateOn && (!gateEl || !gateEl.contains(el))) return;

      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return;

      const cx = r.left + r.width / 2;
      const cy = r.top + r.height / 2;
      const dist = Math.hypot(e.clientX - cx, e.clientY - cy);
      const prox = opts.proximity || 250;

      if (dist <= prox) {
        const xPct = ((e.clientX - r.left) / r.width) * 100;
        const yPct = ((e.clientY - r.top) / r.height) * 100;
        const factor = Math.max(opts.idleIntensity, 1 - (dist / prox) * (1 - opts.idleIntensity));
        el.style.setProperty("--sb-x", `${xPct.toFixed(1)}%`);
        el.style.setProperty("--sb-y", `${yPct.toFixed(1)}%`);
        el.style.setProperty("--sb-op", factor.toFixed(2));
      } else {
        el.style.setProperty("--sb-op", String(opts.idleIntensity));
      }
    });
  }

  function attachGlobalPointer() {
    if (pointerListenerAttached) return;
    pointerListenerAttached = true;

    window.addEventListener(
      "pointermove",
      (e) => {
        if (e.pointerType === "touch" || !trackedButtons.size) return;
        pendingMove = { clientX: e.clientX, clientY: e.clientY };
        if (!moveRaf) moveRaf = requestAnimationFrame(flushPointerMove);
      },
      { passive: true }
    );
  }

  RT.enhanceSpecularButton = function (el, options) {
    if (!el) return el;

    const opts = Object.assign(
      {
        size: "lg",
        radius: 18,
        tint: "#FFFDF7",
        tintOpacity: 0.08,
        textColor: "#FFFDF7",
        lineColor: "#F6F0E4",
        baseColor: "#244C3A",
        intensity: 1,
        idleIntensity: 0.35,
        shineSize: 10,
        shineFade: 34,
        thickness: 1.2,
        glow: 0.7,
        followMouse: true,
        proximity: 250,
        fullWidth: false,
      },
      options || {}
    );

    el.classList.add("specular-btn");
    if (opts.size === "lg") el.classList.add("specular-btn--lg");
    if (opts.fullWidth) el.classList.add("specular-btn--full");

    el.style.setProperty("--sb-radius", `${opts.radius}px`);
    el.style.setProperty("--sb-tint", opts.tint);
    el.style.setProperty("--sb-tint-op", String(opts.tintOpacity));
    el.style.setProperty("--sb-text", opts.textColor);
    el.style.setProperty("--sb-line", opts.lineColor);
    el.style.setProperty("--sb-base", opts.baseColor);
    el.style.setProperty("--sb-intensity", String(opts.intensity));
    el.style.setProperty("--sb-idle", String(opts.idleIntensity));
    el.style.setProperty("--sb-shine-size", `${opts.shineSize}%`);
    el.style.setProperty("--sb-shine-fade", `${opts.shineFade}%`);
    el.style.setProperty("--sb-thickness", `${opts.thickness}px`);
    el.style.setProperty("--sb-glow", String(opts.glow));

    if (!el.querySelector("span")) {
      const span = document.createElement("span");
      span.textContent = el.textContent;
      el.textContent = "";
      el.appendChild(span);
    }

    trackedButtons.set(el, opts);
    attachGlobalPointer();
    return el;
  };
})(window.RT);
