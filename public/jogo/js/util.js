/* ============================================================
   util.js — deterministic randomness, storage, small helpers
   ============================================================ */
(function () {
  "use strict";
  const ALV = (window.ALV = window.ALV || {});

  function hashSeed(str) {
    let h = 1779033703 ^ String(str).length;
    for (let i = 0; i < String(str).length; i++) {
      h = Math.imul(h ^ String(str).charCodeAt(i), 3432918353);
      h = (h << 13) | (h >>> 19);
    }
    return function () {
      h = Math.imul(h ^ (h >>> 16), 2246822507);
      h = Math.imul(h ^ (h >>> 13), 3266489909);
      return (h ^= h >>> 16) >>> 0;
    };
  }

  function mulberry32(a) {
    return function () {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function makeRng(seed) {
    const s = String(seed == null ? "" : seed);
    const f = mulberry32(hashSeed(s)());
    const rng = {
      seed: s,
      next: f,
      float(a = 0, b = 1) {
        return a + (b - a) * f();
      },
      int(a, b) {
        if (b == null) { b = a; a = 0; }
        return Math.floor(a + (b - a + 1) * f());
      },
      chance(p) {
        return f() < p;
      },
      pick(arr) {
        if (!arr || !arr.length) return undefined;
        return arr[Math.floor(f() * arr.length)];
      },
      pickN(arr, n) {
        const copy = arr.slice();
        const out = [];
        while (copy.length && out.length < n) out.push(copy.splice(Math.floor(f() * copy.length), 1)[0]);
        return out;
      },
      shuffle(arr) {
        const a = arr.slice();
        for (let i = a.length - 1; i > 0; i--) {
          const j = Math.floor(f() * (i + 1));
          [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
      },
      weighted(items, weightFn) {
        let total = 0;
        const weights = items.map((it) => {
          const w = Math.max(0, Number(weightFn ? weightFn(it) : it.weight) || 0);
          total += w;
          return w;
        });
        if (total <= 0) return items[Math.floor(f() * items.length)];
        let r = f() * total;
        for (let i = 0; i < items.length; i++) {
          r -= weights[i];
          if (r <= 0) return items[i];
        }
        return items[items.length - 1];
      },
      gauss(mean = 0, sd = 1) {
        let u = 0, v = 0;
        while (u === 0) u = f();
        while (v === 0) v = f();
        return mean + sd * Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
      },
      fork(label) {
        return makeRng(s + "::" + label);
      },
    };
    return rng;
  }

  const WORDS = [
    "maré", "aurora", "cinza", "orvalho", "cometa", "raiz", "vento", "fogo",
    "lua", "ponte", "semente", "abismo", "colheita", "neve", "rio", "farol",
    "silêncio", "trovão", "jardim", "cais", "estrada", "nuvem", "pedra", "luz",
    "sombra", "ninho", "sal", "mel", "ferro", "linho", "cobre", "âmbar",
  ];

  function randomSeed() {
    const arr = new Uint32Array(2);
    if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(arr);
    else { arr[0] = Math.random() * 4294967295; arr[1] = Math.random() * 4294967295; }
    const w = WORDS[arr[0] % WORDS.length];
    const w2 = WORDS[(arr[0] >>> 8) % WORDS.length];
    return w + "-" + w2 + "-" + (1000 + (arr[1] % 9000));
  }

  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function clamp(v, a, b) { return Math.min(b, Math.max(a, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smoothstep(t) { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }
  function easeInOut(t) { t = clamp(t, 0, 1); return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }

  function uid() {
    return "id-" + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
  }

  function fmtYear(y) {
    const n = Number(y);
    if (!isFinite(n)) return "—";
    if (n < 0) return Math.abs(n) + " a.C.";
    return String(Math.round(n));
  }

  function ageAt(birth, year) { return Math.max(0, Math.round(Number(year) - Number(birth))); }

  function nowISO() { return new Date().toISOString(); }

  function formatDate(iso) {
    try {
      const d = new Date(iso);
      return d.toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" });
    } catch (e) { return ""; }
  }

  function slugify(s) {
    return String(s || "vida").normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48) || "vida";
  }

  function downloadBlob(filename, blob) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000);
  }

  function downloadJSON(filename, obj) {
    const blob = new Blob([JSON.stringify(obj, null, 2)], { type: "application/json;charset=utf-8" });
    downloadBlob(filename, blob);
  }

  function downloadText(filename, text, mime) {
    downloadBlob(filename, new Blob([text], { type: (mime || "text/plain") + ";charset=utf-8" }));
  }

  let crcTable = null;
  function crc32(bytes) {
    if (!crcTable) {
      crcTable = new Uint32Array(256);
      for (let i = 0; i < 256; i++) {
        let c = i;
        for (let k = 0; k < 8; k++) c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
        crcTable[i] = c >>> 0;
      }
    }
    let crc = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) crc = crcTable[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
    return (crc ^ 0xffffffff) >>> 0;
  }

  function zipFiles(files) {
    const enc = new TextEncoder();
    const now = new Date();
    const time = ((now.getHours() << 11) | (now.getMinutes() << 5) | (now.getSeconds() >> 1)) & 0xffff;
    const date = (((now.getFullYear() - 1980) << 9) | ((now.getMonth() + 1) << 5) | now.getDate()) & 0xffff;
    const locals = [];
    const centrals = [];
    let offset = 0;
    files.forEach((file) => {
      const name = enc.encode(file.name);
      const data = typeof file.data === "string" ? enc.encode(file.data) : file.data;
      const crc = crc32(data);
      const local = new Uint8Array(30 + name.length + data.length);
      const lv = new DataView(local.buffer);
      lv.setUint32(0, 0x04034b50, true);
      lv.setUint16(4, 20, true);
      lv.setUint16(6, 0x0800, true);
      lv.setUint16(8, 0, true);
      lv.setUint16(10, time, true);
      lv.setUint16(12, date, true);
      lv.setUint32(14, crc, true);
      lv.setUint32(18, data.length, true);
      lv.setUint32(22, data.length, true);
      lv.setUint16(26, name.length, true);
      lv.setUint16(28, 0, true);
      local.set(name, 30);
      local.set(data, 30 + name.length);
      locals.push(local);

      const central = new Uint8Array(46 + name.length);
      const cv = new DataView(central.buffer);
      cv.setUint32(0, 0x02014b50, true);
      cv.setUint16(4, 20, true);
      cv.setUint16(6, 20, true);
      cv.setUint16(8, 0x0800, true);
      cv.setUint16(10, 0, true);
      cv.setUint16(12, time, true);
      cv.setUint16(14, date, true);
      cv.setUint32(16, crc, true);
      cv.setUint32(20, data.length, true);
      cv.setUint32(24, data.length, true);
      cv.setUint16(28, name.length, true);
      cv.setUint16(30, 0, true);
      cv.setUint16(32, 0, true);
      cv.setUint16(34, 0, true);
      cv.setUint16(36, 0, true);
      cv.setUint32(38, 0, true);
      cv.setUint32(42, offset, true);
      central.set(name, 46);
      centrals.push(central);
      offset += local.length;
    });
    const centralSize = centrals.reduce((n, c) => n + c.length, 0);
    const eocd = new Uint8Array(22);
    const ev = new DataView(eocd.buffer);
    ev.setUint32(0, 0x06054b50, true);
    ev.setUint16(4, 0, true);
    ev.setUint16(6, 0, true);
    ev.setUint16(8, files.length, true);
    ev.setUint16(10, files.length, true);
    ev.setUint32(12, centralSize, true);
    ev.setUint32(16, offset, true);
    ev.setUint16(20, 0, true);
    return new Blob([...locals, ...centrals, eocd], { type: "application/zip" });
  }

  function readFile(file) {
    return new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result);
      r.onerror = () => reject(r.error);
      r.readAsText(file);
    });
  }

  const store = {
    get(key, fallback) {
      try {
        const raw = localStorage.getItem(key);
        return raw == null ? fallback : JSON.parse(raw);
      } catch (e) { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem(key, JSON.stringify(value)); return true; }
      catch (e) { return false; }
    },
    remove(key) { try { localStorage.removeItem(key); } catch (e) {} },
    keys(prefix) {
      const out = [];
      try {
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (!prefix || (k && k.indexOf(prefix) === 0)) out.push(k);
        }
      } catch (e) {}
      return out;
    },
  };

  async function copyText(text) {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
    } catch (e) {}
    try {
      const ta = document.createElement("textarea");
      ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
      document.body.appendChild(ta); ta.select();
      const ok = document.execCommand("copy");
      ta.remove(); return ok;
    } catch (e) { return false; }
  }

  function capitalize(s) {
    return String(s || "").replace(/(^|\s)([a-zà-ú])/g, (m, a, b) => a + b.toUpperCase());
  }

  function plural(n, one, many) { return n === 1 ? one : many; }

  function bytesLabel(n) {
    if (n < 1024) return n + " B";
    if (n < 1048576) return (n / 1024).toFixed(1) + " KB";
    return (n / 1048576).toFixed(1) + " MB";
  }

  function safeJSON(str) { try { return JSON.parse(str); } catch (e) { return null; } }

  function deepClone(o) {
    try { return JSON.parse(JSON.stringify(o)); } catch (e) { return o; }
  }

  function escapeRegExp(s) { return String(s).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }

  ALV.U = {
    hashSeed, mulberry32, makeRng, randomSeed,
    esc, clamp, lerp, smoothstep, easeInOut, uid, fmtYear, ageAt, nowISO,
    formatDate, slugify, downloadBlob, downloadJSON, downloadText, readFile, zipFiles,
    store, copyText, capitalize, plural, bytesLabel, safeJSON, deepClone,
    escapeRegExp, WORDS,
  };
})();
