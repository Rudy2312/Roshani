const $ = (s) => document.querySelector(s),
  NS = "http://www.w3.org/2000/svg";
const cm = ["LINE", "OFFSET", "TRIM", "DIMLINEAR", "PLOT"];
let ci = 0,
  cc = 0,
  del = false;
function ty() {
  const w = cm[ci];
  cc += del ? -1 : 1;
  $("#ty").textContent = w.slice(0, cc);
  let t = del ? 40 : 110;
  if (!del && cc === w.length) {
    del = true;
    t = 1200;
  } else if (del && cc === 0) {
    del = false;
    ci = (ci + 1) % cm.length;
    t = 300;
  }
  setTimeout(ty, t);
}
if (matchMedia("(prefers-reduced-motion:reduce)").matches) $("#ty").textContent = "LINE";
else ty();

const bd = $("#bd"),
  sh = $("#sh"),
  pv = $("#pv"),
  st = $("#st"),
  authWarn = $("#auth-warn"),
  dlBtn = $("#dl");

let tool = "LINE",
  a = null,
  freePts = [],
  isLoggedIn = false,
  usedCount = 0;

const FREE_LIMIT = 2;

function updateAuthUi() {
  if (dlBtn) dlBtn.style.display = isLoggedIn ? "" : "none";
  if (authWarn) {
    authWarn.style.display = !isLoggedIn && usedCount >= FREE_LIMIT ? "flex" : "none";
  }
}

fetch("/api/auth", { credentials: "include" })
  .then((r) => (r.ok ? r.json() : null))
  .then((d) => {
    isLoggedIn = Boolean(d && d.authenticated);
    updateAuthUi();
  })
  .catch(() => {
    isLoggedIn = false;
    updateAuthUi();
  });

const rawPt = (e) => {
  const r = bd.getBoundingClientRect();
  return [
    Math.round(((e.clientX - r.left) / r.width) * 800),
    Math.round(((e.clientY - r.top) / r.height) * 400),
  ];
};

const pt = (e) => {
  const [x, y] = rawPt(e);
  return [Math.round(x / 20) * 20, Math.round(y / 20) * 20];
};

function createSvg(tag, attrs = {}) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  return el;
}

function shape(t, p, q, cls) {
  if (t === "LINE") {
    return createSvg("line", { x1: p[0], y1: p[1], x2: q[0], y2: q[1], ...(cls ? { class: cls } : {}) });
  }
  if (t === "CIRCLE") {
    return createSvg("circle", {
      cx: p[0],
      cy: p[1],
      r: Math.hypot(q[0] - p[0], q[1] - p[1]),
      ...(cls ? { class: cls } : {}),
    });
  }
  if (t === "RECT") {
    return createSvg("rect", {
      x: Math.min(p[0], q[0]),
      y: Math.min(p[1], q[1]),
      width: Math.abs(q[0] - p[0]),
      height: Math.abs(q[1] - p[1]),
      ...(cls ? { class: cls } : {}),
    });
  }
  if (t === "POLYGON") {
    const rad = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const sides = 6;
    const pts = [];
    for (let i = 0; i < sides; i++) {
      const ang = (Math.PI * 2 * i) / sides - Math.PI / 2;
      pts.push(`${Math.round(p[0] + rad * Math.cos(ang))},${Math.round(p[1] + rad * Math.sin(ang))}`);
    }
    return createSvg("polygon", { points: pts.join(" "), ...(cls ? { class: cls } : {}) });
  }
  if (t === "DIM") {
    const g = createSvg("g", cls ? { class: cls } : {});
    const dx = q[0] - p[0],
      dy = q[1] - p[1];
    const len = Math.hypot(dx, dy);
    g.appendChild(createSvg("line", { x1: p[0], y1: p[1], x2: q[0], y2: q[1] }));
    if (len > 0) {
      const nx = (-dy / len) * 6,
        ny = (dx / len) * 6;
      g.appendChild(createSvg("line", { x1: p[0] - nx, y1: p[1] - ny, x2: p[0] + nx, y2: p[1] + ny }));
      g.appendChild(createSvg("line", { x1: q[0] - nx, y1: q[1] - ny, x2: q[0] + nx, y2: q[1] + ny }));
      const txt = createSvg("text", {
        x: (p[0] + q[0]) / 2,
        y: (p[1] + q[1]) / 2 - 8,
        "text-anchor": "middle",
        fill: "#f5c542",
        stroke: "none",
        "font-size": "12",
        "font-family": "Share Tech Mono, monospace",
      });
      txt.textContent = `${Math.round(len)} mm`;
      g.appendChild(txt);
    }
    return g;
  }
  return createSvg("line", { x1: p[0], y1: p[1], x2: q[0], y2: q[1], ...(cls ? { class: cls } : {}) });
}

