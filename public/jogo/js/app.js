/* ============================================================
   app.js — screens, forms, life UI, portrait UI, local library
   ============================================================ */
(function () {
  "use strict";
  const ALV = window.ALV;
  const U = ALV.U;
  const E = ALV.ENGINE;
  const V = ALV.VALIDATE;
  const VIS = ALV.VISUALS || null;
  const $ = (id) => document.getElementById(id);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  const IDX_KEY = "alv:index";
  const DOC_PREFIX = "alv:doc:";
  const DRAFT_KEY = "alv:draft";
  const SETTINGS_KEY = "alv:settings";

  const App = {
    screen: "home",
    selectedClass: null,
    life: null,
    custom: null,
    portrait: null,
    portraitData: null,
    portraitReturn: "home",
    portraitTimer: null,
    customEditor: null,
    portraitEditor: null,
    speed: 1,
    recording: false,
    storageWarned: false,
  };

  let modalOpener = null;

  const ROLES = ["pai", "mãe", "irmão", "irmã", "avô", "avó", "tio", "tia", "amigo", "amiga", "amor", "cônjuge", "filho", "filha", "neto", "neta", "mestre", "outro"];
  const FATES = [
    { v: "vive", l: "Vive até o fim" },
    { v: "morre", l: "Morre e desvia" },
    { v: "parte", l: "Vai embora de vez" },
    { v: "volta", l: "Some e volta" },
    { v: "some", l: "Some" },
    { v: "muda", l: "Muda com o tempo" },
    { v: "afasta_volta", l: "Afasta-se muito e volta" },
    { v: "afasta_some", l: "Afasta-se e some" },
  ];

  function esc(s) { return U.esc(s); }
  function first(s) { return ALV.WORLDS.firstName(s); }
  function now() { return U.nowISO(); }
  function slug(s) { return U.slugify(s); }

  function toast(msg, ms) {
    const el = $("toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.remove("show"), ms || 2800);
  }

  function setBackgroundInert(on) {
    const app = $("app");
    if (!app) return;
    if (on) app.setAttribute("inert", "");
    else app.removeAttribute("inert");
  }

  function closeModal() {
    const m = $("modal");
    if (!m) return;
    m.hidden = true;
    setBackgroundInert(false);
    $("modalBody").innerHTML = "";
    $("modalActions").innerHTML = "";
    const opener = modalOpener;
    modalOpener = null;
    if (opener && opener.isConnected && typeof opener.focus === "function") {
      try { opener.focus({ preventScroll: true }); } catch (e) {}
    }
  }

  function openModal(title, bodyHtml, actions) {
    const m = $("modal");
    if (!m) return;
    if (m.hidden) modalOpener = document.activeElement;
    $("modalTitle").textContent = title;
    $("modalBody").innerHTML = bodyHtml || "";
    const wrap = $("modalActions");
    wrap.innerHTML = "";
    (actions || []).forEach((a) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = a.cls || "ghost";
      b.textContent = a.label;
      b.addEventListener("click", () => {
        if (a.close !== false) closeModal();
        if (a.onClick) a.onClick();
      });
      wrap.appendChild(b);
    });
    m.hidden = false;
    setBackgroundInert(true);
    const firstBtn = wrap.querySelector("button");
    if (firstBtn) firstBtn.focus();
    else {
      const card = m.querySelector(".modal-card");
      if (card) {
        card.setAttribute("tabindex", "-1");
        card.focus();
      }
    }
  }

  function confirmModal(title, body, onConfirm, confirmLabel) {
    openModal(title, body, [
      { label: "Cancelar", cls: "ghost" },
      { label: confirmLabel || "Confirmar", cls: "primary", onClick: onConfirm },
    ]);
  }

  function trapModalFocus(e) {
    const m = $("modal");
    if (!m || m.hidden) return;
    const focusables = $$('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])', m)
      .filter((el) => !el.disabled && el.offsetParent !== null);
    if (!focusables.length) { e.preventDefault(); return; }
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const active = document.activeElement;
    if (e.shiftKey && (active === first || !m.contains(active))) {
      e.preventDefault();
      last.focus();
    } else if (!e.shiftKey && (active === last || !m.contains(active))) {
      e.preventDefault();
      first.focus();
    }
  }

  /* ---------- storage ---------- */
  function loadIndex() {
    const v = U.store.get(IDX_KEY, []);
    return Array.isArray(v) ? v : [];
  }
  function saveIndex(idx) { return U.store.set(IDX_KEY, idx); }

  function warnStorage() {
    if (App.storageWarned) return;
    App.storageWarned = true;
    toast("Armazenamento cheio. Exporte o arquivo .json antes de continuar.", 6000);
  }

  function docMeta(doc) {
    if (!doc) return null;
    if (doc.kind === "portrait") {
      return {
        id: doc.id, kind: "portrait", title: doc.title || "Um retrato",
        subtitle: doc.startYear + " — " + doc.endYear,
        seed: doc.seed || "", createdAt: doc.createdAt || now(), updatedAt: doc.updatedAt || now(),
      };
    }
    return E.summary(doc);
  }

  function upsertDoc(doc) {
    if (!doc) return false;
    if (!doc.id) doc.id = U.uid();
    if (!doc.createdAt) doc.createdAt = now();
    doc.updatedAt = now();
    let meta = null;
    try { meta = docMeta(doc); } catch (e) { meta = null; }
    if (!meta) { toast("Arquivo inválido: não foi possível indexar."); return false; }
    const ok = U.store.set(DOC_PREFIX + doc.id, doc);
    if (!ok) { warnStorage(); return false; }
    const idx = loadIndex().filter((x) => x.id !== doc.id);
    meta.updatedAt = doc.updatedAt;
    idx.push(meta);
    if (!saveIndex(idx)) { warnStorage(); return false; }
    App.storageWarned = false;
    return true;
  }

  function getDoc(id) { return U.store.get(DOC_PREFIX + id, null); }

  function removeDoc(id) {
    U.store.remove(DOC_PREFIX + id);
    saveIndex(loadIndex().filter((x) => x.id !== id));
  }

  function saveLife(state) {
    const doc = E.serialize(state);
    if (!upsertDoc(doc)) return false;
    if (state.ended) U.store.remove(DRAFT_KEY);
    else if (!U.store.set(DRAFT_KEY, doc)) { warnStorage(); return false; }
    return true;
  }

  /* ---------- navigation ---------- */
  function show(name, opts) {
    opts = opts || {};
    if (App.portrait && name !== "portrait") destroyPortrait();
    if (name === "portrait" && App.portrait && !opts.keepPortrait) destroyPortrait();
    $$(".screen").forEach((s) => s.classList.toggle("is-active", s.dataset.screen === name));
    App.screen = name;
    if (name === "life" && ALV.SCENE) {
      const sceneEl = $("lifeScene");
      if (sceneEl && !App.sceneReady) { ALV.SCENE.attach(sceneEl); App.sceneReady = true; }
    } else if (name !== "life") {
      closeJournal();
    }
    document.body.dataset.mode = (name === "life" || name === "portrait") ? "focus" : "";
    window.scrollTo(0, 0);
    const el = $("screen-" + name);
    if (el) {
      el.setAttribute("tabindex", "-1");
      try { el.focus({ preventScroll: true }); } catch (e) {}
    }
    if (name === "home") renderHome();
    else if (name === "library") renderLibrary();
    else if (name === "life") renderLife();
    else if (name === "end") renderEnd();
    else if (name === "narrative") renderNarrative(App.custom);
    else if (name === "portrait-setup") renderPortraitSetup();
    else if (name === "custom") renderCustomForm();
    if (name !== "life") App.life && (App.life._paused = true);
    if (VIS && el) requestAnimationFrame(() => VIS.scan(el));
  }

  function stageForAge(age) {
    const stages = ALV.EVENTS.STAGES;
    for (const k in stages) {
      const r = stages[k].range;
      if (age >= r[0] && age <= r[1]) return stages[k].label;
    }
    return "Vida";
  }

  function paragraphs(text) {
    return String(text || "").split(/\n{2,}/).map((p) => {
      let html = esc(p).replace(/\n/g, "<br>");
      html = html.replace(/“([^”]+)”/g, '<span class="said">“$1”</span>');
      return "<p>" + html + "</p>";
    }).join("");
  }

  function fmtRange(a, b) { return a + (b ? " — " + b : " —"); }

  /* ---------- home ---------- */
  function renderHome() {
    const draft = U.store.get(DRAFT_KEY, null);
    const box = $("homeResume");
    if (!box) return;
    if (draft && draft.kind === "life" && !draft.ended && draft.player) {
      const current = Array.isArray(draft.planSpec) ? draft.planSpec[draft.beatIndex] : null;
      const age = Math.max(0, Number(draft.age) || 0, current && Number(current.age) || 0);
      box.hidden = false;
      $("resumeTitle").textContent = "A vida de " + first(draft.player.name);
      $("resumeMeta").textContent = draft.player.birthYear + " · " + (draft.player.className || "Classe média") + " · " + ((draft.world && draft.world.city) || "alguma cidade") + " · " + age + " anos";
    } else {
      box.hidden = true;
    }
  }

  /* ---------- birth ---------- */
  function selectClass(key, focus) {
    App.selectedClass = key;
    $$(".class-card").forEach((c) => {
      const on = c.dataset.class === key;
      c.classList.toggle("is-selected", on);
      c.setAttribute("aria-checked", on ? "true" : "false");
      c.tabIndex = on ? 0 : -1;
      if (on && focus) c.focus();
    });
    const cls = ALV.WORLDS.CLASSES[key];
    $("classHint").textContent = cls ? cls.name + ": " + cls.blurb : "";
    $("bornBtn").disabled = !key;
  }

  function startLife(classKey, name, seed) {
    const state = E.createLife({ classKey, name, seed });
    App.life = state;
    App.lastStage = "";
    saveLife(state);
    show("life");
    toast("Uma vida começou. Semente: " + state.seed);
  }

  /* ---------- cast editor ---------- */
  class CastEditor {
    constructor(container, opts) {
      this.container = container;
      this.opts = opts || {};
      this.items = (this.opts.items || []).slice(0, 50).map((x) => Object.assign({}, x));
      this.editingIndex = -1;
      this.draft = null;
      this.render();
    }

    setItems(items) {
      this.items = (items || []).slice(0, 50).map((x) => Object.assign({ id: U.uid() }, x));
      this.editingIndex = -1;
      this.draft = null;
      this.render();
    }

    add(item) { if (this.draft) return; this.openForm(-1, item); }

    openForm(index = -1, preset) {
      if (index < 0 && this.items.length >= 50) {
        toast("Máximo de 50 pessoas.");
        return;
      }
      this.editingIndex = index;
      const base = index >= 0 ? this.items[index] : (preset || {});
      this.draft = {
        name: base.name || "",
        role: base.role || "outro",
        from: base.from == null ? "" : base.from,
        to: base.to == null ? "" : base.to,
        fate: base.fate || "vive",
        returnYear: base.returnYear == null ? "" : base.returnYear,
        note: base.note || "",
      };
      this.render();
      const first = this.container.querySelector(".cast-form input");
      if (first) first.focus();
    }

    closeForm() {
      this.editingIndex = -1;
      this.draft = null;
      this.render();
    }

    saveDraft() {
      const d = this.draft;
      if (!d) return;
      if (!String(d.name || "").trim()) {
        toast("Dê um nome a essa pessoa.");
        return;
      }
      if (this.editingIndex < 0 && this.items.length >= 50) {
        toast("Máximo de 50 pessoas.");
        return;
      }
      const from = d.from === "" ? null : parseInt(d.from, 10);
      const to = d.to === "" ? null : parseInt(d.to, 10);
      const ret = d.returnYear === "" ? null : parseInt(d.returnYear, 10);
      if (!Number.isFinite(from)) { toast("Informe o ano em que essa pessoa entrou."); return; }
      if (to != null && (!Number.isFinite(to) || to <= from)) { toast("O ano de saída precisa ser depois da entrada."); return; }
      if (ret != null && (!Number.isFinite(ret) || (to != null && ret <= to))) { toast("O retorno precisa ser depois da saída."); return; }
      if (V.EXIT_FATES.indexOf(d.fate) !== -1 && to == null) {
        toast("Escolha o ano de saída para o destino “" + (FATES.find((f) => f.v === d.fate) || {}).l + "”.");
        return;
      }
      const item = {
        id: this.editingIndex >= 0 ? this.items[this.editingIndex].id : U.uid(),
        name: String(d.name).trim(),
        role: String(d.role || "outro").trim(),
        from,
        to,
        fate: d.fate || "vive",
        returnYear: (d.fate === "volta" || d.fate === "afasta_volta") ? ret : null,
        note: String(d.note || "").trim(),
      };
      if (this.editingIndex >= 0) this.items[this.editingIndex] = item;
      else this.items.push(item);
      this.editingIndex = -1;
      this.draft = null;
      this.render();
      if (this.opts.onChange) this.opts.onChange(this.values());
    }

    remove(index) {
      this.items.splice(index, 1);
      if (this.editingIndex === index) {
        this.editingIndex = -1;
        this.draft = null;
      }
      this.render();
      if (this.opts.onChange) this.opts.onChange(this.values());
    }

    values() {
      return this.items
        .filter((x) => String(x.name || "").trim())
        .map((x) => ({
          id: x.id, name: String(x.name).trim(), role: String(x.role || "outro").trim(),
          from: x.from === "" || x.from == null ? null : parseInt(x.from, 10),
          to: x.to === "" || x.to == null ? null : parseInt(x.to, 10),
          fate: x.fate || "vive",
          returnYear: x.returnYear === "" || x.returnYear == null ? null : parseInt(x.returnYear, 10),
          note: String(x.note || "").trim(),
        }));
    }

    render() {
      const c = this.container;
      if (!c) return;
      c.innerHTML = "";

      const count = document.createElement("div");
      count.className = "cast-count";
      count.textContent = this.items.length + " / 50 pessoas";
      c.appendChild(count);

      if (this.items.length) {
        const list = document.createElement("div");
        list.className = "cast-people";
        this.items.forEach((item, index) => {
          const card = document.createElement("div");
          card.className = "cast-person";

          const main = document.createElement("div");
          main.className = "cast-person-main";
          const name = document.createElement("strong");
          name.textContent = item.name || "Sem nome";
          const meta = document.createElement("span");
          meta.className = "cast-person-meta";
          const role = item.role || "outro";
          const years = item.from ? item.from + (item.to ? " — " + item.to : "") : "sem data";
          const fate = (FATES.find((f) => f.v === item.fate) || {}).l || "Vive até o fim";
          meta.textContent = role + " · " + years + " · " + fate;
          main.appendChild(name);
          main.appendChild(meta);

          const actions = document.createElement("div");
          actions.className = "cast-person-actions";
          const edit = document.createElement("button");
          edit.type = "button";
          edit.className = "tiny";
          edit.textContent = "editar";
          edit.addEventListener("click", () => this.openForm(index));
          const del = document.createElement("button");
          del.type = "button";
          del.className = "tiny danger";
          del.textContent = "remover";
          del.addEventListener("click", () => this.remove(index));
          actions.appendChild(edit);
          actions.appendChild(del);

          card.appendChild(main);
          card.appendChild(actions);
          list.appendChild(card);
        });
        c.appendChild(list);
      } else {
        const empty = document.createElement("div");
        empty.className = "cast-empty";
        empty.textContent = "Ninguém ainda. Adicione uma pessoa por vez — pai, mãe, quem entrou, quem partiu.";
        c.appendChild(empty);
      }

      if (this.draft) c.appendChild(this._buildForm());
    }

    _buildForm() {
      const d = this.draft;
      const form = document.createElement("div");
      form.className = "cast-form";
      const head = document.createElement("div");
      head.className = "cast-form-head";
      const h = document.createElement("h4");
      h.textContent = this.editingIndex >= 0 ? "Editar pessoa" : "Nova pessoa";
      const count = document.createElement("span");
      count.textContent = this.items.length + " / 50";
      head.appendChild(h);
      head.appendChild(count);
      form.appendChild(head);

      const grid = document.createElement("div");
      grid.className = "cast-form-grid";
      const field = (label, input) => {
        const f = document.createElement("label");
        f.className = "field";
        const s = document.createElement("span");
        s.textContent = label;
        f.appendChild(s);
        f.appendChild(input);
        return f;
      };
      const input = (type, value, placeholder, attrs) => {
        const el = document.createElement("input");
        el.type = type;
        el.value = value == null ? "" : value;
        el.placeholder = placeholder || "";
        Object.keys(attrs || {}).forEach((k) => el.setAttribute(k, attrs[k]));
        return el;
      };

      const name = input("text", d.name, "Nome", { maxlength: 30 });
      name.addEventListener("input", () => { d.name = name.value; });
      const role = input("text", d.role, "papel", { maxlength: 24, list: "roleList" });
      role.addEventListener("input", () => { d.role = role.value; });
      const from = input("number", d.from, "ex.: 1950", { min: 1900, max: 2120, inputmode: "numeric" });
      from.addEventListener("input", () => { d.from = from.value; });
      const to = input("number", d.to, "ex.: 2020", { min: 1900, max: 2120, inputmode: "numeric" });
      to.addEventListener("input", () => { d.to = to.value; });

      const fate = document.createElement("select");
      FATES.forEach((f) => {
        const o = document.createElement("option");
        o.value = f.v;
        o.textContent = f.l;
        if (d.fate === f.v) o.selected = true;
        fate.appendChild(o);
      });
      const ret = input("number", d.returnYear, "ex.: 2015", { min: 1900, max: 2120, inputmode: "numeric" });
      ret.addEventListener("input", () => { d.returnYear = ret.value; });
      const retField = field("retorno", ret);
      const toggleReturn = () => {
        retField.style.display = (d.fate === "volta" || d.fate === "afasta_volta") ? "" : "none";
      };
      fate.addEventListener("change", () => { d.fate = fate.value; toggleReturn(); });
      to.addEventListener("input", () => {
        if (d.to !== "" && d.fate === "vive") {
          d.fate = "morre";
          fate.value = "morre";
          toggleReturn();
        }
      });
      toggleReturn();

      const note = input("text", d.note, "uma frase sobre essa pessoa", { maxlength: 140 });
      note.addEventListener("input", () => { d.note = note.value; });
      const noteField = field("memória", note);
      noteField.className += " field-note";

      grid.appendChild(field("nome", name));
      grid.appendChild(field("papel", role));
      grid.appendChild(field("entra", from));
      grid.appendChild(field("sai", to));
      grid.appendChild(field("destino", fate));
      grid.appendChild(retField);
      grid.appendChild(noteField);
      form.appendChild(grid);

      const actions = document.createElement("div");
      actions.className = "cast-form-actions";
      const cancel = document.createElement("button");
      cancel.type = "button";
      cancel.className = "ghost small";
      cancel.textContent = "Cancelar";
      cancel.addEventListener("click", () => this.closeForm());
      const save = document.createElement("button");
      save.type = "button";
      save.className = "primary small";
      save.textContent = this.editingIndex >= 0 ? "Salvar pessoa" : "Adicionar pessoa";
      save.addEventListener("click", () => this.saveDraft());
      actions.appendChild(cancel);
      actions.appendChild(save);
      form.appendChild(actions);
      return form;
    }
  }

  /* ---------- life rendering ---------- */
  const STAT_ORDER = ["saude", "vinculos", "proposito", "recursos", "equilibrio"];

  function renderStats(state, deltas) {
    const wrap = $("stats");
    if (!wrap) return;
    wrap.innerHTML = "";
    const changed = new Set((deltas || []).map((d) => d.key));
    const T = ALV.TRENDS || null;
    STAT_ORDER.forEach((key) => {
      const meta = ALV.PSYCH.STAT_META[key];
      const val = Math.round(state.stats[key]);
      const el = document.createElement("div");
      el.className = "stat" + (val < 30 ? " is-low" : "") + (changed.has(key) ? " pulse" : "");
      el.dataset.stat = key;
      if (T) el.style.setProperty("--stat-color", T.COLORS[key]);
      el.innerHTML =
        '<div class="stat-top"><span class="stat-label" data-short="' + esc(meta.short || meta.label) + '">' + esc(meta.label) + '</span><span class="stat-val">' + val + '</span></div>' +
        '<div class="stat-bar"><i style="width:0%"></i></div>' +
        (T ? '<div class="stat-foot">' + T.sparkline(state, key, { take: 14 }) + T.trendBadge(key, state) + '</div>' : '');
      wrap.appendChild(el);
      const bar = el.querySelector(".stat-bar i");
      if (bar) requestAnimationFrame(() => { bar.style.width = val + "%"; });
    });
  }

  function showChapterVeil(text) {
    const veil = $("chapterVeil");
    const label = $("chapterVeilText");
    if (!veil || !label) return;
    label.textContent = text;
    veil.classList.add("is-on");
    clearTimeout(App._veilT);
    App._veilT = setTimeout(() => veil.classList.remove("is-on"), 900);
  }

  function openJournal() {
    const j = $("lifeJournal");
    if (!j) return;
    j.hidden = false;
    requestAnimationFrame(() => j.classList.add("is-open"));
    const btn = $("lifeJournalBtn");
    if (btn) btn.setAttribute("aria-expanded", "true");
  }

  function closeJournal() {
    const j = $("lifeJournal");
    if (!j) return;
    j.classList.remove("is-open");
    const btn = $("lifeJournalBtn");
    if (btn) btn.setAttribute("aria-expanded", "false");
    setTimeout(() => { if (!j.classList.contains("is-open")) j.hidden = true; }, 380);
  }

  function toggleJournal() {
    const j = $("lifeJournal");
    if (!j) return;
    if (j.classList.contains("is-open")) closeJournal();
    else openJournal();
  }

  function openTrends() {
    const state = App.life;
    if (!state) return;
    if (App.trendsView) App.trendsView.destroy();
    openModal("Tendências da vida", '<div id="trendsMount" class="trends-mount"></div>', [
      { label: "Fechar", cls: "ghost" },
    ]);
    const host = $("trendsMount");
    App.trendsView = host && ALV.TRENDS ? ALV.TRENDS.mount(host, state, {}) : null;
  }

  function renderTimeline(state, target, all) {
    const el = target || $("timeline");
    if (!el) return;
    el.innerHTML = "";
    const allItems = (state.timeline || []).filter((t) => t.text && t.text !== "Um ano qualquer");
    const list = all ? allItems : allItems.slice(-14);
    if (!list.length) {
      const li = document.createElement("li");
      li.textContent = "A vida ainda não começou.";
      el.appendChild(li);
      return;
    }
    list.forEach((t, idx) => {
      const li = document.createElement("li");
      li.style.animationDelay = Math.min(0.3, idx * 0.025) + "s";
      li.innerHTML = '<span class="t-year">' + esc(t.year) + '</span>' + esc(t.text);
      el.appendChild(li);
    });
  }

  function renderTexture(state) {
    const el = $("lifeTexture");
    if (!el) return;
    const block = el.closest(".side-texture");
    const t = state.texture;
    if (!t || !t.motif) { el.innerHTML = ""; if (block) block.hidden = true; return; }
    if (block) block.hidden = false;
    const rows = [
      ["motivo", t.motif.label],
      ["dom", t.gift.label],
      ["ferida", t.wound.label],
      ["objeto", t.object.label],
      ["lugar", t.place.label],
    ];
    el.innerHTML = rows.map(([key, value]) =>
      '<span class="texture-tag"><i>' + esc(key) + '</i><b>' + esc(value) + '</b></span>'
    ).join("");
  }

  function renderChoices(state, beat) {
    const wrap = $("choices");
    if (!wrap) return;
    wrap.innerHTML = "";
    if (!beat.choices || !beat.choices.length) { wrap.hidden = true; return; }
    wrap.hidden = false;
    beat.choices.forEach((choice, i) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "choice";
      b.dataset.index = String(i);
      b.style.animationDelay = (i * 0.08) + "s";
      const tone = ALV.PSYCH.toneInfo(choice.tone);
      b.innerHTML =
        '<span class="choice-key">' + (i + 1) + '</span>' +
        '<span class="choice-body"><span class="choice-label">' + esc(choice.label) + '</span>' +
        '<span class="choice-tone">' + esc(tone.label) + '</span></span>';
      b.addEventListener("click", () => doChoose(i));
      wrap.appendChild(b);
    });
  }

  function renderDeltas(deltas) {
    const wrap = $("outcomeDeltas");
    if (!wrap) return;
    wrap.innerHTML = "";
    (deltas || []).forEach((d) => {
      const span = document.createElement("span");
      span.className = "delta " + (d.amount > 0 ? "up" : "down");
      span.textContent = (d.amount > 0 ? "+" : "") + d.amount + " " + d.label;
      wrap.appendChild(span);
    });
    syncFxToggle();
  }

  // Os números ficam escondidos por omissão: a consequência sente-se antes de se ler.
  function syncFxToggle() {
    const wrap = $("outcomeDeltas");
    const btn = $("fxToggle");
    if (!wrap || !btn) return;
    const on = localStorage.getItem("alv.fx") === "1";
    wrap.classList.toggle("is-open", on);
    btn.hidden = !wrap.children.length;
    btn.setAttribute("aria-expanded", on ? "true" : "false");
    btn.textContent = on ? "Ocultar efeitos" : "Ver efeitos";
  }

  function renderLife() {
    const state = App.life;
    if (!state) return;
    if (state.ended) { show("end"); return; }
    if (!state.currentBeat) state.currentBeat = state.plan[state.beatIndex] || null;
    if (state.deathReady && !state.ended && (!state.currentBeat || state.currentBeat.kind !== "death")) {
      state.currentBeat = E.deathBeat(state);
    }
    E.remixBeat(state);
    const beat = E.getBeatView(state);
    if (!beat) { show("end"); return; }

    $("lifeClass").textContent = state.player.className;
    $("lifeName").textContent = state.player.name;
    $("lifeWorld").textContent = state.world.city + " · " + state.world.label;
    $("lifeYear").textContent = state.currentYear;
    $("lifeAge").textContent = state.age + (state.age === 1 ? " ano" : " anos");
    $("lifeSeed").textContent = state.seed;
    renderStats(state, state.lastResult ? state.lastResult.deltas : null);
    renderTimeline(state);
    renderTexture(state);
    const lifeConstellation = $("lifeConstellation");
    if (lifeConstellation && VIS) {
      lifeConstellation.innerHTML = VIS.constellation(state.cast, { mini: true, max: 12, seed: state.seed });
    }

    const prog = $("lifeProgress");
    if (prog) {
      const total = (state.plan || []).length || 1;
      prog.style.width = Math.round(((state.beatIndex + 1) / total) * 100) + "%";
    }
    if (ALV.SCENE) {
      const age = beat.age != null ? beat.age : state.age;
      let stageKey = "";
      const stages = ALV.EVENTS.STAGES;
      for (const k in stages) {
        const r = stages[k].range;
        if (age >= r[0] && age <= r[1]) { stageKey = k; break; }
      }
      ALV.SCENE.set({ worldKey: state.world.worldKey, stage: stageKey, seed: state.seed });
      if (ALV.AUDIO) ALV.AUDIO.setStage(stageKey);
    }
    const stageLabel = stageForAge(beat.age != null ? beat.age : state.age);
    if (App.lastStage && App.lastStage !== stageLabel && !state.lastResult) showChapterVeil(stageLabel);
    App.lastStage = stageLabel;
    $("beatStage").textContent = (beat.kind === "texture" ? "textura · " : "") + stageForAge(beat.age != null ? beat.age : state.age);
    $("beatTitle").textContent = beat.title || "Um ano";
    $("beatText").innerHTML = paragraphs(beat.text);

    const lifeScreen = document.querySelector('[data-screen="life"]');
    const cls = ALV.WORLDS && ALV.WORLDS.CLASSES[state.player.classKey];
    if (lifeScreen && cls) lifeScreen.style.setProperty("--life-accent", cls.color);
    const narrativePanel = $("narrative");
    if (narrativePanel) {
      narrativePanel.classList.remove("beat-enter");
      void narrativePanel.offsetWidth;
      narrativePanel.classList.add("beat-enter");
    }

    const outcome = $("outcome");
    const choices = $("choices");
    const cont = $("continueBtn");
    const keyHint = $("keyHint");

    if (state.lastResult) {
      outcome.hidden = false;
      $("outcomeText").innerHTML = paragraphs(state.lastResult.outcome);
      const insightEl = $("outcomeInsight");
      if (insightEl) {
        insightEl.textContent = state.lastResult.insight || "";
        insightEl.hidden = !state.lastResult.insight;
      }
      renderDeltas(state.lastResult.deltas);
      choices.hidden = true;
      choices.innerHTML = "";
      cont.hidden = false;
      cont.innerHTML = 'Continuar <span aria-hidden="true">→</span>';
      keyHint.hidden = true;
      cont.focus({ preventScroll: true });
    } else if (beat.kind === "birth") {
      outcome.hidden = true;
      choices.hidden = true;
      choices.innerHTML = "";
      cont.hidden = false;
      cont.innerHTML = 'Viver <span aria-hidden="true">→</span>';
      keyHint.hidden = true;
    } else if (beat.kind === "death") {
      outcome.hidden = true;
      choices.hidden = true;
      choices.innerHTML = "";
      cont.hidden = false;
      cont.innerHTML = 'Chegar ao fim <span aria-hidden="true">→</span>';
      keyHint.hidden = true;
    } else {
      outcome.hidden = true;
      cont.hidden = true;
      renderChoices(state, beat);
      keyHint.hidden = false;
    }
    saveLife(state);
  }

  function doChoose(index) {
    const state = App.life;
    if (!state || state.lastResult || state.ended) return;
    const result = E.choose(state, index);
    if (!result) return;
    saveLife(state);
    renderLife();
    const panel = $("narrative");
    if (panel) panel.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function doContinue() {
    const state = App.life;
    if (!state || state.ended) return;
    const beat = state.currentBeat || state.plan[state.beatIndex];
    if (beat && beat.kind === "death") {
      E.finish(state);
      saveLife(state);
      show("end");
      renderEnd();
      return;
    }
    E.advance(state);
    saveLife(state);
    if (state.ended) { show("end"); renderEnd(); return; }
    renderLife();
  }

  /* ---------- end ---------- */
  function renderEnd() {
    const state = App.life;
    if (!state) return;
    if (!state.deathReady) return;
    E.finalize(state);
    saveLife(state);
    const p = state.player;
    $("endEyebrow").textContent = "o fim · " + p.deathYear;
    $("endTitle").textContent = "A vida de " + first(p.name);
    $("endEpitaph").textContent = p.epitaph || "";
    const birthYear = Number(p.birthYear);
    const deathYear = Number(p.deathYear);
    const ageAtDeath = Number(p.ageAtDeath);
    $("endMeta").innerHTML =
      '<span><b>' + esc(Number.isFinite(birthYear) ? birthYear : "—") + " — " + esc(Number.isFinite(deathYear) ? deathYear : "—") + "</b> · " + esc(Number.isFinite(ageAtDeath) ? ageAtDeath : "—") + " anos</span>" +
      '<span><b>' + esc(p.className) + "</b> · " + esc(state.world && state.world.city) + "</span>" +
      '<span>semente <b>' + esc(state.seed) + "</b></span>";
    $("endPortrait").textContent = state.portraitText || "";
    $("endStats").innerHTML = STAT_ORDER.map((k) => {
      const meta = ALV.PSYCH.STAT_META[k];
      const value = Math.round(state.stats[k]);
      return '<div class="end-stat"><span>' + esc(meta.label) + '</span><b data-count="' + value + '">' + value + "</b></div>";
    }).join("");
    $("endLaws").innerHTML = (state.insights || []).map((i) =>
      "<li><b>" + esc(i.title) + "</b>" + esc(i.text) + "</li>"
    ).join("");
    renderTimeline(state, $("endTimeline"), true);
    const endTrends = $("endTrends");
    if (endTrends && ALV.TRENDS) {
      if (App.endTrends) App.endTrends.destroy();
      App.endTrends = ALV.TRENDS.mount(endTrends, state, {});
    }
    const endConstellation = $("endConstellation");
    if (endConstellation && VIS) {
      endConstellation.innerHTML = VIS.constellation(state.cast, { max: 18, labels: true, seed: state.seed });
      VIS.countUpAll($("screen-end"));
    }
  }

  /* ---------- video production kit ---------- */
  function videoKitFor(doc) {
    if (!doc) return null;
    let portrait = null;
    if (doc.kind === "portrait") portrait = doc;
    else if (doc.kind === "life") portrait = E.buildPortraitData(doc);
    else if (doc.kind === "custom") portrait = doc.portrait || E.buildCustomPortrait(doc);
    if (!portrait) return null;
    const title = doc.kind === "life" ? "A vida de " + first(doc.player.name) : (doc.title || portrait.title || "Um retrato");
    const duration = U.clamp(portrait.duration || 30, 20, 120);
    return {
      kind: "alv-video-kit",
      version: 1,
      createdAt: U.nowISO(),
      title,
      sourceKind: doc.kind,
      seed: doc.seed || portrait.seed || "",
      story: doc,
      portrait,
      production: {
        duration,
        width: 1080,
        height: 1920,
        fps: 30,
        format: "WebM vertical 1080 × 1920 (gravação do jogo) ou MP4 (captura de tela)",
        steps: [
          "Mantenha esta ficha na mesma pasta que o index.html do jogo.",
          "Clique em “Abrir retrato no jogo” ou importe o kit.json em Meus arquivos → Importar.",
          "Confirme o som e use “Baixar filme”: o jogo grava em 1080 × 1920 vertical.",
          "Deixe o retrato rodar até o fim — até 2 minutos, sem pausar.",
          "Se preferir captura de tela, use OBS ou QuickTime a 30 fps, em formato retrato.",
          "Baixe o pôster no jogo e envie ao usuário o vídeo, o pôster e o JSON da história.",
        ],
        checklist: [
          "O retrato abriu com o título correto.",
          "O áudio está audível e sem ruído externo.",
          "A gravação tem no máximo 2 minutos e não corta o final.",
          "O pôster foi baixado.",
          "O JSON da história foi anexado.",
          "O arquivo final foi assistido antes do envio.",
        ],
      },
    };
  }

  function productionHTML(kit) {
    const title = U.esc(kit.title || "Retrato");
    const seed = U.esc(kit.seed || "—");
    const source = U.esc({ life: "história vivida", custom: "história personalizada", portrait: "retrato" }[kit.sourceKind] || "retrato");
    const duration = kit.production.duration < 60 ? kit.production.duration + " s" : Math.round(kit.production.duration / 60) + " min";
    const resolution = kit.production.width + " × " + kit.production.height;
    const steps = kit.production.steps.map((s) => "<li>" + U.esc(s) + "</li>").join("");
    const checklist = kit.production.checklist.map((s) =>
      '<label class="check"><input type="checkbox" /> <span>' + U.esc(s) + "</span></label>"
    ).join("");
    const json = JSON.stringify(kit).replace(/</g, "\\u003c");
    return '<!doctype html>\n<html lang="pt-BR">\n<head>\n<meta charset="utf-8" />\n' +
      '<meta name="viewport" content="width=device-width, initial-scale=1" />\n' +
      "<title>Kit de vídeo — " + title + "</title>\n<style>\n" +
      ':root{--ink:#f4efe5;--soft:#c9c0b3;--muted:#8e877d;--gold:#d8b26a;--line:rgba(244,239,229,.16);--bg:#0c0b10;--panel:#14131b}\n' +
      '*{box-sizing:border-box}body{margin:0;background:radial-gradient(circle at 50% 0,#1d1a2b 0,#0c0b10 48%,#08080b 100%);color:var(--ink);font:15px/1.6 Georgia,"Times New Roman",serif;padding:36px 18px}\n' +
      '.sheet{max-width:860px;margin:0 auto}.eyebrow{font:10px/1.4 ui-monospace,SFMono-Regular,Menlo,monospace;letter-spacing:.18em;text-transform:uppercase;color:var(--gold);margin:0 0 14px}\n' +
      'h1{font-size:clamp(34px,7vw,64px);line-height:.95;font-weight:400;margin:0 0 8px;letter-spacing:-.03em}h1 em{color:var(--gold);font-style:italic}\n' +
      '.sub{color:var(--soft);margin:0 0 26px;font-size:17px}.meta{display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin:22px 0}\n' +
      '.meta div{border:1px solid var(--line);background:rgba(20,19,27,.7);padding:12px 14px;border-radius:4px}.meta span{display:block;font:9px/1.4 ui-monospace,monospace;letter-spacing:.14em;text-transform:uppercase;color:var(--muted);margin-bottom:4px}.meta b{font-weight:400;font-size:15px}\n' +
      '.panel{border:1px solid var(--line);background:rgba(20,19,27,.72);padding:22px;margin:14px 0;border-radius:4px}.panel h2{font-size:20px;font-weight:400;margin:0 0 8px}.panel p{color:var(--soft);margin:0 0 14px}\n' +
      '.panel code{font:12px ui-monospace,monospace;color:var(--gold);background:rgba(216,178,106,.08);padding:2px 5px;border-radius:3px}.btn{display:inline-block;border:1px solid var(--gold);color:var(--gold);background:transparent;padding:10px 16px;margin:4px 6px 4px 0;font:11px/1 ui-monospace,monospace;letter-spacing:.12em;text-transform:uppercase;text-decoration:none;cursor:pointer;border-radius:2px}.btn.solid{background:var(--gold);color:#17130b}.btn:hover{filter:brightness(1.12)}\n' +
      'ol,ul{margin:0;padding-left:22px;color:var(--soft)}li{margin:7px 0}.check{display:flex;gap:10px;align-items:flex-start;margin:9px 0;color:var(--soft);cursor:pointer}.check input{margin-top:4px;accent-color:var(--gold)}\n' +
      '.fields{display:grid;grid-template-columns:1fr 1fr;gap:12px}.fields label{display:flex;flex-direction:column;gap:5px;font:9px/1.4 ui-monospace,monospace;letter-spacing:.13em;text-transform:uppercase;color:var(--muted)}.fields input{background:transparent;border:0;border-bottom:1px solid var(--line);color:var(--ink);font:15px Georgia,serif;padding:7px 0;outline:none}\n' +
      '.note{font-size:12px;color:var(--muted);margin-top:12px}.foot{text-align:center;color:var(--muted);font:10px/1.5 ui-monospace,monospace;letter-spacing:.12em;text-transform:uppercase;margin:28px 0 8px}\n' +
      '@media(max-width:620px){.meta{grid-template-columns:1fr 1fr}.fields{grid-template-columns:1fr}body{padding:22px 12px}}\n' +
      '@media print{body{background:#fff;color:#111;padding:0}.panel,.meta div{background:#fff;border-color:#bbb}.sub,.panel p,ol,ul,.check,.note{color:#333}.eyebrow,h1 em,.panel code{color:#7a5a16}.btn{display:none}.foot{color:#666}}\n' +
      "</style>\n</head>\n<body>\n<div class=\"sheet\">\n" +
      '<p class="eyebrow">A Lei da Vida · ficha de produção</p>\n' +
      "<h1>" + title + "</h1>\n" +
      '<p class="sub">Um retrato em cometas · até 2 minutos · para gravar e devolver ao usuário</p>\n' +
      '<div class="meta">\n' +
      '<div><span>duração</span><b>' + duration + "</b></div>\n" +
      '<div><span>resolução</span><b>' + resolution + '</b></div>\n' +
      '<div><span>quadros</span><b>30 fps</b></div>\n' +
      '<div><span>semente</span><b style="font:12px ui-monospace,monospace">' + seed + "</b></div>\n" +
      "</div>\n" +
      '<div class="panel"><h2>1. Abrir o retrato</h2>\n' +
      "<p>Mantenha esta ficha na mesma pasta que o <code>index.html</code> do jogo. O botão abaixo abre o retrato já pronto, sem precisar montar a história de novo. Se preferir, importe o <code>kit.json</code> em <strong>Meus arquivos → Importar</strong>.</p>\n" +
      '<a id="openLink" class="btn solid" href="index.html" target="_blank" rel="noopener">Abrir retrato no jogo →</a>\n' +
      '<button id="copyLink" class="btn" type="button">Copiar link do retrato</button>\n' +
      '<button id="downloadJson" class="btn" type="button">Baixar kit.json</button>\n' +
      '<p class="note">Se o link não abrir, abra o jogo manualmente e importe o <code>kit.json</code>.</p></div>\n' +
      '<div class="panel"><h2>2. Como gravar</h2><ol>' + steps + "</ol></div>\n" +
      '<div class="panel"><h2>3. Checklist antes de enviar</h2>' + checklist + "</div>\n" +
      '<div class="panel"><h2>4. Ficha de acompanhamento</h2><div class="fields">\n' +
      '<label>Solicitante<input /></label><label>Data da gravação<input type="date" /></label>\n' +
      '<label>Operador<input /></label><label>Arquivo final<input placeholder="nome-do-video.mp4" /></label>\n' +
      "</div><p class=\"note\">Tipo de origem: " + source + ". Este documento pode ser impresso e arquivado.</p></div>\n" +
      '<div class="panel"><button id="print" class="btn" type="button">Imprimir ficha</button></div>\n' +
      '<p class="foot">A Lei da Vida · os dados ficam no dispositivo · nenhum upload é feito</p>\n' +
      "</div>\n" +
      '<script id="kitData" type="application/json">' + json + "</script>\n" +
      "<script>\n(function(){\n" +
      "var kit=JSON.parse(document.getElementById('kitData').textContent);\n" +
      "var payload={kind:'alv-portrait-kit',title:kit.title,portrait:kit.portrait};\n" +
      "var url='index.html#kit='+encodeURIComponent(JSON.stringify(payload));\n" +
      "document.getElementById('openLink').href=url;\n" +
      "document.getElementById('copyLink').addEventListener('click',function(){var b=this;if(navigator.clipboard){navigator.clipboard.writeText(url).then(function(){b.textContent='Link copiado';setTimeout(function(){b.textContent='Copiar link do retrato';},1600);}).catch(function(){window.prompt('Copie o link:',url);});}else{window.prompt('Copie o link:',url);}});\n" +
      "document.getElementById('downloadJson').addEventListener('click',function(){var blob=new Blob([JSON.stringify(kit,null,2)],{type:'application/json'});var a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='" + slug(kit.title) + "-kit.json';document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(a.href);},3000);});\n" +
      "document.getElementById('print').addEventListener('click',function(){window.print();});\n" +
      "})();\n</" + "script>\n</body>\n</html>";
  }

  function downloadVideoKit(doc) {
    const kit = doc && doc.kind === "alv-video-kit" ? doc : videoKitFor(doc);
    if (!kit) { toast("Não há retrato para montar o kit."); return; }
    const base = slug(kit.title);
    const readme = [
      "A LEI DA VIDA — KIT DE VÍDEO",
      "",
      "1. Descompacte este kit.",
      "2. Abra producao.html no navegador.",
      "3. Clique em “Abrir retrato no jogo” (mantenha o kit na pasta do jogo).",
      "4. Grave a tela por até 2 minutos.",
      "5. Envie ao usuário o vídeo, o pôster e o kit.json.",
      "",
      "Arquivos: kit.json (dados), producao.html (ficha), LEIA-ME.txt (este guia).",
    ].join("\n");
    const zip = U.zipFiles([
      { name: "kit.json", data: JSON.stringify(kit, null, 2) },
      { name: "producao.html", data: productionHTML(kit) },
      { name: "LEIA-ME.txt", data: readme },
    ]);
    U.downloadBlob(base + "-kit-video.zip", zip);
    toast("Kit de vídeo baixado: ficha, dados e instruções.");
  }

  function openKitFromHash() {
    const hash = window.location.hash || "";
    if (hash.indexOf("#kit=") !== 0) return;
    try {
      const payload = JSON.parse(decodeURIComponent(hash.slice(5)));
      const portrait = payload && (payload.portrait || (payload.kind === "portrait" ? payload : null));
      if (!portrait) return;
      const safePortrait = V.normalizePortrait(portrait);
      try { history.replaceState(null, "", window.location.pathname + window.location.search); } catch (e) {}
      setTimeout(() => {
        startPortrait(safePortrait, "home");
        setTimeout(() => toast("Modo gravação: retrato pronto. Grave a tela por até 2 minutos."), 700);
      }, 80);
    } catch (e) {
      toast(e && e.message ? "Link de retrato inválido: " + e.message : "Link de retrato inválido.");
    }
  }

  /* ---------- export ---------- */
  function openExportModal(doc) {
    if (!doc) return;
    try { doc = V.normalizeDoc(doc); } catch (e) { toast(e.message || "Arquivo inválido."); return; }
    const title = doc.kind === "life" ? "A vida de " + first(doc.player.name) : (doc.title || "Um retrato");
    const seed = doc.seed || "";
    const isPortrait = doc.kind === "portrait";
    const body = '<p><strong>' + esc(title) + "</strong></p>" +
      (isPortrait
        ? '<p>Baixe o <code>kit de vídeo</code> para gravar o retrato e devolver ao usuário, ou guarde o <code>.json</code> para reabrir em outra cópia.</p>'
        : '<p>Guarde o arquivo <code>.json</code> para abrir em qualquer cópia do jogo, baixe o <code>.md</code> para ler e compartilhar, ou monte um <code>kit de vídeo</code> para gravar o retrato.</p>') +
      (seed ? '<p class="muted">Semente: <code>' + esc(seed) + "</code></p>" : "");
    const actions = [];
    let kit = null;
    try { kit = videoKitFor(doc); } catch (e) { kit = null; }
    if (kit) {
      actions.push({ label: "Kit de vídeo", cls: "primary", onClick: () => downloadVideoKit(kit) });
    }
    actions.push({ label: "Baixar .json", cls: "ghost", onClick: () => U.downloadJSON(slug(title) + ".json", doc) });
    if (!isPortrait) {
      actions.push({ label: "Baixar .md", cls: "ghost", onClick: () => U.downloadText(slug(title) + ".md", E.toMarkdown(doc), "text/markdown") });
    }
    if (seed) {
      actions.push({ label: "Copiar semente", cls: "ghost", onClick: () => U.copyText(seed).then((ok) => toast(ok ? "Semente copiada." : "Não foi possível copiar.")) });
    }
    if (doc.kind === "life") {
      actions.push({ label: "Criar retrato", cls: "ghost", onClick: () => startPortrait(E.buildPortraitData(doc), App.screen) });
    } else if (doc.kind === "custom") {
      actions.push({ label: "Criar retrato", cls: "ghost", onClick: () => startPortrait(doc.portrait || E.buildCustomPortrait(doc), App.screen) });
    } else if (isPortrait) {
      actions.push({ label: "Assistir", cls: "ghost", onClick: () => startPortrait(doc, App.screen) });
    }
    openModal("Exportar", body, actions);
  }

  /* ---------- custom story ---------- */
  function defaultCustomCast() {
    return [];
  }

  function renderCustomForm() {
    if (!App.customEditor) {
      App.customEditor = new CastEditor($("customCast"), {
        items: defaultCustomCast(),
        onChange: () => {},
      });
    }
  }

  function fillCustomDemo() {
    $("csName").value = "Helena";
    $("csBirth").value = "1962";
    $("csDeath").value = "2040";
    $("csPlace").value = "Recife";
    $("csTone").value = "agridoce";
    $("csNote").value = "alguém que aprendeu a ficar";
    $("csPartner").value = "Rafael Costa";
    $("csWedding").value = "1988";
    $("csWeddingTone").value = "tardio";
    App.customEditor.setItems([
      { name: "João Silva", role: "pai", from: 1962, to: 1998, fate: "morre", note: "Um homem de poucas palavras e muitas contas." },
      { name: "Tereza Silva", role: "mãe", from: 1962, to: 2021, fate: "morre", note: "A mulher que segurava a casa com as duas mãos." },
      { name: "Miguel Silva", role: "irmão", from: 1966, to: 2010, fate: "volta", returnYear: 2015, note: "Foi embora cedo e voltou quando a mãe adoeceu." },
      { name: "Lia Andrade", role: "amiga", from: 1970, to: 2028, fate: "afasta_volta", returnYear: 2034, note: "A amiga de todas as horas, mesmo nas que não eram." },
      { name: "Rafael Costa", role: "cônjuge", from: 1988, to: 2048, fate: "vive", note: "O amor que chegou tarde e ficou." },
      { name: "Clara Silva", role: "filha", from: 1992, to: 2075, fate: "vive", note: "A vida que continuou depois de você." },
    ]);
    toast("Exemplo preenchido. Edite os nomes e as datas.");
  }

  function submitCustomForm(e) {
    e.preventDefault();
    const name = $("csName").value.trim();
    if (!name) { toast("Diga o seu nome."); $("csName").focus(); return; }
    const birth = parseInt($("csBirth").value, 10);
    if (!isFinite(birth) || birth < 1900 || birth > 2025) { toast("Informe um ano de nascimento entre 1900 e 2025."); $("csBirth").focus(); return; }
    const death = $("csDeath").value ? parseInt($("csDeath").value, 10) : null;
    if (death != null && (!isFinite(death) || death <= birth || death > 2120)) {
      toast("O ano da morte precisa ficar entre o nascimento e 2120.");
      $("csDeath").focus();
      return;
    }
    const weddingYear = $("csWedding").value ? parseInt($("csWedding").value, 10) : null;
    if (weddingYear != null && (!isFinite(weddingYear) || weddingYear < birth || (death != null && weddingYear > death))) {
      toast("O casamento precisa acontecer dentro da sua vida.");
      $("csWedding").focus();
      return;
    }
    const input = {
      name,
      birthYear: birth,
      deathYear: death,
      place: $("csPlace").value.trim(),
      tone: $("csTone").value,
      note: $("csNote").value.trim(),
      cast: App.customEditor.values(),
      wedding: {
        partner: $("csPartner").value.trim(),
        year: weddingYear,
        tone: $("csWeddingTone").value,
      },
    };
    let story;
    try { story = E.buildCustomStory(input); }
    catch (err) { toast(err.message || "Revise as datas e os destinos do elenco."); return; }
    App.custom = story;
    upsertDoc(story);
    show("narrative");
    renderNarrative(story);
    toast("Sua história foi escrita.");
  }

  /* ---------- narrative ---------- */
  function renderNarrative(story) {
    if (!story) return;
    if (!story.portrait) story.portrait = E.buildCustomPortrait(story);
    $("narrEyebrow").textContent = story.tone === "grave" ? "uma história íntima" : "sua história";
    $("narrTitle").textContent = story.title || "Uma vida";
    $("narrMeta").textContent = story.player.birthYear + " — " + story.player.deathYear + " · " + story.player.ageAtDeath + " anos · " + story.place + " · semente " + story.seed;
    const insight = $("narrInsight");
    if (insight) insight.textContent = story.insight || "";
    const narrConstellation = $("narrConstellation");
    if (narrConstellation && VIS) {
      narrConstellation.innerHTML = VIS.constellation(story.cast, { max: 18, labels: true, seed: story.seed });
    }
    const wrap = $("narrChapters");
    wrap.innerHTML = "";
    story.chapters.forEach((ch, idx) => {
      const sec = document.createElement("section");
      sec.className = "chapter-block reveal-on-scroll";
      sec.style.animationDelay = Math.min(0.4, idx * 0.05) + "s";
      const year = ch.year + (ch.yearEnd && ch.yearEnd !== ch.year ? " — " + ch.yearEnd : "");
      let html = '<div class="chapter-year">' + esc(year) + "</div><h3>" + esc(ch.title) + "</h3>";
      ch.paragraphs.forEach((p) => { html += "<p>" + esc(p) + "</p>"; });
      if (ch.moments && ch.moments.length) {
        ch.moments.forEach((m) => { html += '<div class="moment"><b>' + esc(m.year) + "</b> · " + esc(m.text) + "</div>"; });
      }
      sec.innerHTML = html;
      wrap.appendChild(sec);
    });

    const chips = $("narrCast");
    chips.innerHTML = "";
    story.cast.forEach((c) => {
      const li = document.createElement("li");
      const dot = V.color(c.color, "#e7c184");
      li.innerHTML = '<span class="cast-dot" style="--c:' + esc(dot) + '"></span><span>' + esc(c.name) + " · " + esc(c.role) + "</span><small>" + esc(c.from) + (c.to ? "—" + esc(c.to) : "") + "</small>";
      chips.appendChild(li);
    });
    const tl = $("narrTimeline");
    tl.innerHTML = "";
    (story.timeline || []).forEach((t) => {
      const li = document.createElement("li");
      li.innerHTML = '<span class="t-year">' + esc(t.year) + "</span>" + esc(t.text);
      tl.appendChild(li);
    });
  }

  /* ---------- portrait setup ---------- */
  function defaultPortraitCast() {
    return [];
  }

  function updatePortraitPreview() {
    const el = $("portraitPreviewText");
    if (!el || !App.portraitEditor) return;
    const v = App.portraitEditor.values();
    if (!v.length) { el.textContent = "O céu espera por nomes."; return; }
    const isYear = (x) => x != null && x !== "" && Number.isFinite(Number(x));
    const froms = v.map((p) => p.from).filter(isYear).map(Number);
    const tos = v.map((p) => p.to).filter(isYear).map(Number);
    const min = froms.length ? Math.min.apply(null, froms) : "—";
    const max = tos.length ? Math.max.apply(null, tos) : "—";
    el.textContent = v.length + (v.length === 1 ? " cometa" : " cometas") + " · " + min + " — " + max;
  }

  function renderPortraitSetup() {
    if (!App.portraitEditor) {
      App.portraitEditor = new CastEditor($("portraitCast"), {
        items: defaultPortraitCast(),
        onChange: updatePortraitPreview,
      });
    }
    if (App.portraitPrefill) {
      fillPortraitFromData(App.portraitPrefill);
      App.portraitPrefill = null;
    }
    updatePortraitPreview();
  }

  function fillPortraitFromData(data) {
    if (!data) return;
    $("ptTitle").value = data.title || "";
    $("ptStart").value = data.startYear || "";
    $("ptEnd").value = data.endYear || "";
    if (data.duration) $("ptDuration").value = String(Math.min(120, data.duration));
    if (typeof data.muted === "boolean") $("ptMusic").value = data.muted ? "off" : "on";
    const items = (data.cast || []).map((p) => ({
      id: p.id || U.uid(), name: p.name, role: p.role, from: p.from, to: p.to,
      fate: p.fate || "vive", returnYear: p.returnYear || "", note: p.note || "",
    }));
    App.portraitEditor.setItems(items);
    updatePortraitPreview();
  }

  function loadPortraitExample() {
    $("ptTitle").value = "Uma família em cometas";
    $("ptStart").value = "1950";
    $("ptEnd").value = "2045";
    App.portraitEditor.setItems([
      { name: "João Silva", role: "pai", from: 1950, to: 1998, fate: "morre", note: "Um homem de poucas palavras." },
      { name: "Tereza Silva", role: "mãe", from: 1950, to: 2021, fate: "morre", note: "A mulher que segurava a casa." },
      { name: "Helena Silva", role: "você", from: 1974, to: 2045, fate: "morre", note: "A vida que assistimos." },
      { name: "Miguel Silva", role: "irmão", from: 1977, to: 2010, fate: "volta", returnYear: 2015, note: "Foi embora e voltou." },
      { name: "Rafael Costa", role: "cônjuge", from: 1988, to: 2050, fate: "vive", note: "O amor que ficou." },
      { name: "Lia Andrade", role: "amiga", from: 1976, to: 2028, fate: "afasta_volta", returnYear: 2034, note: "Longe, mas presente." },
      { name: "Clara Silva", role: "filha", from: 1992, to: 2075, fate: "vive", note: "A vida que continuou." },
    ]);
    updatePortraitPreview();
    toast("Exemplo carregado.");
  }

  function submitPortraitForm(e) {
    e.preventDefault();
    const values = App.portraitEditor.values();
    if (!values.length) { toast("Adicione pelo menos uma pessoa com nome."); return; }
    const title = $("ptTitle").value.trim() || "Nossa constelação";
    const isYear = (x) => x != null && x !== "" && Number.isFinite(Number(x));
    const froms = values.map((p) => p.from).filter(isYear).map(Number);
    const tos = values.map((p) => p.to).filter(isYear).map(Number);
    let start = parseInt($("ptStart").value, 10);
    if (!isFinite(start)) start = froms.length ? Math.min.apply(null, froms) - 2 : 1960;
    let end = parseInt($("ptEnd").value, 10);
    if (!isFinite(end)) end = tos.length ? Math.max.apply(null, tos) + 2 : start + 80;
    if (end <= start) end = start + 10;
    const duration = U.clamp(parseInt($("ptDuration").value, 10) || 30, 20, 120);
    const muted = $("ptMusic").value === "off";
    const moments = [];
    values.forEach((p) => {
      if (isYear(p.from)) moments.push({ year: Number(p.from), text: p.name + " entra na sua vida." });
      if (isYear(p.to) && p.fate !== "vive" && p.fate !== "muda") moments.push({ year: Number(p.to), text: p.name + " parte." });
      if (p.fate === "muda" && isYear(p.to)) moments.push({ year: Number(p.to), text: p.name + " muda de caminho." });
      if ((p.fate === "volta" || p.fate === "afasta_volta") && isYear(p.returnYear)) moments.push({ year: Number(p.returnYear), text: p.name + " volta." });
    });
    moments.sort((a, b) => a.year - b.year);
    let data;
    try {
      data = V.normalizePortrait({
        kind: "portrait", id: U.uid(), title, startYear: start, endYear: end,
        cast: values, moments, duration, muted, seed: U.randomSeed(), createdAt: now(),
      });
    } catch (err) {
      toast(err.message || "Revise as datas e os destinos do elenco.");
      return;
    }
    upsertDoc(data);
    startPortrait(data, "portrait-setup", { muted });
  }

  function importPortraitJSON(text) {
    const raw = U.safeJSON(text);
    if (!raw) { toast("Arquivo inválido."); return; }
    let data = null;
    try {
      if (raw.kind === "portrait") data = V.normalizePortrait(raw);
      else if (raw.portrait) data = V.normalizePortrait(raw.portrait);
      else if (raw.kind === "life") data = E.buildPortraitData(V.normalizeLife(raw));
      else if (raw.kind === "custom") {
        const story = V.normalizeCustom(raw);
        data = story.portrait || E.buildCustomPortrait(story);
      } else if (raw.doc) return importPortraitJSON(JSON.stringify(raw.doc));
    } catch (err) {
      toast(err.message || "Retrato inválido.");
      return;
    }
    if (!data) { toast("Não encontrei um retrato nesse arquivo."); return; }
    fillPortraitFromData(data);
    toast("Dados importados. Ajuste o que quiser e assista.");
  }

  /* ---------- portrait player ---------- */
  function getSettings() {
    return Object.assign({ sound: true }, U.store.get(SETTINGS_KEY, {}));
  }
  function setSettings(patch) {
    const s = Object.assign(getSettings(), patch);
    U.store.set(SETTINGS_KEY, s);
    return s;
  }

  function startPortrait(data, returnTo, opts) {
    if (!data) return;
    opts = opts || {};
    try { data = V.normalizePortrait(data); } catch (err) { toast(err.message || "Retrato inválido."); return; }
    destroyPortrait();
    App.portraitData = data;
    App.portraitReturn = returnTo || "home";
    show("portrait", { keepPortrait: true });
    const settings = getSettings();
    const muted = typeof opts.muted === "boolean" ? opts.muted : (typeof data.muted === "boolean" ? data.muted : !settings.sound);
    const canvas = $("portraitCanvas");
    const p = new ALV.Portrait(canvas, data, {
      duration: U.clamp(data.duration || 30, 20, 120),
      muted,
      speed: App.speed,
      onEnd: () => updatePortraitButtons(),
    });
    App.portrait = p;
    const toastEl = $("toast");
    if (toastEl) { toastEl.classList.remove("show"); clearTimeout(toast._t); }
    $("pTitle").textContent = data.title || "Um retrato";
    $("pBar").style.width = "0%";
    $("pBar").setAttribute("aria-valuenow", "0");
    $("pRecord").hidden = true;
    p.play();
    updatePortraitButtons();
    upsertDoc(data);
    clearInterval(App.portraitTimer);
    App.portraitTimer = setInterval(() => {
      if (!App.portrait) return;
      updatePortraitProgress();
      updatePortraitButtons();
    }, 220);
  }

  function destroyPortrait() {
    clearInterval(App.portraitTimer);
    App.portraitTimer = null;
    if (App.portrait) {
      try { App.portrait.destroy(); } catch (e) {}
      App.portrait = null;
    }
    App.recording = false;
    const rec = $("pRecord");
    if (rec) rec.hidden = true;
  }

  function updatePortraitButtons() {
    const p = App.portrait;
    if (!p) return;
    const play = $("pPlay");
    if (play) {
      play.textContent = p.playing ? "Pausar" : (p.t >= p.duration ? "Rever" : "Continuar");
      play.setAttribute("aria-pressed", p.playing ? "true" : "false");
    }
    const snd = $("pSound");
    if (snd) {
      snd.textContent = p.muted ? "♪̸" : "♪";
      snd.setAttribute("aria-label", p.muted ? "Ligar som" : "Desligar som");
      snd.setAttribute("aria-pressed", p.muted ? "false" : "true");
      snd.style.opacity = p.muted ? "0.45" : "1";
    }
  }

  function updatePortraitProgress() {
    const p = App.portrait;
    if (!p) return;
    const pct = Math.min(100, Math.max(0, (p.t / p.duration) * 100));
    const bar = $("pBar");
    if (bar) {
      bar.style.width = pct + "%";
      bar.setAttribute("aria-valuenow", String(Math.round(pct)));
    }
  }

  function togglePortraitPlay() {
    const p = App.portrait;
    if (!p || App.recording) return;
    if (p.playing) p.pause(); else p.play();
    updatePortraitButtons();
  }

  function restartPortrait() {
    const p = App.portrait;
    if (!p || App.recording) return;
    p.restart();
    updatePortraitButtons();
  }

  function togglePortraitSound() {
    const p = App.portrait;
    if (!p) return;
    p.muted = !p.muted;
    p.audio.setMuted(p.muted);
    setSettings({ sound: !p.muted });
    if (App.portraitData) App.portraitData.muted = p.muted;
    updatePortraitButtons();
  }

  function formatClock(seconds) {
    const s = Math.max(0, Math.round(seconds));
    return String(Math.floor(s / 60)).padStart(2, "0") + ":" + String(s % 60).padStart(2, "0");
  }

  async function recordPortraitFilm() {
    const p = App.portrait;
    if (!p || App.recording) return;
    App.recording = true;
    $("pRecord").hidden = false;
    $("pRecordBar").style.width = "0%";
    $("pRecordText").textContent = "preparando a gravação…";
    ["pPlay", "pRestart", "pVideo", "pPoster", "pJson", "pKit", "pExit"].forEach((id) => { const el = $(id); if (el) el.disabled = true; });
    try {
      const blob = await p.record((progress) => {
        $("pRecordBar").style.width = Math.min(100, progress * 100) + "%";
        $("pRecordText").textContent = "gravando… " + formatClock(progress * p.duration) + " / " + formatClock(p.duration) + " — mantenha esta aba visível";
      });
      if (blob) {
        U.downloadBlob(slug(p.data.title) + ".webm", blob);
        toast("Filme pronto: " + U.bytesLabel(blob.size) + ".");
      } else {
        toast("Gravação cancelada.");
      }
    } catch (err) {
      toast(err && err.message ? err.message : "Não foi possível gravar.");
    } finally {
      App.recording = false;
      $("pRecord").hidden = true;
      ["pPlay", "pRestart", "pVideo", "pPoster", "pJson", "pKit", "pExit"].forEach((id) => { const el = $(id); if (el) el.disabled = false; });
      updatePortraitButtons();
    }
  }

  function downloadPoster() {
    const p = App.portrait;
    if (!p) return;
    const canvas = p.poster();
    if (canvas.toBlob) {
      canvas.toBlob((blob) => {
        if (blob) U.downloadBlob(slug(p.data.title) + "-poster.png", blob);
      }, "image/png");
    } else {
      const a = document.createElement("a");
      a.href = canvas.toDataURL("image/png");
      a.download = slug(p.data.title) + "-poster.png";
      a.click();
    }
  }

  function exitPortrait() {
    const ret = App.portraitReturn || "home";
    destroyPortrait();
    show(ret);
  }

  /* ---------- library ---------- */
  function renderLibrary() {
    const list = $("libList");
    if (!list) return;
    const idx = loadIndex().slice().sort((a, b) => String(b.updatedAt || "").localeCompare(String(a.updatedAt || "")));
    list.innerHTML = "";
    $("libEmpty").hidden = idx.length > 0;
    idx.forEach((meta) => {
      const card = document.createElement("article");
      card.className = "lib-card tilt";
      const kindLabel = meta.kind === "life" ? "história vivida" : meta.kind === "custom" ? "história personalizada" : "retrato";
      card.innerHTML =
        '<span class="lib-kind">' + esc(kindLabel) + "</span>" +
        '<span class="lib-title">' + esc(meta.title || "Sem título") + "</span>" +
        '<span class="lib-meta">' + esc(meta.subtitle || "") + (meta.seed ? " · semente " + esc(meta.seed) : "") + "</span>";
      const btns = document.createElement("div");
      btns.className = "lib-btns";
      const open = document.createElement("button");
      open.type = "button"; open.className = "tiny"; open.textContent = "abrir";
      open.addEventListener("click", () => openDoc(meta.id));
      const exp = document.createElement("button");
      exp.type = "button"; exp.className = "tiny"; exp.textContent = "exportar";
      exp.addEventListener("click", () => {
        const doc = getDoc(meta.id);
        if (!doc) return toast("Arquivo não encontrado.");
        openExportModal(doc);
      });
      const del = document.createElement("button");
      del.type = "button"; del.className = "tiny"; del.textContent = "excluir";
      del.addEventListener("click", () => {
        confirmModal("Excluir arquivo?", "<p>" + esc(meta.title || "Este arquivo") + " será removido deste navegador. O arquivo exportado, se você tiver, não é afetado.</p>", () => {
          removeDoc(meta.id);
          renderLibrary();
          toast("Arquivo removido.");
        }, "Excluir");
      });
      btns.appendChild(open); btns.appendChild(exp); btns.appendChild(del);
      card.appendChild(btns);
      list.appendChild(card);
    });
    if (VIS) VIS.scan(list);
  }

  function openDoc(id) {
    let doc = getDoc(id);
    if (!doc) { toast("Arquivo não encontrado."); return; }
    try { doc = V.normalizeDoc(doc); } catch (err) { toast(err.message || "Arquivo inválido."); return; }
    if (doc.kind === "life") {
      try {
        const state = E.resume(doc);
        App.life = state;
        if (doc.ended) { show("end"); renderEnd(); }
        else { show("life"); renderLife(); }
      } catch (err) {
        toast("Não foi possível retomar esta vida: " + (err.message || "arquivo inconsistente."));
      }
      return;
    }
    if (doc.kind === "custom") {
      App.custom = doc;
      try { show("narrative"); renderNarrative(doc); } catch (err) { toast("Não foi possível abrir esta história."); }
      return;
    }
    if (doc.kind === "portrait") {
      startPortrait(doc, "library");
      return;
    }
    toast("Tipo de arquivo desconhecido.");
  }

  function importDoc(text) {
    const raw = U.safeJSON(text);
    if (!raw) { toast("Arquivo inválido."); return; }
    try {
      if (raw.kind === "alv-video-kit") {
        const story = raw.story || raw.doc;
        if (story) {
          const safeStory = V.normalizeDoc(story);
          upsertDoc(safeStory);
        }
        if (raw.portrait) {
          startPortrait(V.normalizePortrait(raw.portrait), "library");
          toast("Kit de vídeo aberto. O retrato está pronto para gravar.");
        } else {
          toast("Kit sem retrato.");
        }
        return;
      }
      if (raw.kind === "alv-portrait-kit" && (raw.portrait || raw.cast)) {
        startPortrait(V.normalizePortrait(raw.portrait || raw), "library");
        return;
      }
      if (Array.isArray(raw)) {
        let imported = 0;
        raw.slice(0, 100).forEach((r) => {
          try { if (upsertDoc(V.normalizeDoc(r))) imported++; } catch (e) {}
        });
        toast(imported ? imported + " arquivo(s) importado(s)." : "Nenhum arquivo válido encontrado.");
        renderLibrary();
        return;
      }
      let doc = raw;
      if (raw.kind === "alv-export" && raw.doc) doc = raw.doc;
      else if (raw.doc && raw.doc.kind) doc = raw.doc;
      if (!doc || !doc.kind) { toast("Não reconheci esse arquivo."); return; }
      if (["life", "custom", "portrait"].indexOf(doc.kind) === -1) { toast("Tipo de arquivo desconhecido."); return; }
      if (!upsertDoc(V.normalizeDoc(doc))) return;
      toast("Arquivo importado.");
      renderLibrary();
    } catch (err) {
      toast(err.message || "Arquivo inválido ou corrompido.");
    }
  }

  /* ---------- bindings ---------- */
  function bind() {
    const roles = document.createElement("datalist");
    roles.id = "roleList";
    ROLES.forEach((r) => {
      const o = document.createElement("option");
      o.value = r;
      roles.appendChild(o);
    });
    document.body.appendChild(roles);

    document.addEventListener("click", (e) => {
      const nav = e.target.closest("[data-nav]");
      if (nav) { show(nav.dataset.nav); return; }
      const go = e.target.closest("[data-go]");
      if (go) { show(go.dataset.go); return; }
      const story = e.target.closest("[data-story]");
      if (story) { show(story.dataset.story === "custom" ? "custom" : "class"); return; }
      if (e.target.closest("[data-close-modal]")) { closeModal(); return; }
    });

    $("resumeBtn").addEventListener("click", () => {
      const draft = U.store.get(DRAFT_KEY, null);
      if (!draft) { renderHome(); return; }
      try {
        const state = E.resume(V.normalizeLife(draft));
        App.life = state;
        show("life");
        renderLife();
      } catch (err) {
        toast("Não foi possível retomar o rascunho: " + (err.message || "arquivo inconsistente."));
      }
    });

    const classCards = $$(".class-card");
    classCards.forEach((card, index) => {
      card.tabIndex = index === 0 ? 0 : -1;
      card.addEventListener("click", () => selectClass(card.dataset.class));
      card.addEventListener("keydown", (e) => {
        const keys = ["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp", "Home", "End"];
        if (keys.indexOf(e.key) === -1) return;
        e.preventDefault();
        const current = Math.max(0, classCards.indexOf(document.activeElement));
        let next = current;
        if (e.key === "ArrowRight" || e.key === "ArrowDown") next = (current + 1) % classCards.length;
        if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = (current - 1 + classCards.length) % classCards.length;
        if (e.key === "Home") next = 0;
        if (e.key === "End") next = classCards.length - 1;
        selectClass(classCards[next].dataset.class, true);
      });
    });

    $("birthForm").addEventListener("submit", (e) => {
      e.preventDefault();
      if (!App.selectedClass) { toast("Escolha uma classe para nascer."); return; }
      const name = $("playerName").value.trim();
      const seed = $("seedInput").value.trim() || U.randomSeed();
      startLife(App.selectedClass, name, seed);
    });

    $("openTrends").addEventListener("click", openTrends);
    const lifeScreen = $("screen-life");
    if (lifeScreen) lifeScreen.addEventListener("click", (e) => {
      if (App.screen !== "life") return;
      if (e.target.closest("button, a, .choice, .journal, .beat-card")) return;
      const c = $("continueBtn");
      if (c && !c.hidden) doContinue();
    });
    const journalBtn = $("lifeJournalBtn");
    if (journalBtn) journalBtn.addEventListener("click", toggleJournal);
    const soundBtn = $("lifeSoundBtn");
    if (soundBtn) soundBtn.addEventListener("click", () => {
      if (ALV.AUDIO) ALV.AUDIO.toggle();
    });
    const fxToggle = $("fxToggle");
    if (fxToggle) fxToggle.addEventListener("click", () => {
      localStorage.setItem("alv.fx", localStorage.getItem("alv.fx") === "1" ? "0" : "1");
      syncFxToggle();
    });
    const journalClose = $("lifeJournalClose");
    if (journalClose) journalClose.addEventListener("click", closeJournal);
    const skipBtn = $("pSkip");
    if (skipBtn) skipBtn.addEventListener("click", () => {
      const p = App.portrait;
      if (!p) return;
      p.t = p.duration;
      p.playing = false;
      try { p.draw(p.duration, 0.016); } catch (e) {}
      updatePortraitButtons();
      updatePortraitProgress();
    });

    $("lifeExit").addEventListener("click", () => {
      const state = App.life;
      if (!state || state.ended) { show("home"); return; }
      confirmModal("Sair da história?", "<p>O progresso fica salvo neste dispositivo. Você pode continuar de onde parou.</p>", () => {
        saveLife(state);
        show("home");
      }, "Salvar e sair");
    });

    $("copySeed").addEventListener("click", () => {
      if (!App.life) return;
      U.copyText(App.life.seed).then((ok) => toast(ok ? "Semente copiada." : "Não foi possível copiar."));
    });

    $("continueBtn").addEventListener("click", doContinue);

    $("endPortraitBtn").addEventListener("click", () => {
      if (!App.life || !App.life.deathReady) return;
      startPortrait(E.buildPortraitData(App.life), "end");
    });
    $("endExportBtn").addEventListener("click", () => {
      if (!App.life) return;
      openExportModal(E.serialize(App.life));
    });
    $("endReplayBtn").addEventListener("click", () => {
      App.selectedClass = null;
      $$(".class-card").forEach((c, i) => {
        c.classList.remove("is-selected");
        c.setAttribute("aria-checked", "false");
        c.tabIndex = i === 0 ? 0 : -1;
      });
      $("bornBtn").disabled = true;
      $("classHint").textContent = "Escolha uma classe para nascer. O mundo será sorteado a partir dela.";
      show("class");
    });
    $("endHomeBtn").addEventListener("click", () => show("home"));

    $("addPersonCustom").addEventListener("click", () => App.customEditor.add());
    $("customDemo").addEventListener("click", fillCustomDemo);
    $("customForm").addEventListener("submit", submitCustomForm);

    $("narrPortrait").addEventListener("click", () => {
      if (!App.custom) return;
      startPortrait(App.custom.portrait || E.buildCustomPortrait(App.custom), "narrative");
    });
    $("narrExport").addEventListener("click", () => { if (App.custom) openExportModal(App.custom); });

    $("addPersonPortrait").addEventListener("click", () => App.portraitEditor.add());
    $("loadExample").addEventListener("click", loadPortraitExample);
    $("importPortraitBtn").addEventListener("click", () => $("importPortraitFile").click());
    $("importPortraitFile").addEventListener("change", (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      U.readFile(f).then(importPortraitJSON).catch(() => toast("Não foi possível ler o arquivo."));
      e.target.value = "";
    });
    $("portraitForm").addEventListener("submit", submitPortraitForm);

    $("pPlay").addEventListener("click", togglePortraitPlay);
    $("pRestart").addEventListener("click", restartPortrait);
    $("pSound").addEventListener("click", togglePortraitSound);
    $("pVideo").addEventListener("click", recordPortraitFilm);
    $("pPoster").addEventListener("click", downloadPoster);
    $("pJson").addEventListener("click", () => { if (App.portrait) U.downloadJSON(slug(App.portrait.data.title) + ".json", App.portrait.data); });
    $("pKit").addEventListener("click", () => { if (App.portraitData) downloadVideoKit(App.portraitData); });
    $("pFullscreen").addEventListener("click", () => {
      const stage = document.querySelector(".portrait-stage");
      if (!stage) return;
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      else if (stage.requestFullscreen) stage.requestFullscreen().catch(() => {});
    });
    $("pExit").addEventListener("click", exitPortrait);
    $("pRecordCancel").addEventListener("click", () => { if (App.portrait) App.portrait.stopRecording(true); });

    $("libImportBtn").addEventListener("click", () => $("libImportFile").click());
    $("libImportFile").addEventListener("change", (e) => {
      const f = e.target.files && e.target.files[0];
      if (!f) return;
      U.readFile(f).then(importDoc).catch(() => toast("Não foi possível ler o arquivo."));
      e.target.value = "";
    });

    $("modal").addEventListener("click", (e) => {
      if (e.target.dataset.closeModal !== undefined) closeModal();
    });

    document.addEventListener("keydown", (e) => {
      const modalOpen = !$("modal").hidden;
      if (modalOpen) {
        if (e.key === "Escape") { e.preventDefault(); closeModal(); return; }
        if (e.key === "Tab") { trapModalFocus(e); return; }
        return;
      }
      if (e.target && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
      if (App.screen === "life" && App.life) {
        const beat = E.getBeatView(App.life);
        if (!beat) return;
        if (e.key === "Escape") { closeJournal(); return; }
        if (e.key === "j" || e.key === "J") { e.preventDefault(); toggleJournal(); return; }
        if (App.life.lastResult || beat.kind === "birth" || beat.kind === "death") {
          if (e.key === "Enter") { e.preventDefault(); doContinue(); }
        } else if (/^[1-4]$/.test(e.key)) {
          e.preventDefault();
          doChoose(parseInt(e.key, 10) - 1);
        }
      } else if (App.screen === "portrait") {
        if (e.key === " ") { e.preventDefault(); togglePortraitPlay(); }
        if (e.key === "Escape") exitPortrait();
      }
    });
  }

  function updateHomePossibilities() {
    const el = $("homePossibilities");
    if (!el || !ALV.WORLDS) return;
    const W = ALV.WORLDS;
    let worlds = 0, structures = 0, jobs = 0;
    Object.keys(W.CLASSES).forEach((key) => {
      const c = W.CLASSES[key];
      worlds += c.worlds.length;
      structures += c.structures.length;
      jobs += c.parentJobs.length;
    });
    const count = worlds * structures * jobs * W.FEMALE.length * W.SURNAMES.length;
    el.textContent = count >= 1e9
      ? (count / 1e9).toFixed(1).replace(".", ",") + " bi"
      : Math.floor(count / 1e6) + " mi";
    const scenes = $("homeScenes");
    if (scenes && ALV.POSSIBILITIES) {
      const n = ALV.POSSIBILITIES.countScenes();
      scenes.textContent = n >= 1e6
        ? (n / 1e6).toFixed(1).replace(".", ",") + " mi"
        : Math.floor(n / 1e3) + " mil";
    }
  }

  function registerServiceWorker() {
    if (!("serviceWorker" in navigator) || location.protocol === "file:") return;
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }

  function init() {
    const params = new URLSearchParams(window.location.search);
    const sp = parseFloat(params.get("speed"));
    App.speed = isFinite(sp) && sp > 1 ? Math.min(30, sp) : 1;
    window.ALV_APP = App;
    bind();
    if (VIS) VIS.init();
    registerServiceWorker();
    updateHomePossibilities();
    show("home");
    const direct = params.get("screen");
    const allowedScreens = ["home", "library", "about", "story-mode", "class", "custom", "portrait-setup"];
    if (direct && allowedScreens.indexOf(direct) !== -1 && $("screen-" + direct)) show(direct);
    openKitFromHash();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();



