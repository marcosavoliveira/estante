// Música de fundo da Estante: composta na hora pelo navegador (Web Audio), sem arquivo de áudio.
// Botões com o atributo data-musica ligam e desligam; a tecla M também.
// A escolha fica guardada no navegador e vale para a V1 e a V2.
(function () {
  'use strict';
  const KEY = 'estante-musica';
  const AC = window.AudioContext || window.webkitAudioContext;
  let want = true;
  try { want = localStorage.getItem(KEY) !== 'off'; } catch (e) { }
  let ctx = null, master = null, wet = null, busDry = null, busWet = null, playing = false, timer = null, nextBar = 0, bar = 0;

  // Dó maior: Cmaj7, Am7, Fmaj7, G6. A melodia usa a escala pentatônica, que soa bem em todos.
  const CHORDS = [[48, 52, 55, 59], [45, 48, 52, 55], [41, 45, 48, 52], [43, 47, 50, 52]];
  const PENTA = [0, 2, 4, 7, 9];
  const BAR = 4.8, STEP = BAR / 8;
  const freq = m => 440 * Math.pow(2, (m - 69) / 12);
  let seed = 7;
  const rnd = () => { seed = (seed * 1103515245 + 12345) >>> 0; return seed / 4294967296; };

  function build() {
    ctx = new AC();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18; comp.ratio.value = 3;
    master = ctx.createGain(); master.gain.value = 0;
    master.connect(comp); comp.connect(ctx.destination);
    // eco suave de sala grande
    const len = Math.floor(ctx.sampleRate * 3), ir = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3); }
    const conv = ctx.createConvolver(); conv.buffer = ir;
    wet = ctx.createGain(); wet.gain.value = 0.45;
    wet.connect(conv); conv.connect(master);
  }

  function send(node, dry) {
    const g = ctx.createGain(); g.gain.value = dry; node.connect(g); g.connect(busDry); node.connect(busWet);
  }

  function pad(notes, t) {
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900;
    const env = ctx.createGain(); env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(0.05, t + 1.6);
    env.gain.setValueAtTime(0.05, t + BAR - 0.6);
    env.gain.linearRampToValueAtTime(0, t + BAR + 1.8);
    lp.connect(env); send(env, 0.7);
    for (const n of notes) for (const [type, cents] of [['sine', -5], ['triangle', 5]]) {
      const o = ctx.createOscillator(); o.type = type; o.frequency.value = freq(n); o.detune.value = cents;
      o.connect(lp); o.start(t); o.stop(t + BAR + 2);
    }
  }

  function pluck(m, t, vol, dur) {
    const env = ctx.createGain(); env.gain.setValueAtTime(0, t);
    env.gain.linearRampToValueAtTime(vol, t + 0.01);
    env.gain.exponentialRampToValueAtTime(0.0005, t + dur);
    send(env, 0.8);
    for (const [k, v] of [[1, 1], [2, 0.25], [3, 0.08]]) {
      const o = ctx.createOscillator(), g = ctx.createGain(); o.type = 'sine'; o.frequency.value = freq(m) * k; g.gain.value = v;
      o.connect(g); g.connect(env); o.start(t); o.stop(t + dur + 0.05);
    }
  }

  function scheduleBar(t) {
    const ch = CHORDS[bar % CHORDS.length];
    pad(ch.map(n => n + 12), t);
    pluck(ch[0] - 12, t, 0.09, 3.5);
    // frase de melodia: barras pares mais cheias, ímpares respondem com menos notas
    const dense = bar % 2 === 0 ? 0.5 : 0.3;
    let last = 72 + PENTA[Math.floor(rnd() * PENTA.length)];
    for (let s = 0; s < 8; s++) {
      if (s === 0 || rnd() < dense) {
        let m;
        if (s % 4 === 0) { const tone = ch[Math.floor(rnd() * ch.length)] % 12; m = 72 + tone; }
        else {
          const opts = [];
          for (let o = 60; o <= 84; o += 12) for (const p of PENTA) { const x = o + p; if (Math.abs(x - last) <= 5 && x >= 67 && x <= 84) opts.push(x); }
          m = opts.length ? opts[Math.floor(rnd() * opts.length)] : last;
        }
        last = m;
        pluck(m, t + s * STEP + (s % 2 ? 0.03 : 0), 0.06 + rnd() * 0.03, 1.8);
      }
    }
    bar++;
  }

  function tick() {
    if (!playing) return;
    while (nextBar < ctx.currentTime + 1.5) { scheduleBar(nextBar); nextBar += BAR; }
  }

  function start() {
    if (!AC) return false;
    if (!ctx) build();
    if (ctx.state !== 'running') { try { ctx.resume(); } catch (e) { } }
    if (playing) return true;
    playing = true;
    // cada vez que liga, as notas passam por um caminho novo; ao desligar, o caminho antigo é cortado
    busDry = ctx.createGain(); busDry.connect(master);
    busWet = ctx.createGain(); busWet.connect(wet);
    const now = ctx.currentTime;
    master.gain.cancelScheduledValues(now); master.gain.setValueAtTime(master.gain.value, now);
    master.gain.linearRampToValueAtTime(0.5, now + 1.5);
    nextBar = now + 0.1;
    tick(); clearInterval(timer); timer = setInterval(tick, 250);
    return true;
  }

  function stop() {
    if (!ctx || !playing) return;
    playing = false; clearInterval(timer);
    const now = ctx.currentTime;
    master.gain.cancelScheduledValues(now); master.gain.setValueAtTime(master.gain.value, now);
    master.gain.linearRampToValueAtTime(0, now + 0.4);
    const d = busDry, w = busWet;
    setTimeout(() => { try { d.disconnect(); w.disconnect(); } catch (e) { } if (!playing && ctx) { try { ctx.suspend(); } catch (e) { } } }, 500);
  }

  function paint() {
    document.querySelectorAll('[data-musica]').forEach(b => {
      b.innerHTML = '♪ <span class="mw">Música </span>' + (want ? 'ligada' : 'desligada');
      b.setAttribute('aria-label', want ? 'Música de fundo ligada' : 'Música de fundo desligada');
      b.setAttribute('aria-pressed', want ? 'true' : 'false');
      b.title = 'Ligar ou desligar a música de fundo (tecla M)';
      b.style.opacity = want ? '1' : '0.7';
    });
  }

  function set(on) {
    want = on;
    try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch (e) { }
    if (on) start(); else stop();
    paint();
  }

  // navegadores só tocam som depois de um toque, clique ou tecla
  let armed = false;
  function firstGesture() {
    if (armed) return; armed = true;
    for (const ev of ['pointerup', 'touchend', 'keydown']) removeEventListener(ev, firstGesture, true);
    if (want && !document.hidden) start();
  }
  for (const ev of ['pointerup', 'touchend', 'keydown']) addEventListener(ev, firstGesture, true);

  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-musica]');
    if (!b) return;
    e.preventDefault(); armed = true; set(!want); b.blur();
  });
  addEventListener('keydown', e => {
    if (e.code !== 'KeyM' || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName || '')) return;
    armed = true; set(!want);
  });
  // pausa quando a aba fica escondida, para não gastar bateria
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) stop(); else if (want && armed) start();
  });

  window.EstanteMusica = { set, isOn: () => want, playing: () => playing, _scheduleBar: t => scheduleBar(t), _ctx: () => ctx };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', paint); else paint();
})();
