/* ============================================================
   validate.js — import/deep-link schema validation and clamping
   ============================================================ */
(function () {
  "use strict";
  const ALV = (window.ALV = window.ALV || {});
  const U = ALV.U;
  const W = ALV.WORLDS;

  const EXIT_FATES = ["morre", "parte", "some", "volta", "afasta_volta", "afasta_some"];
  const FATES = ["vive", "morre", "parte", "volta", "some", "muda", "afasta_volta", "afasta_some"];
  const MAX_CAST = 50;
  const MAX_TEXT = 4000;

  class ValidationError extends Error {
    constructor(message) {
      super(message);
      this.name = "ValidationError";
    }
  }

  function fail(message) { throw new ValidationError(message); }
  function isObject(v) { return !!v && typeof v === "object" && !Array.isArray(v); }

  function text(v, max, fallback) {
    const s = String(v == null ? "" : v).trim();
    if (!s) return fallback == null ? "" : fallback;
    return s.slice(0, max || 160);
  }

  function number(v, fallback) {
    const n = Number(v);
    return Number.isFinite(n) ? n : fallback;
  }

  function integer(v, min, max, fallback) {
    const n = parseInt(v, 10);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, n));
  }

  function dateOrNull(v, min, max) {
    if (v == null || v === "") return null;
    const n = parseInt(v, 10);
    if (!Number.isFinite(n)) return null;
    return Math.min(max, Math.max(min, n));
  }

  function color(v, fallback) {
    const s = String(v == null ? "" : v).trim();
    if (/^#[0-9a-f]{3,8}$/i.test(s)) return s;
    if (/^rgba?\([\d\s.,%]+\)$/i.test(s)) return s;
    return fallback;
  }

  function fate(v) {
    return FATES.indexOf(v) !== -1 ? v : "vive";
  }

  function normalizePerson(row, index, birth, end, opts) {
    opts = opts || {};
    if (!isObject(row)) fail("Há uma pessoa com formato inválido no elenco.");
    const name = text(row.name, 80, "");
    if (!name) fail("Toda pessoa do elenco precisa de um nome.");
    let from = integer(row.from, 1900, 2120, birth);
    from = Math.min(end, Math.max(birth, from));
    let to = dateOrNull(row.to, 1900, 2120);
    let kind = fate(row.fate);
    let changeYear = null;
    let returnYear = null;

    if (kind === "vive") {
      to = null;
    } else if (kind === "muda") {
      changeYear = integer(row.changeYear != null ? row.changeYear : row.to, from, end, Math.min(end, from + 20));
      to = null;
    } else if (EXIT_FATES.indexOf(kind) !== -1) {
      if (to == null) {
        if (opts.requireExit) {
          fail("“" + name + "” tem destino “" + kind + "”, mas não tem ano de saída.");
        }
        kind = "vive";
      } else {
        to = Math.min(end, Math.max(from, to));
      }
    }

    if (kind === "volta" || kind === "afasta_volta") {
      returnYear = dateOrNull(row.returnYear, 1900, 2120);
      const base = to == null ? from : to;
      if (returnYear == null) returnYear = Math.min(end, base + 5);
      returnYear = Math.min(end, Math.max(base + 1, returnYear));
    }

    return {
      id: text(row.id, 80, "p" + index),
      name,
      role: text(row.role, 40, "outro"),
      from,
      to,
      fate: kind,
      returnYear,
      changeYear,
      color: color(row.color, W.roleColor(row.role)),
      note: text(row.note, 160, ""),
    };
  }

  function normalizePortrait(raw) {
    if (!isObject(raw)) fail("O retrato não é um objeto válido.");
    let start = integer(raw.startYear, 1900, 2120, 1960);
    let end = integer(raw.endYear, start + 1, 2120, start + 80);
    if (end <= start) end = start + 1;
    const rows = Array.isArray(raw.cast) ? raw.cast.slice(0, MAX_CAST) : [];
    const cast = rows.map((p, i) => normalizePerson(p, i, start, end, { requireExit: true }));
    if (!cast.length) fail("O retrato precisa de pelo menos uma pessoa com nome.");
    const moments = (Array.isArray(raw.moments) ? raw.moments : []).slice(0, 500)
      .filter(isObject)
      .map((m) => ({
        year: integer(m.year, start, end, start),
        text: text(m.text, 160, ""),
      }))
      .filter((m) => m.text);
    return Object.assign({}, raw, {
      kind: "portrait",
      title: text(raw.title, 80, "Um retrato"),
      startYear: start,
      endYear: end,
      cast,
      moments,
      duration: integer(raw.duration, 20, 120, 120),
      seed: text(raw.seed, 80, ""),
    });
  }

  function normalizeCustom(raw) {
    if (!isObject(raw) || !isObject(raw.player)) fail("A história personalizada não tem um protagonista válido.");
    const birth = integer(raw.player.birthYear, 1900, 2025, null);
    const death = integer(raw.player.deathYear, 1901, 2120, null);
    if (birth == null || death == null || death <= birth) fail("As datas da história personalizada são inválidas.");
    const cast = (Array.isArray(raw.cast) ? raw.cast : []).slice(0, MAX_CAST)
      .map((p, i) => normalizePerson(p, i, birth, death, { requireExit: true }));
    const chapters = Array.isArray(raw.chapters) ? raw.chapters.slice(0, 12) : [];
    if (!chapters.length) fail("A história personalizada não tem capítulos.");
    const normalizedChapters = chapters.map((ch) => {
      if (!isObject(ch)) fail("Há um capítulo com formato inválido.");
      const year = integer(ch.year, birth, death, birth);
      const yearEnd = integer(ch.yearEnd, year, death, year);
      const paragraphs = (Array.isArray(ch.paragraphs) ? ch.paragraphs : [])
        .slice(0, 40)
        .map((p) => text(p, MAX_TEXT, ""))
        .filter(Boolean);
      if (!paragraphs.length) fail("Há um capítulo sem texto.");
      const moments = (Array.isArray(ch.moments) ? ch.moments : [])
        .slice(0, 40)
        .filter(isObject)
        .map((m) => ({ year: integer(m.year, birth, death, year), text: text(m.text, 160, "") }))
        .filter((m) => m.text);
      return {
        year, yearEnd,
        title: text(ch.title, 120, "Um capítulo"),
        paragraphs, moments,
      };
    });
    const timeline = (Array.isArray(raw.timeline) ? raw.timeline : [])
      .slice(0, 500)
      .filter(isObject)
      .map((t) => ({
        year: integer(t.year, birth, death, birth),
        age: integer(t.age, 0, 108, Math.max(0, integer(t.year, birth, death, birth) - birth)),
        text: text(t.text, 240, ""),
        kind: text(t.kind, 20, "event"),
      }))
      .filter((t) => t.text);
    const wedding = isObject(raw.wedding) ? {
      partner: text(raw.wedding.partner, 80, ""),
      year: integer(raw.wedding.year, birth, death, birth),
      tone: text(raw.wedding.tone, 20, "feliz"),
    } : null;
    const player = Object.assign({}, raw.player, {
      name: text(raw.player.name, 80, "Alguém"),
      birthYear: birth,
      deathYear: death,
      ageAtDeath: death - birth,
      place: text(raw.player.place, 80, ""),
      tone: text(raw.player.tone, 20, "agridoce"),
      note: text(raw.player.note, 160, ""),
      epitaph: text(raw.player.epitaph, 240, ""),
    });
    let portrait = null;
    if (isObject(raw.portrait)) {
      try { portrait = normalizePortrait(raw.portrait); } catch (e) { portrait = null; }
    }
    return Object.assign({}, raw, {
      kind: "custom",
      title: text(raw.title, 120, "A vida de " + W.firstName(player.name)),
      seed: text(raw.seed, 80, ""),
      player, cast, chapters: normalizedChapters, timeline, wedding,
      insight: text(raw.insight, 240, ""),
      portrait,
    });
  }

  function normalizeLife(raw) {
    if (!isObject(raw) || raw.kind !== "life") fail("O arquivo não é uma história vivida.");
    if (!isObject(raw.player) || !isObject(raw.world) || !isObject(raw.family)) {
      fail("A história vivida está incompleta.");
    }
    const birth = integer(raw.player.birthYear, 1900, 2120, null);
    if (birth == null) fail("A história vivida não tem ano de nascimento válido.");
    const death = dateOrNull(raw.player.deathYear, birth, 2120);
    const end = death == null ? birth + 108 : death;
    const player = Object.assign({}, raw.player, {
      name: text(raw.player.name, 80, "Alguém"),
      gender: raw.player.gender === "f" ? "f" : "m",
      birthYear: birth,
      deathYear: death,
      ageAtDeath: death == null ? null : Math.max(0, death - birth),
      className: text(raw.player.className, 60, "Classe média"),
      classKey: ["baixa", "media", "rica", "elite"].indexOf(raw.player.classKey) !== -1 ? raw.player.classKey : "media",
    });
    const world = Object.assign({}, raw.world, {
      city: text(raw.world.city, 80, "alguma cidade"),
      label: text(raw.world.label, 80, "um lugar"),
      region: text(raw.world.region, 40, ""),
      tone: text(raw.world.tone, 120, ""),
      home: text(raw.world.home, 120, ""),
      street: text(raw.world.street, 120, ""),
      smell: text(raw.world.smell, 80, ""),
      sound: text(raw.world.sound, 80, ""),
      motto: text(raw.world.motto, 120, "a vida é o que acontece enquanto você faz planos"),
      birthYear: integer(raw.world.birthYear, 1900, 2020, birth),
    });
    const mother = isObject(raw.family.mother) ? raw.family.mother : {};
    const father = isObject(raw.family.father) ? raw.family.father : {};
    const family = Object.assign({}, raw.family, {
      structure: text(raw.family.structure, 30, "both"),
      structureText: text(raw.family.structureText, 240, ""),
      mother: Object.assign({}, mother, {
        name: text(mother.name, 80, "sua mãe"),
        job: text(mother.job, 80, "trabalhadora"),
      }),
      father: Object.assign({}, father, {
        name: text(father.name, 80, "seu pai"),
        job: text(father.job, 80, "trabalhador"),
      }),
    });
    const statsRaw = isObject(raw.stats) ? raw.stats : {};
    const stats = {
      saude: integer(statsRaw.saude, 0, 100, 50),
      vinculos: integer(statsRaw.vinculos, 0, 100, 50),
      proposito: integer(statsRaw.proposito, 0, 100, 50),
      recursos: integer(statsRaw.recursos, 0, 100, 50),
      equilibrio: integer(statsRaw.equilibrio, 0, 100, 50),
    };
    const cast = (Array.isArray(raw.cast) ? raw.cast : []).slice(0, MAX_CAST)
      .map((p, i) => normalizePerson(p, i, birth, end, { requireExit: false }));
    if (!cast.length) fail("A história vivida não tem elenco.");
    const planSpec = (Array.isArray(raw.planSpec) ? raw.planSpec : []).slice(0, 300)
      .filter(isObject)
      .map((item) => ({
        kind: text(item.kind, 20, ""),
        id: text(item.id, 80, ""),
        age: integer(item.age, 0, 108, 0),
        year: integer(item.year, birth, 2120, birth),
        title: text(item.title, 160, ""),
        text: text(item.text, MAX_TEXT, ""),
        choices: Array.isArray(item.choices) ? item.choices : [],
      }))
      .filter((item) => ["birth", "event", "texture", "milestone", "loss", "late"].indexOf(item.kind) !== -1);
    if (!planSpec.length) fail("A história vivida não tem uma linha do tempo válida.");
    const timeline = (Array.isArray(raw.timeline) ? raw.timeline : []).slice(0, 1000)
      .filter(isObject)
      .map((t) => ({
        year: integer(t.year, birth, 2120, birth),
        age: integer(t.age, 0, 108, 0),
        text: text(t.text, 240, ""),
        kind: text(t.kind, 20, "event"),
      }))
      .filter((t) => t.text)
      .sort((a, b) => a.year - b.year);
    const history = (Array.isArray(raw.history) ? raw.history : []).slice(0, 1000)
      .filter(isObject)
      .map((h) => ({
        year: integer(h.year, birth, 2120, birth),
        age: integer(h.age, 0, 108, 0),
        beatId: text(h.beatId, 80, ""),
        title: text(h.title, 160, ""),
        choice: text(h.choice, 240, ""),
        tone: text(h.tone, 30, ""),
        outcome: text(h.outcome, MAX_TEXT, ""),
        insight: text(h.insight, 240, ""),
        deltas: Array.isArray(h.deltas) ? h.deltas.slice(0, 8) : [],
      }));
    const insights = (Array.isArray(raw.insights) ? raw.insights : []).slice(0, 8)
      .filter(isObject)
      .map((i) => ({ title: text(i.title, 120, ""), text: text(i.text, MAX_TEXT, "") }))
      .filter((i) => i.title || i.text);
    let texture = null;
    if (isObject(raw.texture)) {
      const key = (v) => isObject(v) ? { label: text(v.label, 120, "") } : null;
      texture = {
        motif: key(raw.texture.motif), gift: key(raw.texture.gift),
        wound: key(raw.texture.wound), object: key(raw.texture.object),
        place: key(raw.texture.place),
      };
      if (!texture.motif) texture = null;
    }
    const flags = {};
    if (isObject(raw.flags)) {
      Object.keys(raw.flags).slice(0, 100).forEach((k) => {
        const v = raw.flags[k];
        if (typeof v === "string" || typeof v === "number" || typeof v === "boolean") flags[k] = v;
      });
    }
    const lastResult = isObject(raw.lastResult) ? {
      outcome: text(raw.lastResult.outcome, MAX_TEXT, ""),
      insight: text(raw.lastResult.insight, 240, ""),
      deltas: Array.isArray(raw.lastResult.deltas) ? raw.lastResult.deltas.slice(0, 8) : [],
      tone: text(raw.lastResult.tone, 30, ""),
      choiceLabel: text(raw.lastResult.choiceLabel, 240, ""),
    } : null;
    const partner = isObject(raw.partner) ? {
      id: text(raw.partner.id, 80, "partner"),
      name: text(raw.partner.name, 80, "seu par"),
      gender: raw.partner.gender === "f" ? "f" : "m",
      role: text(raw.partner.role, 40, "cônjuge"),
      from: integer(raw.partner.from, birth, end, birth),
      to: dateOrNull(raw.partner.to, birth, end),
      bond: integer(raw.partner.bond, 0, 100, 50),
    } : null;
    const children = (Array.isArray(raw.children) ? raw.children : []).slice(0, 20)
      .filter(isObject)
      .map((c, i) => ({
        id: text(c.id, 80, "child" + i),
        name: text(c.name, 80, "seu filho"),
        gender: c.gender === "f" ? "f" : "m",
        role: text(c.role, 40, c.gender === "f" ? "filha" : "filho"),
        from: integer(c.from, birth, end, birth),
        to: dateOrNull(c.to, birth, end),
        fate: fate(c.fate),
        color: color(c.color, W.THEMES.filho),
        note: text(c.note, 160, ""),
      }));
    const rawIds = isObject(raw.familyIds) ? raw.familyIds : {};
    const familyIds = {
      mother: text(rawIds.mother, 80, "") || null,
      father: text(rawIds.father, 80, "") || null,
      siblings: (Array.isArray(rawIds.siblings) ? rawIds.siblings : []).slice(0, 20).map((id) => text(id, 80, "")).filter(Boolean),
    };
    const friend = isObject(raw.friend) ? {
      name: text(raw.friend.name, 80, "seu amigo"),
      gender: raw.friend.gender === "f" ? "f" : "m",
    } : null;
    const rawTraits = isObject(raw.traits) ? raw.traits : {};
    const traits = {};
    ["O", "C", "E", "A", "N"].forEach((k) => { traits[k] = integer(rawTraits[k], 1, 99, 50); });
    const attachment = isObject(raw.attachment) ? { key: text(raw.attachment.key, 20, "seguro") } : { key: "seguro" };
    const toneCounts = {};
    if (isObject(raw.toneCounts)) {
      Object.keys(raw.toneCounts).slice(0, 20).forEach((k) => {
        const n = integer(raw.toneCounts[k], 0, 999, 0);
        if (n) toneCounts[k] = n;
      });
    }
    const lineCounts = {};
    if (isObject(raw.lineCounts)) {
      Object.keys(raw.lineCounts).slice(0, 400).forEach((k) => {
        const n = integer(raw.lineCounts[k], 0, 99, 0);
        if (n && typeof k === "string" && k.length <= 400) lineCounts[k] = n;
      });
    }
    const snapshots = (Array.isArray(raw.snapshots) ? raw.snapshots : []).slice(-400)
      .filter(isObject)
      .map((s) => {
        const st = isObject(s.stats) ? s.stats : {};
        return {
          year: integer(s.year, birth, 2120, birth),
          age: integer(s.age, 0, 108, 0),
          stats: {
            saude: integer(st.saude, 0, 100, 50),
            vinculos: integer(st.vinculos, 0, 100, 50),
            proposito: integer(st.proposito, 0, 100, 50),
            recursos: integer(st.recursos, 0, 100, 50),
            equilibrio: integer(st.equilibrio, 0, 100, 50),
          },
        };
      });
    return Object.assign({}, raw, {
      kind: "life",
      player, world, family, stats, cast, planSpec, timeline, history, insights, texture, snapshots,
      flags, lastResult, partner, children, familyIds, friend, traits, attachment, toneCounts, lineCounts,
      seed: text(raw.seed, 80, ""),
      beatIndex: integer(raw.beatIndex, 0, Math.max(0, planSpec.length - 1), 0),
      currentYear: integer(raw.currentYear, birth, 2120, birth),
      age: integer(raw.age, 0, 108, 0),
      ageAtDeath: death == null ? null : Math.max(0, death - birth),
      deathReady: !!raw.deathReady,
      ended: !!raw.ended,
    });
  }

  function normalizeDoc(raw) {
    if (!isObject(raw)) fail("O arquivo não contém um objeto válido.");
    if (raw.kind === "life") return normalizeLife(raw);
    if (raw.kind === "custom") return normalizeCustom(raw);
    if (raw.kind === "portrait") return normalizePortrait(raw);
    fail("Tipo de arquivo desconhecido.");
  }

  ALV.VALIDATE = {
    ValidationError, normalizeDoc, normalizeLife, normalizeCustom, normalizePortrait,
    normalizePerson, EXIT_FATES, MAX_CAST, color,
  };
})();
