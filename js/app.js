import { CHORDS, PATTERNS, SONGS, CHORD_HUES, patternTo16, parseProgression } from './data.js';
import { AudioEngine, MicDetector } from './audio.js';
import { Highway } from './highway.js';
import { chordSVG, tabString } from './diagram.js';

const $ = id => document.getElementById(id);
const LS = 'tabhero.v1.';
const load = (k, d) => { try { const v = localStorage.getItem(LS + k); return v === null ? d : JSON.parse(v); } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(LS + k, JSON.stringify(v)); } catch { /* sin almacenamiento */ } };
const mod = (a, n) => ((a % n) + n) % n;

// ---------- Estado ----------
const settings = Object.assign({
  look: 7, guide: true, lefty: false, haptic: false, countIn: true, volume: 0.9,
  rampEvery: 4, rampStep: 5, tapOffset: 0, micOffset: 40, micSens: 1,
  metronome: true, guitar: true, ramp: false,
}, load('settings', {}));
const saveSettings = () => save('settings', settings);

let customSongs = load('custom', []);
const allSongs = () => [...SONGS, ...customSongs];

const engine = new AudioEngine();
engine.guitarOn = settings.guitar;
engine.clickOn = settings.metronome;
engine.setVolume(settings.volume);
const mic = new MicDetector(engine);
mic.setSensitivity(settings.micSens);
const highway = new Highway($('highway'));

const S = {
  song: null, patternId: null, grid: null, segments: [], loopBeats: 16,
  bpm: 60, playing: false,
  tempoMap: [{ t0: 0, b0: 0, bpm: 60 }],
  nextStep: 0, liveFrom: 0, startBeat: 0, pausedBeat: 0,
  timer: null, hits: new Map(),
  scoring: false, scoreFrom: 0, missChecked: -1,
  score: 0, combo: 0, best: 0, counts: { perfect: 0, good: 0, ok: 0, miss: 0 },
  lastSegKey: null, lastBeatInt: null, loopsDone: 0,
};

// ---------- Canción y patrón ----------
function setSong(song, { patternId, bpm } = {}) {
  stop(true);
  S.song = song;
  let start = 0;
  S.segments = song.progression.map(([name, beats], i) => {
    const seg = { name, beats, start, chord: { ...CHORDS[name], name }, hue: CHORD_HUES[i % CHORD_HUES.length], idx: i };
    start += beats;
    return seg;
  });
  S.loopBeats = start;
  const pats = song.patterns.filter(p => PATTERNS[p]);
  setPattern(patternId && pats.includes(patternId) ? patternId : (song.defaultPattern || pats[0]), false);
  setBpm(bpm || song.practiceBpm || Math.round(song.bpm * 0.7), false);
  S.pausedBeat = 0;
  save('last', { id: song.id, pattern: S.patternId, bpm: S.bpm });

  $('songTitle').textContent = song.title;
  $('songSub').textContent = [song.artist, song.version].filter(Boolean).join(' · ');
  $('bpmOrig').textContent = `original ${song.bpm}`;
  $('tip').textContent = song.tip || '';
  $('progMeta').textContent = `${S.loopBeats / 4} compases · 4/4`;
  const tempo = $('tempo');
  tempo.max = Math.max(160, song.bpm + 20);
  buildPatternSeg();
  buildProgression();
  resetScore();
  S.lastSegKey = null;
  updateUrl();
  engine.ctx && engine.warmChords(S.segments.map(s => s.chord));
}

function setPattern(id, announce = true) {
  S.patternId = id;
  S.grid = patternTo16(PATTERNS[id]);
  const p = PATTERNS[id];
  $('patternTag').textContent = `Rasgueo · ${p.name}`;
  $('patternDesc').textContent = p.desc;
  buildPatternCells();
  document.querySelectorAll('#patternSeg button').forEach(b => b.classList.toggle('on', b.dataset.id === id));
  if (announce) {
    resetScore();
    toast(`Rasgueo: ${p.name}`);
    if (S.song) save('last', { id: S.song.id, pattern: id, bpm: S.bpm });
    updateUrl();
  }
}

function buildPatternSeg() {
  const seg = $('patternSeg');
  seg.innerHTML = '';
  S.song.patterns.filter(p => PATTERNS[p]).forEach((id, i) => {
    const b = document.createElement('button');
    b.textContent = PATTERNS[id].name;
    b.dataset.id = id;
    b.title = `${PATTERNS[id].desc} (${i + 1})`;
    b.setAttribute('role', 'tab');
    b.classList.toggle('on', id === S.patternId);
    b.onclick = () => setPattern(id);
    seg.appendChild(b);
  });
}

