/**
 * Roshani Technologies – MaskedHeading Component (Vanilla JS port of React Bits MaskedHeading)
 */

(function (RT) {
  "use strict";

  const SVG_NS = "http://www.w3.org/2000/svg";
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);

  let mhCounter = 0;

  const SPOT_MASK = `radial-gradient(circle var(--mh-spot-r, 160px) at var(--mh-spot-x, 50%) var(--mh-spot-y, 50%), ${Array.from(
    { length: 9 },
    (_, i) => {
      const t = i / 8;
      const u = clamp((t - 0.1) / 0.9, 0, 1);
      return `rgba(0, 0, 0, ${(u * u * u * (u * (u * 6 - 15) + 10)).toFixed(3)}) ${(t * 100).toFixed(1)}%`;
    }
  ).join(", ")})`;

  function svgEl(tag, attrs, textContent) {
    const el = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      Object.entries(attrs).forEach(([k, v]) => {
        if (v !== undefined && v !== null) el.setAttribute(k, String(v));
      });
    }
    if (textContent !== undefined) el.textContent = textContent;
    return el;
  }

  function easeOutExpo(t) {
    return t >= 1 ? 1 : 1 - Math.pow(2, -10 * t);
  }

  function easeOutPower4(t) {
    return 1 - Math.pow(1 - t, 4);
  }

  RT.createMaskedHeading = function (container, options) {
    if (!container) return null;

    const props = Object.assign(
      {
        text: "Draw. Model. Build.",
        tag: "h2",
        mediaType: "image",
        src: "/assets/images/banner-cad.jpg",
        poster: "",
        fillScale: 1.3,
        parallax: 30,
        drift: 16,
        hoverZoom: 0.06,
        brightness: 1.05,
        saturation: 1.1,
        grayscale: false,
        tint: "",
        spotlight: true,
        spotlightRadius: 180,
        outline: true,
        outlineColor: "#1E3224",
        outlineWidth: 1.2,
        reveal: "scale",
        duration: 1.0,
        stagger: 0.09,
        trigger: "view",
        align: "center",
        weight: 700,
        tracking: -0.03,
        lineHeight: 1.06,
        textScale: 0.105,
        className: "",
      },
      options || {}
    );

    mhCounter += 1;
    const clipId = `mh-clip-${mhCounter}`;
    const words = String(props.text).split(/\s+/).filter(Boolean);
    const glyphs = words.flatMap((word, w) => Array.from(word).map((char) => ({ char, w })));

    const root = document.createElement(props.tag);
    root.className = `masked-heading ${props.className}`.trim();
    root.style.textAlign = props.align;
    root.style.fontWeight = String(props.weight);
    root.style.letterSpacing = `${props.tracking}em`;
    root.style.lineHeight = String(props.lineHeight);

    const measure = document.createElement("span");
    measure.className = "masked-heading__measure";

    const wordEls = [];
    const baseEls = [];
    words.forEach((word) => {
      const wSpan = document.createElement("span");
      wSpan.className = "masked-heading__word";
      wSpan.textContent = word;
      const base = document.createElement("i");
      base.className = "masked-heading__baseline";
      wSpan.appendChild(base);
      measure.appendChild(wSpan);
      wordEls.push(wSpan);
      baseEls.push(base);
    });
    root.appendChild(measure);

    const defsSvg = svgEl("svg", { class: "masked-heading__defs", "aria-hidden": "true", focusable: "false" });
    const defs = svgEl("defs");
    const clipPath = svgEl("clipPath", { id: clipId, clipPathUnits: "userSpaceOnUse" });
    const glyphEls = glyphs.map((g) => {
      const t = svgEl("text", null, g.char);
      clipPath.appendChild(t);
      return t;
    });
    defs.appendChild(clipPath);
    defsSvg.appendChild(defs);
    root.appendChild(defsSvg);

    const revealEl = document.createElement("span");
    revealEl.className = "masked-heading__reveal";

    const clipEl = document.createElement("span");
    clipEl.className = "masked-heading__clip";
    clipEl.style.clipPath = `url(#${clipId})`;
    clipEl.style.setProperty("--mh-spot-r", `${Math.max(1, props.spotlightRadius)}px`);

    const mediaEl = document.createElement("span");
    mediaEl.className = "masked-heading__media";

    if (props.mediaType === "video") {
      const video = document.createElement("video");
      video.className = "masked-heading__source";
      if (props.src) video.src = props.src;
      if (props.poster) video.poster = props.poster;
      video.autoplay = true;
      video.muted = true;
      video.loop = true;
      video.playsInline = true;
      mediaEl.appendChild(video);
    } else {
      const img = document.createElement("img");
      img.className = "masked-heading__source";
      if (props.src) img.src = props.src;
      img.alt = "";
      img.draggable = false;
      mediaEl.appendChild(img);
    }
    clipEl.appendChild(mediaEl);

    if (props.tint) {
      const tintEl = document.createElement("span");
      tintEl.className = "masked-heading__tint";
      tintEl.style.background = props.tint;
      clipEl.appendChild(tintEl);
    }

    if (props.spotlight) {
      const tone = document.createElement("span");
      tone.className = "masked-heading__spot masked-heading__spot--tone";
      tone.style.maskImage = SPOT_MASK;
      tone.style.webkitMaskImage = SPOT_MASK;
      const shade = document.createElement("span");
      shade.className = "masked-heading__spot masked-heading__spot--shade";
      shade.style.maskImage = SPOT_MASK;
      shade.style.webkitMaskImage = SPOT_MASK;
      clipEl.appendChild(tone);
      clipEl.appendChild(shade);
    }

    revealEl.appendChild(clipEl);
    root.appendChild(revealEl);

    let lineEls = [];
    if (props.outline) {
      const outlineSvg = svgEl("svg", {
        class: "masked-heading__outline",
        "aria-hidden": "true",
        focusable: "false",
      });
      outlineSvg.style.stroke = props.outlineColor || "currentColor";
      outlineSvg.style.strokeWidth = String(Math.max(0, props.outlineWidth));
      lineEls = glyphs.map((g) => {
        const t = svgEl("text", null, g.char);
        outlineSvg.appendChild(t);
        return t;
      });
      root.appendChild(outlineSvg);
    }

    container.replaceWith(root);

    let boxes = [];
    const states = glyphs.map(() => ({ x: 0, y: 0, s: 1 }));
    const off = { x: 0, y: 0, tx: 0, ty: 0, zoom: 0, px: 0, py: 0, sx: 0, sy: 0, lit: false };
    const paint = { transform: "", filter: "", spot: "" };

    function renderGlyphs() {
      for (let i = 0; i < glyphEls.length; i += 1) {
        const glyph = glyphEls[i];
        const box = boxes[i];
        const st = states[i];
        if (!glyph) continue;
        if (!box || !st || (st.x === 0 && st.y === 0 && st.s === 1)) {
          if (glyph.hasAttribute("transform")) glyph.removeAttribute("transform");
          continue;
        }
        const s = Math.max(st.s, 0.0001);
        const tx = box.cx * (1 - s) + st.x * (box.cx - box.lc);
        const ty = box.cy * (1 - s) + st.y;
        glyph.setAttribute("transform", `translate(${tx.toFixed(2)} ${ty.toFixed(2)}) scale(${s.toFixed(4)})`);
      }
    }

    function place() {
      const scale = props.fillScale * (1 + Math.max(0, off.zoom));
      const maxX = Math.max(0, ((scale - 1) / 2) * root.clientWidth);
      const maxY = Math.max(0, ((scale - 1) / 2) * root.clientHeight);
      const transform = `translate3d(${clamp(off.x, -maxX, maxX).toFixed(2)}px, ${clamp(off.y, -maxY, maxY).toFixed(2)}px, 0) scale(${scale.toFixed(4)})`;
      const filter = `brightness(${props.brightness}) saturate(${props.saturation})${props.grayscale ? " grayscale(1)" : ""}`;

      if (paint.transform !== transform) {
        paint.transform = transform;
        mediaEl.style.transform = transform;
      }
      if (paint.filter !== filter) {
        paint.filter = filter;
        mediaEl.style.filter = filter;
      }
      if (props.spotlight) {
        const spot = `${off.sx.toFixed(1)}px ${off.sy.toFixed(1)}px`;
        if (paint.spot !== spot) {
          paint.spot = spot;
          clipEl.style.setProperty("--mh-spot-x", `${off.sx.toFixed(1)}px`);
          clipEl.style.setProperty("--mh-spot-y", `${off.sy.toFixed(1)}px`);
        }
      }
    }

    function sync() {
      root.style.fontSize = `${clamp(root.clientWidth * props.textScale, 28, 168).toFixed(1)}px`;
      const cs = window.getComputedStyle(measure);
      const fontPx = parseFloat(cs.fontSize) || 48;
      const rootRect = root.getBoundingClientRect();
      const ratio = root.offsetWidth ? rootRect.width / root.offsetWidth || 1 : 1;
      const range = document.createRange();
      const nextBoxes = [];
      let index = 0;

      for (let w = 0; w < wordEls.length; w += 1) {
        const box = wordEls[w];
        const base = baseEls[w];
        const node = box.firstChild;
        if (!box || !base || !node || node.nodeType !== 3) {
          index += Array.from(box.textContent || "").length;
          continue;
        }
        const boxRect = box.getBoundingClientRect();
        const baseline = base.offsetTop;
        let offset = 0;
        for (const char of Array.from(node.data)) {
          range.setStart(node, offset);
          range.setEnd(node, offset + char.length);
          offset += char.length;
          const r = range.getBoundingClientRect();
          const x = box.offsetLeft + (r.left - boxRect.left) / ratio;
          const width = r.width / ratio;
          nextBoxes[index] = {
            x,
            y: baseline,
            w: width,
            cx: x + width / 2,
            cy: baseline - fontPx * 0.36,
            lc: 0,
          };
          index += 1;
        }
      }

      const lines = new Map();
      for (const box of nextBoxes) {
        if (!box) continue;
        const line = lines.get(box.y) || { left: Infinity, right: -Infinity };
        line.left = Math.min(line.left, box.x);
        line.right = Math.max(line.right, box.x + box.w);
        lines.set(box.y, line);
      }
      for (const box of nextBoxes) {
        if (!box) continue;
        const line = lines.get(box.y);
        box.lc = (line.left + line.right) / 2;
      }
      boxes = nextBoxes;

      const writeFont = (el) => {
        if (!el) return;
        el.style.fontFamily = cs.fontFamily;
        el.style.fontSize = cs.fontSize;
        el.style.fontWeight = cs.fontWeight;
        el.style.fontStyle = cs.fontStyle;
        el.style.letterSpacing = cs.letterSpacing;
      };

      for (let i = 0; i < boxes.length; i += 1) {
        const box = boxes[i];
        [glyphEls[i], lineEls[i]].forEach((el) => {
          if (!el || !box) return;
          el.setAttribute("x", box.x.toFixed(2));
          el.setAttribute("y", `${box.y}`);
          writeFont(el);
        });
      }
      renderGlyphs();
      place();
    }

    sync();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(sync).catch(() => {});
    }

    const motionQuery = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)");
    let needsSync = false;
    let raf = 0;
    let last = 0;
    let clock = 0;
    let visible = true;
    let hovering = false;

    const frame = (now) => {
      raf = 0;
      if (needsSync) {
        needsSync = false;
        sync();
      }
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
      last = now;
      const still = Boolean(motionQuery && motionQuery.matches);

      if (still) {
        off.x = 0;
        off.y = 0;
        off.zoom = 0;
      } else {
        clock += dt;
        const dx = Math.sin(clock * 0.21) * props.drift;
        const dy = Math.cos(clock * 0.17) * props.drift * 0.6;
        const ease = 1 - Math.exp(-dt / 0.18);
        off.x += (off.tx + dx - off.x) * ease;
        off.y += (off.ty + dy - off.y) * ease;
        off.zoom += ((hovering ? props.hoverZoom : 0) - off.zoom) * (1 - Math.exp(-dt / 0.35));
      }

      if (props.spotlight) {
        const w = root.clientWidth;
        const h = root.clientHeight;
        let gx = w / 2;
        let gy = h / 2;
        if (hovering) {
          gx = off.px;
          gy = off.py;
        } else if (!still) {
          gx = w * (0.5 + 0.36 * Math.sin(clock * 0.37));
          gy = h * (0.5 + 0.22 * Math.sin(clock * 0.61 + 0.9));
        }
        if (!off.lit || still) {
          off.sx = gx;
          off.sy = gy;
          off.lit = true;
        } else {
          const follow = 1 - Math.exp(-dt / (hovering ? 0.12 : 0.6));
          off.sx += (gx - off.sx) * follow;
          off.sy += (gy - off.sy) * follow;
        }
      }

      place();
      if (visible && !still) raf = requestAnimationFrame(frame);
    };

    const wake = () => {
      if (raf) return;
      last = 0;
      raf = requestAnimationFrame(frame);
    };

    if (typeof ResizeObserver !== "undefined") {
      new ResizeObserver(() => {
        needsSync = true;
        wake();
      }).observe(root);
    }

    root.addEventListener("pointermove", (e) => {
      const r = root.getBoundingClientRect();
      const nx = ((e.clientX - r.left) / (r.width || 1)) * 2 - 1;
      const ny = ((e.clientY - r.top) / (r.height || 1)) * 2 - 1;
      off.tx = clamp(nx, -1, 1) * -Math.max(0, props.parallax);
      off.ty = clamp(ny, -1, 1) * -Math.max(0, props.parallax);
      off.px = ((e.clientX - r.left) / (r.width || 1)) * root.clientWidth;
      off.py = ((e.clientY - r.top) / (r.height || 1)) * root.clientHeight;
      if (props.spotlight) wake();
    });

    root.addEventListener("pointerenter", (e) => {
      hovering = e.pointerType !== "touch";
      wake();
    });

    root.addEventListener("pointerleave", () => {
      hovering = false;
      off.tx = 0;
      off.ty = 0;
      wake();
    });

    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) wake();
    }).observe(root);

    // Entrance Reveal
    const still = Boolean(motionQuery && motionQuery.matches);
    const playEntrance = () => {
      if (still || props.reveal === "none") {
        states.forEach((st) => {
          st.x = 0;
          st.y = 0;
          st.s = 1;
        });
        renderGlyphs();
        return;
      }

      const fontPx = parseFloat(window.getComputedStyle(root).fontSize) || 48;
      const start = performance.now();
      const durMs = props.duration * 1000;

      function animateReveal(now) {
        let done = true;
        for (let i = 0; i < states.length; i += 1) {
          const delayMs =
            props.reveal === "scale"
              ? i * props.stagger * 350
              : glyphs[i].w * props.stagger * 1000;
          const t = clamp((now - start - delayMs) / durMs, 0, 1);
          if (t < 1) done = false;

          if (props.reveal === "scale") {
            const e = easeOutExpo(t);
            states[i].y = fontPx * 0.1 * (1 - e);
            states[i].s = e;
          } else {
            const e = easeOutPower4(t);
            states[i].y = fontPx * 1.15 * (1 - e);
            states[i].s = 1;
          }
        }
        renderGlyphs();
        if (!done) requestAnimationFrame(animateReveal);
      }

      requestAnimationFrame(animateReveal);
    };

    if (props.trigger === "view") {
      const fontPx = parseFloat(window.getComputedStyle(root).fontSize) || 48;
      states.forEach((st) => {
        if (props.reveal === "scale") {
          st.y = fontPx * 0.1;
          st.s = 0;
        } else if (props.reveal === "rise") {
          st.y = fontPx * 1.15;
        }
      });
      renderGlyphs();

      const viewIo = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            playEntrance();
            viewIo.disconnect();
          }
        },
        { threshold: 0.15 }
      );
      viewIo.observe(root);
    } else {
      playEntrance();
    }

    wake();
    return { sync };
  };
})(window.RT);
