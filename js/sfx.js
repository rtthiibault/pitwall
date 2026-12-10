/* PitWall — sons du jeu, synthétisés en direct (Web Audio) : aucun fichier à télécharger.
   Interface : clic, gains, erreurs, succès. Course : feux de départ, moteur (suit la télémétrie), radio,
   arrêt au stand, voiture de sécurité, accident, dépassement, drapeau à damier.
   Préférences (navigateur) : pitwall:sound = 'off' coupe tout ; pitwall:engine = 'off' coupe seulement le moteur. */
(function () {
  'use strict';
  const pref = (k) => { try { return localStorage.getItem('pitwall:' + k) || ''; } catch (e) { return ''; } };
  const setPref = (k, v) => { try { if (v) localStorage.setItem('pitwall:' + k, v); else localStorage.removeItem('pitwall:' + k); } catch (e) { /* stockage indisponible */ } };
  const AC = window.AudioContext || window.webkitAudioContext;
  let ac = null, master = null, noiseBuf = null;
  const last = {};
  const enabled = () => !!AC && pref('sound') !== 'off';
  const engineOn = () => enabled() && pref('engine') !== 'off';

  function ctx() {
    if (!AC) return null;
    if (!ac) {
      ac = new AC();
      master = ac.createGain(); master.gain.value = 0.55;
      const comp = ac.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4;
      master.connect(comp); comp.connect(ac.destination);
      noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
      const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state === 'suspended') ac.resume().catch(() => {});
    return ac;
  }
  // les navigateurs n'autorisent le son qu'après un geste de l'utilisateur
  const unlock = () => { if (enabled()) ctx(); };
  ['pointerdown', 'keydown', 'touchstart'].forEach((ev) => window.addEventListener(ev, unlock, { passive: true }));

  // garde-fou : un même son n'est pas rejoué plus d'une fois toutes les `gap` ms
  const ready = (name, gap = 90) => { if (!enabled() || !ctx() || ac.state !== 'running') return false; const now = performance.now(); if (last[name] && now - last[name] < gap) return false; last[name] = now; return true; };

  function tone(freq, t0, dur, { type = 'sine', vol = 0.3, to = null, attack = 0.005, dest = master } = {}) {
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t0); if (to) o.frequency.exponentialRampToValueAtTime(to, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + attack); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(dest); o.start(t0); o.stop(t0 + dur + 0.02);
  }
  function noise(t0, dur, { vol = 0.3, type = 'bandpass', freq = 1000, q = 1, to = null, attack = 0.005, dest = master } = {}) {
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; s.loop = true; f.type = type; f.frequency.setValueAtTime(freq, t0); if (to) f.frequency.exponentialRampToValueAtTime(to, t0 + dur); f.Q.value = q;
    g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + attack); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f); f.connect(g); g.connect(dest); s.start(t0, Math.random()); s.stop(t0 + dur + 0.02);
  }

  /* ---------- Interface ---------- */
  function click() { if (!ready('click', 60)) return; const t = ac.currentTime; tone(1900, t, 0.035, { type: 'triangle', vol: 0.05 }); }
  function coin() { if (!ready('coin', 250) || performance.now() - (last.fanfare || 0) < 400) return; const t = ac.currentTime; tone(988, t, 0.12, { type: 'square', vol: 0.06 }); tone(1319, t + 0.08, 0.32, { type: 'square', vol: 0.06 }); tone(2637, t + 0.08, 0.25, { vol: 0.04 }); }
  function error() { if (!ready('error', 250)) return; const t = ac.currentTime; tone(196, t, 0.16, { type: 'sawtooth', vol: 0.08 }); tone(147, t + 0.13, 0.24, { type: 'sawtooth', vol: 0.08 }); }
  function fanfare() {
    if (!ready('fanfare', 900)) return; const t = ac.currentTime;
    [[523, 0], [659, 0.11], [784, 0.22], [1047, 0.36]].forEach(([f, d], i) => { tone(f, t + d, i === 3 ? 0.7 : 0.16, { type: 'square', vol: 0.06 }); tone(f * 2, t + d, i === 3 ? 0.6 : 0.12, { vol: 0.03 }); });
    tone(1568, t + 0.36, 0.7, { type: 'triangle', vol: 0.04 });
  }

  /* ---------- Course ---------- */
  // feu rouge qui s'allume (bip court) et extinction des feux (bip grave + rugissement du peloton)
  function light() { if (!ready('light', 150)) return; const t = ac.currentTime; tone(1046, t, 0.16, { type: 'square', vol: 0.07 }); }
  function go() {
    if (!ready('go', 1000)) return; const t = ac.currentTime;
    tone(523, t, 0.35, { type: 'square', vol: 0.08 });
    if (engineOn()) { noise(t + 0.05, 2.4, { vol: 0.16, type: 'lowpass', freq: 400, to: 2600, attack: 0.25 }); tone(70, t + 0.05, 2.2, { type: 'sawtooth', vol: 0.08, to: 190, attack: 0.2 }); }
  }
  // radio d'équipe : clic du micro, souffle, deux bips
  function radio() {
    if (!ready('radio', 600)) return; const t = ac.currentTime;
    noise(t, 0.09, { vol: 0.12, freq: 2400, q: 0.8 }); tone(1480, t + 0.1, 0.07, { vol: 0.07 }); tone(1480, t + 0.22, 0.07, { vol: 0.07 });
    noise(t + 0.3, 0.35, { vol: 0.05, freq: 1800, q: 0.6, attack: 0.03 });
  }
  // arrêt au stand : crics + rafales du pistolet pneumatique sur les 4 roues
  function pit() {
    if (!ready('pit', 800)) return; const t = ac.currentTime;
    noise(t, 0.08, { vol: 0.25, type: 'lowpass', freq: 300 });
    for (let w = 0; w < 4; w++) { const t0 = t + 0.18 + w * 0.07; for (let k = 0; k < 5; k++) noise(t0 + k * 0.035, 0.03, { vol: 0.16, freq: 3200 + w * 300, q: 2 }); }
    noise(t + 0.62, 0.1, { vol: 0.2, type: 'lowpass', freq: 260 });
    if (engineOn()) tone(120, t + 0.7, 0.6, { type: 'sawtooth', vol: 0.06, to: 260 });
  }
  // voiture de sécurité : alarme à deux tons
  function sc() { if (!ready('sc', 3000)) return; const t = ac.currentTime; for (let k = 0; k < 3; k++) { tone(880, t + k * 0.36, 0.17, { type: 'square', vol: 0.06 }); tone(660, t + k * 0.36 + 0.18, 0.17, { type: 'square', vol: 0.06 }); } }
  // accident : choc sourd et débris
  function crash(mine) {
    if (!ready('crash', 900)) return; const t = ac.currentTime, k = mine ? 1 : 0.5;
    noise(t, 0.5, { vol: 0.35 * k, type: 'lowpass', freq: 900, to: 120 }); tone(90, t, 0.35, { type: 'sine', vol: 0.25 * k, to: 40 });
    for (let i = 0; i < 4; i++) noise(t + 0.12 + i * 0.07, 0.05, { vol: 0.08 * k, freq: 2500 + i * 700, q: 3 });
  }
  // dépassement : souffle qui passe
  function whoosh() { if (!ready('whoosh', 700)) return; const t = ac.currentTime; noise(t, 0.5, { vol: 0.12, freq: 500, to: 2400, q: 1.4, attack: 0.15 }); }
  // arrivée : drapeau à damier, clameur de la foule (+ fanfare sur le podium)
  function finish(pos) {
    if (!ready('finish', 2000)) return; const t = ac.currentTime;
    noise(t, 2.2, { vol: 0.09, freq: 1100, q: 0.5, attack: 0.4 }); noise(t + 0.2, 1.8, { vol: 0.05, freq: 2600, q: 0.7, attack: 0.3 });
    if (pos && pos <= 3) setTimeout(fanfare, 250); else { tone(784, t, 0.18, { type: 'square', vol: 0.06 }); tone(1047, t + 0.18, 0.4, { type: 'square', vol: 0.06 }); }
  }

  /* ---------- Moteur pendant la course (régime piloté par la télémétrie de la carte) ---------- */
  let eng = null;
  function engineStart() {
    if (eng || !engineOn() || !ctx() || ac.state !== 'running') return;
    const t = ac.currentTime, out = ac.createGain(); out.gain.setValueAtTime(0.0001, t); out.gain.exponentialRampToValueAtTime(0.05, t + 1.2); out.connect(master);
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; lp.Q.value = 2; lp.connect(out);
    const o1 = ac.createOscillator(), o2 = ac.createOscillator(), o3 = ac.createOscillator();
    o1.type = 'sawtooth'; o2.type = 'sawtooth'; o3.type = 'square'; o1.frequency.value = 280; o2.frequency.value = 283; o3.frequency.value = 140;
    const g3 = ac.createGain(); g3.gain.value = 0.4;
    o1.connect(lp); o2.connect(lp); o3.connect(g3); g3.connect(lp);
    // peloton en fond : un grondement de bruit filtré
    const n = ac.createBufferSource(), nf = ac.createBiquadFilter(), ng = ac.createGain(); n.buffer = noiseBuf; n.loop = true; nf.type = 'bandpass'; nf.frequency.value = 450; nf.Q.value = 0.7; ng.gain.value = 0.35;
    n.connect(nf); nf.connect(ng); ng.connect(out);
    [o1, o2, o3, n].forEach((s) => s.start(t));
    eng = { out, lp, o1, o2, o3, n, nf };
  }
  // rpm : régime moteur (≈ 9 000 à 12 600 tr/min) ; level : 0 (pause) à 1
  function engineSet(rpm, level = 1) {
    if (!eng) return; const t = ac.currentTime, f = Math.max(140, Math.min(420, (rpm || 10500) / 60 * 1.5));
    eng.o1.frequency.setTargetAtTime(f, t, 0.08); eng.o2.frequency.setTargetAtTime(f * 1.01, t, 0.08); eng.o3.frequency.setTargetAtTime(f / 2, t, 0.08);
    eng.lp.frequency.setTargetAtTime(500 + (f - 140) * 4, t, 0.1); eng.nf.frequency.setTargetAtTime(300 + f, t, 0.2);
    eng.out.gain.setTargetAtTime(Math.max(0.0001, 0.05 * level), t, 0.15);
  }
  function engineStop() {
    if (!eng) return; const e = eng; eng = null; const t = ac.currentTime;
    e.out.gain.cancelScheduledValues(t); e.out.gain.setTargetAtTime(0.0001, t, 0.2);
    [e.o1, e.o2, e.o3, e.n].forEach((s) => { try { s.stop(t + 1); } catch (x) { /* déjà arrêté */ } });
  }

  function setEnabled(on) { setPref('sound', on ? '' : 'off'); if (!on) engineStop(); else { ctx(); click(); } }
  function setEngine(on) { setPref('engine', on ? '' : 'off'); if (!on) engineStop(); }

  // petit clic sur les boutons de l'interface
  document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('button, a.btn, [data-action], .seg button'); if (b && !b.disabled) click(); }, true);

  (window.F1 = window.F1 || {}).sfx = { enabled, engineOn, setEnabled, setEngine, click, coin, error, fanfare, light, go, radio, pit, sc, crash, whoosh, finish, engineStart, engineSet, engineStop };
})();