const COUNT16 = ['1', 'e', 'y', 'a', '2', 'e', 'y', 'a', '3', 'e', 'y', 'a', '4', 'e', 'y', 'a'];
function buildPatternCells() {
  const p = PATTERNS[S.patternId];
  const wrap = $('patternCells');
  wrap.style.gridTemplateColumns = `repeat(${p.sub}, 1fr)`;
  wrap.innerHTML = '';
  const step = 16 / p.sub;
  for (let i = 0; i < p.sub; i++) {
    const ch = p.grid[i];
    const pos = i * step;
    const cell = document.createElement('div');
    cell.className = 'cell' + (pos % 4 === 0 ? ' beat' : '');
    let arr = '<span class="arr gh">·</span>';
    if (ch === 'D' || ch === 'd') arr = `<span class="arr dn${ch === 'd' ? ' soft' : ''}">↓</span>`;
    if (ch === 'U' || ch === 'u') arr = `<span class="arr up${ch === 'u' ? ' soft' : ''}">↑</span>`;
    const cnt = p.sub === 8 ? (pos % 4 === 0 ? COUNT16[pos] : 'y') : COUNT16[pos];
    cell.innerHTML = `${arr}<span class="cnt">${cnt}</span>`;
    wrap.appendChild(cell);
  }
}

function buildProgression() {
  const wrap = $('progression');
  wrap.innerHTML = '';
  S.segments.forEach(sg => {
    const c = document.createElement('button');
    c.className = 'chip';
    c.style.setProperty('--h', sg.hue);
    c.innerHTML = `<span class="nm">${sg.name}</span><small>${sg.beats} tiempos</small>`;
    c.title = `${sg.chord.label} · ${tabString(sg.chord)} · toca para oírlo`;
    c.onclick = () => engine.preview(sg.chord);
    wrap.appendChild(c);
  });
}

// ---------- Línea temporal ----------
function segAt(beat) {
  const pos = mod(beat, S.loopBeats);
  const loop = Math.floor(beat / S.loopBeats);
  for (const sg of S.segments) {
    if (pos >= sg.start && pos < sg.start + sg.beats) {
      return { seg: sg, abs: loop * S.loopBeats + sg.start, loop };
    }
  }
  return { seg: S.segments[0], abs: loop * S.loopBeats, loop };
}

function segmentsIn(b0, b1, curAbs) {
  const out = [];
  const l0 = Math.floor(b0 / S.loopBeats), l1 = Math.floor(b1 / S.loopBeats);
  for (let l = l0; l <= l1; l++) {
    for (const sg of S.segments) {
      const start = l * S.loopBeats + sg.start;
      if (start + sg.beats < b0 || start > b1) continue;
      if (start < S.startBeat) continue;
      out.push({ ...sg, start, isCurrent: start === curAbs });
    }
  }
  return out;
}

function motionAt(step) {
  const sub = PATTERNS[S.patternId].sub;
  if (sub === 16) return step % 2 === 0 ? 'down' : 'up';
  if (sub === 8) return mod(step, 4) === 0 ? 'down' : 'up';
  return 'down';
}

function eventAt(step) {
  if (step < S.liveFrom) return null;
  const ch = S.grid[mod(step, 16)];
  if (!ch) return null;
  const { seg } = segAt(step / 4);
  if (ch === '-') return { ch, motion: motionAt(step), chord: seg.chord };
  const dir = ch === 'D' || ch === 'd' ? 'down' : 'up';
  const played = [];
  seg.chord.frets.forEach((f, s) => { if (f >= 0) played.push(s); });
  const strings = dir === 'down' ? played : played.filter(s => s >= 2).slice(-4);
  return { ch, dir, strings, chord: seg.chord };
}

// ---------- Reloj ----------
const spb = () => 60 / S.bpm;
function beatAt(t) {
  let m = S.tempoMap[0];
  for (const e of S.tempoMap) if (e.t0 <= t) m = e;
  return m.b0 + (t - m.t0) * m.bpm / 60;
}
function timeAt(b) {
  let m = S.tempoMap[0];
  for (const e of S.tempoMap) if (e.b0 <= b) m = e;
  return m.t0 + (b - m.b0) * 60 / m.bpm;
}
const visualTime = () => engine.now - engine.outLatency;

function setBpm(bpm, announce = true) {
  bpm = Math.max(30, Math.min(220, Math.round(bpm)));
  if (S.playing) {
    const b = S.nextStep / 4;
    const t = timeAt(b);
    S.tempoMap.push({ t0: t, b0: b, bpm });
    if (S.tempoMap.length > 6) S.tempoMap.splice(0, S.tempoMap.length - 6);
  }
  S.bpm = bpm;
  const tempo = $('tempo');
  tempo.value = bpm;
  $('bpmOut').textContent = bpm;
  fillRange(tempo);
  if (announce && S.song) save('last', { id: S.song.id, pattern: S.patternId, bpm });
  updateUrl();
}

