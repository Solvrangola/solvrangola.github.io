/* ============================================================
   trends.js — curvas de vida: séries, gráficos e leituras
   ============================================================ */
(function () {
  "use strict";
  const ALV = window.ALV;
  const U = ALV.U;

  const KEYS = ["saude", "vinculos", "proposito", "recursos", "equilibrio"];
  const COLORS = {
    saude: "#93d6a6",
    vinculos: "#e9a1ad",
    proposito: "#e7c184",
    recursos: "#8fb8e8",
    equilibrio: "#b9a2ef",
  };
  const LABELS = {
    saude: "Saúde",
    vinculos: "Vínculos",
    proposito: "Propósito",
    recursos: "Recursos",
    equilibrio: "Equilíbrio",
  };
  const PERIODS = [
    { key: "all", label: "Toda a vida", take: 0 },
    { key: "25", label: "25 anos", take: 25 },
    { key: "10", label: "10 anos", take: 10 },
  ];

  const reduced = () =>
    !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

  function round(n) { return Math.round(n); }
  function clamp(n, a, b) { return Math.min(b, Math.max(a, n)); }

  function series(state) {
    const snaps = (state && Array.isArray(state.snapshots) ? state.snapshots : [])
      .filter((s) => s && s.stats && Number.isFinite(s.year));
    if (snaps.length) return snaps.map((s) => ({
      year: s.year,
      age: Number.isFinite(s.age) ? s.age : null,
      values: KEYS.map((k) => clamp(round(s.stats[k] || 0), 0, 100)),
    }));
    if (!state) return [];
    return [{
      year: state.player.birthYear,
      age: 0,
      values: KEYS.map((k) => clamp(round((state.stats || {})[k] || 0), 0, 100)),
    }];
  }

  function slice(list, take) {
    if (!take || list.length <= take) return list;
    return list.slice(-take);
  }

  /* ---------- geometria ---------- */
  function smoothPath(points, tension) {
    if (points.length < 2) return points.length ? "M" + points[0][0] + "," + points[0][1] : "";
    const t = tension == null ? 0.18 : tension;
    let d = "M" + points[0][0].toFixed(2) + "," + points[0][1].toFixed(2);
    for (let i = 0; i < points.length - 1; i++) {
      const p0 = points[i - 1] || points[i];
      const p1 = points[i];
      const p2 = points[i + 1];
      const p3 = points[i + 2] || p2;
      const c1x = p1[0] + (p2[0] - p0[0]) * t;
      const c1y = p1[1] + (p2[1] - p0[1]) * t;
      const c2x = p2[0] - (p3[0] - p1[0]) * t;
      const c2y = p2[1] - (p3[1] - p1[1]) * t;
      d += "C" + c1x.toFixed(2) + "," + c1y.toFixed(2) + " " + c2x.toFixed(2) + "," + c2y.toFixed(2) + " " + p2[0].toFixed(2) + "," + p2[1].toFixed(2);
    }
    return d;
  }

  function geometry(list, width, height, lo, hi, step) {
    const pad = { l: width < 520 ? 30 : 38, r: 14, t: 16, b: 34 };
    const innerW = Math.max(10, width - pad.l - pad.r);
    const innerH = Math.max(10, height - pad.t - pad.b);
    const n = list.length;
    const gap = n > 1 ? innerW / (n - 1) : 0;
    const x = (i) => pad.l + (n > 1 ? i * gap : innerW / 2);
    const y = (v) => pad.t + (1 - (v - lo) / Math.max(1, hi - lo)) * innerH;
    return { pad, innerW, innerH, x, y, lo, hi, step };
  }

  function niceStep(raw) {
    const pow = Math.pow(10, Math.floor(Math.log10(Math.max(1, raw))));
    const norm = raw / pow;
    const mult = norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 5 ? 5 : 10;
    return mult * pow;
  }

  function range(list) {
    let min = 100;
    let max = 0;
    list.forEach((p) => p.values.forEach((v) => {
      if (v < min) min = v;
      if (v > max) max = v;
    }));
    let lo = Math.max(0, Math.floor((min - 5) / 5) * 5);
    let hi = Math.min(100, Math.ceil((max + 5) / 5) * 5);
    if (hi - lo < 20) hi = Math.min(100, lo + 20);
    let step = niceStep((hi - lo) / 4);
    lo = Math.max(0, Math.floor(lo / step) * step);
    while (lo + step * 4 < hi && lo + step * 8 <= 100) step *= 2;
    return { lo, hi: Math.min(100, lo + step * 4), step };
  }

  /* ---------- resumo e leituras ---------- */
  function summary(state) {
    const list = series(state);
    if (list.length < 2) return null;
    const first = list[0];
    const last = list[list.length - 1];
    const avg = (key, arr) => arr.reduce((s, p) => s + p.values[key], 0) / arr.length;
    const perStat = {};
    KEYS.forEach((key, i) => {
      let peak = list[0];
      let low = list[0];
      list.forEach((p) => {
        if (p.values[i] > peak.values[i]) peak = p;
        if (p.values[i] < low.values[i]) low = p;
      });
      perStat[key] = {
        avg: avg(i, list),
        peak, low,
        delta: last.values[i] - first.values[i],
        current: last.values[i],
        start: first.values[i],
      };
    });
    const overall = list.map((p) => ({
      year: p.year,
      age: p.age,
      score: p.values.reduce((a, b) => a + b, 0) / p.values.length,
    }));
    let best = overall[0];
    let worst = overall[0];
    overall.forEach((p) => {
      if (p.score > best.score) best = p;
      if (p.score < worst.score) worst = p;
    });
    let swing = null;
    for (let i = 1; i < overall.length; i++) {
      const diff = overall[i].score - overall[i - 1].score;
      if (!swing || Math.abs(diff) > Math.abs(swing.diff)) swing = { diff, year: overall[i].year, age: overall[i].age };
    }
    return { list, perStat, best, worst, swing, first, last };
  }

  function readings(state) {
    const s = summary(state);
    if (!s) return [];
    const out = [];
    const strongest = KEYS.map((k) => ({ k, v: s.perStat[k].avg })).sort((a, b) => b.v - a.v)[0];
    const weakest = KEYS.map((k) => ({ k, v: s.perStat[k].avg })).sort((a, b) => a.v - b.v)[0];
    out.push({
      label: "eixo dominante",
      text: LABELS[strongest.k] + " sustentou a vida (média " + round(strongest.v) + "). " + LABELS[weakest.k] + " foi o eixo mais frágil (média " + round(weakest.v) + ").",
    });
    const peak = KEYS.map((k) => ({ k, year: s.perStat[k].peak.year, v: s.perStat[k].peak.values[KEYS.indexOf(k)] }))
      .sort((a, b) => b.v - a.v)[0];
    out.push({
      label: "ponto alto",
      text: LABELS[peak.k] + " chegou a " + peak.v + " em " + peak.year + ", aos " + (s.perStat[peak.k].peak.age != null ? s.perStat[peak.k].peak.age : "—") + " anos.",
    });
    if (s.swing && Math.abs(s.swing.diff) >= 4) {
      out.push({
        label: "viragem",
        text: (s.swing.diff > 0 ? "A maior subida" : "A maior queda") + " aconteceu em " + s.swing.year + " (" + (s.swing.diff > 0 ? "+" : "") + round(s.swing.diff) + " pontos de média).",
      });
    }
    return out;
  }

  function trendBadge(key, state) {
    const list = series(state);
    if (list.length < 2) return "";
    const i = KEYS.indexOf(key);
    const last = list[list.length - 1].values[i];
    const ref = list[Math.max(0, list.length - 6)].values[i];
    const diff = last - ref;
    const flat = Math.abs(diff) < 3;
    const dir = flat ? "flat" : diff > 0 ? "up" : "down";
    const arrow = flat ? "→" : diff > 0 ? "▲" : "▼";
    const title = flat ? "estável nos últimos anos" : (diff > 0 ? "+" : "") + diff + " nos últimos anos";
    return '<span class="trend-badge is-' + dir + '" title="' + title + '" aria-label="' + title + '">' + arrow + '<i>' + (flat ? "" : Math.abs(diff)) + "</i></span>";
  }

  function sparkline(state, key, opts) {
    opts = opts || {};
    const list = slice(series(state), opts.take || 12);
    const i = KEYS.indexOf(key);
    if (list.length < 2) return "";
    const w = 120;
    const h = 28;
    const min = Math.min.apply(null, list.map((p) => p.values[i]));
    const max = Math.max.apply(null, list.map((p) => p.values[i]));
    const span = Math.max(8, max - min);
    const pts = list.map((p, idx) => {
      const x = (idx / (list.length - 1)) * (w - 2) + 1;
      const y = h - 2 - ((p.values[i] - min) / span) * (h - 6);
      return [x, y];
    });
    const id = "sp" + key + "-" + Math.random().toString(36).slice(2, 7);
    const color = COLORS[key];
    const line = smoothPath(pts, 0.2);
    const area = line + "L" + (w - 1) + "," + h + "L1," + h + "Z";
    return '<svg class="spark" viewBox="0 0 ' + w + " " + h + '" width="100%" height="' + h + '" preserveAspectRatio="none" aria-hidden="true">' +
      '<defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="' + color + '" stop-opacity=".35"/>' +
      '<stop offset="1" stop-color="' + color + '" stop-opacity="0"/></linearGradient></defs>' +
      '<path d="' + area + '" fill="url(#' + id + ')"/>' +
      '<path class="spark-line" d="' + line + '" fill="none" stroke="' + color + '" stroke-width="1.6" stroke-linecap="round" vector-effect="non-scaling-stroke"/>' +
      '<circle cx="' + pts[pts.length - 1][0].toFixed(1) + '" cy="' + pts[pts.length - 1][1].toFixed(1) + '" r="1.8" fill="' + color + '"/>' +
      "</svg>";
  }

  /* ---------- gráfico principal ---------- */
  function buildChart(container, state, opts) {
    opts = opts || {};
    const period = PERIODS.find((p) => p.key === opts.period) || PERIODS[0];
    const list = slice(series(state), period.take);
    const hidden = opts.hidden || new Set();
    container.innerHTML = "";
    if (list.length < 2) {
      container.innerHTML = '<p class="trends-empty">A curva aparece depois das primeiras escolhas.</p>';
      return null;
    }

    const width = Math.max(300, Math.round(container.clientWidth || 640));
    const height = width < 520 ? 210 : 300;
    const rg = range(list);
    const g = geometry(list, width, height, rg.lo, rg.hi, rg.step);
    const n = list.length;

    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("class", "trend-svg");
    svg.setAttribute("viewBox", "0 0 " + width + " " + height);
    svg.setAttribute("width", "100%");
    svg.setAttribute("height", height);
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", "Evolução das cinco dimensões da vida entre " + list[0].year + " e " + list[n - 1].year);

    const defs = document.createElementNS(svgNS, "defs");
    KEYS.forEach((key) => {
      const grad = document.createElementNS(svgNS, "linearGradient");
      grad.setAttribute("id", "area-" + key);
      grad.setAttribute("x1", "0");
      grad.setAttribute("y1", "0");
      grad.setAttribute("x2", "0");
      grad.setAttribute("y2", "1");
      const a = document.createElementNS(svgNS, "stop");
      a.setAttribute("offset", "0");
      a.setAttribute("stop-color", COLORS[key]);
      a.setAttribute("stop-opacity", ".38");
      const b = document.createElementNS(svgNS, "stop");
      b.setAttribute("offset", "1");
      b.setAttribute("stop-color", COLORS[key]);
      b.setAttribute("stop-opacity", "0");
      grad.appendChild(a);
      grad.appendChild(b);
      defs.appendChild(grad);
    });
    svg.appendChild(defs);

    const steps = Math.max(1, Math.round((g.hi - g.lo) / g.step));
    for (let s2 = 0; s2 <= steps; s2++) {
      const v = Math.round(g.lo + g.step * s2);
      const line = document.createElementNS(svgNS, "line");
      line.setAttribute("x1", g.pad.l);
      line.setAttribute("x2", width - g.pad.r);
      line.setAttribute("y1", g.y(v));
      line.setAttribute("y2", g.y(v));
      line.setAttribute("class", "trend-grid" + (s2 === 0 ? " is-mid" : ""));
      svg.appendChild(line);
      const label = document.createElementNS(svgNS, "text");
      label.setAttribute("x", g.pad.l - 8);
      label.setAttribute("y", g.y(v) + 3.5);
      label.setAttribute("text-anchor", "end");
      label.setAttribute("class", "trend-axis");
      label.textContent = v;
      svg.appendChild(label);
    }

    const ticks = n <= 4 ? list.map((_, i) => i) : [0, Math.round((n - 1) / 3), Math.round(((n - 1) * 2) / 3), n - 1];
    ticks.forEach((i, idx) => {
      const label = document.createElementNS(svgNS, "text");
      label.setAttribute("x", g.x(i));
      label.setAttribute("y", height - 10);
      label.setAttribute("text-anchor", idx === 0 ? "start" : idx === ticks.length - 1 ? "end" : "middle");
      label.setAttribute("class", "trend-axis");
      label.textContent = list[i].year;
      svg.appendChild(label);
    });

    const layers = {};
    KEYS.forEach((key, i) => {
      const pts = list.map((p, idx) => [g.x(idx), g.y(p.values[i])]);
      const line = smoothPath(pts, 0.16);
      const group = document.createElementNS(svgNS, "g");
      group.setAttribute("class", "trend-series" + (hidden.has(key) ? " is-off" : ""));
      group.dataset.key = key;

      const area = document.createElementNS(svgNS, "path");
      area.setAttribute("d", line + "L" + g.x(n - 1) + "," + (height - g.pad.b) + "L" + g.x(0) + "," + (height - g.pad.b) + "Z");
      area.setAttribute("fill", "url(#area-" + key + ")");
      area.setAttribute("class", "trend-area");
      group.appendChild(area);

      const stroke = document.createElementNS(svgNS, "path");
      stroke.setAttribute("d", line);
      stroke.setAttribute("fill", "none");
      stroke.setAttribute("stroke", COLORS[key]);
      stroke.setAttribute("stroke-width", "2");
      stroke.setAttribute("stroke-linecap", "round");
      stroke.setAttribute("stroke-linejoin", "round");
      stroke.setAttribute("class", "trend-line");
      group.appendChild(stroke);

      const dot = document.createElementNS(svgNS, "circle");
      dot.setAttribute("cx", pts[pts.length - 1][0]);
      dot.setAttribute("cy", pts[pts.length - 1][1]);
      dot.setAttribute("r", "3");
      dot.setAttribute("fill", COLORS[key]);
      dot.setAttribute("class", "trend-dot");
      group.appendChild(dot);

      svg.appendChild(group);
      layers[key] = { group, stroke, area, pts };
    });

    const cursor = document.createElementNS(svgNS, "g");
    cursor.setAttribute("class", "trend-cursor");
    cursor.style.opacity = "0";
    const cursorLine = document.createElementNS(svgNS, "line");
    cursorLine.setAttribute("y1", g.pad.t);
    cursorLine.setAttribute("y2", height - g.pad.b);
    cursorLine.setAttribute("class", "trend-cursor-line");
    cursor.appendChild(cursorLine);
    KEYS.forEach((key) => {
      const c = document.createElementNS(svgNS, "circle");
      c.setAttribute("r", "3.4");
      c.setAttribute("fill", COLORS[key]);
      c.dataset.key = key;
      cursor.appendChild(c);
    });
    svg.appendChild(cursor);

    const hit = document.createElementNS(svgNS, "rect");
    hit.setAttribute("x", g.pad.l);
    hit.setAttribute("y", g.pad.t);
    hit.setAttribute("width", g.innerW);
    hit.setAttribute("height", g.innerH);
    hit.setAttribute("fill", "transparent");
    hit.setAttribute("class", "trend-hit");
    svg.appendChild(hit);

    const tooltip = document.createElement("div");
    tooltip.className = "trend-tooltip";
    tooltip.hidden = true;

    const stage = document.createElement("div");
    stage.className = "trend-stage";
    stage.appendChild(svg);
    stage.appendChild(tooltip);
    container.appendChild(stage);

    function indexFor(clientX) {
      const rect = svg.getBoundingClientRect();
      const rel = ((clientX - rect.left) / rect.width) * width;
      const raw = (rel - g.pad.l) / (g.innerW || 1);
      return clamp(Math.round(raw * (n - 1)), 0, n - 1);
    }

    function showAt(i) {
      const x = g.x(i);
      cursor.style.opacity = "1";
      cursorLine.setAttribute("x1", x);
      cursorLine.setAttribute("x2", x);
      cursor.querySelectorAll("circle").forEach((c) => {
        const key = c.dataset.key;
        const off = hidden.has(key);
        c.style.opacity = off ? "0" : "1";
        if (!off) c.setAttribute("cx", x);
        if (!off) c.setAttribute("cy", g.y(list[i].values[KEYS.indexOf(key)]));
      });
      const point = list[i];
      tooltip.innerHTML = '<span class="tt-year">' + point.year + (point.age != null ? ' <i>· ' + point.age + " anos</i>" : "") + "</span>" +
        KEYS.filter((k) => !hidden.has(k)).map((k) => {
          const v = point.values[KEYS.indexOf(k)];
          return '<span class="tt-row"><i style="background:' + COLORS[k] + '"></i>' + LABELS[k] + "<b>" + v + "</b></span>";
        }).join("");
      tooltip.hidden = false;
      const ratio = x / width;
      tooltip.style.left = clamp(ratio * 100, 12, 88) + "%";
    }

    function hideCursor() {
      cursor.style.opacity = "0";
      tooltip.hidden = true;
    }

    hit.addEventListener("pointermove", (ev) => showAt(indexFor(ev.clientX)));
    hit.addEventListener("pointerdown", (ev) => showAt(indexFor(ev.clientX)));
    hit.addEventListener("pointerleave", hideCursor);
    svg.addEventListener("blur", hideCursor);

    if (!reduced()) {
      KEYS.forEach((key) => {
        const path = layers[key].stroke;
        const len = path.getTotalLength ? path.getTotalLength() : 0;
        if (!len) return;
        path.style.strokeDasharray = len;
        path.style.strokeDashoffset = len;
        path.style.transition = "stroke-dashoffset 1.1s cubic-bezier(.2,.7,.2,1)";
        requestAnimationFrame(() => { path.style.strokeDashoffset = "0"; });
      });
    }

    function updateAreas() {
      const solo = KEYS.length - hidden.size === 1;
      KEYS.forEach((key) => {
        const area = layers[key].area;
        area.style.transition = "opacity .45s ease";
        area.style.opacity = solo && !hidden.has(key) ? "1" : "0";
      });
    }
    updateAreas();

    return {
      svg,
      list,
      toggle(key) {
        if (hidden.has(key)) hidden.delete(key);
        else hidden.add(key);
        const group = layers[key].group;
        group.classList.toggle("is-off", hidden.has(key));
        updateAreas();
        hideCursor();
      },
      destroy() { container.innerHTML = ""; },
    };
  }

  function legendHTML(state, hidden) {
    const list = series(state);
    const last = list[list.length - 1];
    return KEYS.map((k, i) => {
      const v = last ? last.values[i] : 0;
      return '<button type="button" class="trend-key' + (hidden.has(k) ? " is-off" : "") + '" data-key="' + k + '" aria-pressed="' + (!hidden.has(k)) + '">' +
        '<i style="background:' + COLORS[k] + '"></i><span>' + LABELS[k] + "</span><b>" + v + "</b></button>";
    }).join("");
  }

  function panelHTML(state, opts) {
    opts = opts || {};
    const hidden = opts.hidden || new Set();
    const s = summary(state);
    const period = opts.period || "all";
    const chips = PERIODS.map((p) =>
      '<button type="button" class="trend-period' + (p.key === period ? " is-active" : "") + '" data-period="' + p.key + '">' + p.label + "</button>"
    ).join("");
    const foot = s
      ? '<div class="trend-foot">' +
        '<div><span>média</span><b>' + round(s.list.reduce((a, p) => a + p.values.reduce((x, y) => x + y, 0) / 5, 0) / s.list.length) + "</b></div>" +
        '<div><span>melhor ano</span><b>' + s.best.year + "</b><i>" + round(s.best.score) + " de média</i></div>" +
        '<div><span>mais difícil</span><b>' + s.worst.year + "</b><i>" + round(s.worst.score) + " de média</i></div>" +
        '<div><span>registos</span><b>' + s.list.length + "</b></div>" +
        "</div>"
      : "";
    const notes = readings(state).map((r) =>
      '<li><span>' + r.label + "</span>" + r.text + "</li>"
    ).join("");
    return '<div class="trends">' +
      '<div class="trends-head"><div class="trends-periods">' + chips + "</div>" +
      '<p class="trends-hint">passe o cursor sobre a curva</p></div>' +
      '<div class="trends-legend">' + legendHTML(state, hidden) + "</div>" +
      '<div class="trends-chart" data-role="chart"></div>' +
      foot +
      (notes ? '<ul class="trends-notes">' + notes + "</ul>" : "") +
      "</div>";
  }

  function mount(container, state, opts) {
    opts = opts || {};
    const hidden = new Set(opts.hidden || []);
    let period = opts.period || "all";
    container.innerHTML = panelHTML(state, { hidden, period });
    let chart = null;
    const chartEl = container.querySelector('[data-role="chart"]');

    function renderChart() {
      chart = buildChart(chartEl, state, { period, hidden });
    }
    renderChart();

    container.querySelectorAll(".trend-key").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.dataset.key;
        if (chart) chart.toggle(key);
        else if (hidden.has(key)) hidden.delete(key);
        else hidden.add(key);
        const off = hidden.has(key);
        btn.classList.toggle("is-off", off);
        btn.setAttribute("aria-pressed", String(!off));
      });
    });
    container.querySelectorAll(".trend-period").forEach((btn) => {
      btn.addEventListener("click", () => {
        period = btn.dataset.period;
        container.querySelectorAll(".trend-period").forEach((b) => b.classList.toggle("is-active", b === btn));
        renderChart();
      });
    });

    let lastWidth = container.clientWidth;
    let ro = null;
    if (window.ResizeObserver) {
      ro = new ResizeObserver(() => {
        if (Math.abs(container.clientWidth - lastWidth) < 24) return;
        lastWidth = container.clientWidth;
        renderChart();
      });
      ro.observe(container);
    }
    return {
      destroy() {
        if (ro) ro.disconnect();
        container.innerHTML = "";
      },
    };
  }

  ALV.TRENDS = {
    KEYS, COLORS, LABELS, series, summary, readings, trendBadge, sparkline, mount, panelHTML,
  };
})();
