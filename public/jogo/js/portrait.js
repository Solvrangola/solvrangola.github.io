/* ============================================================
   portrait.js — comets, camera, generative score, film export
   ============================================================ */
(function () {
  "use strict";
  const ALV = (window.ALV = window.ALV || {});
  const U = ALV.U;

  const PALETTE = ["#f5e6c8", "#8fd6cb", "#e9a1ad", "#e7c184", "#b9a2ef", "#8fb8e8", "#a8d8b0", "#f0b7a0", "#d7b06a", "#9fb7d9"];
  const GOOGLE_COLORS = ["#4285F4", "#EA4335", "#FBBC05", "#34A853"];
  const EXIT_FATES = ["morre", "parte", "some", "volta", "afasta_volta", "afasta_some"];
  const FATES = ["vive", "morre", "parte", "volta", "some", "muda", "afasta_volta", "afasta_some"];

  class PortraitAudio {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.dest = null;
      this.oscs = [];
      this.started = false;
      this.muted = false;
      this.chordIndex = -1;
      this.chords = [
        [220.0, 261.63, 329.63, 392.0],
        [174.61, 220.0, 261.63, 329.63],
        [130.81, 164.81, 196.0, 246.94],
        [196.0, 246.94, 293.66, 329.63],
      ];
    }
    async start() {
      if (!this.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 0.16;
        this.master.connect(this.ctx.destination);
        this.dest = this.ctx.createMediaStreamDestination();
        this.master.connect(this.dest);
        this.padGain = this.ctx.createGain();
        this.padGain.gain.value = 0.5;
        this.filter = this.ctx.createBiquadFilter();
        this.filter.type = "lowpass";
        this.filter.frequency.value = 900;
        this.filter.Q.value = 0.4;
        this.padGain.connect(this.filter);
        this.filter.connect(this.master);
        for (let i = 0; i < 3; i++) {
          const osc = this.ctx.createOscillator();
          osc.type = i === 1 ? "triangle" : "sine";
          osc.frequency.value = 220;
          const g = this.ctx.createGain();
          g.gain.value = 0.09;
          osc.connect(g); g.connect(this.padGain);
          osc.start();
          this.oscs.push(osc);
        }
        this.lfo = this.ctx.createOscillator();
        this.lfo.type = "sine";
        this.lfo.frequency.value = 0.07;
        const lfoGain = this.ctx.createGain();
        lfoGain.gain.value = 260;
        this.lfo.connect(lfoGain); lfoGain.connect(this.filter.frequency);
        this.lfo.start();
      }
      try { await this.ctx.resume(); } catch (e) {}
      this.started = true;
    }
    setChord(freqs) {
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      this.oscs.forEach((osc, i) => {
        const f = freqs[i] || freqs[freqs.length - 1];
        try { osc.frequency.cancelScheduledValues(now); osc.frequency.linearRampToValueAtTime(f, now + 3.5); } catch (e) {}
      });
    }
    update(t) {
      if (!this.ctx || !this.started) return;
      const idx = Math.floor(t / 8) % this.chords.length;
      if (idx !== this.chordIndex) {
        this.chordIndex = idx;
        this.setChord(this.chords[idx]);
      }
    }
    bell(freq, vol) {
      if (!this.ctx || !this.started || this.muted) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, now);
      g.gain.exponentialRampToValueAtTime(vol || 0.09, now + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 3.2);
      osc.connect(g); g.connect(this.master);
      osc.start(now); osc.stop(now + 3.4);
    }
    pause() { if (this.ctx) { try { this.ctx.suspend(); } catch (e) {} } }
    resume() { if (this.ctx) { try { this.ctx.resume(); } catch (e) {} } }
    setMuted(m) {
      this.muted = m;
      if (!this.master) return;
      const now = this.ctx.currentTime;
      this.master.gain.cancelScheduledValues(now);
      this.master.gain.linearRampToValueAtTime(m ? 0 : 0.16, now + 0.4);
    }
    stop() {
      if (!this.ctx) return;
      try { this.ctx.close(); } catch (e) {}
      this.ctx = null; this.started = false; this.oscs = [];
    }
  }

  function finite(v, fallback) {
    if (v == null || v === "") return fallback;
    const n = Number(v);
    return Number.isFinite(n) ? n : fallback;
  }

  function normalizeData(data) {
    const d = Object.assign({}, data || {});
    d.title = String(d.title || "Uma vida").slice(0, 80);
    d.startYear = finite(d.startYear, 1960);
    d.endYear = finite(d.endYear, d.startYear + 80);
    if (d.endYear <= d.startYear) d.endYear = d.startYear + 1;
    d.cast = (Array.isArray(d.cast) ? d.cast : []).slice(0, 50).filter((p) => p && String(p.name || "").trim()).map((p, i) => {
      const from = Math.min(d.endYear, Math.max(d.startYear, finite(p.from, d.startYear)));
      const rawTo = p.to == null || p.to === "" ? null : finite(p.to, null);
      let fate = FATES.indexOf(p.fate) !== -1 ? p.fate : (rawTo == null ? "vive" : "morre");
      let to = rawTo == null ? null : Math.min(d.endYear, Math.max(from, rawTo));
      let changeYear = null;
      let returnYear = null;
      if (fate === "vive") {
        to = null;
      } else if (fate === "muda") {
        changeYear = Math.min(d.endYear, Math.max(from, finite(p.changeYear, rawTo != null ? rawTo : from + 20)));
        to = null;
      } else if (EXIT_FATES.indexOf(fate) !== -1 && to == null) {
        // Last-resort safety for direct Portrait construction; app imports are validated first.
        fate = "vive";
      }
      if (fate === "volta" || fate === "afasta_volta") {
        const base = to == null ? from : to;
        returnYear = Math.min(d.endYear, Math.max(base + 1, finite(p.returnYear, base + 5)));
      }
      return {
        id: String(p.id || "p" + i), name: String(p.name).slice(0, 80), role: String(p.role || "outro").slice(0, 40),
        from, to, fate, returnYear, changeYear,
        color: /^#[0-9a-f]{3,8}$/i.test(String(p.color || "")) ? p.color : PALETTE[i % PALETTE.length],
        note: String(p.note || "").slice(0, 160),
      };
    });
    d.moments = (Array.isArray(d.moments) ? d.moments : []).slice(0, 500).filter((m) => m && m.text).map((m) => ({
      year: Math.min(d.endYear, Math.max(d.startYear, finite(m.year, d.startYear))),
      text: String(m.text).slice(0, 160),
    }));
    return d;
  }

  class Portrait {
    constructor(canvas, data, opts) {
      opts = opts || {};
      this.canvas = canvas;
      this.ctx = canvas.getContext("2d", { alpha: false });
      this.data = normalizeData(data);
      this.duration = U.clamp(Number(opts.duration || data.duration || 30), 20, 120);
      this.intro = Math.min(6, this.duration * 0.06);
      this.outro = Math.min(10, this.duration * 0.1);
      this.main = Math.max(8, this.duration - this.intro - this.outro);
      this.t = 0;
      this.playing = false;
      this.muted = !!opts.muted;
      this.speed = U.clamp(Number(opts.speed || 1), 1, 30);
      this.recording = false;
      this.recorder = null;
      this.recordChunks = [];
      this.recordResolve = null;
      this.recordOnProgress = null;
      this.recordCancelled = false;
      this.recordTimer = null;
      this._lastTs = 0;
      this._raf = null;
      this._caption = null;
      this._captionAlpha = 0;
      this._momentFired = new Set();
      this._pulse = 0;
      this._sizeLocked = false;
      this._savedSize = null;
      this.reducedMotion = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
      this.camera = { x: 0, y: 0, zoom: 1 };
      this._cameraReady = false;
      this.audio = new PortraitAudio();
      this.audio.muted = this.muted;
      this._prepareCast();
      this._initBackground();
      this._groupMoments();
      this._resize();
      this._onResize = () => this._resize();
      window.addEventListener("resize", this._onResize);
      this.onEnd = opts.onEnd || null;
    }

    _prepareCast() {
      const roleOrder = (p) => {
        if (p.id === "player" || /você/.test(p.role)) return 0;
        if (/mãe/.test(p.role)) return 1;
        if (/pai/.test(p.role)) return 2;
        if (/cônjuge|parceir/.test(p.role)) return 3;
        if (/amor/.test(p.role)) return 4;
        if (/filh|filha/.test(p.role)) return 5;
        if (/irmã|irmão/.test(p.role)) return 6;
        if (/avó|avô/.test(p.role)) return 7;
        return 8;
      };
      const cast = this.data.cast.slice().sort((a, b) => roleOrder(a) - roleOrder(b) || a.from - b.from);
      const counts = { mother: 0, father: 0, spouse: 0, love: 0, child: 0, sibling: 0, grand: 0, other: 0 };
      const laneFor = (p) => {
        const role = String(p.role || "").toLowerCase();
        if (p.id === "player" || /você/.test(role)) return 0;
        if (/mãe|mae|madrasta/.test(role)) { const n = counts.mother++; return -(0.72 + n * 0.14); }
        if (/pai|padrasto/.test(role)) { const n = counts.father++; return 0.72 + n * 0.14; }
        if (/cônjuge|conjuge|marido|esposa|parceir/.test(role)) { const n = counts.spouse++; return 0.36 + n * 0.12; }
        if (/amor|namorad|noiv|paix/.test(role)) { const n = counts.love++; return -(0.36 + n * 0.12); }
        if (/filh|filha|enteado|neto|neta/.test(role)) {
          const n = counts.child++;
          return (n % 2 === 0 ? -1 : 1) * Math.min(1.8, 0.5 + 0.22 * Math.floor(n / 2));
        }
        if (/irmã|irmão|irmao|irma/.test(role)) {
          const n = counts.sibling++;
          return (n % 2 === 0 ? -1 : 1) * Math.min(1.8, 0.95 + 0.2 * Math.floor(n / 2));
        }
        if (/avó|avô|avo|bisav/.test(role)) {
          const n = counts.grand++;
          return (n % 2 === 0 ? -1 : 1) * Math.min(1.8, 1.2 + 0.18 * Math.floor(n / 2));
        }
        const n = counts.other++;
        return (n % 2 === 0 ? 1 : -1) * Math.min(1.9, 1.35 + 0.16 * Math.floor(n / 2));
      };
      this.cast = cast.map((p, i) => {
        const lane = laneFor(p);
        const to = p.to == null ? this.data.endYear : p.to;
        return Object.assign({}, p, {
          lane,
          phase: i * 1.71 + (p.from % 7) * 0.13,
          dir: lane >= 0 ? 1 : -1,
          changeYear: p.changeYear != null ? p.changeYear : p.from + (to - p.from) * 0.52,
          _index: i,
        });
      });
    }

    _initBackground() {
      const rng = U.makeRng(String(this.data.seed || "ceu") + "|stars");
      this.stars = [];
      const starCount = this.reducedMotion ? 120 : 210;
      for (let i = 0; i < starCount; i++) {
        this.stars.push({
          x: rng.next(), y: rng.next(),
          size: rng.float(0.4, 1.9),
          alpha: rng.float(0.15, 0.8),
          phase: rng.float(0, Math.PI * 2),
          speed: rng.float(0.2, 1.1),
        });
      }
      this.accents = GOOGLE_COLORS.map((color, i) => ({
        color,
        x: [0.16, 0.78, 0.24, 0.72][i],
        y: [0.18, 0.26, 0.76, 0.82][i],
        phase: i * 1.7,
        size: i === 2 ? 1.5 : 1.2,
      }));
      this.nebulae = [
        { x: 0.2, y: 0.3, r: 0.55, c: "143,214,203", a: 0.10 },
        { x: 0.78, y: 0.22, r: 0.5, c: "185,162,239", a: 0.10 },
        { x: 0.62, y: 0.8, r: 0.6, c: "231,193,132", a: 0.08 },
        { x: 0.1, y: 0.8, r: 0.45, c: "233,161,173", a: 0.07 },
      ];
    }

    _groupMoments() {
      const map = new Map();
      this.data.moments.forEach((m) => {
        if (!map.has(m.year)) map.set(m.year, []);
        map.get(m.year).push(m.text);
      });
      this.moments = Array.from(map.entries())
        .map(([year, texts]) => ({ year, text: texts.join("  ·  ") }))
        .sort((a, b) => a.year - b.year);
    }

    _setSize(w, h, dpr) {
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
      this.W = w; this.H = h; this.dpr = dpr;
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      this._cameraReady = false;
    }

    _resize() {
      if (this._sizeLocked) return;
      const rect = this.canvas.getBoundingClientRect();
      const w = rect.width || window.innerWidth;
      const h = rect.height || window.innerHeight;
      const budget = w * h;
      const dpr = Math.max(1, Math.min(budget > 1000000 ? 1.5 : 2, window.devicePixelRatio || 1));
      this._setSize(w, h, dpr);
    }

    _lockExportSize() {
      if (this._sizeLocked) return;
      this._savedSize = { w: this.canvas.width, h: this.canvas.height, W: this.W, H: this.H, dpr: this.dpr };
      this._sizeLocked = true;
      this._setSize(1080, 1920, 1);
    }

    _restoreSize() {
      if (!this._savedSize) return;
      this._sizeLocked = false;
      this.canvas.width = this._savedSize.w;
      this.canvas.height = this._savedSize.h;
      this.W = this._savedSize.W;
      this.H = this._savedSize.H;
      this.dpr = this._savedSize.dpr;
      this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
      this._savedSize = null;
      this._cameraReady = false;
    }

    _yearAt(t) {
      const start = this.data.startYear, end = this.data.endYear;
      if (t <= this.intro) return start;
      if (t >= this.intro + this.main) return end;
      return start + ((t - this.intro) / this.main) * (end - start);
    }

    _timeOfYear(year) {
      return this.intro + ((year - this.data.startYear) / (this.data.endYear - this.data.startYear)) * this.main;
    }

    _progress(year) {
      return U.clamp((year - this.data.startYear) / (this.data.endYear - this.data.startYear), 0, 1);
    }

    _alphaAt(p, year) {
      if (year < p.from) return 0;
      const fadeIn = U.clamp((year - p.from + 0.8) / 1.4, 0, 1);
      const to = p.to == null ? this.data.endYear : p.to;
      if (year < to) return fadeIn;
      const since = year - to;
      switch (p.fate) {
        case "morre": return fadeIn * (1 - U.clamp(since / 3.0, 0, 1));
        case "parte": return fadeIn * (1 - U.clamp(since / 4.5, 0, 1));
        case "some": return fadeIn * (1 - U.clamp(since / 0.9, 0, 1));
        case "volta": {
          const ret = p.returnYear || (to + 3);
          if (year < ret) return fadeIn * (1 - U.clamp(since / 1.1, 0, 1));
          return U.clamp((year - ret) / 1.2, 0, 1);
        }
        case "afasta_volta": return fadeIn;
        case "afasta_some": return fadeIn * (1 - U.clamp(since / 5, 0, 1));
        case "muda": return fadeIn;
        default: return fadeIn;
      }
    }

    _driftAt(p, year) {
      const to = p.to == null ? this.data.endYear : p.to;
      const since = year - to;
      let dy = 0, dx = 0, scale = 1;
      if (since <= 0) return { dx: 0, dy: 0, scale: 1 };
      switch (p.fate) {
        case "morre": {
          const d = U.clamp(since / 3.0, 0, 1);
          dy = p.dir * d * 0.5; dx = d * 0.035; scale = 1 - d * 0.35;
          break;
        }
        case "parte": {
          const d = U.clamp(since / 4.5, 0, 1);
          dy = p.dir * d * 0.85; dx = d * 0.12; scale = 1 - d * 0.2;
          break;
        }
        case "some": {
          const d = U.clamp(since / 0.9, 0, 1);
          scale = 1 - d * 0.65;
          break;
        }
        case "volta": {
          const ret = p.returnYear || (to + 3);
          if (year < ret) {
            const d = U.clamp(since / 1.1, 0, 1);
            dy = p.dir * d * 0.18; dx = -d * 0.04; scale = 1 - d * 0.2;
          } else {
            const d = U.clamp((year - ret) / 1.2, 0, 1);
            dy = p.dir * (1 - d) * 0.18; dx = -(1 - d) * 0.04;
          }
          break;
        }
        case "afasta_volta": {
          const ret = p.returnYear || (to + 8);
          if (ret > to) {
            const ph = U.clamp((year - to) / (ret - to), 0, 1);
            const s = Math.sin(ph * Math.PI);
            dy = p.dir * s * 1.0; dx = -s * 0.12; scale = 1 - s * 0.3;
          }
          break;
        }
        case "afasta_some": {
          const d = U.clamp(since / 5, 0, 1);
          dy = p.dir * d * 1.1; dx = -d * 0.16; scale = 1 - d * 0.45;
          break;
        }
        default: break;
      }
      dy = U.clamp(dy, -1.4, 1.4);
      return { dx, dy, scale };
    }

    _positionAt(p, year) {
      const prog = this._progress(year);
      const drift = this._driftAt(p, year);
      const sway = this.reducedMotion ? 0 : Math.sin(year * 0.42 + p.phase) * 0.012 + Math.sin(year * 0.11 + p.phase * 1.7) * 0.006;
      const x = 0.5 + p.lane * 0.5 + sway + drift.dy * 0.3;
      const y = 0.92 - prog * 0.84 - drift.dx * 0.35 + (this.reducedMotion ? 0 : Math.sin(year * 0.35 + p.phase) * 0.003);
      return { x, y, scale: drift.scale };
    }

    _computePositions(year) {
      return this.cast.map((p) => {
        const alpha = this._alphaAt(p, year);
        const pos = this._positionAt(p, year);
        const wx = (pos.x - 0.5) * this.W;
        const wy = pos.y * this.H;
        return {
          p, alpha, wx, wy, scale: pos.scale,
          morph: p.fate === "muda" ? U.clamp((year - (p.changeYear || p.from)) / 3, 0, 1) : 0,
          since: p.to == null ? -1 : year - p.to,
        };
      });
    }

    _updateCamera(positions, dt) {
      if (this.reducedMotion) {
        this.camera.x = 0; this.camera.y = 0; this.camera.zoom = 1;
        this._cameraReady = true;
        return;
      }
      const visible = positions.filter((q) => q.alpha > 0.02);
      let tx = 0, ty = 0, tz = 1.05;
      if (visible.length) {
        let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
        for (const q of visible) {
          minX = Math.min(minX, q.wx); maxX = Math.max(maxX, q.wx);
          minY = Math.min(minY, q.wy); maxY = Math.max(maxY, q.wy);
        }
        const spanX = Math.max(180, maxX - minX);
        const spanY = Math.max(160, maxY - minY);
        tz = Math.min(1.08, (this.W * 0.82) / spanX, (this.H * 0.8) / spanY);
        tz = U.clamp(tz, 0.2, 1.08);
        tx = (minX + maxX) / 2;
        ty = (minY + maxY) / 2;
      }
      const k = 1 - Math.exp(-Math.max(0.001, dt) * 2.0);
      if (!this._cameraReady) {
        this.camera.x = tx; this.camera.y = ty; this.camera.zoom = tz;
        this._cameraReady = true;
        return;
      }
      this.camera.x = U.lerp(this.camera.x, tx, k);
      this.camera.y = U.lerp(this.camera.y, ty, k);
      this.camera.zoom = U.lerp(this.camera.zoom, tz, k);
    }

    _screen(wx, wy) {
      return {
        x: (wx - this.camera.x) * this.camera.zoom + this.W / 2,
        y: (wy - this.camera.y) * this.camera.zoom + this.H / 2,
      };
    }

    play() {
      if (this.t >= this.duration) this.restart();
      this.playing = true;
      this.audio.start().then(() => { if (!this.muted) this.audio.setMuted(false); });
      this._lastTs = performance.now();
      if (this._raf) cancelAnimationFrame(this._raf);
      this._raf = requestAnimationFrame((ts) => this._loop(ts));
    }

    pause() {
      this.playing = false;
      if (this._raf) cancelAnimationFrame(this._raf);
      this._raf = null;
      this.audio.pause();
    }

    restart() {
      this.t = 0;
      this.playing = false;
      this._momentFired.clear();
      this._caption = null;
      this._captionAlpha = 0;
      this.camera = { x: 0, y: 0, zoom: 1 };
      this._cameraReady = false;
      this.audio.chordIndex = -1;
      this.draw(0);
      this.play();
    }

    destroy() {
      this.pause();
      this.audio.stop();
      window.removeEventListener("resize", this._onResize);
      if (this.recorder && this.recorder.state !== "inactive") {
        this.recordCancelled = true;
        try { this.recorder.stop(); } catch (e) {}
      }
      if (this.recordTimer) { clearTimeout(this.recordTimer); this.recordTimer = null; }
      if (this._sizeLocked) this._restoreSize();
    }

    _loop(ts) {
      if (!this.playing) return;
      const dt = this._lastTs ? Math.min(0.08, (ts - this._lastTs) / 1000) : 0.016;
      this._lastTs = ts;
      const motionSpeed = this.reducedMotion ? Math.min(this.speed, 0.45) : this.speed;
      this.t += dt * (this.recording ? 1 : motionSpeed);
      if (this.t >= this.duration) {
        this.t = this.duration;
        this.playing = false;
      }
      this.draw(this.t, dt);
      this.audio.update(this.t);
      if (this.recording && this.recordOnProgress) this.recordOnProgress(this.t / this.duration);
      if (this.recording && this.t >= this.duration) this.stopRecording(false);
      if (this.playing) this._raf = requestAnimationFrame((x) => this._loop(x));
      else {
        this._raf = null;
        if (this.onEnd) this.onEnd();
      }
    }

    _fireMoments(t) {
      for (const m of this.moments) {
        const mt = this._timeOfYear(m.year);
        if (t >= mt && !this._momentFired.has(m.year)) {
          this._momentFired.add(m.year);
          this._pulse = 1;
          const idx = Math.abs(Math.round(m.year)) % this.audio.chords.length;
          const chord = this.audio.chords[idx];
          this.audio.bell(chord[1] * 2, 0.07);
        }
      }
    }

    draw(t, dt) {
      this._pulse = Math.max(0, this._pulse - (dt || 0.016) * 0.7);
      const year = this._yearAt(t);
      const positions = this._computePositions(year);
      this._updateCamera(positions, dt || 0.016);
      this._fireMoments(t);
      this._drawBackground(t);
      this._drawYear(year, t);
      this._drawComets(positions, year, t);
      this._drawLabels(positions, year);
      this._drawCaption(t);
      this._drawIntro(t);
      this._drawOutro(t);
      this._drawVignette();
    }

    _drawBackground(t) {
      const ctx = this.ctx, W = this.W, H = this.H;
      ctx.fillStyle = "#02030a";
      ctx.fillRect(0, 0, W, H);

      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (const n of this.nebulae) {
        const cx = n.x * W - this.camera.x * 0.02;
        const cy = n.y * H - this.camera.y * 0.02;
        const r = n.r * Math.max(W, H);
        const breathe = this.reducedMotion ? 1 : 0.85 + 0.15 * Math.sin(t * 0.18 + n.x * 5);
        const g = ctx.createRadialGradient(cx, cy, 0, cx, cy, r);
        g.addColorStop(0, "rgba(" + n.c + "," + (n.a * breathe) + ")");
        g.addColorStop(0.55, "rgba(" + n.c + "," + (n.a * 0.35 * breathe) + ")");
        g.addColorStop(1, "rgba(" + n.c + ",0)");
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, W, H);
      }
      ctx.restore();

      for (const s of this.stars) {
        const sx = ((s.x * W - this.camera.x * 0.035) % W + W) % W;
        const sy = ((s.y * H - this.camera.y * 0.11) % H + H) % H;
        const tw = this.reducedMotion ? 1 : 0.65 + 0.35 * Math.sin(t * s.speed + s.phase);
        ctx.globalAlpha = s.alpha * tw;
        ctx.fillStyle = s.size > 1.4 ? "#f7e3b8" : "#ffffff";
        ctx.fillRect(sx, sy, s.size, s.size);
      }
      ctx.globalAlpha = 1;

      // Four restrained brand accents: blue, red, yellow and green in the sky.
      for (const a of this.accents) {
        const ax = a.x * W;
        const ay = a.y * H;
        const pulse = this.reducedMotion ? 0.75 : 0.7 + 0.3 * Math.sin(t * 0.5 + a.phase);
        ctx.globalAlpha = 0.13 * pulse;
        ctx.fillStyle = a.color;
        ctx.beginPath();
        ctx.arc(ax, ay, a.size * 2.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 0.5 * pulse;
        ctx.beginPath();
        ctx.arc(ax, ay, a.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      const band = ctx.createLinearGradient(W * 0.16, 0, W * 0.84, 0);
      band.addColorStop(0, "rgba(143,214,203,0)");
      band.addColorStop(0.42, "rgba(143,214,203,0.035)");
      band.addColorStop(0.5, "rgba(231,193,132,0.055)");
      band.addColorStop(0.58, "rgba(233,161,173,0.035)");
      band.addColorStop(1, "rgba(233,161,173,0)");
      ctx.fillStyle = band;
      ctx.fillRect(0, 0, W, H);
    }

    _drawYear(year, t) {
      const ctx = this.ctx, W = this.W, H = this.H;
      ctx.save();
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.globalAlpha = 0.055;
      ctx.fillStyle = "#f5e6c8";
      ctx.font = "400 " + Math.round(Math.min(W * 0.42, H * 0.42)) + "px Georgia, serif";
      ctx.fillText(String(Math.round(year)), W * 0.5, H * 0.56);
      ctx.restore();

      ctx.save();
      ctx.textAlign = "right";
      ctx.textBaseline = "top";
      ctx.fillStyle = "rgba(231,193,132,.92)";
      ctx.font = "400 " + Math.round(Math.max(18, Math.min(30, W * 0.023))) + "px Georgia, serif";
      const yearX = W - Math.max(18, W * 0.03);
      ctx.fillText(String(Math.round(year)), yearX, 66);
      if (this._pulse > 0.01) {
        const dotY = 92;
        for (let i = 0; i < GOOGLE_COLORS.length; i++) {
          ctx.globalAlpha = this._pulse * (0.45 + i * 0.1);
          ctx.fillStyle = GOOGLE_COLORS[i];
          ctx.beginPath();
          ctx.arc(yearX - 24 + i * 12, dotY, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }
      ctx.restore();

      ctx.save();
      ctx.textAlign = "left";
      ctx.textBaseline = "bottom";
      ctx.globalAlpha = 0.32;
      ctx.fillStyle = "#f5e6c8";
      ctx.font = "600 9px Arial, sans-serif";
      ctx.fillText("A LEI DA VIDA", Math.max(16, W * 0.02), H - 12);
      ctx.restore();

      const p = U.clamp(t / this.duration, 0, 1);
      const g = ctx.createLinearGradient(0, 0, W, 0);
      g.addColorStop(0, rgba(GOOGLE_COLORS[0], 0.65));
      g.addColorStop(0.34, rgba(GOOGLE_COLORS[1], 0.65));
      g.addColorStop(0.67, rgba(GOOGLE_COLORS[2], 0.7));
      g.addColorStop(1, rgba(GOOGLE_COLORS[3], 0.65));
      ctx.fillStyle = "rgba(255,255,255,.08)";
      ctx.fillRect(0, H - 2, W, 2);
      ctx.fillStyle = g;
      ctx.fillRect(0, H - 2, W * p, 2);
    }

    _drawComets(positions, year, t) {
      if (this.t > this.duration - this.outro + 1.2) return;
      const ctx = this.ctx;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (const q of positions) {
        let alpha = q.alpha;
        if (t < this.intro) alpha *= 0.25 + 0.55 * (t / Math.max(0.001, this.intro));
        if (alpha <= 0.006) continue;
        const head = this._screen(q.wx, q.wy);
        if (head.x < -180 || head.x > this.W + 180 || head.y < -180 || head.y > this.H + 180) continue;
        const p = q.p;
        const flowTilt = this.reducedMotion ? 0 : Math.sin(year * 0.36 + p.phase) * 0.09 + Math.sin(year * 0.11 + p.phase * 1.7) * 0.05;
        const angle = -Math.PI / 2 + flowTilt;
        const color = q.morph ? shiftColor(p.color, q.morph) : p.color;
        const zoom = this.camera.zoom;
        const scale = Math.max(0.35, q.scale);
        const tail = (55 + 105 * scale) * Math.max(0.55, zoom);

        ctx.globalAlpha = alpha * 0.9;
        const glowR = Math.max(10, 26 * zoom * scale);
        const glow = ctx.createRadialGradient(head.x, head.y, 0, head.x, head.y, glowR);
        glow.addColorStop(0, rgba(color, 0.75));
        glow.addColorStop(0.35, rgba(color, 0.22));
        glow.addColorStop(1, rgba(color, 0));
        ctx.fillStyle = glow;
        ctx.beginPath(); ctx.arc(head.x, head.y, glowR, 0, Math.PI * 2); ctx.fill();

        ctx.save();
        ctx.translate(head.x, head.y);
        ctx.rotate(angle);
        const wave = this.reducedMotion ? 0 : (Math.sin(t * 1.15 + p.phase) * 7 + Math.sin(t * 0.43 + p.phase * 1.7) * 3) * zoom;
        const tailGrad = ctx.createLinearGradient(0, 0, -tail, 0);
        tailGrad.addColorStop(0, rgba(color, 0.8));
        tailGrad.addColorStop(0.32, rgba(color, 0.3));
        tailGrad.addColorStop(0.72, rgba(color, 0.1));
        tailGrad.addColorStop(1, rgba(color, 0));

        ctx.globalAlpha = alpha * 0.16;
        ctx.strokeStyle = rgba(color, 0.5);
        ctx.lineCap = "round";
        ctx.lineWidth = Math.max(2, 8 * zoom * scale);
        ctx.beginPath();
        ctx.moveTo(-2, 0);
        ctx.quadraticCurveTo(-tail * 0.45, wave * 0.35, -tail, wave);
        ctx.stroke();

        ctx.globalAlpha = alpha * 0.88;
        ctx.fillStyle = tailGrad;
        const w0 = Math.max(1.1, 2.7 * zoom * scale);
        ctx.beginPath();
        ctx.moveTo(0, -w0);
        ctx.bezierCurveTo(-tail * 0.28, -w0 * 1.45 + wave * 0.25, -tail * 0.66, -w0 * 0.55 - wave * 0.5, -tail, wave);
        ctx.bezierCurveTo(-tail * 0.66, w0 * 0.55 - wave * 0.5, -tail * 0.28, w0 * 1.45 + wave * 0.25, 0, w0);
        ctx.closePath();
        ctx.fill();

        ctx.globalAlpha = alpha * 0.42;
        ctx.strokeStyle = rgba(color, 0.9);
        ctx.lineWidth = Math.max(0.6, 1.05 * zoom * scale);
        ctx.beginPath();
        ctx.moveTo(-2, 0);
        ctx.quadraticCurveTo(-tail * 0.45, wave * 0.35, -tail, wave);
        ctx.stroke();

        const particleCount = this.reducedMotion ? 3 : (this.cast.length > 35 ? 4 : 6);
        for (let k = 1; k <= particleCount; k++) {
          const f = k / (particleCount + 1);
          const px = -tail * f;
          const py = this.reducedMotion ? wave * f : Math.sin(f * 5.2 + t * 1.4 + p.phase) * 2.8 * zoom + wave * f;
          ctx.globalAlpha = alpha * (1 - f) * 0.5;
          ctx.fillStyle = rgba(color, 0.85);
          ctx.beginPath();
          ctx.arc(px, py, Math.max(0.5, 1.15 * zoom * scale), 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        ctx.globalAlpha = alpha;
        ctx.fillStyle = "#fffaf0";
        ctx.beginPath(); ctx.arc(head.x, head.y, Math.max(1.4, 2.6 * zoom * scale), 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = rgba(color, 0.8);
        ctx.beginPath(); ctx.arc(head.x, head.y, Math.max(3, 5.2 * zoom * scale), 0, Math.PI * 2); ctx.fill();

        if ((p.fate === "morre" || p.fate === "parte") && q.since >= 0 && q.since < 2.6) {
          const d = U.clamp(q.since / 2.6, 0, 1);
          const r = (7 + d * 42) * Math.max(0.6, zoom);
          ctx.globalAlpha = (1 - d) * 0.7;
          ctx.strokeStyle = rgba(color, 0.8);
          ctx.lineWidth = Math.max(0.8, 1.4 * zoom);
          ctx.beginPath(); ctx.arc(head.x, head.y, r, 0, Math.PI * 2); ctx.stroke();
          ctx.globalAlpha = (1 - d) * 0.9;
          drawStar(ctx, head.x, head.y, 4, r * 0.55, r * 0.18, color);
        }

        if (p.fate === "muda" && Math.abs(q.morph) < 1) {
          ctx.globalAlpha = alpha * (0.25 + 0.25 * Math.sin(t * 2 + p.phase));
          ctx.strokeStyle = rgba(color, 0.7);
          ctx.lineWidth = Math.max(0.6, 1 * zoom);
          ctx.beginPath(); ctx.arc(head.x, head.y, Math.max(7, 11 * zoom), 0, Math.PI * 2); ctx.stroke();
        }
      }
      ctx.restore();
      ctx.globalAlpha = 1;
    }

    _drawLabels(positions, year) {
      if (this.t < this.intro + 0.5) return;
      if (this.t > this.duration - this.outro + 0.6) return;
      const ctx = this.ctx;
      const zoom = this.camera.zoom;
      const placed = [];
      const captionTop = this.H * 0.735;
      const compact = this.W < 620;
      const overlaps = (a, b) => !(a.x + a.w < b.x || b.x + b.w < a.x || a.y + a.h < b.y || b.y + b.h < a.y);
      for (const q of positions) {
        if (q.alpha <= 0.1) continue;
        const p = q.p;
        if (zoom < 0.34 && p.id !== "player" && !/mãe|pai/.test(p.role)) continue;
        const head = this._screen(q.wx, q.wy);
        if (head.x < -60 || head.x > this.W + 60 || head.y < -40 || head.y > this.H + 40) continue;
        const color = q.morph ? shiftColor(p.color, q.morph) : p.color;
        const isSelf = p.id === "player" || /você/.test(p.role);
        if (compact && !isSelf && !/mãe|pai/.test(p.role)) continue;
        const nameSize = Math.max(11, Math.min(18, 14 * zoom + 3));
        const small = Math.max(8, Math.min(10, 8.5 * zoom + 3));
        const nameText = isSelf ? "Eu" : p.name;
        const dates = p.from + (p.to != null ? " — " + p.to : " —");
        const comeback = p.returnYear ? "  ·  volta " + p.returnYear : "";
        const role = isSelf ? "EU" : String(p.role || "").toUpperCase();
        const dateText = role + "  ·  " + dates + comeback;

        if (compact) {
          const compactName = 12, compactSmall = 8;
          ctx.font = "600 " + compactName + "px Georgia, serif";
          const nameW = ctx.measureText(nameText).width;
          ctx.font = "500 " + compactSmall + "px Arial, sans-serif";
          const dateW = ctx.measureText(dateText).width;
          const blockW = Math.max(nameW, dateW) + 10;
          const blockH = compactName + compactSmall + 6;
          const align = isSelf ? "center" : /pai/.test(p.role) ? "right" : "left";
          const x = isSelf ? this.W / 2 : align === "right" ? this.W - 12 : 12;
          const y = U.clamp(head.y - 38, 54, this.H - 150);
          const rectX = align === "center" ? x - blockW / 2 : align === "right" ? x - blockW : x;
          const rectY = y - compactName * 0.55;
          ctx.save();
          ctx.globalAlpha = q.alpha * 0.35;
          ctx.strokeStyle = "rgba(242,236,221,.7)";
          ctx.lineWidth = 0.8;
          ctx.beginPath();
          const edgeX = align === "center" ? x : align === "right" ? rectX : rectX + blockW;
          ctx.moveTo(edgeX, rectY + blockH);
          ctx.lineTo(head.x, head.y);
          ctx.stroke();
          ctx.globalAlpha = q.alpha * 0.58;
          ctx.fillStyle = "rgba(2,3,10,.62)";
          roundRect(ctx, rectX - 4, rectY - 2, blockW + 8, blockH + 3, 5);
          ctx.fill();
          ctx.globalAlpha = q.alpha * 0.98;
          ctx.textAlign = align;
          ctx.textBaseline = "middle";
          ctx.shadowColor = "rgba(2,3,10,.95)";
          ctx.shadowBlur = 6;
          ctx.fillStyle = isSelf ? "#fff6df" : color;
          ctx.font = "600 " + compactName + "px Georgia, serif";
          ctx.fillText(nameText, x, y);
          ctx.fillStyle = "rgba(242,236,221,.7)";
          ctx.font = "500 " + compactSmall + "px Arial, sans-serif";
          ctx.fillText(dateText, x, y + compactName * 0.92);
          ctx.restore();
          continue;
        }

        ctx.font = "600 " + Math.round(nameSize) + "px Georgia, serif";
        const nameW = ctx.measureText(nameText).width;
        ctx.font = "500 " + Math.round(small) + "px Arial, sans-serif";
        const dateW = ctx.measureText(dateText).width;
        const blockW = Math.max(nameW, dateW) + 8;
        const blockH = nameSize + small + 5;

        let chosen = null;
        const offsets = [0, -blockH, blockH, -2 * blockH, 2 * blockH, -3 * blockH, 3 * blockH, -4 * blockH, 4 * blockH, -5 * blockH, 5 * blockH];
        const side = (p.id === "player" || /você/.test(p.role)) ? 1 : p.lane > 0.12 ? 1 : p.lane < -0.12 ? -1 : (head.x < this.W / 2 ? 1 : -1);
        for (const off of offsets) {
          let x = side > 0 ? head.x + 12 : head.x - blockW - 12;
          if (x < 12 || x + blockW > this.W - 12) x = side > 0 ? head.x - blockW - 12 : head.x + 12;
          x = U.clamp(x, 12, Math.max(12, this.W - blockW - 12));
          const y = head.y - nameSize * 0.55 + off;
          const rect = { x, y: y - nameSize * 0.55, w: blockW, h: blockH };
          if (rect.y < 12 || rect.y + rect.h > captionTop) continue;
          if (placed.some((r) => overlaps(r, rect))) continue;
          chosen = { x, y, rect };
          break;
        }
        if (!chosen) continue;
        placed.push(chosen.rect);

        const verticalGap = Math.abs(head.y - chosen.y);
        if (verticalGap > blockH * 1.35) {
          ctx.save();
          ctx.globalAlpha = q.alpha * 0.22;
          ctx.strokeStyle = "rgba(242,236,221,.8)";
          ctx.lineWidth = 0.8;
          const lx = chosen.x > head.x ? chosen.x - 5 : chosen.x + blockW + 3;
          ctx.beginPath();
          ctx.moveTo(lx, chosen.y);
          ctx.lineTo(head.x, head.y);
          ctx.stroke();
          ctx.restore();
        }

        ctx.save();
        ctx.globalAlpha = q.alpha * 0.45;
        ctx.fillStyle = "rgba(2,3,10,.55)";
        roundRect(ctx, chosen.rect.x - 4, chosen.rect.y - 2, chosen.rect.w + 8, chosen.rect.h + 2, 4);
        ctx.fill();
        ctx.restore();

        ctx.save();
        ctx.globalAlpha = q.alpha * 0.95;
        ctx.textAlign = "left";
        ctx.textBaseline = "middle";
        ctx.shadowColor = "rgba(2,3,10,.95)";
        ctx.shadowBlur = 6;
        ctx.fillStyle = isSelf ? "#fff6df" : color;
        ctx.font = "600 " + Math.round(nameSize) + "px Georgia, serif";
        ctx.fillText(nameText, chosen.x, chosen.y);
        ctx.fillStyle = "rgba(242,236,221,.66)";
        ctx.font = "500 " + Math.round(small) + "px Arial, sans-serif";
        ctx.fillText(dateText, chosen.x, chosen.y + nameSize * 0.82);
        ctx.restore();
      }
    }

    _drawCaption(t) {
      if (t > this.duration - this.outro + 0.2) return;
      const ctx = this.ctx, W = this.W, H = this.H;
      let active = null;
      for (const m of this.moments) {
        const mt = this._timeOfYear(m.year);
        if (t >= mt && t < mt + 6.5) {
          if (!active || mt >= active.mt) active = { m, mt };
        }
      }
      let alpha = 0;
      if (active) {
        alpha = Math.min(1, (t - active.mt) / 0.7, (active.mt + 6.5 - t) / 0.7);
        alpha = U.clamp(alpha, 0, 1);
      }
      if (alpha <= 0.01) return;
      ctx.save();
      ctx.globalAlpha = alpha;
      const veil = ctx.createLinearGradient(0, H * 0.72, 0, H);
      veil.addColorStop(0, "rgba(2,3,10,0)");
      veil.addColorStop(1, "rgba(2,3,10,.62)");
      ctx.fillStyle = veil;
      ctx.fillRect(0, H * 0.72, W, H * 0.28);
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      const y = H * 0.795;
      const yearTxt = String(active.m.year);
      ctx.fillStyle = "rgba(231,193,132,.95)";
      ctx.font = "500 " + Math.round(Math.max(10, Math.min(13, W * 0.012))) + "px Arial, sans-serif";
      ctx.fillText(yearTxt.toUpperCase(), W / 2, y);
      ctx.fillStyle = "rgba(255,255,255,.055)";
      ctx.fillRect(W / 2 - 22, y + 20, 44, 1);
      const size = Math.round(Math.max(16, Math.min(26, W * 0.024)));
      ctx.font = "400 " + size + "px Georgia, serif";
      ctx.fillStyle = "rgba(245,238,225,.92)";
      const lines = wrapLines(ctx, active.m.text, W * 0.78);
      const startY = y + 32;
      lines.slice(0, 2).forEach((line, i) => {
        ctx.fillText(line, W / 2, startY + i * (size + 6));
      });
      ctx.restore();
    }

    _drawIntro(t) {
      if (t > this.intro + 0.3) return;
      const a = Math.min(1, t / 1.1) * Math.min(1, Math.max(0, (this.intro + 0.3 - t) / 1.4));
      if (a <= 0.01) return;
      const ctx = this.ctx, W = this.W, H = this.H;
      ctx.save();
      ctx.globalAlpha = a;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "rgba(231,193,132,.9)";
      ctx.font = "600 " + Math.round(Math.max(9, Math.min(13, W * 0.011))) + "px Arial, sans-serif";
      ctx.fillText("U M   R E T R A T O   E M   C O M E T A S", W / 2, H * 0.36);
      ctx.fillStyle = "rgba(245,238,225,.96)";
      const introSize = fitFontSize(ctx, this.data.title, W * 0.84, Math.max(28, Math.min(64, W * 0.06)), 18, "Georgia, serif", "italic 400");
      ctx.font = "italic 400 " + introSize + "px Georgia, serif";
      ctx.fillText(this.data.title, W / 2, H * 0.44);
      ctx.fillStyle = "rgba(242,236,221,.55)";
      ctx.font = "400 " + Math.round(Math.max(12, Math.min(18, W * 0.016))) + "px Arial, sans-serif";
      ctx.fillText(this.data.startYear + " — " + this.data.endYear, W / 2, H * 0.5);
      for (let i = 0; i < GOOGLE_COLORS.length; i++) {
        ctx.globalAlpha = a * 0.72;
        ctx.fillStyle = GOOGLE_COLORS[i];
        ctx.beginPath();
        ctx.arc(W / 2 - 18 + i * 12, H * 0.545, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    _drawOutro(t) {
      const start = this.duration - this.outro;
      if (t < start) return;
      const a = U.clamp((t - start) / 1.2, 0, 1);
      const ctx = this.ctx, W = this.W, H = this.H;
      ctx.save();
      ctx.globalAlpha = a * 0.9;
      ctx.fillStyle = "#02030a";
      ctx.fillRect(0, 0, W, H);
      ctx.globalAlpha = a;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "rgba(231,193,132,.9)";
      ctx.font = "600 " + Math.round(Math.max(9, Math.min(13, W * 0.011))) + "px Arial, sans-serif";
      ctx.fillText("F I M", W / 2, H * 0.26);
      ctx.fillStyle = "rgba(245,238,225,.96)";
      const outroSize = fitFontSize(ctx, this.data.title, W * 0.84, Math.max(30, Math.min(58, W * 0.05)), 18, "Georgia, serif", "italic 400");
      ctx.font = "italic 400 " + outroSize + "px Georgia, serif";
      ctx.fillText(this.data.title, W / 2, H * 0.33);
      ctx.fillStyle = "rgba(242,236,221,.55)";
      ctx.font = "400 " + Math.round(Math.max(11, Math.min(15, W * 0.014))) + "px Arial, sans-serif";
      ctx.fillText(this.data.startYear + " — " + this.data.endYear, W / 2, H * 0.39);
      for (let i = 0; i < GOOGLE_COLORS.length; i++) {
        ctx.globalAlpha = a * 0.72;
        ctx.fillStyle = GOOGLE_COLORS[i];
        ctx.beginPath();
        ctx.arc(W / 2 - 18 + i * 12, H * 0.425, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = a;

      const people = this.cast.filter((p) => p.id !== "player" && !/você/.test(p.role)).slice(0, 12);
      const cols = people.length > 4 ? 2 : 1;
      const colW = W * 0.36;
      const startX = W / 2 - (cols - 1) * colW / 2;
      const rowH = Math.max(24, Math.min(34, H * 0.038));
      const baseY = H * 0.49;
      ctx.textAlign = "center";
      people.forEach((p, i) => {
        const col = cols === 1 ? 0 : i % 2;
        const row = cols === 1 ? i : Math.floor(i / 2);
        const x = startX + col * colW;
        const y = baseY + row * rowH;
        ctx.fillStyle = p.color;
        ctx.font = "500 " + Math.round(Math.max(12, Math.min(16, W * 0.015))) + "px Georgia, serif";
        ctx.fillText(p.name, x, y);
        ctx.fillStyle = "rgba(242,236,221,.42)";
        ctx.font = "400 " + Math.round(Math.max(9, Math.min(11, W * 0.01))) + "px Arial, sans-serif";
        ctx.fillText(p.from + (p.to != null ? " — " + p.to : ""), x, y + 14);
      });
      ctx.fillStyle = "rgba(245,238,225,.6)";
      ctx.font = "italic 400 " + Math.round(Math.max(13, Math.min(19, W * 0.017))) + "px Georgia, serif";
      ctx.fillText("A vida continua em quem fica.", W / 2, H * 0.86);
      ctx.restore();
    }

    _drawVignette() {
      const ctx = this.ctx, W = this.W, H = this.H;
      const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.25, W / 2, H / 2, Math.max(W, H) * 0.75);
      g.addColorStop(0, "rgba(2,3,10,0)");
      g.addColorStop(1, "rgba(2,3,10,.6)");
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }

    async record(onProgress) {
      if (!this.canvas.captureStream || !window.MediaRecorder) {
        throw new Error("Este navegador não permite gravar o vídeo. Use Chrome, Edge ou Firefox atualizado.");
      }
      await this.audio.start();
      this._lockExportSize();
      this.restart();
      let stream;
      let rec;
      try {
        stream = this.canvas.captureStream(30);
        if (!this.muted && this.audio.dest) {
          const track = this.audio.dest.stream.getAudioTracks()[0];
          if (track) stream.addTrack(track);
        }
        const mime = pickMime();
        const options = { videoBitsPerSecond: 4500000 };
        if (mime) options.mimeType = mime;
        rec = new MediaRecorder(stream, options);
        this._recordMime = mime;
      } catch (err) {
        this._restoreSize();
        throw err;
      }
      const mime = this._recordMime;
      this.recordChunks = [];
      this.recordCancelled = false;
      this.recordOnProgress = onProgress || null;
      this.recording = true;
      this.recorder = rec;
      return new Promise((resolve, reject) => {
        this.recordResolve = resolve;
        let settled = false;
        const finish = (value, error) => {
          if (settled) return;
          settled = true;
          if (this.recordTimer) { clearTimeout(this.recordTimer); this.recordTimer = null; }
          this.recording = false;
          this.recordOnProgress = null;
          this.recorder = null;
          this._restoreSize();
          this.draw(0, 0);
          if (error) reject(error); else resolve(value);
        };
        this.recordTimer = setTimeout(() => {
          if (this.recording) this.stopRecording(true);
        }, (this.duration + 8) * 1000);
        rec.ondataavailable = (e) => { if (e.data && e.data.size) this.recordChunks.push(e.data); };
        rec.onerror = (e) => {
          this.recordCancelled = true;
          finish(null, e.error || new Error("Falha ao gravar o vídeo."));
        };
        rec.onstop = () => {
          const blob = this.recordCancelled ? null : new Blob(this.recordChunks, { type: mime || "video/webm" });
          finish(blob);
        };
        rec.start(1000);
      });
    }

    stopRecording(cancel) {
      this.recordCancelled = !!cancel;
      if (this.recorder && this.recorder.state !== "inactive") {
        try { this.recorder.stop(); } catch (e) {}
      } else {
        this.recording = false;
        if (this.recordTimer) { clearTimeout(this.recordTimer); this.recordTimer = null; }
        const done = this.recordResolve;
        this.recordResolve = null;
        this._restoreSize();
        if (done) done(null);
      }
    }

    poster() {
      const W = 1400, H = 2000;
      const c = document.createElement("canvas");
      c.width = W; c.height = H;
      const ctx = c.getContext("2d");
      const rng = U.makeRng(String(this.data.seed || "poster") + "|poster");

      const bg = ctx.createLinearGradient(0, 0, W, H);
      bg.addColorStop(0, "#05060d");
      bg.addColorStop(0.45, "#080b18");
      bg.addColorStop(1, "#04050b");
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, W, H);

      for (let i = 0; i < 420; i++) {
        const x = rng.next() * W, y = rng.next() * H;
        const s = rng.float(0.5, 2.2);
        ctx.globalAlpha = rng.float(0.1, 0.7);
        ctx.fillStyle = rng.chance(0.15) ? "#f7e3b8" : "#ffffff";
        ctx.fillRect(x, y, s, s);
      }
      ctx.globalAlpha = 1;

      const neb = ctx.createRadialGradient(W * 0.25, H * 0.3, 0, W * 0.25, H * 0.3, W * 0.6);
      neb.addColorStop(0, "rgba(143,214,203,.13)");
      neb.addColorStop(1, "rgba(143,214,203,0)");
      ctx.fillStyle = neb; ctx.fillRect(0, 0, W, H);
      const neb2 = ctx.createRadialGradient(W * 0.8, H * 0.22, 0, W * 0.8, H * 0.22, W * 0.55);
      neb2.addColorStop(0, "rgba(185,162,239,.14)");
      neb2.addColorStop(1, "rgba(185,162,239,0)");
      ctx.fillStyle = neb2; ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < GOOGLE_COLORS.length; i++) {
        ctx.globalAlpha = 0.72;
        ctx.fillStyle = GOOGLE_COLORS[i];
        ctx.beginPath();
        ctx.arc(W / 2 - 24 + i * 16, 312, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(231,193,132,.9)";
      ctx.font = "600 22px Arial, sans-serif";
      ctx.fillText("A  L E I  D A  V I D A", W / 2, 110);
      ctx.fillStyle = "rgba(245,238,225,.97)";
      const posterSize = fitFontSize(ctx, this.data.title, W - 220, 92, 36, "Georgia, serif", "italic 400");
      ctx.font = "italic 400 " + posterSize + "px Georgia, serif";
      ctx.fillText(this.data.title, W / 2, 220);
      ctx.fillStyle = "rgba(242,236,221,.55)";
      ctx.font = "400 26px Arial, sans-serif";
      ctx.fillText(this.data.startYear + "  —  " + this.data.endYear, W / 2, 272);

      const people = this.cast.slice(0, 10);
      const mapTop = 380, mapBottom = 1420;
      const laneGap = Math.min(140, (mapBottom - mapTop) / Math.max(1, people.length));
      const x0 = 150, x1 = W - 150;
      people.forEach((p, i) => {
        const yBase = mapTop + laneGap * (i + 0.5);
        const lineY = yBase + 22;
        const startX = x0 + ((p.from - this.data.startYear) / (this.data.endYear - this.data.startYear)) * (x1 - x0);
        const endX = x0 + (((p.to == null ? this.data.endYear : p.to) - this.data.startYear) / (this.data.endYear - this.data.startYear)) * (x1 - x0);
        const color = p.color;
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.strokeStyle = rgba(color, 0.75);
        ctx.lineWidth = 2.2;
        ctx.shadowColor = rgba(color, 0.5);
        ctx.shadowBlur = 14;
        ctx.beginPath();
        for (let x = startX; x <= Math.max(startX + 2, endX); x += 6) {
          const t = (x - startX) / Math.max(1, endX - startX);
          const y = lineY + Math.sin(t * Math.PI * 2.2 + i) * 7;
          if (x === startX) ctx.moveTo(x, y); else ctx.lineTo(x, y);
        }
        ctx.stroke();
        ctx.restore();

        ctx.fillStyle = rgba(color, 0.95);
        ctx.beginPath(); ctx.arc(startX, lineY, 6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#fffaf0";
        ctx.beginPath(); ctx.arc(startX, lineY, 2.6, 0, Math.PI * 2); ctx.fill();

        if (p.to != null) {
          ctx.strokeStyle = rgba(color, 0.85);
          ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.arc(endX, lineY + Math.sin(2.2 * Math.PI + i) * 7, 10, 0, Math.PI * 2); ctx.stroke();
          drawStar(ctx, endX, lineY + Math.sin(2.2 * Math.PI + i) * 7, 4, 14, 4, color);
        }

        ctx.textAlign = "left";
        ctx.fillStyle = "#f2ecdd";
        ctx.font = "600 25px Georgia, serif";
        ctx.fillText(p.name, startX + 16, yBase - 10);
        ctx.fillStyle = "rgba(242,236,221,.55)";
        ctx.font = "400 16px Arial, sans-serif";
        ctx.fillText((p.role || "").toUpperCase() + "  ·  " + p.from + (p.to != null ? " — " + p.to : " —"), startX + 16, yBase + 8);
      });

      ctx.strokeStyle = "rgba(231,193,132,.18)";
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(100, 1500); ctx.lineTo(W - 100, 1500); ctx.stroke();

      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(231,193,132,.85)";
      ctx.font = "600 18px Arial, sans-serif";
      ctx.fillText("Q U E M   C A M I N H O U   C O M   V O C Ê", W / 2, 1550);

      const list = this.cast.filter((p) => p.id !== "player" && !/você/.test(p.role)).slice(0, 14);
      const colW = W / 2;
      const rowH = 34;
      list.forEach((p, i) => {
        const col = i % 2;
        const row = Math.floor(i / 2);
        const x = 160 + col * colW;
        const y = 1610 + row * rowH;
        ctx.textAlign = "left";
        ctx.fillStyle = p.color;
        ctx.font = "600 20px Georgia, serif";
        ctx.fillText(p.name, x, y);
        ctx.fillStyle = "rgba(242,236,221,.5)";
        ctx.font = "400 15px Arial, sans-serif";
        ctx.fillText(p.from + (p.to != null ? " — " + p.to : " —"), x + 240, y);
      });

      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(242,236,221,.45)";
      ctx.font = "italic 400 22px Georgia, serif";
      ctx.fillText("A vida continua em quem fica.", W / 2, 1900);
      ctx.fillStyle = "rgba(242,236,221,.28)";
      ctx.font = "400 14px Arial, sans-serif";
      ctx.fillText("A Lei da Vida  ·  " + this.data.title + "  ·  " + this.data.startYear + "—" + this.data.endYear, W / 2, 1945);
      return c;
    }
  }

  function pickMime() {
    const list = [
      "video/webm;codecs=vp9,opus",
      "video/webm;codecs=vp8,opus",
      "video/webm;codecs=vp9",
      "video/webm",
    ];
    for (const m of list) {
      try { if (window.MediaRecorder && MediaRecorder.isTypeSupported(m)) return m; } catch (e) {}
    }
    return "";
  }

  function hexToRgb(hex) {
    let h = String(hex || "#ffffff").replace("#", "");
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    const n = parseInt(h, 16);
    return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
  }

  function rgba(hex, a) {
    const c = hexToRgb(hex);
    return "rgba(" + c.r + "," + c.g + "," + c.b + "," + a + ")";
  }

  function shiftColor(hex, amount) {
    const c = hexToRgb(hex);
    let r = c.r / 255, g = c.g / 255, b = c.b / 255;
    const max = Math.max(r, g, b), min = Math.min(r, g, b);
    let h = 0, s = 0, l = (max + min) / 2;
    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
      else if (max === g) h = (b - r) / d + 2;
      else h = (r - g) / d + 4;
      h /= 6;
    }
    h = (h + amount * 0.12 + 1) % 1;
    s = U.clamp(s + Math.abs(amount) * 0.15, 0, 1);
    l = U.clamp(l + amount * 0.08, 0.15, 0.9);
    const hue2rgb = (p, q, t) => {
      if (t < 0) t += 1; if (t > 1) t -= 1;
      if (t < 1 / 6) return p + (q - p) * 6 * t;
      if (t < 1 / 2) return q;
      if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
      return p;
    };
    let r2, g2, b2;
    if (s === 0) { r2 = g2 = b2 = l; }
    else {
      const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
      const p = 2 * l - q;
      r2 = hue2rgb(p, q, h + 1 / 3);
      g2 = hue2rgb(p, q, h);
      b2 = hue2rgb(p, q, h - 1 / 3);
    }
    const to = (v) => Math.round(U.clamp(v, 0, 1) * 255).toString(16).padStart(2, "0");
    return "#" + to(r2) + to(g2) + to(b2);
  }

  function drawStar(ctx, x, y, spikes, outer, inner, color) {
    ctx.save();
    ctx.beginPath();
    for (let i = 0; i < spikes * 2; i++) {
      const r = i % 2 === 0 ? outer : inner;
      const a = (i * Math.PI) / spikes - Math.PI / 2;
      const px = x + Math.cos(a) * r;
      const py = y + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = rgba(color, 0.9);
    ctx.fill();
    ctx.restore();
  }

  function wrapLines(ctx, text, maxWidth) {
    const words = String(text).split(/\s+/);
    const lines = [];
    let line = "";
    for (const w of words) {
      const test = line ? line + " " + w : w;
      if (ctx.measureText(test).width > maxWidth && line) {
        lines.push(line); line = w;
      } else line = test;
    }
    if (line) lines.push(line);
    return lines;
  }

  function roundRect(ctx, x, y, w, h, r) {
    const radius = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.arcTo(x + w, y, x + w, y + h, radius);
    ctx.arcTo(x + w, y + h, x, y + h, radius);
    ctx.arcTo(x, y + h, x, y, radius);
    ctx.arcTo(x, y, x + w, y, radius);
    ctx.closePath();
  }

  function fitFontSize(ctx, text, maxWidth, maxSize, minSize, family, style) {
    let size = Math.round(maxSize);
    const st = style || "400";
    const fam = family || "Georgia, serif";
    while (size > minSize) {
      ctx.font = st + " " + size + "px " + fam;
      if (ctx.measureText(String(text)).width <= maxWidth) break;
      size -= 2;
    }
    return size;
  }

  ALV.Portrait = Portrait;
  ALV.PortraitAudio = PortraitAudio;
})();