function fillRange(el) {
  const p = (el.value - el.min) / (el.max - el.min) * 100;
  el.style.setProperty('--fill', p + '%');
}

function play() {
  if (S.playing) return;
  const ctx = engine.ensure();
  engine.warmChords(S.segments.map(s => s.chord));
  // Reanudar desde el inicio del compás en el que se pausó.
  S.startBeat = Math.max(0, Math.floor(S.pausedBeat / 4) * 4);
  const lead = settings.countIn ? 4 : 0;
  const t0 = ctx.currentTime + 0.15 + lead * spb();
  S.tempoMap = [{ t0, b0: S.startBeat, bpm: S.bpm }];
  S.liveFrom = S.startBeat * 4;
  S.nextStep = S.liveFrom - lead * 4;
  S.playing = true;
  S.loopsDone = 0;
  S.hits = new Map();
  S.scoring = false;
  S.missChecked = S.liveFrom - 1;
  highway.lastStep = null;
  document.body.classList.add('playing');
  $('startOverlay').classList.add('hidden');
  $('playBtn').setAttribute('aria-label', 'Pausa');
  scheduler();
  S.timer = setInterval(scheduler, 25);
  requestWakeLock();
}

function stop(reset = false) {
  if (S.playing) {
    S.pausedBeat = reset ? 0 : Math.max(S.startBeat, beatAt(visualTime()));
  } else if (reset) S.pausedBeat = 0;
  S.playing = false;
  clearInterval(S.timer);
  engine.stopAll();
  document.body.classList.remove('playing');
  $('startOverlay').classList.remove('hidden');
  $('bigPlay').querySelector('span').textContent = S.pausedBeat > 0 ? 'Continuar' : 'Tocar';
  $('playBtn').setAttribute('aria-label', 'Tocar');
  releaseWakeLock();
  if (S.scoring) saveBest();
}

function scheduler() {
  const horizon = engine.now + 0.12;
  while (timeAt(S.nextStep / 4) < horizon) {
    scheduleStep(S.nextStep);
    S.nextStep++;
  }
}

function scheduleStep(step) {
  const t = timeAt(step / 4);
  const counting = step < S.liveFrom;
  if (step % 4 === 0 && (settings.metronome || counting)) {
    engine.click(t, mod(step, 16) === 0 ? 1 : 0.6);
  }
  if (counting) return;
  // Fin de vuelta → auto-tempo
  const loopSteps = S.loopBeats * 4;
  if (step > S.liveFrom && mod(step, loopSteps) === 0) {
    S.loopsDone++;
    if (settings.ramp && S.loopsDone % settings.rampEvery === 0 && S.bpm < S.song.bpm) {
      const nb = Math.min(S.song.bpm, S.bpm + settings.rampStep);
      setBpm(nb);
      later(t, () => toast(nb >= S.song.bpm ? `🔥 ¡Tempo original: ${nb} BPM!` : `⬆ Sube a ${nb} BPM`));
    }
  }
  const ev = eventAt(step);
  if (ev && ev.ch !== '-') engine.strum(t, ev.chord, ev.dir, ev.ch === 'D' || ev.ch === 'U');
}

function later(audioTime, fn) {
  const ms = Math.max(0, (audioTime - engine.now + engine.outLatency) * 1000);
  setTimeout(fn, ms);
}

// ---------- Puntuación ----------
const JUDGE = {
  perfect: { text: '¡Perfecto!', color: '#ffd23f', pts: 100 },
  good: { text: 'Bien', color: '#35d07f', pts: 70 },
  ok: { text: 'Casi', color: '#ff9f43', pts: 35 },
  miss: { text: 'Fallo', color: '#ff4d6d', pts: 0 },
};

function resetScore() {
  S.score = 0; S.combo = 0;
  S.counts = { perfect: 0, good: 0, ok: 0, miss: 0 };
  S.scoring = false;
  S.hits = new Map();
  $('hud').hidden = true;
  updateHud();
}

