/* ============================================================
   scene.js — cenário cinematográfico em canvas para a vida
   Camadas com parallax, luz volumétrica e poeira em suspensão.
   ============================================================ */
(function () {
  "use strict";

  const ALV = (window.ALV = window.ALV || {});
  const reduced = () => !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const TIMES = {
    dawn: { top: "#05070f", mid: "#1a1c33", low: "#5c4050", horizon: "#c98a63", sun: "#ffd9ab", sunY: 0.6, stars: 0.3, haze: 0.22 },
    day: { top: "#06101d", mid: "#153050", low: "#3a6b8c", horizon: "#9dbfc8", sun: "#fff3d8", sunY: 0.3, stars: 0, haze: 0.13 },
    dusk: { top: "#05050d", mid: "#221837", low: "#572c4c", horizon: "#cf7150", sun: "#ff9f66", sunY: 0.64, stars: 0.2, haze: 0.2 },
    night: { top: "#020309", mid: "#070c1b", low: "#0e1930", horizon: "#213655", sun: "#cfe2ff", sunY: 0.26, stars: 1, haze: 0.1 },
  };

  const KIND_BY_WORLD = {
    periferia_metropole: "city", favela_litoral: "coast", cidade_pequena: "rural",
    bairro_urbano: "city", cidade_media: "city", interior_universitario: "mansion",
    litoral_medio: "coast", capital_servico: "city", fronteira_agro: "rural",
    bairro_nobre: "city", condominio_fechado: "mansion", heranca_familiar: "mansion",
    empresa_familiar: "mansion", cidade_global: "city", novo_rico: "city",
    tradicao_politica: "mansion", dinastia_empresarial: "mansion", elite_intelectual: "mansion",
    elite_agro: "rural", elite_global: "city", familia_religiosa: "mansion",
    interior_seco: "rural", comunidade_rio: "coast", zona_rural: "rural",
  };

  const TIME_BY_STAGE = {
    primeira: "day", infancia: "day", adolescencia: "dusk", juventude: "night",
    adulto: "night", meio: "dusk", maturidade: "dawn", velhice: "dawn",
  };

  function hash(str) {
    let h = 2166136261;
    const s = String(str == null ? "" : str);
    for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }

  let canvas = null;
  let ctx = null;
  let raf = 0;
  let w = 0;
  let h = 0;
  let dpr = 1;
  let spec = null;
  let geometry = null;
  let start = 0;
  let pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  let onPointer = null;
  let onResize = null;

  function build(spec) {
    const rnd = mulberry32(hash(spec.seed + "|" + spec.kind + "|" + spec.time));
    const g = { stars: [], dust: [], buildings: [], hills: [], trees: [], windows: [], lamps: [] };

    const starCount = Math.round(90 * (TIMES[spec.time] || TIMES.dusk).stars);
    for (let i = 0; i < starCount; i++) {
      g.stars.push({ x: rnd(), y: rnd() * 0.55, r: 0.4 + rnd() * 1.1, p: rnd() * 6.28, s: 0.5 + rnd() * 1.6 });
    }
    for (let i = 0; i < 46; i++) {
      g.dust.push({ x: rnd(), y: rnd(), r: 0.5 + rnd() * 1.8, vx: (rnd() - 0.5) * 0.012, vy: -0.004 - rnd() * 0.012, p: rnd() * 6.28 });
    }

    if (spec.kind === "city") {
      for (let layer = 0; layer < 2; layer++) {
        const count = layer === 0 ? 26 : 15;
        let x = -0.05;
        for (let i = 0; i < count; i++) {
          const bw = (layer === 0 ? 0.02 : 0.035) + rnd() * (layer === 0 ? 0.045 : 0.07);
          const bh = (layer === 0 ? 0.1 : 0.16) + rnd() * (layer === 0 ? 0.2 : 0.34);
          const b = { x, w: bw, h: bh, layer, lit: 0.1 + rnd() * 0.5, seed: Math.floor(rnd() * 1e6) };
          g.buildings.push(b);
          const cols = Math.max(2, Math.round(bw * 160));
          const rows = Math.max(3, Math.round(bh * 120));
          for (let cx = 0; cx < cols; cx++) {
            for (let cy = 0; cy < rows; cy++) {
              if (rnd() > 0.42) continue;
              g.windows.push({
                layer, x: b.x + (bw * (cx + 0.5)) / cols, y: 1 - bh + (bh * (cy + 0.5)) / rows,
                w: (bw / cols) * 0.36, h: (bh / rows) * 0.4, warm: rnd(),
              });
            }
          }
          x += bw + (layer === 0 ? 0.006 : 0.014) + rnd() * 0.01;
        }
      }
      for (let i = 0; i < 5; i++) g.lamps.push({ x: 0.08 + rnd() * 0.84, y: 0.86 + rnd() * 0.05, r: 0.04 + rnd() * 0.05 });
    }

    if (spec.kind === "rural") {
      for (let layer = 0; layer < 2; layer++) {
        const pts = [];
        let y = 0.62 + layer * 0.08;
        for (let i = 0; i <= 8; i++) {
          y += (rnd() - 0.5) * 0.07;
          pts.push({ x: i / 8, y: Math.max(0.5, Math.min(0.82, y)) });
        }
        g.hills.push({ pts, layer });
      }
      for (let i = 0; i < 12; i++) {
        g.trees.push({ x: rnd(), y: 0.72 + rnd() * 0.16, s: 0.4 + rnd() * 0.9, layer: rnd() > 0.5 ? 1 : 0 });
      }
    }

    if (spec.kind === "coast") {
      g.hills.push({ pts: [{ x: 0, y: 0.58 }, { x: 0.3, y: 0.52 }, { x: 0.62, y: 0.57 }, { x: 1, y: 0.54 }], layer: 0 });
      for (let i = 0; i < 7; i++) g.trees.push({ x: rnd() * 0.5, y: 0.6 + rnd() * 0.04, s: 0.3 + rnd() * 0.4, layer: 0 });
    }

    if (spec.kind === "mansion") {
      for (let i = 0; i < 6; i++) g.trees.push({ x: i / 6 + rnd() * 0.06, y: 0.78 + rnd() * 0.05, s: 0.9 + rnd() * 0.8, layer: 1, palm: true });
    }

    return g;
  }

  function sky() {
    const pal = TIMES[spec.time] || TIMES.dusk;
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, pal.top);
    g.addColorStop(0.42, pal.mid);
    g.addColorStop(0.74, pal.low);
    g.addColorStop(1, pal.horizon);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    const sx = w * 0.72 + pointer.x * 10;
    const sy = h * pal.sunY + pointer.y * 6;
    const glow = ctx.createRadialGradient(sx, sy, 0, sx, sy, Math.max(w, h) * 0.55);
    glow.addColorStop(0, pal.sun);
    glow.addColorStop(0.08, hexA(pal.sun, 0.5));
    glow.addColorStop(0.3, hexA(pal.sun, 0.1));
    glow.addColorStop(1, hexA(pal.sun, 0));
    ctx.globalCompositeOperation = "lighter";
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = "source-over";

    ctx.beginPath();
    ctx.arc(sx, sy, Math.max(10, w * 0.012), 0, 6.283);
    ctx.fillStyle = hexA(pal.sun, 0.85);
    ctx.fill();
  }

  function hexA(hex, a) {
    const m = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
    if (!m) return "rgba(255,255,255," + a + ")";
    return "rgba(" + parseInt(m[1], 16) + "," + parseInt(m[2], 16) + "," + parseInt(m[3], 16) + "," + a + ")";
  }

  function stars(t) {
    if (!geometry.stars.length) return;
    ctx.save();
    for (const s of geometry.stars) {
      const a = 0.35 + 0.5 * Math.abs(Math.sin(t * 0.001 * s.s + s.p));
      ctx.fillStyle = "rgba(220,232,255," + a.toFixed(3) + ")";
      ctx.beginPath();
      ctx.arc(s.x * w + pointer.x * 6, s.y * h + pointer.y * 4, s.r, 0, 6.283);
      ctx.fill();
    }
    ctx.restore();
  }

  function hills() {
    for (const layer of [0, 1]) {
      const items = geometry.hills.filter((x) => x.layer === layer);
      if (!items.length) continue;
      for (const hill of items) {
        ctx.beginPath();
        ctx.moveTo(-20, h);
        const px = pointer.x * (layer ? 16 : 6);
        hill.pts.forEach((p, i) => {
          const x = p.x * (w + 40) - 20 + px;
          const y = p.y * h + pointer.y * (layer ? 8 : 3);
          if (i === 0) ctx.lineTo(x, y);
          else {
            const prev = hill.pts[i - 1];
            const cx = ((prev.x + p.x) / 2) * (w + 40) - 20 + px;
            ctx.quadraticCurveTo(cx, prev.y * h, x, y);
          }
        });
        ctx.lineTo(w + 20, h);
        ctx.closePath();
        ctx.fillStyle = layer ? "rgba(4,6,12,0.92)" : "rgba(8,10,20,0.72)";
        ctx.fill();
      }
    }
  }

  function city(t) {
    const pal = TIMES[spec.time] || TIMES.dusk;
    const night = spec.time === "night" || spec.time === "dusk";
    for (const layer of [0, 1]) {
      const shift = pointer.x * (layer ? 22 : 8);
      const items = geometry.buildings.filter((b) => b.layer === layer);
      for (const b of items) {
        const x = b.x * w + shift;
        const bw = b.w * w;
        const bh = b.h * h;
        const y = h - bh - (layer === 0 ? h * 0.06 : 0);
        ctx.fillStyle = layer === 0 ? "rgba(9,12,22,0.78)" : "rgba(4,6,13,0.95)";
        ctx.fillRect(x, y, bw, bh + h);
        if (layer === 1) {
          ctx.fillStyle = "rgba(255,214,160,0.05)";
          ctx.fillRect(x, y, bw, 2);
        }
      }
      if (night) {
        for (const win of geometry.windows.filter((x) => x.layer === layer)) {
          const x = win.x * w + shift;
          const y = h - win.y * h;
          const flick = 0.55 + 0.45 * Math.sin(t * 0.0007 + win.warm * 20);
          const a = 0.06 + win.warm * 0.22 * flick;
          ctx.fillStyle = win.warm > 0.62 ? "rgba(255,206,140," + a.toFixed(3) + ")" : "rgba(170,205,255," + (a * 0.7).toFixed(3) + ")";
          ctx.fillRect(x, y, win.w * w, win.h * h);
        }
      }
    }
    for (const lamp of geometry.lamps) {
      const x = lamp.x * w + pointer.x * 18;
      const y = lamp.y * h;
      const r = lamp.r * w;
      const g = ctx.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, hexA(pal.sun, 0.16));
      g.addColorStop(1, hexA(pal.sun, 0));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, 6.283);
      ctx.fill();
    }
  }

  function trees() {
    for (const tr of geometry.trees) {
      const x = tr.x * w + pointer.x * (tr.layer ? 20 : 8);
      const y = tr.y * h;
      const s = tr.s * h * 0.09;
      ctx.fillStyle = tr.layer ? "rgba(3,5,10,0.95)" : "rgba(7,10,18,0.8)";
      if (tr.palm) {
        ctx.fillRect(x - s * 0.035, y - s * 1.7, s * 0.07, s * 1.7);
        ctx.lineWidth = s * 0.07;
        ctx.strokeStyle = ctx.fillStyle;
        for (let i = 0; i < 7; i++) {
          const a = -Math.PI + (i / 6) * Math.PI;
          const ex = x + Math.cos(a) * s * 1.35;
          const ey = y - s * 1.55 + Math.sin(a) * s * 0.55 + s * 0.6;
          ctx.beginPath();
          ctx.moveTo(x, y - s * 1.66);
          ctx.quadraticCurveTo(x + Math.cos(a) * s * 0.85, y - s * 1.85 + Math.sin(a) * s * 0.4, ex, ey);
          ctx.stroke();
        }
      } else {
        ctx.beginPath();
        ctx.arc(x, y - s * 0.9, s * 0.75, 0, 6.283);
        ctx.arc(x - s * 0.5, y - s * 0.5, s * 0.55, 0, 6.283);
        ctx.arc(x + s * 0.5, y - s * 0.55, s * 0.5, 0, 6.283);
        ctx.fill();
      }
    }
  }

  function coast(t) {
    const pal = TIMES[spec.time] || TIMES.dusk;
    const horizon = h * 0.62;
    const g = ctx.createLinearGradient(0, horizon, 0, h);
    g.addColorStop(0, "rgba(10,16,30,0.95)");
    g.addColorStop(0.5, "rgba(6,10,20,0.98)");
    g.addColorStop(1, "rgba(2,4,9,1)");
    ctx.fillStyle = g;
    ctx.fillRect(0, horizon, w, h - horizon);

    const sx = w * 0.72 + pointer.x * 10;
    const refl = ctx.createLinearGradient(sx, horizon, sx, h);
    refl.addColorStop(0, hexA(pal.sun, 0.22));
    refl.addColorStop(1, hexA(pal.sun, 0));
    ctx.fillStyle = refl;
    ctx.fillRect(sx - w * 0.09, horizon, w * 0.18, h - horizon);

    ctx.strokeStyle = hexA(pal.sun, 0.14);
    ctx.lineWidth = 1;
    for (let i = 0; i < 16; i++) {
      const y = horizon + (h - horizon) * (i / 16);
      const amp = (i / 16) * 14;
      ctx.beginPath();
      ctx.moveTo(sx - amp, y + Math.sin(t * 0.0009 + i) * 1.6);
      ctx.lineTo(sx + amp, y + Math.cos(t * 0.0011 + i) * 1.6);
      ctx.stroke();
    }
  }

  function interior(t) {
    const pal = TIMES[spec.time] || TIMES.dusk;
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, "rgba(8,9,16,1)");
    g.addColorStop(1, "rgba(3,4,8,1)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    const wx = w * 0.14 + pointer.x * 8;
    const wy = h * 0.16;
    const ww = w * 0.3;
    const wh = h * 0.5;
    const beam = ctx.createLinearGradient(wx, wy, wx + ww * 1.6, wy + wh * 1.2);
    beam.addColorStop(0, hexA(pal.sun, 0.2));
    beam.addColorStop(0.45, hexA(pal.sun, 0.06));
    beam.addColorStop(1, hexA(pal.sun, 0));
    ctx.fillStyle = beam;
    ctx.beginPath();
    ctx.moveTo(wx, wy);
    ctx.lineTo(wx + ww, wy);
    ctx.lineTo(wx + ww * 1.9, h);
    ctx.lineTo(wx + ww * 0.4, h);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "rgba(255,240,214,0.1)";
    ctx.fillRect(wx, wy, ww, wh);
    ctx.strokeStyle = "rgba(255,240,214,0.16)";
    ctx.lineWidth = 2;
    ctx.strokeRect(wx, wy, ww, wh);
    ctx.beginPath();
    ctx.moveTo(wx + ww / 2, wy);
    ctx.lineTo(wx + ww / 2, wy + wh);
    ctx.moveTo(wx, wy + wh / 2);
    ctx.lineTo(wx + ww, wy + wh / 2);
    ctx.stroke();

    ctx.fillStyle = "rgba(2,3,6,0.85)";
    ctx.fillRect(0, h * 0.86, w, h * 0.14);
  }

  function dust(t) {
    const pal = TIMES[spec.time] || TIMES.dusk;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (const d of geometry.dust) {
      const x = ((d.x + d.vx * t * 0.06 + pointer.x * 0.02) % 1 + 1) % 1;
      const y = ((d.y + d.vy * t * 0.06) % 1 + 1) % 1;
      const a = 0.05 + 0.09 * Math.abs(Math.sin(t * 0.0008 + d.p));
      ctx.fillStyle = hexA(pal.sun, a);
      ctx.beginPath();
      ctx.arc(x * w, y * h, d.r, 0, 6.283);
      ctx.fill();
    }
    ctx.restore();
  }

  function ground() {
    const g = ctx.createLinearGradient(0, h * 0.8, 0, h);
    g.addColorStop(0, "rgba(3,4,8,0)");
    g.addColorStop(1, "rgba(2,3,6,0.96)");
    ctx.fillStyle = g;
    ctx.fillRect(0, h * 0.8, w, h * 0.2);
  }

  function vignette() {
    const g = ctx.createRadialGradient(w * 0.5, h * 0.45, Math.min(w, h) * 0.25, w * 0.5, h * 0.5, Math.max(w, h) * 0.78);
    g.addColorStop(0, "rgba(0,0,0,0)");
    g.addColorStop(1, "rgba(0,0,0,0.72)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }

  function frame(ts) {
    if (!ctx || !spec) return;
    const t = reduced() ? 0 : ts - start;
    pointer.x += (pointer.tx - pointer.x) * 0.06;
    pointer.y += (pointer.ty - pointer.y) * 0.06;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    sky();
    stars(t);
    if (spec.kind === "coast") { hills(); coast(t); trees(); ground(); }
    else if (spec.kind === "rural") { hills(); trees(); ground(); }
    else if (spec.kind === "city") { city(t); ground(); }
    else if (spec.kind === "mansion") { hills(); trees(); ground(); }
    else { interior(t); }
    dust(t);
    vignette();

    if (!reduced()) raf = requestAnimationFrame(frame);
  }

  function resize() {
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    w = Math.max(1, Math.round(rect.width));
    h = Math.max(1, Math.round(rect.height));
    dpr = Math.min(2, Math.max(1, window.devicePixelRatio || 1));
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function render() {
    if (!ctx || !spec) return;
    cancelAnimationFrame(raf);
    if (reduced()) { frame(0); return; }
    raf = requestAnimationFrame(frame);
  }

  const SCENE = {
    attach(el) {
      canvas = el;
      if (!canvas) return;
      ctx = canvas.getContext("2d", { alpha: true });
      onResize = () => { resize(); render(); };
      window.addEventListener("resize", onResize);
      onPointer = (e) => {
        pointer.tx = (e.clientX / window.innerWidth - 0.5) * 2;
        pointer.ty = (e.clientY / window.innerHeight - 0.5) * 2;
      };
      window.addEventListener("pointermove", onPointer, { passive: true });
    },
    set(next) {
      if (!canvas) return;
      const prev = spec;
      spec = Object.assign({ seed: "vida", kind: "city", time: "dusk" }, next || {});
      spec.kind = KIND_BY_WORLD[spec.worldKey] || spec.kind || "city";
      spec.time = TIME_BY_STAGE[spec.stage] || spec.time || "dusk";
      geometry = build(spec);
      const changed = !prev || prev.kind !== spec.kind || prev.time !== spec.time;
      if (changed) {
        canvas.style.opacity = "0";
        setTimeout(() => { resize(); render(); canvas.style.opacity = "1"; }, 260);
      } else {
        render();
      }
    },
    refresh() { resize(); render(); },
    destroy() {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onPointer);
      canvas = null; ctx = null; spec = null; geometry = null;
    },
  };

  ALV.SCENE = SCENE;
})();