function findTargetShape(e) {
  let el = e.target;
  while (el && el !== bd && el.parentNode !== sh) el = el.parentNode;
  if (el && el.parentNode === sh) return el;
  return sh.lastElementChild;
}

function recordUsage() {
  usedCount += 1;
  updateAuthUi();
}

function isBlocked() {
  if (!isLoggedIn && usedCount >= FREE_LIMIT) {
    updateAuthUi();
    st.textContent = "Login required: You have used 2 free components. Please log in to continue drawing.";
    return true;
  }
  return false;
}

const msg = () => {
  if (isBlocked()) return;
  if (tool === "ROTATE") {
    st.textContent = "Command: ROTATE. Click an object to rotate it by 45°.";
  } else if (tool === "FREEHAND") {
    st.textContent = a ? "Command: FREE HAND. Drag to sketch." : "Command: FREE HAND. Press and drag to sketch.";
  } else {
    st.textContent =
      "Command: " +
      tool +
      ". " +
      (a ? "Specify " + (tool === "CIRCLE" || tool === "POLYGON" ? "radius" : "next point") + "." : "Specify first point.");
  }
};

bd.addEventListener("pointerdown", (e) => {
  if (isBlocked()) return;

  if (tool === "ROTATE") {
    const target = findTargetShape(e);
    if (target) {
      const b = target.getBBox();
      const cx = b.x + b.width / 2,
        cy = b.y + b.height / 2;
      const prev = Number(target.dataset.rot || 0);
      const next = (prev + 45) % 360;
      target.dataset.rot = String(next);
      target.setAttribute("transform", `rotate(${next} ${cx} ${cy})`);
      recordUsage();
    }
    msg();
    return;
  }

  if (tool === "FREEHAND") {
    a = rawPt(e);
    freePts = [a];
    bd.setPointerCapture(e.pointerId);
    msg();
    return;
  }

  a = pt(e);
  bd.setPointerCapture(e.pointerId);
  msg();
});

bd.addEventListener("pointermove", (e) => {
  if (!a) return;
  if (tool === "FREEHAND") {
    freePts.push(rawPt(e));
    pv.replaceChildren(
      createSvg("polyline", { points: freePts.map((p) => p.join(",")).join(" ") })
    );
    return;
  }
  pv.replaceChildren(shape(tool, a, pt(e)));
});

bd.addEventListener("pointerup", (e) => {
  if (!a) return;
  pv.replaceChildren();
  if (tool === "FREEHAND") {
    if (freePts.length > 1) {
      sh.appendChild(
        createSvg("polyline", {
          points: freePts.map((p) => p.join(",")).join(" "),
          class: "s",
        })
      );
      recordUsage();
    }
    freePts = [];
    a = null;
    msg();
    return;
  }

  const b = pt(e);
  if (a[0] !== b[0] || a[1] !== b[1]) {
    sh.appendChild(shape(tool, a, b, "s"));
    recordUsage();
  }
  a = null;
  msg();
});

document.querySelectorAll("[data-t]").forEach(
  (b) =>
    (b.onclick = () => {
      tool = b.dataset.t;
      document.querySelectorAll("[data-t]").forEach((x) => x.setAttribute("aria-pressed", x === b));
      msg();
    })
);

$("#un").onclick = () => sh.lastChild && sh.lastChild.remove();
$("#cx").onclick = () => sh.replaceChildren();

if (dlBtn) {
  dlBtn.onclick = () => {
    if (!isLoggedIn) {
      isBlocked();
      return;
    }
    const clone = bd.cloneNode(true);
    clone.setAttribute("xmlns", NS);
    clone.querySelectorAll(".s").forEach((el) => {
      el.setAttribute("fill", "none");
      el.setAttribute("stroke", "#d7e8ff");
      el.setAttribute("stroke-width", "2.4");
    });
    const svgData = new XMLSerializer().serializeToString(clone);
    const svgBlob = new Blob([svgData], { type: "image/svg+xml;charset=utf-8" });
    const url = URL.createObjectURL(svgBlob);
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = 800;
      canvas.height = 400;
      const ctx = canvas.getContext("2d");
      ctx.fillStyle = "#06204a";
      ctx.fillRect(0, 0, 800, 400);
      ctx.drawImage(img, 0, 0, 800, 400);
      URL.revokeObjectURL(url);
      const aEl = document.createElement("a");
      aEl.download = "roshani-autocad-draft.png";
      aEl.href = canvas.toDataURL("image/png");
      aEl.click();
    };
    img.src = url;
  };
}