function input(audioTime, dir, source) {
  if (!S.playing) return;
  const off = (source === 'mic' ? settings.micOffset : settings.tapOffset) / 1000;
  const t = audioTime - engine.outLatency - off;
  if (calib.active) { calib.onInput(audioTime - engine.outLatency, source); return; }
  const stepF = beatAt(t) * 4;
  let best = null;
  for (let k = Math.round(stepF) - 3; k <= Math.round(stepF) + 3; k++) {
    if (S.hits.has(k)) continue;
    const ev = eventAt(k);
    if (!ev || ev.ch === '-') continue;
    const dt = t - timeAt(k / 4);
    if (!best || Math.abs(dt) < Math.abs(best.dt)) best = { k, dt, ev };
  }
  if (!S.scoring) {
    S.scoring = true;
    S.scoreFrom = Math.max(S.liveFrom, Math.floor(stepF) - 1);
    S.missChecked = S.scoreFrom - 1;
    $('hud').hidden = false;
  }
  if (!best || Math.abs(best.dt) > 0.16) return;
  const a = Math.abs(best.dt);
  let kind = a <= 0.045 ? 'perfect' : a <= 0.09 ? 'good' : 'ok';
  let sub = kind === 'perfect' ? '' : (best.dt < 0 ? 'pronto' : 'tarde');
  if (dir && dir !== best.ev.dir) {
    kind = 'ok';
    sub = best.ev.dir === 'down' ? 'era hacia abajo ↓' : 'era hacia arriba ↑';
  }
  registerJudge(best.k, kind, sub, best.dt);
}

function registerJudge(step, kind, sub, dt) {
  const j = JUDGE[kind];
  S.hits.set(step, { kind, color: j.color });
  S.counts[kind]++;
  if (kind === 'miss') {
    S.combo = 0;
  } else {
    S.combo = kind === 'ok' ? S.combo : S.combo + 1;
    S.score += j.pts * mult();
  }
  if (kind !== 'miss' || S.counts.miss % 2 === 1) highway.popup(j.text, j.color, sub);
  if (dt !== undefined) {
    const p = Math.max(-1, Math.min(1, dt / 0.16));
    $('timingMark').style.left = `${50 + p * 50}%`;
  }
  updateHud();
}

const mult = () => Math.min(4, 1 + Math.floor(S.combo / 8));

function checkMisses(vt) {
  if (!S.scoring) return;
  const t = vt - settings.tapOffset / 1000;
  const limit = Math.floor(beatAt(t - 0.17) * 4);
  for (let k = S.missChecked + 1; k <= limit; k++) {
    S.missChecked = k;
    if (k < S.scoreFrom || S.hits.has(k)) continue;
    const ev = eventAt(k);
    if (ev && ev.ch !== '-') registerJudge(k, 'miss', '');
  }
}

function updateHud() {
  $('score').textContent = S.score.toLocaleString('es-ES');
  $('combo').innerHTML = `<b>${S.combo}</b> racha`;
  $('mult').textContent = `×${mult()}`;
  const c = S.counts, tot = c.perfect + c.good + c.ok + c.miss;
  $('acc').textContent = tot ? `${Math.round((c.perfect + c.good * 0.8 + c.ok * 0.4) / tot * 100)}% precisión · ${c.perfect} perfectos` : 'rasga para puntuar';
}

function saveBest() {
  const key = `${S.song.id}|${S.patternId}`;
  const bests = load('best', {});
  if (!bests[key] || S.score > bests[key].score) {
    bests[key] = { score: S.score, bpm: S.bpm };
    save('best', bests);
    if (S.score > 0) toast(`🏆 Nuevo récord: ${S.score.toLocaleString('es-ES')}`);
  }
}

// ---------- Bucle de dibujo y panel ----------
let lastFrame = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  const vt = visualTime();
  const beat = S.playing ? beatAt(vt) : S.pausedBeat;
  if (S.playing) checkMisses(vt);
  const live = Math.max(beat, S.playing ? S.startBeat : beat);
  const cur = segAt(live);
  const state = {
    beat, countBeat: S.playing ? beat - S.startBeat : 0,
    lookBeats: settings.look, lefty: settings.lefty, playing: S.playing,
    hits: S.hits, combo: S.combo,
    current: cur.seg,
    firstName: segAt(S.startBeat).seg.name,
    segmentsIn: (b0, b1) => segmentsIn(b0, b1, cur.abs),
    eventAt,
  };
  highway.render(state, dt);
  updatePanel(live, cur);
  requestAnimationFrame(frame);
}

