/**
 * Roshani Technologies – TextLoop Component (Vanilla JS port of React Bits TextLoop)
 */

(function (RT) {
  "use strict";

  const SVG_NS = "http://www.w3.org/2000/svg";
  const VIEW_W = 1200;
  const VIEW_H = 520;
  const CX = VIEW_W / 2;
  const CY = VIEW_H / 2;
  const EDGE_PAD = 6;
  const FADE_STEPS = 8;
  const PATH_SAMPLE_STEP = 4;
  const MAX_FLING = 2600;
  const MAX_BOOST = 1600;

  let instanceCounter = 0;

  const smootherstep = (t) => t * t * t * (t * (t * 6 - 15) + 10);
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  const wrap = (v, length) => ((v % length) + length) % length;

  function circleRadius(curviness, ribbonWidth) {
    return Math.min(
      90 + Math.max(0, curviness) * 0.95,
      Math.max(20, CY - Math.max(0, ribbonWidth) / 2 - EDGE_PAD)
    );
  }

  function buildPath(shape, curviness, ribbonWidth, mirrored) {
    const c = Math.max(0, curviness);
    const room = Math.max(20, CY - Math.max(0, ribbonWidth) / 2 - EDGE_PAD);
    const flip = mirrored ? -1 : 1;

    switch (shape) {
      case "circle": {
        const r = circleRadius(curviness, ribbonWidth);
        if (mirrored) {
          const rx = r * 1.22;
          const ry = r * 0.42;
          return `M ${CX - rx} ${CY} A ${rx} ${ry} 0 1 1 ${CX + rx} ${CY} A ${rx} ${ry} 0 1 1 ${CX - rx} ${CY} Z`;
        }
        return `M ${CX - r} ${CY} A ${r} ${r} 0 1 1 ${CX + r} ${CY} A ${r} ${r} 0 1 1 ${CX - r} ${CY} Z`;
      }
      case "infinity": {
        const r = 150 + c * 1.4;
        const h = Math.min(60 + c * 0.95, room);
        return [
          `M ${CX} ${CY}`,
          `C ${CX + r * 0.55} ${CY - h} ${CX + r} ${CY - h} ${CX + r} ${CY}`,
          `C ${CX + r} ${CY + h} ${CX + r * 0.55} ${CY + h} ${CX} ${CY}`,
          `C ${CX - r * 0.55} ${CY - h} ${CX - r} ${CY - h} ${CX - r} ${CY}`,
          `C ${CX - r} ${CY + h} ${CX - r * 0.55} ${CY + h} ${CX} ${CY}`,
          "Z",
        ].join(" ");
      }
      case "arch": {
        const rise = Math.min(120 + c * 1.1, room * 2) * flip;
        return `M 120 ${CY + rise / 2} Q ${CX} ${CY - rise * 1.5} ${VIEW_W - 120} ${CY + rise / 2}`;
      }
      case "line":
        return `M -320 ${CY} L ${VIEW_W + 320} ${CY}`;
      case "wave":
      default: {
        const a = Math.min(c * 2.2, room * 2) * flip;
        return `M -320 ${CY} Q -160 ${CY - a} 0 ${CY} T 320 ${CY} T 640 ${CY} T 960 ${CY} T 1280 ${CY} T ${VIEW_W + 320} ${CY}`;
      }
    }
  }

  function buildFade(edgeFade) {
    const width = Math.min(1, Math.max(0, edgeFade)) * 0.3;
    if (width <= 0) return [];
    const stops = [];
    for (let i = 0; i <= FADE_STEPS; i++) {
      const t = i / FADE_STEPS;
      stops.push({ offset: t * width, opacity: smootherstep(t) });
    }
    for (let i = FADE_STEPS; i >= 0; i--) {
      const t = i / FADE_STEPS;
      stops.push({ offset: 1 - t * width, opacity: smootherstep(t) });
    }
    return stops;
  }

  function parseHex(value) {
    const match = /^#?([\da-f]{3}|[\da-f]{6})$/i.exec(String(value || "").trim());
    if (!match) return null;
    const hex = match[1].length === 3 ? match[1].replace(/./g, (ch) => ch + ch) : match[1];
    return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
  }

  function tint(color, amount) {
    const rgb = parseHex(color);
    if (!rgb) return color;
    return (
      "#" +
      rgb
        .map((v) =>
          Math.round(v + (255 - v) * amount)
            .toString(16)
            .padStart(2, "0")
        )
        .join("")
    );
  }

  function inkOn(color) {
    const rgb = parseHex(color);
    if (!rgb) return "#ffffff";
    const [r, g, b] = rgb.map((v) => {
      const c = v / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.2 ? "#1E3224" : "#F4EFE6";
  }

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

  RT.createTextLoop = function (container, options) {
    if (!container) return null;

    const props = Object.assign(
      {
        text: "AutoCAD ✦ Revit ✦ Tekla ✦ SketchUp ✦ Rhino ✦ Grasshopper",
        shape: "wave",
        path: undefined,
        speed: 90,
        direction: "forward",
        separator: "✦",
        curviness: 90,
        tilt: 0,
        fontSize: 46,
        fontWeight: 800,
        letterSpacing: 2,
        uppercase: true,
        color: undefined,
        ribbon: true,
        ribbonColor: "#1E3224",
        ribbonWidth: 86,
        edgeFade: 0,
        pauseOnHover: true,
        cross: false,
        crossColor: undefined,
        crossText: undefined,
        crossTextColor: undefined,
        crossAngle: 16,
        /* Items mode: arrays of { label, logo?, aspect?, raw? }. Logos (SVG/PNG) are
           placed along the path as <image>; items without a logo fall back to text. */
        items: undefined,
        crossItems: undefined,
        itemHeight: 34,
        logoMaxWidth: 132,
        logoWithName: false, // true: each logo sits on a tile with the organisation name beside it
        chipPad: 7,
        chipGap: 10,
        itemPad: 22,
        logoTone: "light", // "light" | "dark" | "none" (recolour mono logos for the ribbon)
        crossLogoTone: "dark",
        ribbonGap: 0, // vertical offset between ribbons when cross is on (main below, cross above)
        crossMirror: true,
        crossOnTop: false,
        draggable: false,
        scrollBoost: 0,
        outline: false,
        outlineWidth: 1.5,
        className: "",
      },
      options || {}
    );

    instanceCounter += 1;
    const pathId = `text-loop-${instanceCounter}`;
    const crossId = `${pathId}-cross`;
    const fadeId = `${pathId}-fade`;
    const maskId = `${pathId}-mask`;
    const shadowId = `${pathId}-shadow`;
    const underId = `${pathId}-under`;

    const custom = Boolean(props.path);
    const d = props.path || buildPath(props.shape, props.curviness, props.ribbonWidth, false);
    const crossD = props.cross
      ? props.path ||
      buildPath(
        props.shape,
        props.curviness,
        props.ribbonWidth,
        props.crossMirror && (props.shape === "wave" || props.shape === "arch" || props.shape === "circle")
      )
      : "";

    const fade = buildFade(props.edgeFade);
    const fill = props.color || (props.ribbon ? "#F4EFE6" : "currentColor");
    const half = props.cross ? props.crossAngle / 2 : 0;
    const mainAngle = props.tilt + half;
    const crossAngleDeg = props.tilt - half;
    const gapY = props.cross ? props.ribbonGap / 2 : 0;
    const mkTransform = (dy, ang) =>
      [dy ? `translate(0 ${dy})` : "", ang ? `rotate(${ang} ${CX} ${CY})` : ""].filter(Boolean).join(" ") || undefined;
    const mainTransform = mkTransform(gapY, mainAngle);
    const crossTransform = mkTransform(-gapY, crossAngleDeg);
    const mainItems = Array.isArray(props.items) ? props.items : null;
    const crossItemsList = props.cross && Array.isArray(props.crossItems) ? props.crossItems : null;
    const crossTape = props.crossColor || tint(props.ribbonColor, 0.62);
    const crossFill = props.crossTextColor || (props.ribbon ? inkOn(crossTape) : props.crossColor || "currentColor");
    const crossDim = !props.ribbon && !props.crossColor ? 0.45 : 1;

    const formatUnit = (raw) => {
      const base = props.uppercase ? String(raw).toUpperCase() : String(raw);
      const gap = props.separator ? `\u00A0${props.separator}\u00A0` : "\u00A0\u00A0\u00A0";
      return `${base}${gap}`;
    };
    const unit = formatUnit(props.text);
    const crossUnit = props.crossText ? formatUnit(props.crossText) : unit;
    const textCss = `font-size:${props.fontSize}px;font-weight:${props.fontWeight};letter-spacing:${props.letterSpacing}px;`;

    const paintAttrs = (ink, opacity) =>
      props.outline
        ? {
          fill: "none",
          stroke: ink,
          "stroke-opacity": opacity,
          "stroke-width": props.outlineWidth,
          "stroke-linejoin": "round",
        }
        : { fill: ink, "fill-opacity": opacity };

    const root = document.createElement("div");
    root.className = `text-loop ${props.draggable ? "text-loop--draggable" : ""} ${props.className}`.trim();
    if (props.edgeFade > 0) {
      const fadePct = Math.min(18, Math.max(2, Math.round(props.edgeFade * 50)));
      const maskCss = `linear-gradient(90deg, transparent 0%, #000 ${fadePct}%, #000 ${100 - fadePct}%, transparent 100%)`;
      root.style.webkitMaskImage = maskCss;
      root.style.maskImage = maskCss;
    }

    const vbY = !custom && props.shape === "wave" ? 120 : !custom && props.shape === "line" ? 180 : 0;
    const vbH = !custom && props.shape === "wave" ? 280 : !custom && props.shape === "line" ? 160 : VIEW_H;

    const svg = svgEl("svg", {
      class: "text-loop-svg",
      viewBox: `0 ${vbY} ${VIEW_W} ${vbH}`,
      "aria-hidden": mainItems ? "true" : undefined,
      preserveAspectRatio: "xMidYMid meet",
      role: "img",
      "aria-label": props.text,
    });
    if (mainItems) svg.removeAttribute("aria-label");

    const defs = svgEl("defs");
    svg.appendChild(defs);
    const sheetId = pathId + "-logos";
    let sheet = props.logoSheet;
    if (sheet) {
      const image = svgEl("image", { id: sheetId, href: sheet.url, width: sheet.width, height: sheet.height });
      image.addEventListener("error", () => {
        sheet = null;
        measure();
      }, { once: true });
      defs.appendChild(image);
    }

    const measureEl = svgEl("text", { class: "text-loop-measure", style: textCss, "aria-hidden": "true" }, unit);
    svg.appendChild(measureEl);

    const crossMeasureEl = props.cross
      ? svgEl("text", { class: "text-loop-measure", style: textCss, "aria-hidden": "true" }, crossUnit)
      : null;
    if (crossMeasureEl) svg.appendChild(crossMeasureEl);

    const maskedGroup = svgEl("g");

    let crossGroup = null;
    let crossPathEl = null;
    let crossHead = null;
    let crossTail = null;
    let crossTextEls = [];
    let crossLayer = null;

    if (props.cross) {
      crossGroup = svgEl("g", { transform: crossTransform });
      crossPathEl = svgEl("path", {
        id: crossId,
        d: crossD,
        fill: "none",
        stroke: props.ribbon ? crossTape : "none",
        "stroke-width": props.ribbon ? props.ribbonWidth : 0,
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
      });
      crossGroup.appendChild(crossPathEl);

      const cPaint = paintAttrs(crossFill, crossDim);
      if (crossItemsList) {
        crossLayer = svgEl("g");
        crossGroup.appendChild(crossLayer);
      }
      const t1 = svgEl("text", Object.assign({ class: "text-loop-text", style: textCss, dy: "0.04em", "dominant-baseline": "central", "aria-hidden": "true" }, cPaint));
      crossHead = svgEl("textPath", { href: `#${crossId}`, startOffset: "0" });
      t1.appendChild(crossHead);

      const t2 = svgEl("text", Object.assign({ class: "text-loop-text", style: textCss, dy: "0.04em", "dominant-baseline": "central", "aria-hidden": "true" }, cPaint));
      crossTail = svgEl("textPath", { href: `#${crossId}`, startOffset: "0" });
      t2.appendChild(crossTail);

      if (!crossItemsList) {
        crossGroup.appendChild(t1);
        crossGroup.appendChild(t2);
      }
      crossTextEls = [t1, t2];
    }

    let shadowRot = null;
    if (props.cross && props.ribbon) {
      shadowRot = svgEl("g", { transform: props.crossOnTop ? crossTransform : mainTransform });
      shadowRot.appendChild(
        svgEl("path", {
          d: props.crossOnTop ? crossD : d,
          fill: "none",
          stroke: "rgba(0,0,0,0.18)",
          "stroke-width": props.ribbonWidth + 8,
          "stroke-linecap": "round",
          "stroke-linejoin": "round",
        })
      );
    }

    const mainGroup = svgEl("g", { transform: mainTransform });
    const pathEl = svgEl("path", {
      id: pathId,
      d,
      fill: "none",
      stroke: props.ribbon ? props.ribbonColor : "none",
      "stroke-width": props.ribbon ? props.ribbonWidth : 0,
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
    });
    mainGroup.appendChild(pathEl);

    const mPaint = paintAttrs(fill, 1);
    const mainT1 = svgEl("text", Object.assign({ class: "text-loop-text", style: textCss, dy: "0.04em", "dominant-baseline": "central", "aria-hidden": "true" }, mPaint));
    const head = svgEl("textPath", { href: `#${pathId}`, startOffset: "0" });
    mainT1.appendChild(head);

    const mainT2 = svgEl("text", Object.assign({ class: "text-loop-text", style: textCss, dy: "0.04em", "dominant-baseline": "central", "aria-hidden": "true" }, mPaint));
    const tail = svgEl("textPath", { href: `#${pathId}`, startOffset: "0" });
    mainT2.appendChild(tail);

    let mainLayer = null;
    if (mainItems) {
      mainLayer = svgEl("g");
      mainGroup.appendChild(mainLayer);
    } else {
      mainGroup.appendChild(mainT1);
      mainGroup.appendChild(mainT2);
    }

    const layers = props.cross && props.crossOnTop
      ? [mainGroup, shadowRot, crossGroup]
      : [crossGroup, shadowRot, mainGroup];
    layers.forEach((node) => {
      if (node) maskedGroup.appendChild(node);
    });
    svg.appendChild(maskedGroup);
    root.appendChild(svg);

    container.innerHTML = "";
    container.appendChild(root);


    /* ---- Items mode: logos / short labels laid out along a path ------------ */
    const probeEl = svgEl("text", { class: "text-loop-text text-loop-measure", style: textCss, "aria-hidden": "true" }, "");
    svg.appendChild(probeEl);
    const textWidth = (str) => {
      const s = String(str || "");
      const fallback = s.length * (props.fontSize * 0.62 + (props.letterSpacing || 0));
      probeEl.textContent = s;
      try {
        const len = probeEl.getComputedTextLength();
        return Math.max(len || 0, fallback);
      } catch {
        return fallback;
      }
    };

    function createTrack(layer, pathElement, list, ink, tone) {
      const nodes = [];
      let step = 0;
      let pathLen = 0;
      let sig = "";
      let pathSamples = [];
      let sampledPathLen = 0;
      const pathHref = pathElement && pathElement.id ? `#${pathElement.id}` : null;

      function pointAt(distance, point) {
        const clampedDistance = clamp(distance, 0, pathLen);
        const index = Math.min(pathSamples.length - 2, Math.floor(clampedDistance / PATH_SAMPLE_STEP));
        const startDistance = index * PATH_SAMPLE_STEP;
        const endDistance = Math.min(pathLen, startDistance + PATH_SAMPLE_STEP);
        const start = pathSamples[index];
        const end = pathSamples[index + 1];
        const ratio = endDistance > startDistance ? (clampedDistance - startDistance) / (endDistance - startDistance) : 0;
        point.x = start.x + (end.x - start.x) * ratio;
        point.y = start.y + (end.y - start.y) * ratio;
      }

      function dims(it) {
        if (it.logo && it.aspect) {
          const s = it.scale || 1;
          const baseH = it.height || props.itemHeight * s;
          const maxW = it.maxWidth || props.logoMaxWidth * s;
          let logoW = baseH * it.aspect;
          let logoH = baseH;
          if (logoW > maxW) {
            logoW = maxW;
            logoH = logoW / it.aspect;
          }
          if (props.logoWithName) {
            const chipW = logoW + props.chipPad * 2;
            const chipH = props.itemHeight + props.chipPad * 2;
            return {
              w: chipW + props.chipGap + textWidth(it.label),
              h: chipH,
              logoW,
              logoH,
              chipW,
              chipH,
            };
          }
          return {
            w: logoW,
            h: logoH,
            logoW,
            logoH,
          };
        }
        return { w: textWidth(it.label), h: props.fontSize };
      }

      function loadLogo(it) {
        if (sheet && it.crop) {
          it.aspect = it.crop[2] / it.crop[3];
          return;
        }
        if (!it.logo || it.aspect || it._loading) return;
        it._loading = true;
        const probe = new Image();
        probe.onload = () => {
          it.aspect = it.aspect || (probe.naturalWidth && probe.naturalHeight ? probe.naturalWidth / probe.naturalHeight : 2.5);
          measure();
        };
        probe.onerror = () => {
          it.logo = null; // missing file -> text fallback
          measure();
        };
        probe.src = it.logo;
      }

      function measure() {
        try {
          pathLen = pathElement.getTotalLength();
          if (pathLen !== sampledPathLen || pathSamples.length < 2) {
            const samples = [];
            for (let distance = 0; distance < pathLen; distance += PATH_SAMPLE_STEP) {
              samples.push(pathElement.getPointAtLength(distance));
            }
            samples.push(pathElement.getPointAtLength(pathLen));
            pathSamples = samples;
            sampledPathLen = pathLen;
          }
        } catch {
          return;
        }
        if (!pathLen) return;
        list.forEach(loadLogo);
        const sepChar = props.separator || "·";
        const sepW = textWidth(sepChar);
        const gap = props.itemPad * 2 + sepW;
        const pending = list.some((it) => it.logo && !it.aspect);
        const key = list.map((it) => (it.logo && it.aspect ? it.logo : it.label)).join("|") + "|" + props.fontSize + "|" + Boolean(sheet);
        if (pending) return; // wait until logos report their size
        if (key === sig && nodes.length) return;
        sig = key;

        const seq = list.map((it) => ({ it, ...dims(it) }));
        const seqW = seq.reduce((a, e) => a + e.w + gap, 0);
        const reps = Math.max(1, Math.ceil(pathLen / seqW));
        step = reps * seqW;
        layer.textContent = "";
        nodes.length = 0;

        /* Lay text and separators directly onto the SVG path so multi-word labels
           and trailing separators follow crests and troughs instead of jutting out. */
        const appendPathTextNode = (content, fillOpacity, titleText, start, len, height) => {
          const textEl = svgEl("text", {
            class: "text-loop-text",
            style: textCss,
            "text-anchor": "middle",
            "dominant-baseline": "central",
            dy: "0.04em",
            fill: ink,
            "fill-opacity": fillOpacity,
            "aria-hidden": "true",
          });
          let tp = null;
          if (pathHref) {
            tp = svgEl("textPath", { href: pathHref, startOffset: "0" }, content);
            textEl.appendChild(tp);
          } else {
            textEl.textContent = content;
          }
          if (titleText) textEl.appendChild(svgEl("title", null, titleText));
          layer.appendChild(textEl);
          nodes.push({ g: textEl, tp, start, len, height });
        };

        let cum = 0;
        for (let r = 0; r < reps; r++) {
          seq.forEach((e) => {
            if (e.it.logo && props.logoWithName) {
              const g = svgEl("g", { "aria-hidden": "true" });
              const left = -e.w / 2;
              g.appendChild(
                svgEl("rect", {
                  x: left,
                  y: -e.chipH / 2,
                  width: e.chipW,
                  height: e.chipH,
                  rx: 9,
                  fill: e.it.chipBg || "#FFFFFF",
                })
              );
              g.appendChild(
                svgEl("image", {
                  class: "text-loop-logo",
                  href: e.it.logo,
                  x: left + props.chipPad + (e.chipW - props.chipPad * 2 - e.logoW) / 2,
                  y: -e.logoH / 2,
                  width: e.logoW,
                  height: e.logoH,
                  preserveAspectRatio: "xMidYMid meet",
                })
              );
              const nameEl = svgEl("text", {
                class: "text-loop-text",
                style: textCss,
                x: left + e.chipW + props.chipGap,
                y: 0,
                "text-anchor": "start",
                "dominant-baseline": "central",
                dy: "0.04em",
                fill: ink,
              }, e.it.label);
              g.appendChild(nameEl);
              if (e.it.name && e.it.name !== e.it.label) g.appendChild(svgEl("title", null, e.it.name));
              layer.appendChild(g);
              nodes.push({ g, start: cum, len: e.w, height: e.h });
            } else if (e.it.logo) {
              const g = svgEl("g", { "aria-hidden": "true" });
              const cls = "text-loop-logo" + (e.it.raw || tone === "none" ? "" : ` text-loop-logo--${tone}`);
              const attrs = {
                class: cls,
                x: -e.w / 2,
                y: -e.logoH / 2,
                width: e.logoW,
                height: e.logoH,
                preserveAspectRatio: "xMidYMid meet",
              };
              const el = sheet && e.it.crop
                ? svgEl("svg", { ...attrs, viewBox: e.it.crop.join(" "), overflow: "hidden" })
                : svgEl("image", { ...attrs, href: e.it.logo });
              if (sheet && e.it.crop) el.appendChild(svgEl("use", { href: "#" + sheetId }));
              el.appendChild(svgEl("title", null, e.it.name || e.it.label));
              g.appendChild(el);
              layer.appendChild(g);
              nodes.push({ g, start: cum, len: e.w, height: e.h });
            } else {
              const titleText = e.it.name && e.it.name !== e.it.label ? e.it.name : null;
              appendPathTextNode(e.it.label, 1, titleText, cum, e.w, e.h);
            }
            appendPathTextNode(sepChar, 0.75, null, cum + e.w + props.itemPad, sepW, props.fontSize);
            cum += e.w + gap;
          });
        }
      }

      function apply(offset) {
        if (!step || !pathLen) return;
        const a = { x: 0, y: 0 };
        const b = { x: 0, y: 0 };
        const c = { x: 0, y: 0 };
        for (let i = 0; i < nodes.length; i++) {
          const n = nodes[i];
          const pos = wrap(offset + n.start, step);
          if (pos + n.len > pathLen) {
            if (!n.hidden) {
              n.g.setAttribute("display", "none");
              n.hidden = true;
            }
            continue;
          }
          const s = pos + n.len / 2;
          pointAt(s, c);
          const xPad = n.len / 2 + 16;
          const yPad = Math.max(n.height, props.itemHeight) / 2 + 16;
          if (
            c.x + xPad < (VIEW_W - viewW) / 2 ||
            c.x - xPad > (VIEW_W + viewW) / 2 ||
            c.y + yPad < vbY ||
            c.y - yPad > vbY + vbH
          ) {
            if (!n.hidden) {
              n.g.setAttribute("display", "none");
              n.hidden = true;
            }
            continue;
          }
          if (n.tp) {
            n.tp.setAttribute("startOffset", s.toFixed(2));
          } else {
            pointAt(Math.max(0, s - 5), a);
            pointAt(Math.min(pathLen, s + 5), b);
            const deg = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
            n.g.setAttribute("transform", `translate(${c.x.toFixed(2)} ${c.y.toFixed(2)}) rotate(${deg.toFixed(2)})`);
          }
          if (n.hidden) {
            n.g.removeAttribute("display");
            n.hidden = false;
          }
        }
      }

      return { measure, apply, stepLength: () => step };
    }

    const mainTrack = mainItems ? createTrack(mainLayer, pathEl, mainItems, fill, props.logoTone) : null;
    const crossTrack = crossItemsList
      ? createTrack(crossLayer, crossPathEl, crossItemsList, crossFill, props.crossLogoTone)
      : null;

    /* responsive viewport: on narrow screens show a tighter window so logos stay legible */
    let viewW = VIEW_W;
    function updateView() {
      const w = root.clientWidth || VIEW_W;
      const next = w < 700 ? 640 : w < 1024 ? 900 : VIEW_W;
      if (next === viewW && svg.dataset.vb) return;
      viewW = next;
      svg.dataset.vb = "1";
      svg.setAttribute("viewBox", `${(VIEW_W - viewW) / 2} ${vbY} ${viewW} ${vbH}`);
    }
    updateView();

    let length = 0;
    let crossLength = 0;
    let stepLength = 0;
    let crossStepLength = 0;
    let travel = 0;

    function measure() {
      if (mainTrack || crossTrack) {
        updateView();
        if (mainTrack) mainTrack.measure();
        if (crossTrack) crossTrack.measure();
        apply();
        return;
      }
      let unitWidth = 0;
      let crossUnitWidth = 0;
      try {
        length = pathEl.getTotalLength();
        unitWidth = measureEl.getComputedTextLength();
        crossLength = crossPathEl ? crossPathEl.getTotalLength() : 0;
        crossUnitWidth = crossMeasureEl ? crossMeasureEl.getComputedTextLength() : unitWidth;
      } catch {
        return;
      }
      if (!length || !unitWidth) return;

      const repsFor = (total, uw) => Math.max(1, Math.ceil(total / uw));
      const mainReps = repsFor(length, unitWidth);
      stepLength = mainReps * unitWidth;
      const loopStr = unit.repeat(mainReps);
      head.textContent = loopStr;
      tail.textContent = loopStr;

      if (crossHead && crossTail && crossLength > 0 && crossUnitWidth > 0) {
        const cReps = repsFor(crossLength, crossUnitWidth);
        crossStepLength = cReps * crossUnitWidth;
        const crossStr = crossUnit.repeat(cReps);
        crossHead.textContent = crossStr;
        crossTail.textContent = crossStr;
      }
      apply();
    }

    function apply() {
      if (mainTrack || crossTrack) {
        if (mainTrack) mainTrack.apply(wrap(travel, mainTrack.stepLength() || 1));
        if (crossTrack) crossTrack.apply(wrap(-travel, crossTrack.stepLength() || 1));
        return;
      }
      if (!stepLength) return;
      const offset = wrap(travel, stepLength);
      const waveDy = (Math.sin(travel * 0.035) * 4.5).toFixed(2);
      head.setAttribute("startOffset", String(offset));
      tail.setAttribute("startOffset", String(offset - stepLength));
      if (head.parentElement) head.parentElement.setAttribute("dy", waveDy);
      if (tail.parentElement) tail.parentElement.setAttribute("dy", waveDy);
      if (crossHead && crossTail && crossStepLength > 0) {
        const crossOffset = wrap(travel, crossStepLength);
        const crossDy = (Math.cos(travel * 0.035) * 4.5).toFixed(2);
        crossHead.setAttribute("startOffset", String(crossOffset));
        crossTail.setAttribute("startOffset", String(crossOffset - crossStepLength));
        if (crossHead.parentElement) crossHead.parentElement.setAttribute("dy", crossDy);
        if (crossTail.parentElement) crossTail.parentElement.setAttribute("dy", crossDy);
      }
    }

    measure();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(measure).catch(() => { });
    }
    if (typeof ResizeObserver !== "undefined") {
      new ResizeObserver(() => {
        if (mainTrack || crossTrack) {
          updateView();
          apply();
        } else if (!stepLength) measure();
      }).observe(root);
    }

    const reduced = Boolean(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    const sign = props.direction === "reverse" ? -1 : 1;
    const baseSpeed = reduced ? 0 : Math.max(0, props.speed) * sign;
    const angle = (mainAngle * Math.PI) / 180;
    const circular = !custom && props.shape === "wave";
    const radius = circleRadius(props.curviness, props.ribbonWidth);
    const boosting = props.scrollBoost > 0 && !reduced;

    let hoverScale = 1;
    let hoverTarget = 1;
    let fling = 0;
    let boost = 0;
    let scrollVelocity = 0;
    let scrollAt = 0;
    let scrollPos = 0;
    let scrollSource = null;
    let dragging = false;
    let pointerId = null;
    let lastX = 0;
    let lastY = 0;
    let lastT = 0;
    let velocity = 0;
    let center = { x: 0, y: 0 };
    let rafId = null;
    let lastFrame = performance.now();

    function tick(now) {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastFrame) / 1000));
      lastFrame = now;

      if (!dragging) {
        const hoverRate = hoverTarget < hoverScale ? 0.22 : 0.35;
        hoverScale += (hoverTarget - hoverScale) * (1 - Math.exp(-dt / hoverRate));
        fling *= Math.exp(-dt / 0.55);

        if (boosting) {
          if (now - scrollAt > 90) scrollVelocity *= Math.exp(-dt / 0.12);
          const target = clamp(scrollVelocity * props.scrollBoost * 0.35 * sign, -MAX_BOOST, MAX_BOOST);
          boost += (target - boost) * (1 - Math.exp(-dt / 0.18));
        }

        const v = baseSpeed * hoverScale + fling + boost;
        if (Math.abs(v) >= 0.01 && (length > 0 || mainTrack)) {
          travel += v * dt;
          apply();
        }
      }

      if (rafId !== null) {
        rafId = requestAnimationFrame(tick);
      }
    }

    function start() {
      if (rafId !== null || reduced || document.hidden) return;
      lastFrame = performance.now();
      rafId = requestAnimationFrame(tick);
    }

    function stop() {
      if (rafId === null) return;
      cancelAnimationFrame(rafId);
      rafId = null;
    }

    if (props.pauseOnHover) {
      root.addEventListener("pointerenter", (e) => {
        if (e.pointerType !== "touch") hoverTarget = 0;
      });
      root.addEventListener("pointerleave", () => {
        hoverTarget = 1;
      });
    }

    if (props.draggable) {
      root.addEventListener("pointerdown", (e) => {
        if (e.pointerType === "mouse" && e.button !== 0) return;
        dragging = true;
        pointerId = e.pointerId;
        root.setPointerCapture && root.setPointerCapture(e.pointerId);
        lastX = e.clientX;
        lastY = e.clientY;
        lastT = performance.now();
        velocity = baseSpeed * hoverScale + fling + boost;
        const rect = svg.getBoundingClientRect();
        center = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
        root.style.cursor = "grabbing";
      });

      root.addEventListener("pointermove", (e) => {
        if (!dragging || e.pointerId !== pointerId) return;
        const now = performance.now();
        let delta;
        if (circular) {
          let turn =
            Math.atan2(e.clientY - center.y, e.clientX - center.x) -
            Math.atan2(lastY - center.y, lastX - center.x);
          if (turn > Math.PI) turn -= Math.PI * 2;
          if (turn < -Math.PI) turn += Math.PI * 2;
          delta = turn * radius;
        } else {
          const scale = viewW / (svg.getBoundingClientRect().width || viewW);
          delta = ((e.clientX - lastX) * Math.cos(angle) + (e.clientY - lastY) * Math.sin(angle)) * scale;
        }
        travel += delta;
        apply();
        const dt = Math.max(1, now - lastT) / 1000;
        velocity = velocity * 0.6 + (delta / dt) * 0.4;
        lastX = e.clientX;
        lastY = e.clientY;
        lastT = now;
      });

      const endDrag = (e) => {
        if (!dragging || e.pointerId !== pointerId) return;
        dragging = false;
        pointerId = null;
        root.style.cursor = "";
        if (reduced) return;
        const release = performance.now() - lastT > 90 ? 0 : clamp(velocity, -MAX_FLING, MAX_FLING);
        fling = release - (baseSpeed * hoverScale + boost);
      };

      root.addEventListener("pointerup", endDrag);
      root.addEventListener("pointercancel", endDrag);
    }

    if (boosting) {
      window.addEventListener(
        "scroll",
        (e) => {
          const source = e.target;
          const isPage = source === document || source === document.documentElement || source === document.body;
          if (!isPage && !(source instanceof Node && source.contains(root))) return;
          const pos = isPage ? window.scrollY : source.scrollTop;
          const now = performance.now();
          if (source !== scrollSource || now - scrollAt > 200) {
            scrollSource = source;
            scrollPos = pos;
            scrollAt = now;
            return;
          }
          const instant = (pos - scrollPos) / (Math.max(8, now - scrollAt) / 1000);
          scrollVelocity = scrollVelocity * 0.5 + instant * 0.5;
          scrollPos = pos;
          scrollAt = now;
        },
        { capture: true, passive: true }
      );
    }

    let isIntersecting = true;
    if (typeof IntersectionObserver !== "undefined") {
      isIntersecting = false;
      new IntersectionObserver(([entry]) => {
        isIntersecting = entry.isIntersecting;
        if (isIntersecting) start();
        else stop();
      }).observe(root);
    } else {
      start();
    }

    document.addEventListener("visibilitychange", () => {
      if (document.hidden) stop();
      else if (isIntersecting) start();
    });

    return { start, stop, measure };
  };
})(window.RT);
