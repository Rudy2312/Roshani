/**
 * Roshani Technologies – Retro-Industrial Pixel-Art Engineering Animation
 * Crisp 2D canvas pixel-art scene: rotating shaft, meshing gears, cutaway gearbox & machine press.
 * Colors: Forest Green (#244C3A / #18382B), Warm Cream (#F6F0E4 / #FFFDF7), Terracotta (#C96B50 / #DF9278)
 */

(function () {
  "use strict";

  const cv = document.getElementById("cv");
  const hero = document.getElementById("hero");
  if (!cv || !hero) return;

  const reduced = Boolean(
    window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );

  // Create crisp pixel-art canvas
  const mc = document.createElement("canvas");
  mc.id = "mc";
  mc.setAttribute("role", "img");
  mc.setAttribute(
    "aria-label",
    "Pixel-art engineering animation showing rotating mechanical gears, drive shaft, gearbox and industrial machine."
  );
  cv.parentElement.insertBefore(mc, cv.nextSibling);

  const ctx = mc.getContext("2d");
  if (!ctx) return;

  // Logical pixel grid (crisp retro-industrial resolution)
  const PW = 160;
  const PH = 112;
  mc.width = PW;
  mc.height = PH;

  const PAL = {
    deepGreen: "#18382B",
    forest: "#244C3A",
    sage: "#3B6B54",
    cream: "#F6F0E4",
    lightCream: "#FFFDF7",
    creamShadow: "#D7CCB8",
    terracotta: "#C96B50",
    softTerra: "#DF9278",
    darkTerra: "#9A4832",
    ink: "#292722",
  };

  function px(x, y, w, h, color) {
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  function drawPixelCircle(cx, cy, r, color) {
    ctx.fillStyle = color;
    const r2 = r * r;
    for (let dy = -r; dy <= r; dy++) {
      for (let dx = -r; dx <= r; dx++) {
        if (dx * dx + dy * dy <= r2) {
          ctx.fillRect(Math.round(cx + dx), Math.round(cy + dy), 1, 1);
        }
      }
    }
  }

  function drawPixelGear(cx, cy, r, teeth, angle, fill, rim, hub) {
    // Teeth
    ctx.fillStyle = rim;
    for (let i = 0; i < teeth; i++) {
      const a = angle + (i / teeth) * Math.PI * 2;
      const tx = cx + Math.cos(a) * (r + 2);
      const ty = cy + Math.sin(a) * (r + 2);
      ctx.fillRect(Math.round(tx - 1), Math.round(ty - 1), 3, 3);
    }
    // Outer body
    drawPixelCircle(cx, cy, r, rim);
    drawPixelCircle(cx, cy, r - 1, fill);
    // Spokes (rotating)
    ctx.fillStyle = PAL.deepGreen;
    for (let s = 0; s < 4; s++) {
      const a = angle + (s * Math.PI) / 2;
      const sx = cx + Math.cos(a) * (r * 0.52);
      const sy = cy + Math.sin(a) * (r * 0.52);
      ctx.fillRect(Math.round(sx - 1), Math.round(sy - 1), 2, 2);
    }
    // Hub & bore
    drawPixelCircle(cx, cy, Math.max(2, Math.floor(r * 0.32)), hub);
    ctx.fillStyle = PAL.ink;
    ctx.fillRect(Math.round(cx), Math.round(cy), 1, 1);
  }

  function drawRivet(x, y) {
    px(x, y, 2, 2, PAL.creamShadow);
    px(x, y, 1, 1, PAL.lightCream);
  }

  let frameTick = 0;
  let visible = true;
  let rafId = 0;
  let lastTime = 0;

  function renderScene(tick) {
    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, PW, PH);

    const t = tick * 0.045;
    const pulse = Math.floor(tick / 18) % 2;
    const pistonOffset = Math.round(Math.sin(t * 2) * 4);

    // 1. Machine Baseplate & Workbench Shadow
    px(12, 92, 136, 4, PAL.creamShadow);
    px(16, 86, 128, 7, PAL.deepGreen);
    px(16, 86, 128, 2, PAL.sage);
    drawRivet(20, 89);
    drawRivet(78, 89);
    drawRivet(138, 89);

    // 2. Left Drive Motor Unit (Forest Green + Cooling Fins)
    px(20, 58, 28, 28, PAL.forest);
    px(20, 58, 28, 3, PAL.sage);
    px(20, 83, 28, 3, PAL.deepGreen);
    for (let fy = 63; fy <= 79; fy += 4) {
      px(23, fy, 16, 2, PAL.deepGreen);
      px(23, fy, 16, 1, PAL.creamShadow);
    }
    // Motor indicator LEDs
    px(42, 62, 3, 2, pulse ? PAL.terracotta : PAL.softTerra);
    px(42, 66, 3, 2, pulse ? PAL.lightCream : PAL.sage);
    // Motor mount pedestal
    px(26, 82, 16, 4, PAL.terracotta);

    // 3. Rotating Horizontal Drive Shaft + Flexible Coupling
    const shaftY = 70;
    px(48, shaftY - 2, 68, 5, PAL.creamShadow);
    px(48, shaftY - 2, 68, 2, PAL.lightCream);
    px(48, shaftY + 2, 68, 1, PAL.ink);

    // Animated shaft keyway / spiral bands moving vertically across shaft
    const bandShift = Math.floor(tick * 0.35) % 8;
    for (let sx = 50 + bandShift; sx < 114; sx += 8) {
      px(sx, shaftY - 1, 2, 3, PAL.forest);
    }

    // Terracotta Shaft Coupling
    px(54, shaftY - 4, 7, 9, PAL.darkTerra);
    px(55, shaftY - 4, 5, 4, PAL.terracotta);
    px(56, shaftY - 2 + (Math.floor(tick * 0.25) % 4), 3, 1, PAL.lightCream);

    // 4. Cutaway Gearbox Frame (Center-Right)
    px(68, 30, 56, 56, PAL.deepGreen);
    px(70, 32, 52, 52, "#122A20");
    // Gearbox outer rim & corner bolts
    px(68, 30, 56, 2, PAL.sage);
    px(68, 84, 56, 2, PAL.ink);
    drawRivet(71, 33);
    drawRivet(119, 33);
    drawRivet(71, 81);
    drawRivet(119, 81);

    // 5. Meshing Pixel-Art Gears inside Cutaway Gearbox
    // Driver Pinion (Terracotta, 10 teeth, rotates clockwise)
    drawPixelGear(84, 68, 10, 10, t * 1.4, PAL.terracotta, PAL.darkTerra, PAL.lightCream);

    // Driven Spur Gear (Warm Cream, 14 teeth, rotates counter-clockwise at inverse ratio)
    drawPixelGear(103, 52, 14, 14, -t * (10 / 14) * 1.4 + 0.22, PAL.cream, PAL.creamShadow, PAL.terracotta);

    // Upper Secondary Output Gear (Sage Green, 8 teeth, rotates clockwise)
    drawPixelGear(84, 41, 7, 8, t * (14 / 8) * (10 / 14) * 1.4, PAL.sage, PAL.forest, PAL.softTerra);

    // 6. Right-Side Vertical Press / Actuator Assembly (driven by upper shaft)
    px(124, 38, 16, 48, PAL.forest);
    px(124, 38, 16, 2, PAL.sage);
    // Upper output shaft connecting gearbox to actuator
    px(114, 40, 14, 3, PAL.cream);
    // Reciprocating terracotta piston rod
    px(130, 48 + pistonOffset, 4, 18, PAL.terracotta);
    px(127, 64 + pistonOffset, 10, 5, PAL.softTerra);
    px(127, 68 + pistonOffset, 10, 1, PAL.darkTerra);
    // Anvil block below piston
    px(126, 78, 12, 8, PAL.creamShadow);
    px(126, 78, 12, 2, PAL.lightCream);

    // 7. Subtle Pixel Activity Particles (Steam / Spark puffs above gearbox vent)
    px(94, 24, 6, 6, PAL.forest);
    const puff1 = (Math.floor(tick * 0.2) % 14);
    const puff2 = ((Math.floor(tick * 0.2) + 7) % 14);
    if (puff1 < 11) {
      px(95 + (puff1 % 2), 21 - puff1, 2, 2, puff1 < 5 ? PAL.softTerra : PAL.creamShadow);
    }
    if (puff2 < 11) {
      px(98 - (puff2 % 2), 21 - puff2, 2, 2, puff2 < 5 ? PAL.cream : PAL.creamShadow);
    }
  }

  function loop(now) {
    rafId = 0;
    const dt = lastTime ? now - lastTime : 16;
    if (dt >= 28) {
      lastTime = now;
      if (!reduced) frameTick += 1;
      renderScene(frameTick);
    }
    if (visible && !reduced) {
      rafId = requestAnimationFrame(loop);
    }
  }

  renderScene(0);

  if (typeof IntersectionObserver !== "undefined") {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !rafId && !reduced) {
        lastTime = 0;
        rafId = requestAnimationFrame(loop);
      }
    }).observe(hero);
  }

  if (!reduced) {
    rafId = requestAnimationFrame(loop);
  }
})();
