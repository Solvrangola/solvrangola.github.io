/* ============================================================
   visuals.js — atlas celeste, constelações vivas e microinterações
   ============================================================ */
(function () {
  "use strict";

  const ALV = window.ALV || (window.ALV = {});
  const reduced = () => !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const finePointer = () => !!(window.matchMedia && window.matchMedia("(pointer:fine)").matches);

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
    }[c]));
  }

  function hash(str) {
    let h = 2166136261;
    const s = String(str == null ? "" : str);
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function colorOf(p) {
    const raw = p && p.color;
    if (typeof raw === "string" && /^#[0-9a-f]{3,8}$/i.test(raw)) return raw;
    if (ALV.WORLDS && ALV.WORLDS.roleColor) {
      try { return ALV.WORLDS.roleColor(p && p.role); } catch (e) {}
    }
    return "#e7c184";
  }

  function firstName(name) {
    const n = String(name || "—").trim().split(/\s+/)[0];
    return n.length > 13 ? n.slice(0, 12) + "…" : n;
  }

  /**
   * A constellation generated from the people in a life.
   * The self is the still center; everyone else orbits on a deterministic path.
   */
  function constellation(people, opts) {
    const o = opts || {};
    const mini = !!o.mini;
    const W = mini ? 300 : 640;
    const H = mini ? 190 : 340;
    const cx = W / 2;
    const cy = H / 2;
    const list = (people || []).filter((p) => p && p.name).slice(0, o.max || 18);
    if (!list.length) {
      return '<svg class="constellation-svg is-empty" viewBox="0 0 ' + W + " " + H + '" aria-hidden="true">' +
        '<circle cx="' + cx + '" cy="' + cy + '" r="2.4" fill="#e7c184" opacity=".45"/>' +
        '<circle cx="' + cx + '" cy="' + cy + '" r="22" fill="none" stroke="#e7c184" stroke-opacity=".12" stroke-dasharray="2 6"/>' +
        "</svg>";
    }

    const seed = String(o.seed || "");
    const selfIndex = Math.max(0, list.findIndex((p) => /voc[eê]|eu|self/i.test(String(p.role || ""))));
    const self = list[selfIndex] || list[0];
    const others = list.filter((p, i) => i !== selfIndex);
    const ringX = mini ? 118 : 248;
    const ringY = mini ? 66 : 126;

    let out = '<svg class="constellation-svg' + (mini ? " is-mini" : "") + '" viewBox="0 0 ' + W + " " + H + '" aria-hidden="true">';
    out += '<g class="c-orbits" fill="none" stroke="#e7c184" stroke-opacity=".12">';
    out += '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + ringX + '" ry="' + ringY + '" stroke-dasharray="2 8"/>';
    out += '<ellipse cx="' + cx + '" cy="' + cy + '" rx="' + (ringX * 0.62) + '" ry="' + (ringY * 1.2) + '" stroke-opacity=".07" transform="rotate(28 ' + cx + " " + cy + ')"/>';
    out += "</g>";

    const bgCount = mini ? 14 : 28;
    out += '<g class="c-bg-stars" fill="#f7e3b8">';
    for (let i = 0; i < bgCount; i++) {
      const h = hash(seed + ":" + i);
      const x = 12 + (h % Math.max(1, W - 24));
      const y = 12 + ((h >>> 9) % Math.max(1, H - 24));
      const r = 0.5 + ((h >>> 18) % 10) / 9;
      out += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + r.toFixed(2) + '" opacity="' + (0.18 + ((h >>> 24) % 40) / 100).toFixed(2) + '"/>';
    }
    out += "</g>";

    const nodes = [];
    const n = others.length;
    others.forEach((p, i) => {
      const h = hash(seed + "|" + p.name + "|" + (p.from == null ? "" : p.from));
      const angle = (i / Math.max(1, n)) * Math.PI * 2 - Math.PI / 2 + (((h % 200) / 100) - 1) * 0.12;
      const ring = i % 3 === 2 ? 0.68 : 1;
      const x = cx + Math.cos(angle) * ringX * ring;
      const y = cy + Math.sin(angle) * ringY * ring;
      nodes.push({ p: p, x: x, y: y, color: colorOf(p) });
    });

    // delicate lines first, stars above them
    out += '<g class="c-lines" stroke="#8fd6cb" stroke-opacity=".28" stroke-width="' + (mini ? ".8" : "1") + '" fill="none">';
    nodes.forEach((node, i) => {
      out += '<path d="M' + cx + " " + cy + " L" + node.x.toFixed(1) + " " + node.y.toFixed(1) + '" pathLength="1" style="animation-delay:' + (0.08 * i).toFixed(2) + 's"/>';
      if (i > 0 && i % 2 === 0) {
        const prev = nodes[i - 1];
        out += '<path d="M' + prev.x.toFixed(1) + " " + prev.y.toFixed(1) + " L" + node.x.toFixed(1) + " " + node.y.toFixed(1) + '" pathLength="1" stroke-opacity=".12" style="animation-delay:' + (0.1 * i).toFixed(2) + 's"/>';
      }
    });
    out += "</g>";

    out += '<g class="c-core" transform="translate(' + cx + " " + cy + ')">' +
      '<circle r="' + (mini ? 12 : 24) + '" fill="' + colorOf(self) + '" opacity=".08"/>' +
      '<circle r="' + (mini ? 5 : 8) + '" fill="' + colorOf(self) + '" opacity=".2"/>' +
      '<circle r="' + (mini ? 2.1 : 3.2) + '" fill="#f7e3b8"/>' +
      '<circle r="' + (mini ? 9 : 15) + '" fill="none" stroke="#f7e3b8" stroke-opacity=".25" stroke-dasharray="1 5" class="c-core-ring"/>' +
      "</g>";

    out += '<g class="c-stars">';
    nodes.forEach((node, i) => {
      out += '<g class="c-node" style="--c:' + esc(node.color) + ';animation-delay:' + (0.06 * i).toFixed(2) + 's">' +
        '<circle cx="' + node.x.toFixed(1) + '" cy="' + node.y.toFixed(1) + '" r="' + (mini ? 4.8 : 8) + '" fill="' + esc(node.color) + '" opacity=".1"/>' +
        '<circle cx="' + node.x.toFixed(1) + '" cy="' + node.y.toFixed(1) + '" r="' + (mini ? 1.6 : 2.5) + '" fill="' + esc(node.color) + '"/>' +
        (o.labels ? '<text class="c-label" x="' + node.x.toFixed(1) + '" y="' + (node.y + (mini ? 12 : 17)).toFixed(1) + '" text-anchor="middle">' + esc(firstName(node.p.name)) + "</text>" : "") +
        "</g>";
    });
    out += "</g>";

    if (o.labels) {
      out += '<text class="c-label c-label-self" x="' + cx + '" y="' + (cy + (mini ? 17 : 25)) + '" text-anchor="middle">' + esc(firstName(self.name)) + "</text>";
    }
    out += "</svg>";
    return out;
  }

  /* ---------- pointer light ---------- */
  let cursor = null;
  let cursorRaf = 0;
  function initCursor() {
    if (reduced() || !finePointer() || cursor) return;
    cursor = document.createElement("div");
    cursor.className = "cursor-glow";
    cursor.setAttribute("aria-hidden", "true");
    document.body.appendChild(cursor);
    let x = -500, y = -500, tx = -500, ty = -500;
    const paint = () => {
      x += (tx - x) * 0.16;
      y += (ty - y) * 0.16;
      cursor.style.transform = "translate3d(" + (x - 240) + "px," + (y - 240) + "px,0)";
      cursorRaf = requestAnimationFrame(paint);
    };
    window.addEventListener("pointermove", (e) => {
      if (e.pointerType === "touch") return;
      tx = e.clientX; ty = e.clientY;
      cursor.style.opacity = ".55";
    }, { passive: true });
    window.addEventListener("pointerleave", () => { cursor.style.opacity = "0"; });
    paint();
  }

  /* ---------- tactile tilt ---------- */
  const tilted = new WeakSet();
  function attachTilt(el) {
    if (!el || tilted.has(el) || reduced() || !finePointer()) return;
    tilted.add(el);
    el.classList.add("is-tilt-ready");
    const set = (rx, ry, lift) => {
      el.style.setProperty("--rx", rx.toFixed(2) + "deg");
      el.style.setProperty("--ry", ry.toFixed(2) + "deg");
      el.style.setProperty("--lift", lift + "px");
    };
    el.addEventListener("pointermove", (e) => {
      if (e.pointerType === "touch") return;
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / Math.max(1, r.width) - 0.5;
      const py = (e.clientY - r.top) / Math.max(1, r.height) - 0.5;
      set(-py * 4.5, px * 5.5, -5);
    }, { passive: true });
    el.addEventListener("pointerleave", () => set(0, 0, 0));
  }

  /* ---------- reveal on scroll ---------- */
  let observer = null;
  function reveal(el) {
    if (!el || el.dataset.revealBound) return;
    el.dataset.revealBound = "1";
    if (reduced() || !observer) { el.classList.add("is-inview"); return; }
    el.classList.add("will-reveal");
    observer.observe(el);
  }

  function initReveal() {
    if (observer || !("IntersectionObserver" in window)) return;
    observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-inview");
        observer.unobserve(entry.target);
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
  }

  /* ---------- numbers that arrive ---------- */
  function countUp(el) {
    if (!el) return;
    const target = Number(el.dataset.count);
    if (!Number.isFinite(target)) return;
    if (reduced()) { el.textContent = String(target); return; }
    const start = performance.now();
    const from = 0;
    const dur = 900 + (hash(el.textContent) % 300);
    const tick = (t) => {
      const p = Math.min(1, (t - start) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = String(Math.round(from + (target - from) * eased));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  function countUpAll(root) {
    if (!root) return;
    root.querySelectorAll("[data-count]").forEach(countUp);
  }

  function scan(root) {
    const scope = root && root.querySelectorAll ? root : document;
    scope.querySelectorAll(".tilt").forEach(attachTilt);
    scope.querySelectorAll(".reveal-on-scroll").forEach(reveal);
    if (scope !== document) {
      if (scope.classList && scope.classList.contains("tilt")) attachTilt(scope);
      if (scope.classList && scope.classList.contains("reveal-on-scroll")) reveal(scope);
    }
  }

  function init() {
    initReveal();
    initCursor();
    scan(document);
    document.addEventListener("visibilitychange", () => {
      if (cursor) cursor.style.opacity = document.hidden ? "0" : ".55";
    });
  }

  ALV.VISUALS = {
    init: init,
    scan: scan,
    constellation: constellation,
    countUpAll: countUpAll,
    reduced: reduced,
  };
})();
