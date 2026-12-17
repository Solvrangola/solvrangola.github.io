/* ============================================================
   engine.js — life simulation, custom narrative, serialization
   ============================================================ */
(function () {
  "use strict";
  const ALV = (window.ALV = window.ALV || {});
  const U = ALV.U;
  const W = ALV.WORLDS;
  const P = ALV.PSYCH;
  const E = ALV.EVENTS;
  const POSS = ALV.POSSIBILITIES;

  const TEXTURE_AGES = [10, 26, 45, 68];

  const STAGE_BEATS = [
    { stage: "primeira", ages: [5] },
    { stage: "infancia", ages: [9] },
    { stage: "adolescencia", ages: [15] },
    { stage: "juventude", ages: [21] },
    { stage: "adulto", ages: [30] },
    { stage: "meio", ages: [44] },
    { stage: "maturidade", ages: [57] },
    { stage: "velhice", ages: [74] },
  ];

  const MILESTONE_AGES = [
    ["ms_rumo", 18],
    ["ms_amor", 27],
    ["ms_filhos", 32],
    ["ms_filhos_tarde", 38],
    ["ms_aposentadoria", 65],
    ["ms_final", 80],
  ];

  const EXIT_FATES = ["morre", "parte", "some", "volta", "afasta_volta", "afasta_some"];

  function first(full) { return W.firstName(full); }
  function g(gender, masculine, feminine) { return gender === "f" ? feminine : masculine; }
  function pronoun(gender) { return g(gender, "ele", "ela"); }

  function makePartner(rng, state) {
    const gender = rng.chance(0.5) ? "f" : "m";
    const name = W.personName(rng, gender);
    const from = state.player.birthYear + 20;
    const to = from + rng.int(55, 78);
    const bond = U.clamp(Math.round(48 + (state.stats.vinculos - 50) * 0.35 + rng.gauss(0, 9)), 18, 88);
    return {
      id: U.uid(), name, gender, role: "amor", from, to, bond,
      traits: { O: rng.int(30, 80), C: rng.int(30, 85), E: rng.int(25, 85), A: rng.int(30, 90), N: rng.int(20, 75) },
      note: "A pessoa que fez o mundo ficar mais perto.",
    };
  }

  function createLife(opts) {
    opts = opts || {};
    const classKey = opts.classKey || "media";
    const seed = String(opts.seed || U.randomSeed()).trim() || U.randomSeed();
    const rng = U.makeRng(seed + "|" + classKey);
    const world = W.buildWorld(rng.fork("world"), classKey);
    const family = W.buildFamily(rng.fork("family"), world, classKey);
    const gender = rng.chance(0.5) ? "f" : "m";
    const name = (opts.name && String(opts.name).trim()) || W.personName(rng.fork("name"), gender);
    const traits = P.makeTraits(rng.fork("traits"), classKey, family);
    const attachment = P.makeAttachment(family);
    const stats = P.makeStats(rng.fork("stats"), classKey, family, traits, attachment);
    const cls = W.CLASSES[classKey] || W.CLASSES.media;

    const player = {
      name, gender, classKey, className: cls.name,
      birthYear: world.birthYear, deathYear: null, ageAtDeath: null,
      causeOfDeath: null, epitaph: "", attachment: attachment.key,
    };

    const state = {
      id: U.uid(), kind: "life", version: 1, seed, createdAt: U.nowISO(),
      player, world, family, stats, traits, attachment,
      texture: POSS ? POSS.makeTexture(rng.fork("texture")) : null,
      partner: null, children: [], cast: [], friend: null,
      married: false, weddingYear: null, cohabiting: false, divorced: false,
      retired: false, retiredYear: null, workingLate: false, reinvented: false,
      noChildren: false, wantChildLater: false,
      toneCounts: {}, history: [], timeline: [], flags: {},
      snapshots: [{ year: world.birthYear, age: 0, stats: Object.assign({}, stats) }],
      risk: 0, healthRisk: 0, lateCount: 0,
      currentYear: world.birthYear, age: 0,
      beatIndex: 0, planSpec: [], plan: [], currentBeat: null,
      lastResult: null, deathReady: false, ended: false, finishedAt: null,
      insights: [], portraitText: "",
    };

    state.cast = W.buildCastFromFamily(rng.fork("cast"), world, family, world.birthYear);
    const motherEntry = state.cast.find((p) => /mãe/.test(p.role));
    const fatherEntry = state.cast.find((p) => /^pai$/.test(p.role));
    state.familyIds = {
      mother: motherEntry ? motherEntry.id : null,
      father: fatherEntry ? fatherEntry.id : null,
      siblings: state.cast.filter((p) => /irmã|irmão/.test(p.role)).map((p) => p.id),
    };

    state.cast.unshift({
      id: "player", name, role: "você", from: world.birthYear, to: null,
      fate: "morre", color: W.THEMES.self, note: "A vida que estamos vivendo.",
    });

    state.partner = makePartner(rng.fork("partner"), state);
    state.cast.push({
      id: state.partner.id, name: state.partner.name, role: "amor",
      from: state.partner.from, to: state.partner.to, fate: "vive",
      color: W.THEMES.amor, note: state.partner.note,
    });

    const friendGender = rng.chance(0.5) ? "f" : "m";
    state.friend = { name: W.personName(rng.fork("friend"), friendGender), gender: friendGender };

    state.planSpec = buildPlan(state, rng.fork("plan"));
    state.plan = hydratePlan(state);
    state.currentBeat = state.plan[0] || null;
    state.timeline.push({
      year: world.birthYear, age: 0,
      text: "Você nasceu em " + world.city + ", " + g(gender, "filho", "filha") + " de " + family.mother.name + " e " + family.father.name + ".",
      kind: "birth",
    });
    return state;
  }

  function buildPlan(state, rng) {
    const birth = state.player.birthYear;
    const spec = [{ kind: "birth", age: 0, year: birth }];
    const used = new Set();

    for (const group of STAGE_BEATS) {
      const events = E.pickEvents(group.stage, state, rng, group.ages.length, used, { ignoreConditions: true });
      events.forEach((event, i) => {
        const age = group.ages[i] != null ? group.ages[i] : group.ages[group.ages.length - 1];
        spec.push({ kind: "event", id: event.id, age, year: birth + age, stage: group.stage });
      });
    }

    if (POSS) {
      if (!state.texture) state.texture = POSS.makeTexture(rng.fork("texture"));
      for (const age of TEXTURE_AGES) {
        const texture = POSS.makeTextureBeat(state.texture, age, rng.fork("texture-" + age));
        spec.push({
          kind: "texture", id: texture.id, age, year: birth + age,
          title: texture.title, text: texture.text, choices: texture.choices,
        });
      }
    }

    for (const [id, age] of MILESTONE_AGES) {
      const m = E.getMilestone(id);
      if (!m) continue;
      if (id === "ms_amor" && (!state.partner || (state.partner.to && state.partner.to <= birth + age))) continue;
      if (id === "ms_filhos" && (!state.partner || (state.partner.to && state.partner.to <= birth + age))) continue;
      if (id === "ms_filhos_tarde" && (!state.partner || (state.partner.to && state.partner.to <= birth + age))) continue;
      spec.push({ kind: "milestone", id, age, year: birth + age, stage: m.stage });
    }

    const lossCandidates = [];
    for (const person of state.cast) {
      if (person.id === "player") continue;
      if (/filho|filha|neto|neta/.test(person.role)) continue;
      if (!person.to || person.to <= birth + 2 || person.to > birth + 108) continue;
      const isPartner = state.partner && person.id === state.partner.id;
      const isParent = person.id === state.familyIds.mother || person.id === state.familyIds.father;
      const isSibling = state.familyIds.siblings.indexOf(person.id) !== -1;
      if (isPartner || isParent) lossCandidates.push(person);
      else if (isSibling && lossCandidates.filter((p) => /irmã|irmão/.test(p.role)).length < 1) lossCandidates.push(person);
    }
    for (const person of lossCandidates.slice(0, 2)) {
      spec.push({
        kind: "loss", age: person.to - birth, year: person.to,
        personId: person.id, role: person.role, name: person.name,
      });
    }

    spec.sort((a, b) => {
      if (a.year !== b.year) return a.year - b.year;
      const pri = (x) => (x.kind === "birth" ? 0 : x.kind === "loss" ? 1 : x.kind === "milestone" ? 2 : 3);
      return pri(a) - pri(b);
    });
    return spec;
  }

  // Eventos condicionais dependem de escolhas feitas a meio da vida; o plano é
  // gerado ao nascer, por isso a troca é resolvida no momento de mostrar o beat.
  function remixBeat(state) {
    if (!state || state.lastResult) return;
    const beat = state.currentBeat || state.plan[state.beatIndex];
    if (!beat || beat.kind !== "event") return;
    const current = E.POOL.find((x) => x.id === beat.id);
    if (!current) return;
    const stage = current.stage || beat.stage;
    const planned = new Set((state.plan || []).map((b) => b.id));
    const okNow = !current.condition || current.condition(state);
    let pick = null;
    if (!okNow) {
      const pool = E.POOL.filter((x) => x.stage === stage && !x.condition && !planned.has(x.id));
      if (pool.length) pick = U.makeRng(state.seed + "|mem|" + state.beatIndex).pick(pool);
    } else if (!current.condition && (state.memoryCount || 0) < 3) {
      const pool = E.POOL.filter((x) => x.stage === stage && x.condition && x.condition(state) && !planned.has(x.id));
      if (pool.length) {
        pick = U.makeRng(state.seed + "|mem|" + state.beatIndex).pick(pool);
        state.memoryCount = (state.memoryCount || 0) + 1;
      }
    }
    if (!pick) return;
    beat.id = pick.id;
    beat.stage = pick.stage;
    beat.title = pick.title || "Um ano qualquer";
    beat.text = pick.text;
    beat.choices = pick.choices;
    if (state.flags) state.flags["mem-" + pick.id] = true;
  }

  function hydratePlan(state) {
    const out = [];
    for (const item of state.planSpec) {
      if (item.kind === "birth") {
        out.push({
          kind: "birth", id: "birth", age: 0, year: item.year,
          title: "O começo", text: birthText(state), choices: [],
        });
      } else if (item.kind === "event") {
        const ev = E.POOL.find((x) => x.id === item.id);
        if (!ev) continue;
        out.push({
          kind: "event", id: ev.id, stage: ev.stage, age: item.age, year: item.year,
          title: ev.title || "Um ano qualquer", text: ev.text, choices: ev.choices,
        });
      } else if (item.kind === "texture") {
        out.push({
          kind: "texture", id: item.id, age: item.age, year: item.year,
          title: item.title, text: item.text, choices: item.choices,
        });
      } else if (item.kind === "milestone") {
        const m = E.getMilestone(item.id);
        if (!m) continue;
        out.push({
          kind: "milestone", id: m.id, age: item.age, year: item.year,
          title: m.title, text: m.text, choices: m.choices, condition: m.condition,
        });
      } else if (item.kind === "loss") {
        out.push(makeLossBeat(state, item));
      } else if (item.kind === "late") {
        out.push(makeLateBeat(state, item));
      }
    }
    return out;
  }

  function birthText(state) {
    const w = state.world, f = state.family, cls = W.CLASSES[state.player.classKey];
    const p1 = "Você nasceu em " + w.city + ", " + w.region + ", no ano de " + w.birthYear + ". " +
      cls.name + ". O mundo que te recebeu era " + w.label + ": " + w.tone + ".";
    const parentLine = f.structure === "mother_only"
      ? "Sua mãe, " + f.mother.name + ", era " + f.mother.job + " e criou você sozinha."
      : f.structure === "grandparents"
        ? "Foram seus avós que criaram você; sua mãe, " + f.mother.name + ", era " + f.mother.job + "."
        : f.structure === "father_absent"
          ? "Sua mãe, " + f.mother.name + ", era " + f.mother.job + ". Seu pai existia mais no nome do que em casa."
          : f.structure === "adoptive"
            ? "Você foi " + g(state.player.gender, "adotado", "adotada") + ". Sua mãe adotiva, " + f.mother.name + ", era " + f.mother.job + "; seu pai, " + f.father.name + ", era " + f.father.job + "."
            : "Sua mãe, " + f.mother.name + ", era " + f.mother.job + "; seu pai, " + f.father.name + ", era " + f.father.job + ".";
    const p2 = "A casa era " + w.home + ". A rua era " + w.street + ", com cheiro de " + w.smell + " e som de " + w.sound + "." +
      (f.structure === "both" ? " " + f.structureText : "");
    const p3 = "A família repetia uma frase como quem entrega um mapa: “" + w.motto + "”. Você ainda não sabia o que ela significava. Ia levar a vida inteira para descobrir.";
    return [p1, parentLine, p2, p3].join("\n\n");
  }

  function makeLossBeat(state, item) {
    const person = state.cast.find((p) => p.id === item.personId);
    const name = person ? person.name : item.name;
    const role = (person ? person.role : item.role) || "alguém";
    const isPartner = state.partner && item.personId === state.partner.id;
    const title = isPartner ? "A pessoa que dividia a casa" : "A despedida de " + first(name);
    const text = isPartner
      ? "Você acordou e o lado da cama estava vazio. " + first(name) + " partiu. A casa continuou de pé, mas o som mudou: agora havia um lugar onde antes havia uma respiração."
      : "A notícia chegou de um jeito que notícias ruins sempre chegam: simples, e tarde demais. " + name + " partiu. Você ficou com as mãos sem ter o que fazer e uma frase que não chegou a ser dita.";
    return {
      kind: "loss", id: "loss-" + item.personId, age: item.age, year: item.year,
      personId: item.personId, title, text,
      choices: [
        { label: "Ficar com a dor e com quem ficou", tone: "conexao", fx: { vinculos: 5, equilibrio: 3, saude: -1 }, outcome: "Você chorou perto de gente. A dor não passou; passou a ser dividida, e o que é dividido pesa menos." },
        { label: "Ocupar-se para não sentir", tone: "fuga", fx: { equilibrio: -5, saude: -2, traits: { N: 2 } }, outcome: "Você encheu os dias de tarefas. A ausência esperou educadamente no canto, até o dia em que não havia mais nada para fazer." },
        { label: "Guardar a memória e seguir", tone: "verdade", fx: { proposito: 4, equilibrio: 2, traits: { A: 1, N: -1 } }, outcome: "Você escolheu lembrar sem se afogar. Guardou o nome, a voz, uma mania. A memória virou um lugar onde a pessoa continuava." },
      ],
    };
  }

  function canShowBeat(state, beat) {
    if (!beat) return false;
    if (beat.kind === "loss") {
      const person = state.cast.find((p) => p.id === beat.personId);
      if (!person) return false;
      if (state.partner && beat.personId === state.partner.id && !state.married && !state.cohabiting) return false;
      return true;
    }
    if (beat.id === "ms_amor" || beat.id === "ms_filhos" || beat.id === "ms_filhos_tarde") {
      if (!state.partner) return false;
      if (state.partner.to && state.partner.to <= state.currentYear) return false;
    }
    if (beat.id === "ms_filhos_tarde" && (!state.wantChildLater || (state.children && state.children.length))) return false;
    if (beat.condition && !beat.condition(state)) return false;
    return true;
  }

  function buildContext(state, beat) {
    const rng = U.makeRng(state.seed + "|ctx|" + state.beatIndex + "|" + (beat.id || ""));
    const momEntry = state.cast.find((p) => p.id === state.familyIds.mother);
    const dadEntry = state.cast.find((p) => p.id === state.familyIds.father);
    const sib = state.cast.find((p) => /irmã|irmão/.test(p.role));
    const child = state.children[0];
    const childGender = child ? child.gender : "m";
    const friendGender = state.friend ? state.friend.gender : "m";
    return {
      name: first(state.player.name), fullName: state.player.name,
      age: state.age, year: state.currentYear, place: state.world.city, city: state.world.city,
      cls: state.player.className, classKey: state.player.classKey,
      world: state.world, family: state.family, player: state.player,
      playerPronoun: pronoun(state.player.gender),
      partner: state.partner, partnerName: state.partner ? first(state.partner.name) : "alguém",
      children: state.children,
      childName: child ? first(child.name) : g(childGender, "seu filho", "sua filha"),
      childRole: g(childGender, "filho", "filha"),
      childPronoun: pronoun(childGender),
      friend: state.friend ? first(state.friend.name) : "seu amigo",
      friendName: state.friend ? first(state.friend.name) : "seu amigo",
      friendPronoun: pronoun(friendGender),
      mom: momEntry ? first(momEntry.name) : "sua mãe",
      dad: dadEntry ? first(dadEntry.name) : "seu pai",
      sib: sib ? first(sib.name) : null,
      stats: state.stats, traits: state.traits, attachment: state.attachment,
      state,
      pick: (arr) => rng.pick(arr),
    };
  }

  function applyTag(state, tag, beat) {
    if (!tag) return;
    const year = state.currentYear;
    const partner = state.partner;
    if (tag === "marry" && partner) {
      state.married = true;
      state.weddingYear = year;
      partner.role = "cônjuge";
      partner.bond = U.clamp(partner.bond + 10, 0, 100);
      const entry = state.cast.find((p) => p.id === partner.id);
      if (entry) { entry.role = "cônjuge"; entry.note = "A pessoa com quem você escolheu dividir a vida."; entry.color = W.THEMES.conjuge; }
      addTimeline(state, year, "Casamento com " + first(partner.name) + ".", "marriage");
    } else if (tag === "live" && partner) {
      state.cohabiting = true;
      partner.role = "parceiro(a)";
      const entry = state.cast.find((p) => p.id === partner.id);
      if (entry) { entry.role = "parceiro(a)"; entry.note = "A pessoa que escolheu ficar sem cerimônia."; }
      addTimeline(state, year, "Você e " + first(partner.name) + " foram viver juntos.", "marriage");
    } else if (tag === "leave" && partner) {
      const entry = state.cast.find((p) => p.id === partner.id);
      state.exPartner = { name: partner.name, from: partner.from, to: year, bond: partner.bond };
      state.cast = state.cast.filter((p) => p.id !== partner.id);
      state.partner = null;
      state.divorced = true;
      state.married = false;
      state.cohabiting = false;
      addTimeline(state, year, "Você e " + first(entry ? entry.name : "seu par") + " se separaram.", "loss");
    } else if (tag === "child") {
      state.wantChildLater = false;
      state.noChildren = false;
      createChild(state);
    } else if (tag === "later") {
      state.wantChildLater = true;
    } else if (tag === "nochild") {
      state.noChildren = true;
      state.wantChildLater = false;
    } else if (tag === "retire") {
      state.retired = true; state.retiredYear = year;
      addTimeline(state, year, "Você se aposentou.", "milestone");
    } else if (tag === "keep") {
      state.workingLate = true;
    } else if (tag === "reinvent") {
      state.reinvented = true;
    } else if (tag === "accept" || tag === "fight" || tag === "gather") {
      state.flags["final-" + tag] = true;
    }
  }

  function createChild(state) {
    const rng = U.makeRng(state.seed + "|child|" + state.children.length);
    const gender = rng.chance(0.5) ? "f" : "m";
    let name = W.personName(rng, gender);
    let guard = 0;
    while (state.cast.some((p) => first(p.name) === first(name)) && guard++ < 8) {
      name = W.personName(rng, gender);
    }
    const from = state.currentYear;
    const to = from + rng.int(70, 96);
    const child = {
      id: U.uid(), name, gender, role: gender === "f" ? "filha" : "filho",
      from, to, fate: "vive", color: W.THEMES.filho,
      note: "A vida que continuou depois de você.",
    };
    state.children.push(child);
    state.cast.push(child);
    addTimeline(state, from, "Nasce " + first(name) + ", " + (gender === "f" ? "sua filha" : "seu filho") + ".", "birth");
  }

  function addTimeline(state, year, text, kind) {
    if (!text || text === "Um ano qualquer") return;
    if (!state.timeline) state.timeline = [];
    if (state.timeline.some((t) => t.year === year && t.text === text)) return;
    state.timeline.push({ year, age: Math.max(0, year - state.player.birthYear), text, kind: kind || "event" });
    state.timeline.sort((a, b) => a.year - b.year);
  }

  function choose(state, index) {
    remixBeat(state);
    const beat = state.plan[state.beatIndex];
    if (!beat || !beat.choices || !beat.choices[index]) return null;
    if (beat.kind === "birth" || beat.kind === "death") return null;
    const choice = beat.choices[index];
    const ctx = buildContext(state, beat);
    const resolved = E.resolveOutcome(choice, ctx, U.makeRng(state.seed + "|out|" + state.beatIndex + "|" + index));
    const deltas = P.applyEffects(state, choice.fx);
    state.toneCounts[choice.tone] = (state.toneCounts[choice.tone] || 0) + 1;
    if (!Array.isArray(state.snapshots)) state.snapshots = [];
    state.snapshots.push({ year: state.currentYear, age: state.age, stats: Object.assign({}, state.stats) });
    state.history.push({
      year: state.currentYear, age: state.age, beatId: beat.id, title: beat.title,
      choice: choice.label, tone: choice.tone, outcome: resolved.outcome, insight: resolved.insight,
      deltas,
    });
    const timelineText = beat.title && beat.title !== "Um ano qualquer" ? beat.title : "Escolha: " + choice.label + ".";
    addTimeline(state, state.currentYear, timelineText, beat.kind === "loss" ? "loss" : "event");
    applyTag(state, choice.tag, beat);
    state.lastResult = {
      outcome: resolved.outcome,
      insight: resolved.insight,
      deltas,
      tone: resolved.tone,
      choiceLabel: choice.label,
    };
    return state.lastResult;
  }

  function mortalityPerYear(state) {
    const age = state.age;
    let base;
    if (age < 1) base = 0.002;
    else if (age < 15) base = 0.0004;
    else if (age < 25) base = 0.0008;
    else if (age < 40) base = 0.0011;
    else if (age < 55) base = 0.0028;
    else if (age < 65) base = 0.0065;
    else if (age < 75) base = 0.015;
    else if (age < 85) base = 0.038;
    else if (age < 95) base = 0.09;
    else base = 0.2;
    const health = state.stats.saude;
    const healthFactor = 1 + Math.max(0, 65 - health) / 50;
    const riskFactor = 1 + (state.risk || 0) / 300 + (state.healthRisk || 0) / 220;
    const classFactor = { baixa: 1.15, media: 1, rica: 0.9, elite: 0.85 }[state.player.classKey] || 1;
    return U.clamp(base * healthFactor * riskFactor * classFactor, 0.00015, 0.7);
  }

  function advanceYears(state, targetYear) {
    const birth = state.player.birthYear;
    targetYear = Math.min(targetYear, birth + 108);
    if (targetYear <= state.currentYear) return false;
    for (let y = state.currentYear + 1; y <= targetYear; y++) {
      state.currentYear = y;
      state.age = y - birth;
      if (state.age === 50 || state.age === 60) state.stats.saude = Math.max(0, state.stats.saude - 1);
      if (state.age === 70 || state.age === 80 || state.age === 90) state.stats.saude = Math.max(0, state.stats.saude - 2);

      for (const person of state.cast) {
        if (person.id === "player" || !person.to || person.to !== y) continue;
        const key = "notified-" + person.id;
        if (state.flags[key]) continue;
        state.flags[key] = true;
        addTimeline(state, y, first(person.name) + " partiu.", "loss");
      }

      if (state.age >= 5) {
        const p = mortalityPerYear(state);
        const r = U.makeRng(state.seed + "|mort|" + y).next();
        if (r < p || state.stats.saude <= 0) {
          const cause = pickCause(state);
          setDeath(state, cause);
          return true;
        }
      }
    }
    return false;
  }

  function pickCause(state) {
    const rng = U.makeRng(state.seed + "|cause|" + state.currentYear);
    const age = state.age;
    if (age < 45 && (state.risk || 0) > 35) return "acidente";
    if (age < 60 && rng.chance(0.25)) return "acidente";
    if (age >= 75) return rng.pick(["corpo", "coracao", "doenca"]);
    if (age >= 55) return rng.pick(["coracao", "doenca", "corpo"]);
    return rng.pick(["doenca", "acidente", "coracao"]);
  }

  const CAUSE_TEXT = {
    acidente: "um acidente levou o que ainda tinha planos",
    doenca: "uma doença atravessou o que a medicina e a sorte podiam fazer",
    coracao: "o coração parou antes de pedir licença",
    corpo: "o corpo cansou de sustentar o tempo",
  };

  function setDeath(state, cause) {
    if (state.deathReady) return;
    state.player.deathYear = state.currentYear;
    state.player.ageAtDeath = state.age;
    state.player.causeOfDeath = cause;
    state.ageAtDeath = state.age;
    state.deathYear = state.currentYear;
    state.deathReady = true;
    const playerEntry = state.cast.find((p) => p.id === "player");
    if (playerEntry) { playerEntry.to = state.currentYear; playerEntry.fate = "morre"; }
    addTimeline(state, state.currentYear, "Você partiu.", "death");
    finalize(state);
  }

  function deathText(state) {
    const age = state.age;
    const year = state.currentYear;
    const cause = CAUSE_TEXT[state.player.causeOfDeath] || "a vida terminou";
    const p1 = "Você morreu em " + year + ", aos " + age + " anos. Naquele dia, " + cause + ".";
    let p2;
    if (age < 18) p2 = "Não houve tempo para despedidas longas. Houve o espanto de uma vida que ainda estava começando a caber em você.";
    else if (age < 35) p2 = "Você tinha projetos na cabeça e uma lista de coisas para depois. O depois chegou antes, e não pediu desculpas.";
    else if (age < 60) p2 = "Você morreu no meio de uma frase que ainda fazia sentido. Havia contas na mesa, gente para amar e um futuro que parecia garantido.";
    else if (age < 80) p2 = "Você viveu o suficiente para ver os filhos crescerem e os pais partirem. O corpo foi ficando para trás, e você aprendeu a desacelerar.";
    else p2 = "Você viveu mais do que muitos. O corpo foi ficando silencioso, e você aprendeu que despedida também é uma forma de presença.";

    const alive = state.cast.filter((p) => p.id !== "player" && (!p.to || p.to > year));
    const names = alive.map((p) => first(p.name));
    let p3;
    if (names.length === 0) p3 = "Você partiu sem ninguém ao lado. A casa guardou o silêncio, e o silêncio guardou você.";
    else if (names.length === 1) p3 = names[0] + " estava por perto. Foi o suficiente para que a morte não fosse anônima.";
    else p3 = names.slice(0, 3).join(", ") + " estavam por perto. A morte foi menos sozinha do que a vida às vezes foi.";
    const p4 = state.player.epitaph || "Aqui viveu uma vida.";
    return [p1, p2, p3, p4].join("\n\n");
  }

  function deathBeat(state) {
    if (!state.deathReady) setDeath(state, pickCause(state));
    const beat = {
      kind: "death", id: "death", age: state.player.ageAtDeath, year: state.player.deathYear,
      title: "O fim", text: deathText(state),
      choices: [{ label: "Chegar ao fim", tone: "verdade", fx: {}, outcome: null, tag: null }],
    };
    state.currentBeat = beat;
    return beat;
  }

  function makeLateBeat(state, item) {
    const rng = U.makeRng(state.seed + "|late|" + (item.year || state.currentYear));
    const age = item.age || state.age + 4;
    const titles = ["O tempo passou", "Uma tarde qualquer", "O que ficou", "O silêncio da casa"];
    const text = age > 90
      ? "Os dias ficaram parecidos uns com os outros, e você aprendeu a reconhecer a felicidade em coisas pequenas: o sol na parede, uma voz conhecida, o gosto do café."
      : "Os anos passaram sem pedir licença. Você olhou para trás e viu uma vida inteira — não a que imaginou, mas a que viveu.";
    return {
      kind: "late", id: "late-" + age, age, year: item.year || (state.player.birthYear + age),
      title: rng.pick(titles), text,
      choices: [
        { label: "Agradecer pelo que foi", tone: "verdade", fx: { equilibrio: 6, vinculos: 2, traits: { A: 1, N: -1 } }, outcome: "Você agradeceu. Não por tudo, mas pelo que coube. A gratidão não apagou o que doeu; deu a ele um lugar menos pesado." },
        { label: "Procurar quem ainda está", tone: "conexao", fx: { vinculos: 6, equilibrio: 3, saude: 1 }, outcome: "Você chamou alguém. A conversa foi comum, e foi exatamente o que você precisava." },
        { label: "Ficar em silêncio com o que resta", tone: "autonomia", fx: { equilibrio: 3, proposito: 2, traits: { O: 1 } }, outcome: "Você ficou consigo. O silêncio não era vazio: era uma forma de escutar o que ainda estava vivo." },
      ],
    };
  }

  function addLateBeat(state) {
    if (state.lateCount >= 3) return false;
    const age = Math.min(100, state.age + 4);
    if (age >= 101) return false;
    state.lateCount++;
    const spec = { kind: "late", age, year: state.player.birthYear + age };
    state.planSpec.push(spec);
    state.plan.push(makeLateBeat(state, spec));
    return true;
  }

  function advance(state) {
    if (state.ended) return null;
    if (state.plan[state.beatIndex] && state.plan[state.beatIndex].kind === "death") return null;
    state.lastResult = null;
    let guard = 0;
    while (guard++ < 80) {
      let nextIndex = state.beatIndex + 1;
      while (nextIndex < state.plan.length && !canShowBeat(state, state.plan[nextIndex])) nextIndex++;
      if (nextIndex >= state.plan.length) {
        if (state.age < 100 && addLateBeat(state)) continue;
        const age = Math.min(101, Math.max(state.age + 2, 90));
        state.currentYear = state.player.birthYear + age;
        state.age = age;
        setDeath(state, "corpo");
        return deathBeat(state);
      }
      const next = state.plan[nextIndex];
      const died = advanceYears(state, next.year);
      if (died) {
        state.beatIndex = nextIndex;
        return deathBeat(state);
      }
      state.beatIndex = nextIndex;
      state.currentBeat = next;
      return next;
    }
    setDeath(state, "corpo");
    return deathBeat(state);
  }

  function finalize(state) {
    if (!state.deathReady) return state;
    state.player.epitaph = P.epitaph(state);
    state.insights = P.insightSet(state);
    state.portraitText = P.finalPortrait(state);
    state.player.attachment = state.attachment ? state.attachment.key : "seguro";
    const playerEntry = state.cast.find((p) => p.id === "player");
    if (playerEntry) { playerEntry.to = state.player.deathYear; playerEntry.fate = "morre"; }
    return state;
  }

  function finish(state) {
    if (!state.deathReady) return state;
    state.ended = true;
    state.finishedAt = U.nowISO();
    finalize(state);
    return state;
  }

  function buildPortraitData(state) {
    const birth = state.player.birthYear;
    const death = state.player.deathYear || (birth + 80);
    const startYear = birth - 2;
    const endYear = death + 2;
    const cast = [];
    for (const person of state.cast) {
      if (person.id === "player") {
        cast.push({
          id: "player", name: person.name, role: "você", from: birth, to: death,
          fate: "morre", color: W.THEMES.self, note: "A vida que assistimos.",
        });
      } else {
        const to = person.to == null ? endYear : Math.min(person.to, endYear);
        let fate = person.fate || (to < endYear ? "morre" : "vive");
        if (fate === "vive" && to < endYear) fate = "morre";
        if (fate === "morre" && person.to == null) fate = "vive";
        cast.push({
          id: person.id, name: person.name, role: person.role,
          from: Math.max(startYear, person.from || birth), to,
          fate,
          returnYear: person.returnYear || null,
          changeYear: person.changeYear || null,
          color: person.color || W.roleColor(person.role),
          note: person.note || "",
        });
      }
    }
    const moments = [];
    moments.push({ year: birth, text: "Você nasce." });
    if (state.weddingYear) moments.push({ year: state.weddingYear, text: "Casamento com " + (state.partner ? first(state.partner.name) : "seu par") + "." });
    for (const child of state.children) {
      if (Number.isFinite(Number(child.from))) moments.push({ year: Number(child.from), text: "Nasce " + first(child.name) + "." });
    }
    for (const person of state.cast) {
      if (person.id === "player" || !person.to) continue;
      if (person.to >= startYear && person.to <= death) moments.push({ year: person.to, text: first(person.name) + " parte." });
    }
    moments.push({ year: death, text: "Você parte." });
    moments.sort((a, b) => a.year - b.year);
    return {
      kind: "portrait", title: "A vida de " + first(state.player.name),
      startYear, endYear, cast, moments,
      seed: state.seed, source: "life",
      duration: 120,
    };
  }


  /* ============================================================
     HISTÓRIA PERSONALIZADA
     ============================================================ */
  const TONE_KEYS = ["lirico", "agridoce", "grave", "epico"];
  const TONE_FLAVOR = {
    lirico: ["Havia uma luz mansa até nos dias difíceis.", "A vida parecia um texto escrito à mão, com espaços para respirar.", "Até o que doeu tinha contorno de coisa vista de longe."],
    agridoce: ["Nem tudo foi bonito, e talvez seja isso que fez sentido.", "A vida misturava riso e cansaço no mesmo prato.", "Havia alegria, havia falta; as duas cabiam na mesma casa."],
    grave: ["O silêncio, ali, era uma forma de respeito.", "As coisas importantes eram ditas baixo, e por isso ficavam.", "A vida pesava, e você aprendeu a carregar com dignidade."],
    epico: ["A história dessa família era maior que uma casa.", "Havia nomes que atravessavam gerações como rios.", "Cada escolha parecia mexer com o destino de mais gente do que você via."],
  };

  function pickTone(rng, tone, key) {
    const arr = TONE_FLAVOR[tone] || TONE_FLAVOR.agridoce;
    return arr[(key || 0) % arr.length];
  }

  function clampInt(v, min, max, fallback) {
    const n = parseInt(v, 10);
    if (!isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, n));
  }

  function roleLabel(role) {
    const r = String(role || "").toLowerCase();
    if (/mãe/.test(r)) return "sua mãe";
    if (/pai|padrasto/.test(r)) return "seu pai";
    if (/irmão/.test(r)) return "seu irmão";
    if (/irmã/.test(r)) return "sua irmã";
    if (/avó/.test(r)) return "sua avó";
    if (/avô/.test(r)) return "seu avô";
    if (/amiga/.test(r)) return "sua amiga";
    if (/amigo/.test(r)) return "seu amigo";
    if (/amor|namorad|noiv/.test(r)) return "seu amor";
    if (/cônjuge|marido|esposa|parceir/.test(r)) return "seu par";
    if (/filha/.test(r)) return "sua filha";
    if (/filho/.test(r)) return "seu filho";
    if (/neto/.test(r)) return "seu neto";
    if (/neta/.test(r)) return "sua neta";
    if (/mestre|professor|mentor/.test(r)) return "seu mestre";
    return "alguém importante";
  }

  function noteSentence(person) {
    let n = String(person.note || "").trim();
    if (!n) return "";
    if (!/[.!?…]$/.test(n)) n += ".";
    return n;
  }

  function normalizeCastPerson(row, birth, end) {
    const name = String(row && row.name || "").trim();
    if (!name) return null;
    let from = clampInt(row.from, 1900, 2120, birth);
    from = Math.min(end, Math.max(birth, from));
    let to = row.to === "" || row.to == null ? null : clampInt(row.to, 1900, 2120, null);
    let fate = ["vive", "morre", "parte", "volta", "some", "muda", "afasta_volta", "afasta_some"].indexOf(row.fate) !== -1 ? row.fate : "vive";
    let changeYear = null;
    if (fate === "vive") {
      to = null;
    } else if (fate === "muda") {
      changeYear = clampInt(row.changeYear != null ? row.changeYear : row.to, from, end, Math.min(end, from + 20));
      to = null;
    } else if (EXIT_FATES.indexOf(fate) !== -1) {
      if (to == null) throw new Error("“" + name + "” tem destino “" + fate + "”, mas não tem ano de saída.");
      to = Math.min(end, Math.max(from, to));
    }
    let returnYear = row.returnYear ? clampInt(row.returnYear, from, end, null) : null;
    if (fate === "volta" || fate === "afasta_volta") {
      const base = to == null ? from : to;
      if (returnYear == null) returnYear = Math.min(end, base + 5);
      returnYear = Math.min(end, Math.max(base + 1, returnYear));
    } else {
      returnYear = null;
    }
    return {
      id: row.id || U.uid(), name, role: String(row.role || "outro").trim(),
      from, to, fate, changeYear, returnYear,
      note: String(row.note || "").trim(),
      color: W.roleColor(row.role),
    };
  }

  function normalizeCustomCast(rows, birth, death) {
    const out = [];
    (rows || []).forEach((row) => {
      const person = normalizeCastPerson(row, birth, death);
      if (person) out.push(person);
    });
    out.sort((a, b) => a.from - b.from || a.name.localeCompare(b.name));
    return out;
  }

  function customSeed(input) {
    const bits = [input.name, input.birthYear, input.deathYear, input.place, input.tone];
    (input.cast || []).forEach((p) => bits.push(p.name, p.role, p.from, p.to));
    if (input.wedding) bits.push(input.wedding.partner, input.wedding.year);
    const h = U.hashSeed(bits.join("|"))();
    const base = U.slugify(input.name || "vida") + "-" + (input.birthYear || "vida");
    return base + "-" + (1000 + (h % 9000));
  }

  function peopleInRange(cast, from, to) {
    return cast.filter((p) => p.from <= to && (p.to == null || p.to >= from || (p.returnYear && p.returnYear <= to)));
  }

  function peopleLine(people, rng) {
    if (!people.length) return "Você atravessou esse tempo mais sozinho do que gostaria.";
    if (people.length === 1) return "Perto de você estava " + people[0].name + ", " + roleLabel(people[0].role) + ".";
    if (people.length === 2) return people[0].name + " e " + people[1].name + " estavam por perto.";
    const names = people.slice(0, 3).map((p) => p.name);
    return names.join(", ") + (people.length > 3 ? " e mais algumas pessoas" : "") + " atravessaram esse tempo com você.";
  }

  function entrySentence(person, birth) {
    const note = noteSentence(person);
    if (person.from <= birth + 1 && /mãe|pai|avó|avô/.test(person.role)) {
      return person.name + " já estava ali quando você chegou — " + roleLabel(person.role) + ". " + note;
    }
    return "Em " + person.from + ", " + person.name + " entrou na sua vida — " + roleLabel(person.role) + ". " + note;
  }

  function exitSentence(person, tone) {
    const grief = {
      lirico: "A ausência não pediu licença; ficou morando nos detalhes.",
      agridoce: "Você aprendeu que despedida não acontece de uma vez: acontece toda manhã.",
      grave: "O nome continuou sendo dito, e isso era uma forma de não deixar ir de todo.",
      epico: "A família fechou uma fileira, como quem protege uma memória.",
    }[tone] || "A ausência não pediu licença; ficou morando nos detalhes.";
    return "Em " + person.to + ", " + person.name + " partiu. " + noteSentence(person) + " " + grief;
  }

  const CHAPTER_TITLES = {
    lirico: ["Antes de mim", "A casa e o mundo", "O corpo que acordou", "A primeira porta", "O que se constrói", "O meio do caminho", "O que fica", "A última luz"],
    agridoce: ["O começo", "A rua e a casa", "O corpo estranho", "A porta entreaberta", "Contas e afetos", "O peso do meio", "O que sobrou", "O fim"],
    grave: ["A origem", "O primeiro medo", "O corpo que mudou", "A escolha", "A casa", "O silêncio", "A herança", "A despedida"],
    epico: ["A linhagem", "A infância da família", "A ruptura", "A partida", "A construção", "A prova", "O legado", "O último capítulo"],
  };

  function buildCustomStory(input) {
    input = input || {};
    const seed = customSeed(input);
    const rng = U.makeRng(seed);
    const birth = clampInt(input.birthYear, 1900, 2025, 1988);
    let death = input.deathYear ? clampInt(input.deathYear, 1900, 2120, birth + 80) : birth + rng.int(68, 94);
    if (death <= birth + 3) death = birth + rng.int(5, 20);
    if (death > birth + 106) death = birth + 106;
    const ageAtDeath = death - birth;
    const place = String(input.place || "").trim() || rng.pick(["uma cidade média", "um bairro antigo", "o interior", "uma capital", "uma vila à beira do rio"]);
    const tone = TONE_KEYS.indexOf(input.tone) !== -1 ? input.tone : "agridoce";
    const name = String(input.name || "").trim() || "Alguém";
    const note = String(input.note || "").trim();
    const cast = normalizeCustomCast(input.cast, birth, death);

    let wedding = null;
    if (input.wedding && String(input.wedding.partner || "").trim()) {
      const wy = clampInt(input.wedding.year, birth, death, birth + 28);
      const partner = String(input.wedding.partner).trim();
      let existing = cast.find((p) => p.name.toLowerCase() === partner.toLowerCase());
      if (!existing) {
        existing = {
          id: U.uid(), name: partner, role: "cônjuge", from: wy,
          to: null, fate: "vive",
          returnYear: null, note: "A pessoa com quem você escolheu dividir a vida.",
          color: W.THEMES.conjuge,
        };
        cast.push(existing);
        cast.sort((a, b) => a.from - b.from || a.name.localeCompare(b.name));
      } else {
        existing.role = existing.role === "outro" ? "cônjuge" : existing.role;
      }
      wedding = {
        partner, year: wy, tone: input.wedding.tone || "feliz",
        partnerId: existing.id,
      };
    } else {
      const spouse = cast.find((p) => /cônjuge|marido|esposa|parceir/.test(p.role));
      if (spouse) wedding = { partner: spouse.name, year: spouse.from, tone: "feliz", partnerId: spouse.id };
    }

    const player = {
      name, birthYear: birth, deathYear: death, ageAtDeath, place, tone, note,
      epitaph: "",
    };
    player.epitaph = customEpitaph(player, tone);

    const chapters = [];
    const bounds = [[0, 6], [6, 13], [13, 18], [18, 25], [25, 35], [35, 50], [50, 65], [65, 110]];
    for (let i = 0; i < bounds.length; i++) {
      const startAge = bounds[i][0];
      if (startAge > ageAtDeath) break;
      const endAge = Math.min(bounds[i][1], ageAtDeath);
      const fromYear = birth + startAge;
      const toYear = birth + endAge;
      const people = peopleInRange(cast, fromYear, toYear);
      const allEntries = cast.filter((p) => p.from >= fromYear && p.from <= toYear);
      const entries = allEntries.filter((p) => !(i === 0 && /mãe|pai/.test(p.role) && p.from <= birth + 1));
      const exits = cast.filter((p) => p.to != null && p.to >= fromYear && p.to <= toYear);
      const paragraphs = [];
      const moments = [];

      paragraphs.push(chapterOpening(i, {
        name: first(name), fullName: name, place, birth, death, age: startAge,
        tone, people, note, rng,
      }));

      if (people.length && i > 0) paragraphs.push(peopleLine(people, rng));

      if (entries.length) {
        const lines = entries.slice(0, 2).map((p) => entrySentence(p, birth));
        paragraphs.push(lines.join(" "));
      }
      allEntries.forEach((p) => moments.push({ year: p.from, text: /mãe|pai/.test(p.role) && p.from <= birth + 1 ? p.name + " já estava ali." : p.name + " entrou na sua vida." }));

      if (i > 0 && i < bounds.length - 1) {
        paragraphs.push(randomEvent(i, { place, name: first(name), tone, rng, people }));
      }

      if (wedding && wedding.year >= fromYear && wedding.year <= toYear) {
        paragraphs.push(weddingParagraph(wedding, tone, rng));
        moments.push({ year: wedding.year, text: "Casamento com " + wedding.partner + "." });
      }

      if (exits.length) {
        const lines = exits.slice(0, 2).map((p) => exitSentence(p, tone));
        paragraphs.push(lines.join(" "));
        exits.forEach((p) => moments.push({ year: p.to, text: p.name + " partiu." }));
      }

      const returns = cast.filter((p) => p.returnYear && (p.fate === "volta" || p.fate === "afasta_volta") && p.returnYear >= fromYear && p.returnYear <= toYear);
      if (returns.length) {
        paragraphs.push(returns.map((p) => "Em " + p.returnYear + ", " + p.name + " voltou. " + noteSentence(p)).join(" "));
        returns.forEach((p) => moments.push({ year: p.returnYear, text: p.name + " voltou." }));
      }

      const changes = cast.filter((p) => p.changeYear && p.changeYear >= fromYear && p.changeYear <= toYear);
      if (changes.length) {
        paragraphs.push(changes.map((p) => "Em " + p.changeYear + ", " + p.name + " mudou de caminho. " + noteSentence(p)).join(" "));
        changes.forEach((p) => moments.push({ year: p.changeYear, text: p.name + " mudou de caminho." }));
      }

      if (endAge >= ageAtDeath) {
        paragraphs.push(deathParagraph(player, cast, tone, rng));
        moments.push({ year: death, text: "Você partiu." });
      }

      chapters.push({
        year: fromYear,
        yearEnd: toYear,
        title: CHAPTER_TITLES[tone][i] || "Um capítulo",
        paragraphs: paragraphs.filter(Boolean),
        moments,
      });
    }

    const timeline = [];
    timeline.push({ year: birth, age: 0, text: "Você nasceu em " + place + ".", kind: "birth" });
    cast.forEach((p) => {
      const atBirth = /mãe|pai|avó|avô/.test(p.role) && p.from <= birth + 1;
      timeline.push({ year: p.from, age: Math.max(0, p.from - birth), text: atBirth ? p.name + " já estava ali." : p.name + " entrou na sua vida.", kind: "entry" });
      if (p.to != null) timeline.push({ year: p.to, age: Math.max(0, p.to - birth), text: p.name + " partiu.", kind: "loss" });
      if (p.returnYear && (p.fate === "volta" || p.fate === "afasta_volta")) timeline.push({ year: p.returnYear, age: Math.max(0, p.returnYear - birth), text: p.name + " voltou.", kind: "entry" });
      if (p.changeYear) timeline.push({ year: p.changeYear, age: Math.max(0, p.changeYear - birth), text: p.name + " mudou de caminho.", kind: "entry" });
    });
    if (wedding) timeline.push({ year: wedding.year, age: Math.max(0, wedding.year - birth), text: "Casamento com " + wedding.partner + ".", kind: "marriage" });
    timeline.push({ year: death, age: ageAtDeath, text: "Você partiu.", kind: "death" });
    const safeTimeline = timeline.filter((t) => t.year <= death);
    safeTimeline.sort((a, b) => a.year - b.year);

    const story = {
      id: U.uid(), kind: "custom", version: 1, seed, createdAt: U.nowISO(),
      title: "A vida de " + first(name),
      player, cast, chapters, timeline: safeTimeline, wedding, tone, place,
      insight: customInsight(player, cast, tone),
    };
    story.portrait = buildCustomPortrait(story);
    return story;
  }

  function chapterOpening(index, c) {
    const flavor = pickTone(c.rng, c.tone, index);
    const parents = c.people.filter((p) => /mãe|pai/.test(p.role)).slice(0, 2);
    const parentLine = parents.length
      ? parents.map((p) => p.name + " era " + roleLabel(p.role) + ". " + (noteSentence(p) || "Estava ali.")).join(" ")
      : "";
    const lines = [
      "Você nasceu em " + c.place + ", em " + c.birth + ". " + parentLine + " " + flavor,
      "A infância em " + c.place + " tinha cheiro de casa antiga e som de gente que sabia o seu nome. " + flavor,
      "Aos " + c.age + " anos, o corpo começou a mudar mais rápido que o mundo ao redor. Você passou a se olhar de um jeito novo — e a desconfiar do que via.",
      "A vida pediu uma escolha: ficar ou partir, estudar ou trabalhar, obedecer ou arriscar. Você não tinha mapa, mas tinha vontade.",
      "A casa, o trabalho e o amor começaram a dividir o mesmo dia. Você aprendeu a fazer contas com o tempo.",
      "O meio da vida chegou sem aviso. Você olhou para trás e viu uma estrada inteira, com pessoas que ficaram e pessoas que não.",
      "Os anos começaram a pesar de um jeito diferente. As despedidas ficaram mais frequentes que os começos.",
      "O corpo ficou mais lento e a memória começou a escolher o que guardar. Você aprendeu a viver em um tempo mais curto e mais seu.",
    ];
    let base = lines[index] || lines[lines.length - 1];
    if (c.note && index === 0) base += " Você era " + c.note.replace(/[.!?…]$/, "") + ".";
    return base;
  }

  const EVENT_POOLS = {
    1: [
      "A escola chegou com cheiro de lanche e medo. Você aprendeu a levantar a mão antes de aprender a confiar na própria voz.",
      "Um amigo apareceu no recreio e dividiu o que tinha. A amizade nasceu sem cerimônia, como costumam nascer as que duram.",
      "A família mudou de casa, e você carregou o endereço antigo na memória como quem guarda um mapa.",
      "Uma febre alta te derrubou por dias. Alguém ficou acordado por você, e você entendeu que o corpo também fala.",
      "Havia uma coisa que você fazia melhor que as outras crianças. Ninguém chamou de talento; você chamou de lugar seu.",
    ],
    2: [
      "O grupo tinha regras que ninguém escreveu. Você aprendeu a ler o silêncio antes de aprender a dizer não.",
      "Havia alguém que fazia o recreio passar mais rápido. Vocês se olhavam, se desviavam, se procuravam de novo.",
      "A escola passou a valer nota, e a nota passou a valer futuro. Você escolheu onde colocar a cabeça.",
      "Uma festa, uma bebida, um carro. Você sentiu o frio subir pela nuca e descobriu que coragem também é recusar.",
      "Você descobriu uma coisa que te fazia perder a noção do tempo. Não era o que a família chamava de futuro — era o que te fazia acordar.",
    ],
    3: [
      "A cidade natal começou a ficar pequena. Havia uma oportunidade em outro lugar, e você precisou decidir se era fuga ou começo.",
      "O primeiro salário caiu na conta. Era menor do que você imaginava e maior do que qualquer coisa que já tinha sido sua.",
      "Um amigo apareceu na sua porta tarde da noite. Você abriu, ou fingiu que não ouviu.",
      "Começou com noites sem dormir e uma tristeza que não tinha nome. Você procurou ajuda, ou aprendeu a sorrir por fora.",
      "Uma oportunidade apareceu maior do que você. Alguém acreditou antes de você mesmo.",
    ],
    4: [
      "Você já tinha um caminho profissional, mas apareceu outro: mais arriscado, mais interessante, menos seguro.",
      "A casa deixou de ser a casa dos seus pais. Você decidiu onde morar, com quem e por quanto tempo.",
      "Os amigos começaram a se espalhar: casamento, filho, mudança, trabalho. O grupo virou uma conversa que ninguém respondia.",
      "Você começou a acordar cansado antes do dia começar. O corpo mandou sinais que você preferia ignorar.",
      "Alguém apareceu com a facilidade de quem não carrega as suas responsabilidades. Você sentiu uma parte sua acordar.",
    ],
    5: [
      "O corpo mandou um aviso: pressão, coluna, um exame que pedia atenção. Não era sentença, mas era recado.",
      "Seus pais começaram a precisar de você do jeito que você precisou deles. As posições se inverteram sem aviso.",
      "O casamento virou rotina: contas, filhos, silêncios educados. Você amava, mas havia dias em que o amor parecia tarefa.",
      "Você acordou e percebeu que a vida que tinha era a que havia construído. Não era ruim. Só não era, talvez, a que imaginou.",
      "Uma crise ou um imprevisto levou parte do que você tinha. O chão tremeu, mas não abriu.",
    ],
    6: [
      "Uma condição crônica se instalou. Você aprendeu a negociar com o corpo todos os dias.",
      "Um neto ou uma neta chegou. Você viu no rosto da criança traços de pessoas que já tinham partido.",
      "Alguém mais jovem começou a pedir conselhos. Você percebeu que sabia coisas que não estavam escritas em lugar nenhum.",
      "Alguém que caminhou com você por décadas partiu. A casa ficou com um silêncio novo.",
      "Uma pessoa com quem você tinha rompido há anos mandou notícias. Você tinha motivos para não responder.",
    ],
    7: [
      "O corpo ficou mais lento. Levantar da cadeira virou um projeto, e o mundo pareceu feito para gente com pressa.",
      "A casa ficou grande demais para uma pessoa só. Você tinha histórias, mas nem sempre tinha com quem dividi-las.",
      "Você começou a esquecer nomes, compromissos, o lugar dos óculos. A memória começou a mudar os móveis de lugar.",
      "Numa tarde sem pressa, você fez uma lista mental de tudo o que tinha sido bom. A lista era maior do que esperava.",
    ],
  };

  function randomEvent(index, c) {
    const pool = EVENT_POOLS[index] || EVENT_POOLS[1];
    return pool[Math.floor(c.rng.next() * pool.length)];
  }

  function weddingParagraph(wedding, tone, rng) {
    const lines = {
      feliz: [
        "Vocês se casaram em " + wedding.year + ". Não foi o casamento mais caro, mas foi o que tinha os rostos certos. " + wedding.partner + " riu antes de você, e você entendeu que estava no lugar.",
        "Em " + wedding.year + ", você e " + wedding.partner + " assinaram o que já tinham combinado sem palavras. A festa acabou; a vida começou.",
      ],
      duro: [
        "Vocês se casaram em " + wedding.year + ", num dia que ameaçava chuva. Havia pouco dinheiro e muita vontade. " + wedding.partner + " segurou sua mão como quem segura uma promessa.",
        "O casamento com " + wedding.partner + " aconteceu em " + wedding.year + ", entre contas e improvisos. Não foi fácil; foi verdadeiro.",
      ],
      tardio: [
        "Vocês se casaram em " + wedding.year + ", depois de tempo suficiente para saber o que estavam escolhendo. " + wedding.partner + " não era o começo de uma história: era a confirmação dela.",
        "Em " + wedding.year + ", você e " + wedding.partner + " se casaram sem pressa. O amor tinha rugas e ainda assim era novo.",
      ],
      breve: [
        "Vocês se casaram em " + wedding.year + ", e por algum tempo o mundo pareceu simples. " + wedding.partner + " foi uma das melhores coisas que a vida te deu — e uma das que mais doeu perder.",
        "O casamento com " + wedding.partner + " foi breve e inesquecível. Em " + wedding.year + ", você aprendeu que alguns amores não precisam de décadas para deixar marca.",
      ],
    }[wedding.tone] || ["Vocês se casaram em " + wedding.year + ". " + wedding.partner + " estava ali, e isso bastava."];
    return lines[Math.floor(rng.next() * lines.length)];
  }

  function deathParagraph(player, cast, tone, rng) {
    const alive = cast.filter((p) => p.to == null || p.to > player.deathYear);
    const names = alive.map((p) => first(p.name));
    const survivors = names.length
      ? names.slice(0, 3).join(", ") + (names.length > 3 ? " e mais alguns" : "") + " continuaram."
      : "A casa ficou vazia, e o silêncio ficou inteiro.";
    const closing = {
      lirico: "Você partiu como quem apaga uma luz para que o quarto descanse.",
      agridoce: "Você partiu no meio de uma vida que ainda tinha coisas por fazer — e talvez seja assim para todo mundo.",
      grave: "Você partiu com a dignidade de quem carregou o que podia e perdoou o que não podia.",
      epico: "A família continuou dizendo seu nome, e enquanto o nome fosse dito, uma parte de você ficava.",
    }[tone];
    return "Em " + player.deathYear + ", aos " + player.ageAtDeath + " anos, você morreu. " + survivors + " " + closing + " " + player.epitaph;
  }

  function customEpitaph(player, tone) {
    if (player.note) {
      const n = player.note.replace(/[.!?…]$/, "");
      return "Aqui viveu " + first(player.name) + ", " + n + ".";
    }
    return {
      lirico: "Aqui viveu " + first(player.name) + ", que fez do tempo uma luz mansa.",
      agridoce: "Aqui viveu " + first(player.name) + ", que amou e errou na mesma medida.",
      grave: "Aqui viveu " + first(player.name) + ", que atravessou o que pôde com dignidade.",
      epico: "Aqui viveu " + first(player.name) + ", cujo nome continuou na boca de quem ficou.",
    }[tone];
  }

  function customInsight(player, cast, tone) {
    const longest = cast.slice().sort((a, b) => ((b.to || player.deathYear) - b.from) - ((a.to || player.deathYear) - a.from))[0];
    if (!longest) return "Uma vida é feita do que se vive e do que se lembra.";
    return first(longest.name) + " atravessou " + ((longest.to || player.deathYear) - longest.from) + " anos da sua história. O resto foi o tempo.";
  }

  function buildCustomPortrait(story) {
    const birth = story.player.birthYear;
    const death = story.player.deathYear;
    const startYear = birth - 2;
    const endYear = death + 2;
    const cast = [{
      id: "player", name: story.player.name, role: "você", from: birth, to: death,
      fate: "morre", color: W.THEMES.self, note: "A vida que assistimos.",
    }];
    story.cast.forEach((p) => {
      const from = Math.max(startYear, Math.min(Number(p.from) || birth, death));
      const rawTo = p.to == null || p.to === "" ? null : Number(p.to);
      let fate = ["vive", "morre", "parte", "volta", "some", "muda", "afasta_volta", "afasta_some"].indexOf(p.fate) !== -1 ? p.fate : (rawTo == null ? "vive" : "morre");
      let to = Number.isFinite(rawTo) ? Math.min(endYear, Math.max(from, rawTo)) : endYear;
      let changeYear = p.changeYear != null && Number.isFinite(Number(p.changeYear)) ? Math.min(endYear, Number(p.changeYear)) : null;
      if (fate === "vive") to = endYear;
      if (fate === "muda") {
        changeYear = changeYear != null ? changeYear : (rawTo != null ? Math.min(endYear, rawTo) : from + 20);
        to = endYear;
      }
      if (EXIT_FATES.indexOf(fate) !== -1 && rawTo == null) to = endYear;
      let returnYear = p.returnYear != null && Number.isFinite(Number(p.returnYear))
        ? Math.min(endYear, Math.max(to + 1, Number(p.returnYear)))
        : null;
      if ((fate === "volta" || fate === "afasta_volta") && !returnYear) returnYear = Math.min(endYear, to + 5);
      cast.push({
        id: p.id, name: p.name, role: p.role, from, to,
        fate, returnYear, changeYear,
        color: p.color || W.roleColor(p.role),
        note: p.note || "",
      });
    });
    return {
      kind: "portrait", title: "A vida de " + first(story.player.name),
      startYear, endYear, cast, moments: (story.timeline || []).filter((t) => t.year >= startYear && t.year <= death),
      seed: story.seed, source: "custom", duration: 120,
    };
  }

  /* ============================================================
     SERIALIZAÇÃO, RESUMO E MARKDOWN
     ============================================================ */
  function serialize(state) {
    const copy = U.deepClone(state);
    delete copy.plan;
    delete copy.currentBeat;
    return copy;
  }

  function resume(state) {
    if (!state || !state.planSpec) return state;
    state.plan = hydratePlan(state);
    state.currentBeat = state.plan[state.beatIndex] || null;
    if (state.deathReady && !state.insights) finalize(state);
    return state;
  }

  function summary(state) {
    if (!state) return null;
    if (state.kind === "life") {
      const death = state.player.deathYear;
      return {
        id: state.id, kind: "life", title: "A vida de " + first(state.player.name),
        subtitle: state.player.birthYear + (death ? " — " + death : " — em andamento"),
        seed: state.seed, createdAt: state.createdAt,
        age: state.player.ageAtDeath, className: state.player.className,
      };
    }
    return {
      id: state.id, kind: "custom", title: state.title || "Uma história",
      subtitle: state.player.birthYear + " — " + state.player.deathYear,
      seed: state.seed, createdAt: state.createdAt, age: state.player.ageAtDeath,
    };
  }

  function lifeToMarkdown(state) {
    const p = state.player;
    const lines = [];
    lines.push("# " + "A vida de " + first(p.name));
    lines.push("");
    lines.push("*" + p.birthYear + " — " + (p.deathYear || "em andamento") + " · " + (p.ageAtDeath || "") + " anos · " + p.className + " · " + state.world.city + "*");
    lines.push("");
    if (p.epitaph) { lines.push("> " + p.epitaph); lines.push(""); }
    lines.push("**Semente:** `" + state.seed + "`");
    lines.push("");
    if (state.texture && state.texture.motif) {
      lines.push("**Textura da vida:** " + state.texture.motif.label + " · " + state.texture.gift.label + " · " + state.texture.wound.label + " · " + state.texture.object.label + " · " + state.texture.place.label);
      lines.push("");
    }
    if (state.portraitText) { lines.push("## Quem você foi"); lines.push(""); lines.push(state.portraitText); lines.push(""); }
    if (state.insights && state.insights.length) {
      lines.push("## As leis da sua vida");
      lines.push("");
      state.insights.forEach((i) => { lines.push("### " + i.title); lines.push(""); lines.push(i.text); lines.push(""); });
    }
    lines.push("## A linha do tempo");
    lines.push("");
    (state.timeline || []).filter((t) => t.text && t.text !== "Um ano qualquer").forEach((t) => lines.push("- **" + t.year + "** — " + t.text));
    lines.push("");
    lines.push("## Escolhas");
    lines.push("");
    (state.history || []).forEach((h) => lines.push("- **" + h.year + " · " + h.title + "** — " + h.choice + ". " + h.outcome));
    lines.push("");
    lines.push("*Gerado em A Lei da Vida.*");
    return lines.join("\n");
  }

  function customToMarkdown(story) {
    const p = story.player;
    const lines = [];
    lines.push("# " + story.title);
    lines.push("");
    lines.push("*" + p.birthYear + " — " + p.deathYear + " · " + p.ageAtDeath + " anos · " + story.place + "*");
    lines.push("");
    if (p.epitaph) { lines.push("> " + p.epitaph); lines.push(""); }
    lines.push("**Semente:** `" + story.seed + "`");
    lines.push("");
    story.chapters.forEach((ch) => {
      lines.push("## " + ch.year + (ch.yearEnd && ch.yearEnd !== ch.year ? " — " + ch.yearEnd : "") + " · " + ch.title);
      lines.push("");
      ch.paragraphs.forEach((par) => { lines.push(par); lines.push(""); });
      if (ch.moments && ch.moments.length) {
        ch.moments.forEach((m) => lines.push("- *" + m.year + "* — " + m.text));
        lines.push("");
      }
    });
    lines.push("## Quem caminhou com você");
    lines.push("");
    story.cast.forEach((c) => lines.push("- **" + c.name + "** — " + c.role + " · " + c.from + (c.to ? " — " + c.to : "") + (c.note ? " · " + c.note : "")));
    lines.push("");
    lines.push("*Gerado em A Lei da Vida.*");
    return lines.join("\n");
  }

  function toMarkdown(doc) {
    if (!doc) return "";
    return doc.kind === "custom" ? customToMarkdown(doc) : lifeToMarkdown(doc);
  }

  function getBeatView(state) {
    const beat = state.currentBeat || state.plan[state.beatIndex];
    if (!beat) return null;
    const ctx = buildContext(state, beat);
    let text = beat.text;
    if (typeof text === "function") text = text(ctx);
    const choices = (beat.choices || []).map((c) => ({
      label: typeof c.label === "function" ? c.label(ctx) : c.label,
      tone: c.tone,
      tag: c.tag || null,
    }));
    return {
      kind: beat.kind, id: beat.id, title: beat.title, text,
      choices, age: beat.age, year: beat.year,
    };
  }

  ALV.ENGINE = {
    createLife, buildPlan, hydratePlan, choose, advance, finish, finalize,
    buildPortraitData, buildCustomStory, buildCustomPortrait,
    serialize, resume, summary, toMarkdown, lifeToMarkdown, customToMarkdown,
    deathBeat, mortalityPerYear, first, getBeatView, remixBeat,
  };
})();