function updatePanel(beat, cur) {
  const sg = cur.seg;
  const idx = sg.idx;
  const nextSeg = S.segments[(idx + 1) % S.segments.length];
  const thenSeg = S.segments[(idx + 2) % S.segments.length];
  const inSeg = beat - cur.abs;
  const left = sg.beats - inSeg;
  const guide = settings.guide && S.playing && left <= Math.min(2, sg.beats / 2) && nextSeg !== sg;
  const key = `${cur.abs}|${guide}|${S.song.id}`;
  const root = document.documentElement;

  if (key !== S.lastSegKey) {
    const changed = !S.lastSegKey || S.lastSegKey.split('|')[0] !== String(cur.abs);
    S.lastSegKey = key;
    root.style.setProperty('--accent-h', sg.hue);
    $('nowCard').style.setProperty('--now-h', sg.hue);
    $('nextCard').style.setProperty('--next-h', nextSeg.hue);
    $('nowName').textContent = sg.name;
    $('nowLabel').textContent = sg.chord.label;
    $('nowTab').textContent = tabString(sg.chord);
    $('nowDiagram').innerHTML = chordSVG(sg.chord, { ghost: guide ? nextSeg.chord : null });
    $('nextName').textContent = nextSeg.name;
    $('nextLabel').textContent = nextSeg.chord.label;
    $('nextDiagram').innerHTML = chordSVG(nextSeg.chord, { labels: true });
    $('thenName').textContent = thenSeg.name;
    if (changed) {
      for (const id of ['nowCard', 'nextCard']) {
        const el = $(id);
        el.classList.remove('swap'); void el.offsetWidth; el.classList.add('swap');
      }
      if (S.playing && settings.haptic && navigator.vibrate) navigator.vibrate(40);
      const bt = $('nowBeats');
      bt.innerHTML = '<i></i>'.repeat(sg.beats);
    }
    document.querySelectorAll('#progression .chip').forEach((c, i) => c.classList.toggle('cur', i === idx));
  }

  // Pulsos de tiempo
  const bi = Math.floor(inSeg);
  const beatInt = Math.floor(beat);
  if (beatInt !== S.lastBeatInt || !S.playing) {
    S.lastBeatInt = beatInt;
    [...$('nowBeats').children].forEach((el, i) => {
      el.classList.toggle('done', i < bi);
      el.classList.toggle('cur', i === bi && S.playing);
    });
    const dots = $('beatDots').children;
    const counting = S.playing && beat < S.startBeat;
    const b4 = mod(beatInt, 4);
    for (let i = 0; i < 4; i++) {
      dots[i].classList.toggle('on', S.playing && i === b4);
      dots[i].classList.toggle('first', i === 0);
    }
    $('loopCount').textContent = counting ? 'Cuenta atrás' : `Vuelta ${cur.loop + 1} · compás ${Math.floor(mod(beat, S.loopBeats) / 4) + 1}/${S.loopBeats / 4}`;
  }
  const frac = beat - Math.floor(beat);
  root.style.setProperty('--pulse', S.playing && beat >= S.startBeat ? (1 - frac) ** 3 : 0);

  // Cuenta atrás del siguiente acorde
  const p = Math.min(1, inSeg / sg.beats);
  $('ringFg').style.strokeDashoffset = String(106.8 * (1 - p));
  $('ringNum').textContent = left <= 1 && S.playing ? '¡Ya!' : String(Math.ceil(left));
  $('ringNum').style.fontSize = left <= 1 && S.playing ? '10px' : '';
  $('nextCard').classList.toggle('imminent', S.playing && left <= 1);

  // Progresión
  document.querySelectorAll('#progression .chip').forEach((c, i) => c.style.setProperty('--p', i === idx ? p : 0));

  // Celda del patrón
  const pat = PATTERNS[S.patternId];
  const cellIdx = Math.floor(mod(beat, 4) * pat.sub / 4);
  const cells = $('patternCells').children;
  for (let i = 0; i < cells.length; i++) cells[i].classList.toggle('cur', S.playing && beat >= S.startBeat && i === cellIdx);
}

// ---------- Entrada: pantalla, teclado, micrófono ----------
function audioTimeOf(e) {
  const age = (performance.now() - (e && e.timeStamp ? e.timeStamp : performance.now())) / 1000;
  return engine.now - Math.max(0, Math.min(0.1, age));
}

(() => {
  const wrap = $('highwayWrap');
  let ptr = null;
  wrap.addEventListener('pointerdown', e => {
    if (!S.playing || e.target.closest('button')) return;
    wrap.setPointerCapture(e.pointerId);
    ptr = { id: e.pointerId, y: e.clientY, ext: e.clientY, t: audioTimeOf(e), dir: null, fired: false };
  });
  wrap.addEventListener('pointermove', e => {
    if (!ptr || e.pointerId !== ptr.id) return;
    const y = e.clientY;
    const TH = 16;
    // Seguimos el extremo del movimiento para detectar cambios de sentido (rasgueo continuo).
    if (ptr.dir === 'down') ptr.ext = Math.max(ptr.ext, y);
    else if (ptr.dir === 'up') ptr.ext = Math.min(ptr.ext, y);
    const d = y - ptr.ext;
    if (ptr.dir !== 'down' && d > TH) { ptr.dir = 'down'; ptr.ext = y; ptr.fired = true; input(audioTimeOf(e), 'down', 'tap'); }
    else if (ptr.dir !== 'up' && d < -TH) { ptr.dir = 'up'; ptr.ext = y; ptr.fired = true; input(audioTimeOf(e), 'up', 'tap'); }
  });
  const end = e => {
    if (!ptr || e.pointerId !== ptr.id) return;
    if (!ptr.fired) input(ptr.t, null, 'tap');
    ptr = null;
  };
  wrap.addEventListener('pointerup', end);
  wrap.addEventListener('pointercancel', () => { ptr = null; });
})();

