/* Ambiente sonoro do jogo: sintetizado no navegador, sem ficheiros de áudio.
   Só arranca depois de um gesto do utilizador, como exigem os navegadores. */
(function () {
  const ALV = (window.ALV = window.ALV || {});
  const KEY = "alv.sound";

  let ctx = null;
  let master = null;
  let pad = null;
  let air = null;
  let chimeTimer = null;
  let running = false;
  let stageKey = "";
  let wanted = localStorage.getItem(KEY) === "1";

  const STAGE_TONES = {
    primeira: [146.83, 220.0],
    infancia: [164.81, 246.94],
    adolescencia: [130.81, 196.0],
    juventude: [123.47, 185.0],
    adulto: [110.0, 164.81],
    meio: [98.0, 146.83],
    maturidade: [87.31, 130.81],
    velhice: [73.42, 110.0],
  };

  function ensure() {
    if (ctx) return ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0;
    master.connect(ctx.destination);
    return ctx;
  }

  function makePad(freqs) {
    const out = ctx.createGain();
    out.gain.value = 0.5;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 620;
    filter.Q.value = 0.6;
    out.connect(filter);
    filter.connect(master);

    const oscs = freqs.map((freq, index) => {
      const osc = ctx.createOscillator();
      osc.type = index === 0 ? "sine" : "triangle";
      osc.frequency.value = freq;
      osc.detune.value = index === 0 ? -4 : 6;
      const gain = ctx.createGain();
      gain.gain.value = index === 0 ? 0.5 : 0.16;
      osc.connect(gain);
      gain.connect(out);
      osc.start();
      return osc;
    });

    // respiração lenta no filtro
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.05;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 180;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);
    lfo.start();

    return { out, oscs, filter, lfo };
  }

  function makeAir() {
    const seconds = 4;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i += 1) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.02 * white) / 1.02;
      data[i] = last * 3.2;
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 900;
    const gain = ctx.createGain();
    gain.gain.value = 0.18;
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start();
    return { src, gain, filter };
  }

  function chime() {
    if (!running || !ctx) return;
    const scale = [392.0, 440.0, 523.25, 587.33, 659.25];
    const freq = scale[Math.floor(Math.random() * scale.length)];
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = "sine";
    osc.frequency.value = freq;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.05, now + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 2.6);
    osc.connect(gain);
    gain.connect(master);
    osc.start(now);
    osc.stop(now + 2.7);
  }

  function scheduleChime() {
    clearTimeout(chimeTimer);
    if (!running) return;
    chimeTimer = setTimeout(() => {
      chime();
      scheduleChime();
    }, 9000 + Math.random() * 12000);
  }

  function start() {
    if (!ensure()) return;
    if (ctx.state === "suspended") ctx.resume();
    if (running) return;
    const tones = STAGE_TONES[stageKey] || STAGE_TONES.adulto;
    pad = makePad(tones);
    air = makeAir();
    running = true;
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
    master.gain.linearRampToValueAtTime(0.16, ctx.currentTime + 2.5);
    scheduleChime();
    updateButton();
  }

  function stop() {
    if (!ctx) return;
    running = false;
    clearTimeout(chimeTimer);
    master.gain.cancelScheduledValues(ctx.currentTime);
    master.gain.setValueAtTime(master.gain.value, ctx.currentTime);
    master.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.8);
    const dying = [pad, air];
    pad = null;
    air = null;
    setTimeout(() => {
      dying.forEach((layer) => {
        if (!layer) return;
        try {
          (layer.oscs || [layer.src]).forEach((node) => node.stop && node.stop());
          if (layer.lfo) layer.lfo.stop();
        } catch (e) {}
      });
    }, 900);
    updateButton();
  }

  function updateButton() {
    const btn = document.getElementById("lifeSoundBtn");
    if (!btn) return;
    btn.setAttribute("aria-pressed", running ? "true" : "false");
    btn.classList.toggle("is-on", running);
    btn.setAttribute("aria-label", running ? "Silenciar ambiente" : "Ligar ambiente sonoro");
    const label = btn.querySelector("span");
    if (label) label.textContent = running ? "Som" : "Som";
  }

  function setStage(key) {
    if (key === stageKey) return;
    stageKey = key;
    if (!running || !pad) return;
    const tones = STAGE_TONES[key] || STAGE_TONES.adulto;
    const now = ctx.currentTime;
    pad.oscs.forEach((osc, index) => {
      osc.frequency.cancelScheduledValues(now);
      osc.frequency.setValueAtTime(osc.frequency.value, now);
      osc.frequency.linearRampToValueAtTime(tones[index] || tones[0], now + 4);
    });
  }

  function toggle() {
    wanted = !running;
    localStorage.setItem(KEY, wanted ? "1" : "0");
    if (wanted) start();
    else stop();
    return running;
  }

  // retoma a preferência guardada no primeiro gesto, sem violar o autoplay
  function arm() {
    if (!wanted) return;
    const kick = () => {
      if (wanted && !running) start();
      window.removeEventListener("pointerdown", kick);
      window.removeEventListener("keydown", kick);
    };
    window.addEventListener("pointerdown", kick, { once: true });
    window.addEventListener("keydown", kick, { once: true });
  }

  ALV.AUDIO = { toggle, start, stop, setStage, arm, updateButton, isOn: () => running };
  document.addEventListener("DOMContentLoaded", () => {
    updateButton();
    arm();
  });
})();
