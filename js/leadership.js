/**
 * Roshani Technologies – Leadership Showcase
 *
 * Progressive enhancement for #leadership (inside <section id="about">).
 * The slides, names and designations live in index.html (DOM order = display
 * order). This module only adds behaviour:
 *   - one portrait visible at a time, crossfading every ~4 s
 *   - hover / tap / keyboard focus reveals the profile overlay
 *   - autoplay pauses on hover, reveal, keyboard focus, hidden tab,
 *     off-screen, manual pause, and prefers-reduced-motion
 *
 * There are NO timers: the active progress bar's CSS animation is the clock,
 * and `animationend` advances the slide. Pausing = animation-play-state, so a
 * duplicate timer can't exist. Initialisation is guarded and runs only once.
 */
(function () {
  "use strict";

  var INTERVAL_MS = 4000;
  var REVEAL_HOLDS = ["hover", "touch", "key", "focus"];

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
    var btnToggle = root.querySelector(".lead-toggle");
    if (!frame || slides.length < 2) return;

    var motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    var holds = new Set(); // reasons autoplay is currently paused
    var current = 0;
    var lastPointerType = "mouse";

    root.style.setProperty("--lead-interval", INTERVAL_MS + "ms");
    segWrap.hidden = false;
    bar.hidden = false;

    function pad(n) {
      return n < 10 ? "0" + n : String(n);
    }

    function isRevealed() {
      return REVEAL_HOLDS.some(function (h) {
        return holds.has(h);
      });
    }

    function sync() {
      var paused = holds.size > 0;
      root.classList.toggle("is-revealed", isRevealed());
      root.classList.toggle("is-paused", paused);
      root.classList.toggle("is-playing", !motionQuery.matches);
      var user = holds.has("user");
      if (btnToggle) {
        btnToggle.setAttribute("aria-pressed", String(user));
        btnToggle.setAttribute("aria-label", user ? "Play automatic slideshow" : "Pause automatic slideshow");
      }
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

    /* ---- autoplay clock: progress bar finished -> next portrait -------- */
    root.addEventListener("animationend", function (e) {
      if (e.animationName !== "lead-progress") return;
      if (holds.size > 0 || motionQuery.matches) return;
      show(current + 1, false);
    });

    /* ---- manual navigation -------------------------------------------- */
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
    if (btnToggle) {
      btnToggle.addEventListener("click", function () {
        if (holds.has("user")) release("user");
        else hold("user");
      });
    }

    root.addEventListener("keydown", function (e) {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      var onButton = e.target.closest && e.target.closest("button");
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        show(current + (e.key === "ArrowRight" ? 1 : -1), true);
      } else if (e.key === "Home" && !onButton) {
        e.preventDefault();
        show(0, true);
      } else if (e.key === "End" && !onButton) {
        e.preventDefault();
        show(slides.length - 1, true);
      } else if (e.key === "Escape") {
        release("touch");
        release("key");
        release("focus");
      } else if ((e.key === "Enter" || e.key === " ") && e.target === frame) {
        e.preventDefault();
        if (holds.has("key")) release("key");
        else hold("key");
      }
    });

    /* ---- hover (mouse/pen) and tap (touch) reveal --------------------- */
    frame.addEventListener("pointerdown", function (e) {
      lastPointerType = e.pointerType || "mouse";
    });
    frame.addEventListener("pointerenter", function (e) {
      if (e.pointerType === "touch") return;
      hold("hover");
    });
    frame.addEventListener("pointerleave", function (e) {
      if (e.pointerType === "touch") return;
      release("hover");
    });
    frame.addEventListener("click", function () {
      if (lastPointerType !== "touch") return;
      if (holds.has("touch")) release("touch");
      else hold("touch");
    });
    document.addEventListener("pointerdown", function (e) {
      if (holds.has("touch") && !root.contains(e.target)) release("touch");
    });

    /* ---- keyboard focus ------------------------------------------------ */
    frame.addEventListener("focus", function () {
      if (frame.matches(":focus-visible")) hold("focus");
    });
    frame.addEventListener("blur", function () {
      release("focus");
      release("key");
    });
    root.addEventListener("focusin", function (e) {
      if (e.target !== frame && e.target.matches(":focus-visible")) hold("focus-nav");
    });
    root.addEventListener("focusout", function (e) {
      if (!root.contains(e.relatedTarget)) release("focus-nav");
    });

    /* ---- pause when tab hidden or section off-screen ------------------- */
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
          var visible = entries[entries.length - 1].isIntersecting;
          if (visible) release("offscreen");
          else hold("offscreen");
        },
        { threshold: 0.25 }
      ).observe(root);
    }

    /* ---- reduced motion: no autoplay -------------------------------- */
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