document.addEventListener('keydown', e => {
  if (e.target.closest('input, select, textarea') || document.querySelector('dialog[open]:not(#calibDlg)')) return;
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const k = e.key;
  if (k === ' ' || k === 'Enter') { e.preventDefault(); if (calib.active) { input(audioTimeOf(e), null, 'tap'); return; } togglePlay(); return; }
  if (e.repeat) return;
  if (k === 'ArrowDown' || k === 'j' || k === 'J') { e.preventDefault(); input(audioTimeOf(e), 'down', 'tap'); return; }
  if (k === 'ArrowUp' || k === 'k' || k === 'K') { e.preventDefault(); input(audioTimeOf(e), 'up', 'tap'); return; }
  if (k === '-' || k === 'ArrowLeft') { setBpm(S.bpm - (e.shiftKey ? 1 : 5)); return; }
  if (k === '+' || k === '=' || k === 'ArrowRight') { setBpm(S.bpm + (e.shiftKey ? 1 : 5)); return; }
  if (k === 'm' || k === 'M') { $('tglClick').click(); return; }
  if (k === 'g' || k === 'G') { $('tglGuitar').click(); return; }
  if (k === 'r' || k === 'R') { restart(); return; }
  if (/^[1-9]$/.test(k)) {
    const pats = S.song.patterns.filter(p => PATTERNS[p]);
    const id = pats[parseInt(k, 10) - 1];
    if (id) setPattern(id);
  }
});

mic.onOnset = t => input(t, null, 'mic');
mic.onMeter = v => { $('micMeter').firstElementChild.style.height = `${Math.min(100, v * 600)}%`; };

// ---------- Controles ----------
function togglePlay() { S.playing ? stop() : play(); }
function restart() { const was = S.playing; stop(true); resetScore(); if (was) play(); }

$('playBtn').onclick = togglePlay;
$('bigPlay').onclick = play;
$('restartBtn').onclick = restart;
$('tempo').oninput = e => setBpm(+e.target.value);
$('tempoDown').onclick = () => setBpm(S.bpm - 5);
$('tempoUp').onclick = () => setBpm(S.bpm + 5);

function bindToggle(id, getter, setter) {
  const el = $(id);
  const sync = () => { el.classList.toggle('on', getter()); el.setAttribute('aria-pressed', String(getter())); };
  el.onclick = async () => { await setter(!getter()); sync(); };
  sync();
  return sync;
}
bindToggle('tglClick', () => settings.metronome, v => { settings.metronome = v; engine.clickOn = v; saveSettings(); toast(v ? 'Metrónomo activado' : 'Metrónomo desactivado'); });
bindToggle('tglGuitar', () => settings.guitar, v => { settings.guitar = v; engine.guitarOn = v; saveSettings(); toast(v ? 'Guitarra guía activada' : 'Guitarra guía en silencio: toca tú'); });
bindToggle('tglRamp', () => settings.ramp, v => {
  settings.ramp = v; saveSettings();
  toast(v ? `Auto-tempo: +${settings.rampStep} BPM cada ${settings.rampEvery} vueltas hasta ${S.song.bpm}` : 'Auto-tempo desactivado');
});
const syncMic = bindToggle('tglMic', () => mic.active, async v => {
  if (v) {
    try {
      await mic.start();
      $('micMeter').hidden = false;
      if (settings.guitar) { settings.guitar = false; engine.guitarOn = false; $('tglGuitar').classList.remove('on'); }
      toast('🎤 Micro activo: toca tu guitarra (mejor con auriculares)');
    } catch (err) {
      toast('No se pudo usar el micrófono');
      console.warn(err);
    }
  } else {
    mic.stop();
    $('micMeter').hidden = true;
    toast('Micrófono desactivado');
  }
});

