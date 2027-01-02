/**
 * Roshani Technologies – Visual Effects, Animations & Interactive UI
 */

(function (RT) {
  "use strict";

  const { $, $$ } = RT;
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let mouseNormX = 0;
  let mouseNormY = 0;

  /* --------------------------------------------------------------------------
     Page Loader (Water Wave Fill)
     -------------------------------------------------------------------------- */
  function initLoader() {
    const ld = $("#ld");
    const lp = $("#lp");
    const waveFront = $("#ldWaveFront");
    const waveBack = $("#ldWaveBack");
    if (!ld || !lp) return;

    const path = (window.location.pathname || "/").replace(/\/+$/, "") || "/";
    const reducedMotion =
      window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const dashboardUrl = window.location.origin + "/dashboard";
    const referringPage = document.referrer.split(/[?#]/)[0];
    if (referringPage === dashboardUrl || referringPage.startsWith(dashboardUrl + "/") ||
        reducedMotion || (path !== "/" && path !== "/index.html")) {
      document.body.classList.remove("ld");
      ld.remove();
      return;
    }

    let loaded = document.readyState !== "loading";
    if (!loaded) {
      document.addEventListener("DOMContentLoaded", () => {
        loaded = true;
      }, { once: true });
    }
    setTimeout(() => {
      loaded = true;
    }, 1000);
    window.addEventListener("pageshow", (e) => {
      if (e.persisted && ld.parentNode) {
        document.body.classList.remove("ld");
        ld.remove();
      }
    });

    const buildWave = (pct, phase, amp) => {
      const yBase = 215 - (pct / 100) * 205;
      let d = `M 0 220 L 0 ${yBase.toFixed(1)}`;
      for (let x = 0; x <= 900; x += 30) {
        const y = yBase + Math.sin((x / 900) * Math.PI * 5 + phase) * amp;
        d += ` L ${x} ${y.toFixed(1)}`;
      }
      return d + " L 900 220 Z";
    };

    const t0 = performance.now();
    function step(t) {
      const p = Math.min((t - t0) / 6.5, loaded ? 100 : 90);
      const clamped = Math.max(0, p);
      lp.textContent = Math.round(clamped);
      ld.style.setProperty("--p", clamped + "%");

      if (waveFront && waveBack) {
        const phase = (t - t0) * 0.0055;
        const amp = clamped >= 99 ? 0 : 10 * (1 - clamped / 130);
        waveFront.setAttribute("d", buildWave(clamped, phase, amp));
        waveBack.setAttribute("d", buildWave(clamped, -phase * 0.8 + 1.4, amp * 1.15));
      }

      if (p >= 100) {
        ld.classList.add("out");
        document.body.classList.remove("ld");
        setTimeout(() => ld.remove(), 1200);
        return;
      }
      requestAnimationFrame(step);
    }
    requestAnimationFrame(step);
  }

  /* --------------------------------------------------------------------------
     Hero 3D CAD Wireframe Sphere (HiDPI, Detailed Rings & Viewport-Aware)
     -------------------------------------------------------------------------- */
  function initHeroCanvas() {
    if (document.documentElement.hasAttribute("data-machine")) return; // globe replaced by js/machine.js
    const cv = $("#cv");
    if (!cv) return;
    const g = cv.getContext("2d");
    if (!g) return;

    let W = 0;
    let H = 0;
    let dpr = 1;
    const COUNT = 130;
    const pts = [];
    for (let i = 0; i < COUNT; i++) {
      const a = i * 2.39996;
      const z = 1 - (2 * i) / COUNT;
      const r = Math.sqrt(1 - z * z);
      pts.push([Math.cos(a) * r, z, Math.sin(a) * r]);
    }

    // Precompute 3D great-circle ring samples (equatorial + 2 tilted CAD orbital rings)
    const RING_STEPS = 56;
    const rings = [
      { tiltX: 0, tiltZ: 0, color: "rgba(30,50,36,0.30)", scale: 1.04 },
      { tiltX: 1.05, tiltZ: 0.45, color: "rgba(196,85,47,0.34)", scale: 1.08 },
      { tiltX: -0.85, tiltZ: 1.15, color: "rgba(46,74,54,0.22)", scale: 1.02 },
    ].map((cfg) => {
      const coords = [];
      const cxT = Math.cos(cfg.tiltX);
      const sxT = Math.sin(cfg.tiltX);
      const czT = Math.cos(cfg.tiltZ);
      const szT = Math.sin(cfg.tiltZ);
      for (let k = 0; k <= RING_STEPS; k++) {
        const th = (k / RING_STEPS) * Math.PI * 2;
        const x0 = Math.cos(th) * cfg.scale;
        const y0 = 0;
        const z0 = Math.sin(th) * cfg.scale;
        const y1 = y0 * cxT - z0 * sxT;
        const z1 = y0 * sxT + z0 * cxT;
        const x2 = x0 * czT - y1 * szT;
        const y2 = x0 * szT + y1 * czT;
        coords.push([x2, y2, z1]);
      }
      return { coords, color: cfg.color };
    });

    function resizeCanvas() {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = cv.offsetWidth;
      H = cv.offsetHeight;
      cv.width = Math.round(W * dpr);
      cv.height = Math.round(H * dpr);
    }

    RT.resizeHeroCanvas = resizeCanvas;
    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);

    if (typeof ResizeObserver !== "undefined") {
      new ResizeObserver(resizeCanvas).observe(cv);
    }

    let heroVisible = true;
    let rafId = 0;

    function frame(t) {
      rafId = 0;
      if (W > 0 && H > 0 && heroVisible) {
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        g.clearRect(0, 0, W, H);

        const isDesktop = W > 960;
        const R = isDesktop ? Math.min(W * 0.23, H * 0.33) : Math.min(W * 0.34, H * 0.25);
        const cx = isDesktop ? W * 0.74 : W * 0.5;
        const cy = isDesktop ? H * 0.5 : H * 0.34;
        const a = t / 4200 + mouseNormX * 0.9;
        const b = mouseNormY * 0.75 + 0.25;
        const cosA = Math.cos(a);
        const sinA = Math.sin(a);
        const cosB = Math.cos(b);
        const sinB = Math.sin(b);

        // 1. Project geodesic sphere points
        const projected = new Array(COUNT);
        for (let i = 0; i < COUNT; i++) {
          const p = pts[i];
          const x = p[0] * cosA - p[2] * sinA;
          const z0 = p[0] * sinA + p[2] * cosA;
          const y = p[1] * cosB - z0 * sinB;
          const z = p[1] * sinB + z0 * cosB;
          projected[i] = [cx + x * R, cy + y * R, z];
        }

        // 3. Batched back-hemisphere & front-hemisphere geodesic edges
        const thresholdSq = R * R * 0.082;
        g.lineWidth = 0.9;
        g.strokeStyle = "rgba(46,74,54,0.12)";
        g.beginPath();
        for (let i = 0; i < COUNT; i++) {
          const pi = projected[i];
          if (pi[2] > 0.1) continue;
          for (let j = i + 1; j < COUNT; j++) {
            const pj = projected[j];
            const dx = pi[0] - pj[0];
            const dy = pi[1] - pj[1];
            if (dx * dx + dy * dy < thresholdSq) {
              g.moveTo(pi[0], pi[1]);
              g.lineTo(pj[0], pj[1]);
            }
          }
        }
        g.stroke();

        g.lineWidth = 1.1;
        g.strokeStyle = "rgba(30,50,36,0.28)";
        g.beginPath();
        for (let i = 0; i < COUNT; i++) {
          const pi = projected[i];
          if (pi[2] <= 0.1) continue;
          for (let j = i + 1; j < COUNT; j++) {
            const pj = projected[j];
            const dx = pi[0] - pj[0];
            const dy = pi[1] - pj[1];
            if (dx * dx + dy * dy < thresholdSq) {
              g.moveTo(pi[0], pi[1]);
              g.lineTo(pj[0], pj[1]);
            }
          }
        }
        g.stroke();

        // 4. 3D CAD orbital rings
        rings.forEach((ring) => {
          g.strokeStyle = ring.color;
          g.lineWidth = 1.25;
          g.beginPath();
          for (let k = 0; k <= RING_STEPS; k++) {
            const p = ring.coords[k];
            const x = p[0] * cosA - p[2] * sinA;
            const z0 = p[0] * sinA + p[2] * cosA;
            const y = p[1] * cosB - z0 * sinB;
            const px = cx + x * R;
            const py = cy + y * R;
            if (k === 0) g.moveTo(px, py);
            else g.lineTo(px, py);
          }
          g.stroke();
        });

        // 5. Crisp circular vertex nodes + terracotta key accents
        for (let i = 0; i < COUNT; i++) {
          const p = projected[i];
          const isFront = p[2] > 0;
          g.fillStyle = i % 5 === 0 ? "#C4552F" : isFront ? "#1E3224" : "rgba(46,74,54,0.45)";
          g.beginPath();
          g.arc(p[0], p[1], isFront ? 2.1 : 1.4, 0, Math.PI * 2);
          g.fill();

          if (isFront && i % 15 === 0) {
            g.strokeStyle = "rgba(196,85,47,0.55)";
            g.lineWidth = 1;
            g.beginPath();
            g.arc(p[0], p[1], 5.5, 0, Math.PI * 2);
            g.stroke();
          }
        }
      }
      if (heroVisible && !reducedMotion) {
        rafId = requestAnimationFrame(frame);
      }
    }

    if (typeof IntersectionObserver !== "undefined") {
      new IntersectionObserver(([entry]) => {
        heroVisible = entry.isIntersecting;
        if (heroVisible && !rafId) rafId = requestAnimationFrame(frame);
      }).observe(cv);
    }

    rafId = requestAnimationFrame(frame);
  }

  /* --------------------------------------------------------------------------
     Scroll Progress, Word Reveal & Section Masking
     -------------------------------------------------------------------------- */
  function initScrollEffects() {
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
          }
        });
      },
      { threshold: 0.15 }
    );

    const observeReveal = () => {
      if (document.body.classList.contains("gate-on")) return;
      $$(".rv:not(.in)").forEach((el) => io.observe(el));
    };
    let revealRaf = 0;
    const scheduleReveal = () => {
      if (revealRaf || document.body.classList.contains("gate-on")) return;
      revealRaf = requestAnimationFrame(() => {
        revealRaf = 0;
        observeReveal();
      });
    };
    observeReveal();
    new MutationObserver(scheduleReveal).observe(document.body, { childList: true, subtree: true });

    const big = $("#big");
    let words = [];
    if (big) {
      big.innerHTML = big.textContent
        .trim()
        .split(/\s+/)
        .map((w) => `<span>${w}</span>`)
        .join(" ");
      words = $$("#big span");
      words.forEach((w) => {
        w.style.display = "inline-block";
        w.style.transition = "none";
      });
    }

    let scrollScheduled = false;
    function updateScroll() {
      scrollScheduled = false;
      const y = window.scrollY;
      const h = document.documentElement.scrollHeight - window.innerHeight;
      const bar = $("#bar");
      if (bar) {
        bar.style.width = (h > 0 ? (y / h) * 100 : 0) + "%";
      }

      const hd = $("#hd");
      if (hd) hd.classList.toggle("s", y > 30);

      const topBtn = $("#top");
      if (topBtn) topBtn.classList.toggle("v", y > 600);

      const cv = $("#cv");
      if (cv && y < window.innerHeight * 1.2) {
        cv.style.transform = `translate3d(0, ${y * 0.22}px, 0)`;
      }

      if (big && words.length && !reducedMotion) {
        const r = big.getBoundingClientRect();
        if (r.top < window.innerHeight && r.bottom > 0) {
          const p = Math.min(1, Math.max(0, (window.innerHeight * 0.88 - r.top) / (window.innerHeight * 0.5)));
          words.forEach((w, i) => {
            const q = Math.min(1, Math.max(0, (p - (i / words.length) * 0.8) / 0.2));
            w.style.opacity = 0.14 + 0.86 * q;
            w.style.transform = `translateY(${(1 - q) * 8}px)`;
          });
        }
      }

      const se = $("#se");
      if (se) {
        const r = se.parentElement.getBoundingClientRect();
        if (r.top < window.innerHeight && r.bottom > 0) {
          se.style.setProperty("--p", Math.min(1, Math.max(0, (window.innerHeight * 0.9 - r.top) / (window.innerHeight * 0.7))));
        }
      }

      $$("#main h2.rv").forEach((heading) => {
        if (reducedMotion) {
          heading.style.setProperty("--m", "100%");
          return;
        }
        const r = heading.getBoundingClientRect();
        if (r.top < window.innerHeight && r.bottom > 0) {
          const pct = ((window.innerHeight * 0.96 - r.top) / (window.innerHeight * 0.42)) * 100;
          heading.style.setProperty("--m", Math.min(100, Math.max(35, pct)) + "%");
        }
      });
    }

    function onScroll() {
      if (!scrollScheduled) {
        scrollScheduled = true;
        requestAnimationFrame(updateScroll);
      }
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    updateScroll();
  }

  /* --------------------------------------------------------------------------
     Kinetic MaskedHeading (Draw. Model. Build.)
     -------------------------------------------------------------------------- */
  function initMaskedHeading() {
    const mh = $("#mh");
    if (!mh) return;
    // Image fill replaced by cursor-gradient effect in extra.css + main.js
    mh.classList.add("mh-gradient");
  }

  RT.animateContent = function (selector, childSelector) {
    $$(selector).forEach((container) => {
      const kids = [...container.querySelectorAll(childSelector)];
      if (reducedMotion) {
        kids.forEach((k) => {
          k.classList.remove("rv", "l", "r");
          k.style.opacity = 1;
        });
        return;
      }

      kids.forEach((k) => {
        k.classList.remove("rv", "l", "r");
        k.style.opacity = 0;
      });

      new IntersectionObserver(
        (entries, observer) => {
          if (!entries[0].isIntersecting) return;
          observer.disconnect();
          kids.forEach((k, i) => {
            k.animate(
              [
                { opacity: 0, transform: "translateY(100px)" },
                { opacity: 1, transform: "none" },
              ],
              {
                duration: 800,
                delay: i * 80,
                easing: "cubic-bezier(.215,.61,.355,1)",
              }
            );
            setTimeout(() => {
              k.style.opacity = 1;
            }, 800 + i * 80);
          });
        },
        { threshold: 0.1 }
      ).observe(container);
    });
  };

  /* --------------------------------------------------------------------------
     Rubber Segment Navigation, Scroll-Spy, Cursor & Magnetic Interactions
     -------------------------------------------------------------------------- */
  RT.createRubberSegment = function (container, options) {
    if (!container) return null;

    const config = Object.assign(
      {
        initialActiveIndex: 0,
        speed: 560,
        stretch: 10,
        squash: 7,
        glide: 0.72,
      },
      options || {}
    );

    container.dataset.theme = "dark";
    container.dataset.size = "md";
    container.dataset.frame = "true";
    const links = [...container.querySelectorAll("a[data-route]")];
    if (!links.length) return null;

    const thumb = document.createElement("span");
    thumb.className = "rubber-nav-thumb";
    thumb.setAttribute("aria-hidden", "true");
    container.prepend(thumb);

    const initialActiveIndex = Math.max(
      0,
      Math.min(config.initialActiveIndex, links.length - 1)
    );
    let activeIndex = -1;
    let animation = null;
    let positioned = false;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const positionThumb = (animate) => {
      const link = links[activeIndex];
      if (!link) return;
      const targetRect = link.getBoundingClientRect();
      const containerRect = container.getBoundingClientRect();
      if (!targetRect.width || !targetRect.height) return;

      const target = {
        x: targetRect.left - containerRect.left - container.clientLeft,
        y: targetRect.top - containerRect.top - container.clientTop,
        width: targetRect.width,
        height: targetRect.height,
      };
      if (!positioned || !animate || reduced) {
        animation?.cancel();
        Object.assign(thumb.style, {
          width: `${target.width}px`,
          height: `${target.height}px`,
          transform: `translate3d(${target.x}px, ${target.y}px, 0)`,
          opacity: "1",
        });
        positioned = true;
        return;
      }

      const currentRect = thumb.getBoundingClientRect();
      const start = {
        x: currentRect.left - containerRect.left - container.clientLeft,
        y: currentRect.top - containerRect.top - container.clientTop,
        width: currentRect.width,
        height: currentRect.height,
      };
      animation?.cancel();
      const overshootX =
        target.x + (target.x - start.x) * (1 - config.glide) * 0.12;
      const vertical =
        window.getComputedStyle(container).flexDirection === "column";
      const midWidth = vertical
        ? target.width * (1 - config.squash / 100)
        : Math.max(start.width, target.width) * (1 + config.stretch / 100);
      const midHeight = vertical
        ? Math.max(start.height, target.height) * (1 + config.stretch / 100)
        : target.height * (1 - config.squash / 100);
      const overshootY =
        target.y + (target.y - start.y) * (1 - config.glide) * 0.12;
      Object.assign(thumb.style, {
        opacity: "1",
        width: `${start.width}px`,
        height: `${start.height}px`,
        transform: `translate3d(${start.x}px, ${start.y}px, 0)`,
      });

      if (typeof thumb.animate === "function") {
        animation = thumb.animate(
          [
            {
              offset: 0,
              width: `${start.width}px`,
              height: `${start.height}px`,
              transform: `translate3d(${start.x}px, ${start.y}px, 0)`,
            },
            {
              offset: 0.68,
              width: `${midWidth}px`,
              height: `${midHeight}px`,
              transform: `translate3d(${overshootX}px, ${overshootY}px, 0)`,
              easing: "cubic-bezier(.22, .82, .25, 1)",
            },
            {
              offset: 0.86,
              width: `${target.width}px`,
              height: `${target.height}px`,
              transform: `translate3d(${target.x}px, ${target.y}px, 0)`,
              easing: "cubic-bezier(.34, 1.2, .64, 1)",
            },
            {
              offset: 1,
              width: `${target.width}px`,
              height: `${target.height}px`,
              transform: `translate3d(${target.x}px, ${target.y}px, 0)`,
            },
          ],
          {
            duration: Math.max(0, config.speed),
            easing: "cubic-bezier(.22, .8, .24, 1)",
            fill: "forwards",
          }
        );
        animation.onfinish = () => {
          Object.assign(thumb.style, {
            width: `${target.width}px`,
            height: `${target.height}px`,
            transform: `translate3d(${target.x}px, ${target.y}px, 0)`,
          });
          animation?.cancel();
          animation = null;
        };
      } else {
        Object.assign(thumb.style, {
          transition: `transform ${config.speed}ms cubic-bezier(.22, .8, .24, 1), width ${config.speed}ms cubic-bezier(.22, .8, .24, 1), height ${config.speed}ms cubic-bezier(.22, .8, .24, 1)`,
          width: `${target.width}px`,
          height: `${target.height}px`,
          transform: `translate3d(${target.x}px, ${target.y}px, 0)`,
        });
      }
      positioned = true;
    };

    const setActive = (index, animate) => {
      if (index < 0 || index >= links.length) return;
      if (index === activeIndex) return;
      activeIndex = index;
      links.forEach((link, idx) => {
        link.classList.toggle("act", idx === index);
        if (idx === index) link.setAttribute("aria-current", "page");
        else link.removeAttribute("aria-current");
      });
      positionThumb(animate);
    };

    links.forEach((link, idx) => {
      link.addEventListener("click", () => setActive(idx, true));
    });

    const handleResize = () => positionThumb(false);
    window.addEventListener("resize", handleResize);
    window.addEventListener("load", handleResize);
    const observer =
      typeof ResizeObserver === "function"
        ? new ResizeObserver(handleResize)
        : null;
    observer?.observe(container);
    links.forEach((link) => observer?.observe(link));
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(handleResize);
    }
    setActive(initialActiveIndex, false);
    requestAnimationFrame(handleResize);

    return {
      setActive: (index) => setActive(index, true),
      getActiveLink: () => links[activeIndex],
    };
  };

  function initRubberSegmentAndScrollSpy() {
    const lk = $("#lk");
    const segment = RT.createRubberSegment(lk, {
      initialActiveIndex: 0,
      speed: 560,
      stretch: 10,
      squash: 7,
      glide: 0.72,
    });

    const links = lk ? [...lk.querySelectorAll("a[data-route]")] : [];
    RT.syncRubberSegmentRoute = (path) => {
      if (!segment || !links.length) return;
      const base = path.startsWith("/blogs")
        ? "/blogs"
        : path.startsWith("/courses")
        ? "/services"
        : path;
      const idx = links.findIndex((a) => a.dataset.route === base);
      if (idx >= 0) segment.setActive(idx);
    };
  }

  function initCursorAndHoverEffects() {
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      window.addEventListener(
        "pointermove",
        (e) => {
          if (document.body.classList.contains("gate-on")) return;
          mouseNormX = e.clientX / window.innerWidth - 0.5;
          mouseNormY = e.clientY / window.innerHeight - 0.5;
        },
        { passive: true }
      );
      return;
    }

    const cur = $("#cur");
    const cr = $("#cr");
    const ci = cr ? cr.firstChild : null;

    let activeBtn = null;
    let activeCard = null;
    let pendingPointer = null;
    let pointerRaf = 0;
    const labels = [
      [".cc", "View"],
      [".pc", "Open"],
      [".ag div", "Explore"],
      [".ct", "Drag"],
    ];

    let cursorX = -100;
    let cursorY = -100;
    let targetX = -100;
    let targetY = -100;
    let cursorRaf = 0;

    function followCursor() {
      cursorRaf = 0;
      if (!cr || document.body.classList.contains("gate-on")) return;

      if (reducedMotion) {
        cursorX = targetX;
        cursorY = targetY;
      } else {
        cursorX += (targetX - cursorX) * 0.16;
        cursorY += (targetY - cursorY) * 0.16;
      }
      cr.style.transform = `translate3d(${cursorX}px,${cursorY}px,0)`;

      if (
        !reducedMotion &&
        (Math.abs(targetX - cursorX) > 0.1 || Math.abs(targetY - cursorY) > 0.1)
      ) {
        cursorRaf = requestAnimationFrame(followCursor);
      }
    }

    function processPointerMove() {
      pointerRaf = 0;
      const e = pendingPointer;
      pendingPointer = null;
      if (!e || document.body.classList.contains("gate-on")) return;

      mouseNormX = e.clientX / window.innerWidth - 0.5;
      mouseNormY = e.clientY / window.innerHeight - 0.5;
      targetX = e.clientX;
      targetY = e.clientY;

      if (cur) {
        cur.style.transform = `translate3d(${e.clientX - 7}px,${e.clientY - 7}px,0)`;
      }
      const target = e.target && typeof e.target.closest === "function" ? e.target : null;

      if (cr) {
        if (!cursorRaf) cursorRaf = requestAnimationFrame(followCursor);
      }

      if (e.pointerType !== "touch") {
        const t = target && target.closest(".rf,.cc");
        if (t) {
          const r = t.getBoundingClientRect();
          t.style.setProperty("--x", e.clientX - r.left + "px");
          t.style.setProperty("--y", e.clientY - r.top + "px");
        }

        const btn = target && target.closest(".btn, .specular-btn");
        if (activeBtn && activeBtn !== btn) {
          activeBtn.style.removeProperty("--mx");
          activeBtn.style.removeProperty("--my");
        }
        activeBtn = btn;
        if (btn) {
          const r = btn.getBoundingClientRect();
          btn.style.setProperty("--mx", (e.clientX - r.left - r.width / 2) * 0.18 + "px");
          btn.style.setProperty("--my", (e.clientY - r.top - r.height / 2) * 0.28 + "px");
        }

        const card = target && target.closest(".cc,.pc");
        if (activeCard && activeCard !== card) {
          activeCard.style.removeProperty("--rx");
          activeCard.style.removeProperty("--ry");
        }
        activeCard = card;
        if (card && !reducedMotion) {
          const r = card.getBoundingClientRect();
          card.style.setProperty("--ry", ((e.clientX - r.left) / r.width - 0.5) * 10 + "deg");
          card.style.setProperty("--rx", -((e.clientY - r.top) / r.height - 0.5) * 10 + "deg");
        }

        if (cur) {
          cur.classList.toggle(
            "h",
            !!(target && target.closest("a,button,.cc,.pc,.chip,summary,.ag div,select"))
          );
        }
      }

      if (cr && ci) {
        const interactive = target && target.closest("a,button,.cc,.pc,.chip,summary,.ag div,.ct,select,label");
        const input = target && target.closest("input,textarea");
        let label = "";
        if (target && !target.closest("a,button,.chip")) {
          labels.forEach(([selector, text]) => {
            if (target.closest(selector)) label = text;
          });
        }
        cr.classList.toggle("v", !!label);
        cr.classList.toggle("h", !!interactive && !label);
        cr.classList.toggle("tx", !!input);
        if (ci.textContent !== label) ci.textContent = label;
      }
    }

    window.addEventListener(
      "pointermove",
      (e) => {
        if (document.body.classList.contains("gate-on")) return;
        pendingPointer = {
          clientX: e.clientX,
          clientY: e.clientY,
          pointerType: e.pointerType,
          target: e.target,
        };
        if (!pointerRaf) pointerRaf = requestAnimationFrame(processPointerMove);
      },
      { passive: true }
    );

    if (cr && ci) {
      window.addEventListener("pointerdown", () => cr.classList.add("d"));
      window.addEventListener("pointerup", () => cr.classList.remove("d"));
      document.addEventListener("mouseleave", () => {
        cr.style.opacity = 0;
      });
      document.addEventListener("mouseenter", () => {
        cr.style.opacity = 1;
      });
    }
  }

  RT.initEffects = function () {
    initLoader();
    initHeroCanvas();
    initScrollEffects();
    initMaskedHeading();
    initRubberSegmentAndScrollSpy();
    initCursorAndHoverEffects();
  };
})(window.RT);
