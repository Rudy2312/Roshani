/**
 * Roshani Technologies – Leadership Showcase
 *
 * Progressive enhancement for #leadership (inside <section id="about">).
 * Profile name, designation and description are permanently visible and live
 * in index.html (DOM order = display order). This module only adds:
 *   - one portrait visible at a time, crossfading every ~4 s
 *   - previous / next buttons, segment indicators, "01 / 04" counter
 *   - autoplay pauses on hover, keyboard focus, hidden tab, off-screen
 *     and prefers-reduced-motion (no autoplay)
 *
 * There are NO timers: the active progress bar's CSS animation is the clock,
 * and `animationend` advances the slide, so duplicate timers cannot exist.
 * Initialisation is guarded and runs only once.
 */
(function () {
  "use strict";

  var INTERVAL_MS = 4000;

  function init() {
    var root = document.getElementById("leadership");
    if (!root || root.dataset.leadReady === "1") return;
    root.dataset.leadReady = "1";

    var frame = root.querySelector(".lead-frame");
    var slides = Array.prototype.slice.call(root.querySelectorAll(".lead-slide"));
    var segs = Array.prototype.slice.call(root.querySelectorAll(".lead-seg"));
    var segWrap = root.querySelector(".lead-segs");
    var bar = root.querySelector(".lead-bar");
    var count = root.querySelector(".lead-count b");
    var live = root.querySelector(".lead-live");
    var btnPrev = root.querySelector(".lead-prev");
    var btnNext = root.querySelector(".lead-next");
    if (!frame || slides.length < 2) return;

    var motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    var holds = new Set(); // reasons autoplay is currently paused
    var current = 0;

    root.style.setProperty("--lead-interval", INTERVAL_MS + "ms");
    segWrap.hidden = false;
    bar.hidden = false;

    function pad(n) {
      return n < 10 ? "0" + n : String(n);
    }

    function sync() {
      root.classList.toggle("is-paused", holds.size > 0);
      root.classList.toggle("is-playing", !motionQuery.matches);
    }

    function hold(reason) {
      if (holds.has(reason)) return;
      holds.add(reason);
      sync();
    }

    function release(reason) {
      if (!holds.has(reason)) return;
      holds.delete(reason);
      sync();
    }

    function show(index, announce) {
      var next = (index + slides.length) % slides.length;
      if (next === current) return;
      slides[current].classList.remove("is-active");
      slides[current].setAttribute("aria-hidden", "true");
      segs[current].classList.remove("is-active");
      segs[current].removeAttribute("aria-current");

      current = next;

      slides[current].classList.add("is-active");
      slides[current].removeAttribute("aria-hidden");
      segs[current].classList.add("is-active");
      segs[current].setAttribute("aria-current", "true");
      if (count) count.textContent = pad(current + 1);
      if (announce && live) live.textContent = slides[current].getAttribute("aria-label");
    }

    /* autoplay clock: progress bar finished -> next portrait */
    root.addEventListener("animationend", function (e) {
      if (e.animationName !== "lead-progress") return;
      if (holds.size > 0 || motionQuery.matches) return;
      show(current + 1, false);
    });

    /* manual navigation */
    btnNext.addEventListener("click", function () {
      show(current + 1, true);
    });
    btnPrev.addEventListener("click", function () {
      show(current - 1, true);
    });
    segs.forEach(function (seg) {
      seg.addEventListener("click", function () {
        show(Number(seg.dataset.index), true);
      });
    });
    root.addEventListener("keydown", function (e) {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        show(current + (e.key === "ArrowRight" ? 1 : -1), true);
      }
    });

    /* pause (not reveal) while the visitor is pointing at / focused in it */
    frame.addEventListener("pointerenter", function (e) {
      if (e.pointerType !== "touch") hold("hover");
    });
    frame.addEventListener("pointerleave", function () {
      release("hover");
    });
    root.addEventListener("focusin", function (e) {
      if (e.target.matches(":focus-visible")) hold("focus");
    });
    root.addEventListener("focusout", function (e) {
      if (!root.contains(e.relatedTarget)) release("focus");
    });

    /* pause when tab hidden or section off-screen */
    function onVisibility() {
      if (document.hidden) hold("hidden");
      else release("hidden");
    }
    document.addEventListener("visibilitychange", onVisibility);
    onVisibility();

    if ("IntersectionObserver" in window) {
      hold("offscreen");
      new IntersectionObserver(
        function (entries) {
          if (entries[entries.length - 1].isIntersecting) release("offscreen");
          else hold("offscreen");
        },
        { threshold: 0.25 }
      ).observe(root);
    }

    function onMotion() {
      root.classList.toggle("is-static", motionQuery.matches);
      sync();
    }
    if (motionQuery.addEventListener) motionQuery.addEventListener("change", onMotion);
    else if (motionQuery.addListener) motionQuery.addListener(onMotion);
    onMotion();

    root.classList.add("is-ready");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init, { once: true });
  } else {
    init();
  }
})();