// ---------- Biblioteca ----------
function openLibrary() {
  const list = $('songList');
  list.innerHTML = '';
  const bests = load('best', {});
  allSongs().forEach(song => {
    const item = document.createElement('div');
    item.className = 'song-item' + (song.id === S.song.id ? ' cur' : '');
    item.setAttribute('role', 'button');
    item.tabIndex = 0;
    const chords = [...new Set(song.progression.map(p => p[0]))];
    const bestScore = Math.max(0, ...song.patterns.map(p => (bests[`${song.id}|${p}`] || {}).score || 0));
    item.innerHTML = `
      <div class="t">${esc(song.title)}</div>
      <div class="r"><span class="stars">${'★'.repeat(song.difficulty || 1)}${'☆'.repeat(5 - (song.difficulty || 1))}</span><span>${song.bpm} BPM</span>
      ${bestScore ? `<span class="best">🏆 ${bestScore.toLocaleString('es-ES')}</span>` : ''}
      ${song.custom ? '<button class="del" type="button">Borrar</button>' : ''}</div>
      <div class="a">${esc([song.artist, song.version].filter(Boolean).join(' · '))}</div>
      <div class="chips">${chords.map(c => `<span>${esc(c)}</span>`).join('')}</div>`;
    const pick = () => { setSong(song); $('libraryDlg').close(); };
    item.onclick = e => {
      if (e.target.classList.contains('del')) {
        customSongs = customSongs.filter(s => s.id !== song.id);
        save('custom', customSongs);
        if (S.song.id === song.id) setSong(SONGS[0]);
        openLibrary();
        return;
      }
      pick();
    };
    item.onkeydown = e => { if (e.key === 'Enter') pick(); };
    list.appendChild(item);
  });
  if (!$('libraryDlg').open) $('libraryDlg').showModal();
}
$('songBtn').onclick = openLibrary;

$('chordAvail').textContent = `Formato «Acorde:tiempos». Disponibles: ${Object.keys(CHORDS).join(', ')}`;
const cp = $('customPattern');
Object.entries(PATTERNS).forEach(([id, p]) => { const o = document.createElement('option'); o.value = id; o.textContent = p.name; cp.appendChild(o); });
cp.value = 'pop';
$('customForm').onsubmit = e => {
  e.preventDefault();
  const fd = new FormData(e.target);
  try {
    const progression = parseProgression(fd.get('prog'));
    const bpm = Math.max(30, Math.min(220, +fd.get('bpm') || 90));
    const pat = fd.get('pattern');
    const song = {
      id: 'custom-' + Date.now().toString(36), custom: true,
      title: String(fd.get('title')).trim() || 'Mi canción', artist: 'Mi progresión', version: '',
      bpm, practiceBpm: Math.max(30, Math.round(bpm * 0.7)), difficulty: 1,
      progression, patterns: [...new Set([pat, 'basico', 'estrofa', 'estribillo', 'avanzado'])], defaultPattern: pat,
    };
    customSongs.push(song);
    save('custom', customSongs);
    $('customError').textContent = '';
    e.target.reset();
    cp.value = 'pop';
    setSong(song);
    $('libraryDlg').close();
  } catch (err) {
    $('customError').textContent = err.message;
  }
};

// ---------- Ajustes ----------
function openSettings() {
  const bindRange = (id, key, fmt, cb) => {
    const el = $(id), out = $(id + 'Out');
    el.value = settings[key];
    fillRange(el);
    if (out) out.textContent = fmt(settings[key]);
    el.oninput = () => { settings[key] = +el.value; fillRange(el); if (out) out.textContent = fmt(+el.value); cb && cb(+el.value); saveSettings(); };
  };
  const bindCheck = (id, key, cb) => {
    const el = $(id);
    el.checked = settings[key];
    el.onchange = () => { settings[key] = el.checked; cb && cb(el.checked); saveSettings(); };
  };
  const bindNum = (id, key) => {
    const el = $(id);
    el.value = settings[key];
    el.onchange = () => { settings[key] = Math.max(+el.min, Math.min(+el.max, +el.value || 1)); el.value = settings[key]; saveSettings(); };
  };
  bindRange('setLook', 'look', v => `${v} tiempos`);
  bindRange('setVol', 'volume', v => v, v => engine.setVolume(v));
  bindRange('setTapOff', 'tapOffset', v => `${v} ms`);
  bindRange('setMicOff', 'micOffset', v => `${v} ms`);
  bindRange('setMicSens', 'micSens', v => v, v => mic.setSensitivity(v));
  bindCheck('setGuide', 'guide', () => { S.lastSegKey = null; });
  bindCheck('setLefty', 'lefty');
  bindCheck('setHaptic', 'haptic', v => { if (v && navigator.vibrate) navigator.vibrate(30); });
  bindCheck('setCountIn', 'countIn');
  bindNum('setRampEvery', 'rampEvery');
  bindNum('setRampStep', 'rampStep');
  $('settingsDlg').showModal();
}
$('settingsBtn').onclick = openSettings;
$('helpBtn').onclick = () => $('helpDlg').showModal();
$('fsBtn').onclick = () => {
  if (document.fullscreenElement) document.exitFullscreen();
  else document.documentElement.requestFullscreen?.().catch(() => {});
};
document.querySelectorAll('dialog').forEach(d => d.addEventListener('click', e => { if (e.target === d && d.id !== 'calibDlg') d.close(); }));

// ---------- Calibración ----------
const calib = {
  active: false, clicks: [], taps: [], source: 'tap',
  start() {
    stop();
    const ctx = engine.ensure();
    this.source = mic.active ? 'mic' : 'tap';
    this.active = true;
    this.taps = [];
    const interval = 60 / 90;
    const t0 = ctx.currentTime + 1;
    this.clicks = Array.from({ length: 8 }, (_, i) => t0 + i * interval);
    this.clicks.forEach((t, i) => {
      engine.click(t, i % 4 === 0 ? 1 : 0.6);
      later(t, () => {
        const d = $('calibDots').children[i];
        if (d) { d.classList.add('tick'); setTimeout(() => d.classList.remove('tick'), 120); }
      });
    });
    // Mientras calibra, la entrada se acepta aunque no esté sonando nada.
    S.playing = true;
    clearInterval(S.timer);
    S.liveFrom = Infinity;
    $('calibDots').innerHTML = '<i></i>'.repeat(8);
    $('calibText').textContent = this.source === 'mic' ? 'Rasga la guitarra a la vez que cada clic…' : 'Toca la pantalla o pulsa Espacio a la vez que cada clic…';
    setTimeout(() => this.finish(), (this.clicks[7] - ctx.currentTime + 1) * 1000);
  },
  onInput(t) {
    let best = null;
    this.clicks.forEach((c, i) => { const d = t - c; if (!best || Math.abs(d) < Math.abs(best.d)) best = { d, i }; });
    if (best && Math.abs(best.d) < 0.35) {
      this.taps.push(best.d);
      const dot = $('calibDots').children[best.i];
      dot && dot.classList.add('got');
    }
  },
  finish() {
    this.active = false;
    S.playing = false;
    S.liveFrom = 0;
    document.body.classList.remove('playing');
    if (this.taps.length < 4) {
      $('calibText').textContent = 'No he recibido suficientes golpes. Inténtalo de nuevo.';
      return;
    }
    const sorted = [...this.taps].sort((a, b) => a - b);
    const med = Math.round(sorted[Math.floor(sorted.length / 2)] * 1000 / 5) * 5;
    const key = this.source === 'mic' ? 'micOffset' : 'tapOffset';
    settings[key] = Math.max(-200, Math.min(300, med));
    saveSettings();
    $('calibText').textContent = `Listo: ajuste de ${settings[key]} ms para ${this.source === 'mic' ? 'el micrófono' : 'pantalla/teclado'}.`;
    $('calibStatus').textContent = $('calibText').textContent;
  },
};
// Toques en la pantalla durante la calibración
$('calibDlg').addEventListener('pointerdown', e => {
  if (calib.active && !e.target.closest('button')) input(audioTimeOf(e), null, 'tap');
});
$('calibrateBtn').onclick = () => {
  $('calibDots').innerHTML = '<i></i>'.repeat(8);
  $('calibText').textContent = 'Vas a oír 8 clics. Golpea a la vez que cada uno (toca aquí, pulsa Espacio o, con el micro activo, rasga la guitarra).';
  $('calibDlg').showModal();
};
$('calibStart').onclick = () => calib.start();
$('calibClose').onclick = () => $('calibDlg').close();

// ---------- Utilidades ----------
let toastTimer;
function toast(msg) {
  const el = $('toast');
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2200);
}

function esc(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }

function updateUrl() {
  if (!S.song || S.song.custom) return;
  try {
    const u = new URL(location.href);
    u.searchParams.set('cancion', S.song.id);
    u.searchParams.set('ritmo', S.patternId);
    u.searchParams.set('bpm', S.bpm);
    history.replaceState(null, '', u);
  } catch { /* entorno sin historial (iframe aislado) */ }
}

let wakeLock = null;
async function requestWakeLock() {
  try { if ('wakeLock' in navigator) wakeLock = await navigator.wakeLock.request('screen'); } catch { /* no disponible */ }
}
function releaseWakeLock() { if (wakeLock) { wakeLock.release().catch(() => {}); wakeLock = null; } }
document.addEventListener('visibilitychange', () => {
  if (document.hidden && S.playing) stop();
});

new ResizeObserver(() => highway.resize()).observe($('highwayWrap'));

// ---------- Inicio ----------
(function init() {
  const q = new URLSearchParams(location.search);
  const last = load('last', null);
  const id = q.get('cancion') || (last && last.id) || 'zombie';
  const song = allSongs().find(s => s.id === id) || SONGS[0];
  const fromUrl = q.get('cancion') === song.id;
  setSong(song, {
    patternId: fromUrl ? q.get('ritmo') : last && last.id === song.id ? last.pattern : null,
    bpm: fromUrl ? +q.get('bpm') || null : last && last.id === song.id ? last.bpm : null,
  });
  requestAnimationFrame(frame);
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();

// Acceso para depuración desde la consola.
window.tabhero = { S, settings, engine, input, timeAt, beatAt, eventAt };
