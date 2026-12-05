import { CHORDS, PATTERNS, SONGS, CHORD_HUES, LEVELS, displayName, parseProgression, normalizeSong, chordNamesOf } from './data.js';
import { patternGrid, stepsPerChar, isPick, isStrum } from './patterns.js';
import { AudioEngine, MicDetector } from './audio.js';
import { Highway } from './highway.js';
import { chordSVG, tabString } from './diagram.js';
import { initViews } from './views.js';

const $ = id => document.getElementById(id);
const LS = 'tabhero.v1.';
const load = (k, d) => { try { const v = localStorage.getItem(LS + k); return v === null ? d : JSON.parse(v); } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(LS + k, JSON.stringify(v)); } catch { /* sin almacenamiento */ } };
const mod = (a, n) => ((a % n) + n) % n;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const METER_LABEL = { 3: '3/4', 4: '4/4', 6: '6/8', 12: '12/8' };

// ---------- Estado ----------
const settings = Object.assign({
  look: 7, guide: true, lefty: false, haptic: false, countIn: true, volume: 0.9,
  rampEvery: 4, rampStep: 5, tapOffset: 0, micOffset: 40, micSens: 1,
  metronome: true, guitar: true, ramp: false,
}, load('settings', {}));
const saveSettings = () => save('settings', settings);

let customSongs = [];
for (const c of load('custom', [])) { try { customSongs.push(normalizeSong(c)); } catch { /* canción guardada inválida */ } }
const allSongs = () => [...SONGS, ...customSongs];

const engine = new AudioEngine();
engine.guitarOn = settings.guitar;
engine.setVolume(settings.volume);
const mic = new MicDetector(engine);
mic.setSensitivity(settings.micSens);
const highway = new Highway($('highway'));

const S = {
  song: null, version: null, section: 'all', patternId: null, meter: 4,
  segments: [], loopBeats: 16, grids: {},
  bpm: 60, playing: false,
  tempoMap: [{ t0: 0, b0: 0, bpm: 60 }],
  nextStep: 0, liveFrom: 0, startBeat: 0, pausedBeat: 0,
  timer: null, hits: new Map(),
  scoring: false, scoreFrom: 0, missChecked: -1,
  score: 0, combo: 0, counts: { perfect: 0, good: 0, ok: 0, miss: 0 },
  lastSegKey: null, lastBeatInt: null, loopsDone: 0, chipsInst: null, cellsPid: null,
};

// ---------- Canción, versión, sección y patrón ----------
function setSong(song, opts = {}) {
  stop(true);
  S.song = song;
  S.meter = song.meter || 4;
  const v = song.versions.find(x => x.id === opts.versionId) || song.versions[0];
  setVersion(v, { section: opts.section, patternId: opts.patternId, quiet: true });
  setBpm(opts.bpm || v.bpm || song.practiceBpm || Math.round(song.bpm * 0.7), false);
  $('songTitle').textContent = song.title;
  $('tempo').max = Math.max(160, song.bpm + 20);
  fillRange($('tempo'));
  buildBeatDots();
  remember();
}

function setVersion(v, { section, patternId, quiet } = {}) {
  stop(true);
  S.version = v;
  const sections = v.sections;
  S.section = section && (section === 'all' || sections.some(s => s.id === section)) ? section : (sections.length > 1 ? 'all' : sections[0].id);
  const hasAuto = sections.some(s => s.pattern);
  const pats = (hasAuto ? ['auto'] : []).concat(v.patterns);
  S.patternId = patternId && pats.includes(patternId) ? patternId : (hasAuto && S.section === 'all' ? 'auto' : v.defaultPattern || v.patterns[0]);
  const capo = v.capo ?? S.song.capo;
  const meta = [S.song.artist, v.name !== 'Versión' ? v.name : '', capo ? `cejilla ${capo}º` : '', v.tuning ?? S.song.tuning].filter(Boolean);
  $('songSub').textContent = meta.join(' · ');
  $('bpmOrig').textContent = S.song.drill ? `objetivo ${S.song.bpm}` : `original ${S.song.bpm}${S.song.beatNote ? ' (' + S.song.beatNote + ')' : ''}`;
  $('tip').textContent = [v.desc, S.song.tip, S.song.note].filter(Boolean).join(' ');
  buildSelectors();
  buildPatternSeg();
  buildTimeline();
  resetScore();
  if (!quiet) { remember(); toast(`Versión: ${v.name}`); }
}

function setSection(id) {
  stop(true);
  S.section = id;
  buildTimeline();
  resetScore();
  remember();
  $('sectionSel').value = id;
}

function setPattern(id, announce = true) {
  S.patternId = id;
  S.cellsPid = null;
  document.querySelectorAll('#patternSeg button').forEach(b => b.classList.toggle('on', b.dataset.id === id));
  if (announce) {
    resetScore();
    toast(id === 'auto' ? 'Rasgueo sugerido para cada sección' : `Rasgueo: ${PATTERNS[id].name}`);
    remember();
  }
}

function remember() {
  if (!S.song || S.song.drill) return;
  save('last', { id: S.song.id, version: S.version.id, section: S.section, pattern: S.patternId, bpm: S.bpm });
  updateUrl();
}

function buildTimeline() {
  const v = S.version;
  const ids = S.section === 'all' ? v.form : [S.section];
  const hues = {};
  chordNamesOf(v).forEach((n, i) => { hues[n] = CHORD_HUES[i % CHORD_HUES.length]; });
  const multi = v.sections.length > 1;
  S.segments = [];
  let start = 0;
  ids.forEach((id, k) => {
    const sec = v.sections.find(s => s.id === id);
    if (!sec) return;
    sec.prog.forEach(([name, beats], j) => {
      S.segments.push({
        name, display: displayName(name), beats, start,
        chord: { ...CHORDS[name], name: displayName(name) },
        hue: hues[name], idx: S.segments.length,
        section: sec.name, secInst: k, pattern: sec.pattern,
        sectionStart: j === 0 && multi ? sec.name : null,
      });
      start += beats;
    });
  });
  S.loopBeats = start;
  S.grids = {};
  for (const id of new Set([...v.patterns, ...v.sections.map(s => s.pattern).filter(Boolean)])) {
    if (PATTERNS[id]) S.grids[id] = patternGrid(PATTERNS[id], S.meter);
  }
  S.pausedBeat = 0;
  S.lastSegKey = null;
  S.chipsInst = null;
  S.cellsPid = null;
  const bars = S.loopBeats / S.meter;
  $('progMeta').textContent = `${Number.isInteger(bars) ? bars : bars.toFixed(1)} compases · ${METER_LABEL[S.meter] || S.meter + '/4'}`;
  engine.ctx && engine.warmChords(S.segments.map(s => s.chord));
}

function buildSelectors() {
  const v = S.version;
  const vs = $('versionSel');
  vs.innerHTML = S.song.versions.map(x => `<option value="${esc(x.id)}">${esc(x.name)}</option>`).join('');
  vs.value = v.id;
  vs.hidden = S.song.versions.length < 2;
  const ss = $('sectionSel');
  ss.innerHTML = (v.sections.length > 1 ? '<option value="all">Canción completa</option>' : '') +
    v.sections.map(s => `<option value="${esc(s.id)}">${esc(s.name)}</option>`).join('');
  ss.value = S.section;
  ss.hidden = v.sections.length < 2;
}

function buildPatternSeg() {
  const seg = $('patternSeg');
  seg.innerHTML = '';
  const hasAuto = S.version.sections.some(s => s.pattern);
  const ids = (hasAuto ? ['auto'] : []).concat(S.version.patterns);
  ids.forEach((id, i) => {
    const b = document.createElement('button');
    b.textContent = id === 'auto' ? 'Por sección' : PATTERNS[id].name;
    b.dataset.id = id;
    b.title = (id === 'auto' ? 'Usa el rasgueo sugerido para cada sección' : PATTERNS[id].desc) + ` (${i + 1})`;
    b.setAttribute('role', 'tab');
    b.classList.toggle('on', id === S.patternId);
    b.onclick = () => setPattern(id);
    seg.appendChild(b);
  });
}

function buildBeatDots() {
  $('beatDots').innerHTML = '<i></i>'.repeat(S.meter);
  $('beatDots').classList.toggle('many', S.meter > 6);
}

function patternIdFor(seg) {
  if (S.patternId === 'auto') return seg.pattern && S.grids[seg.pattern] ? seg.pattern : S.version.defaultPattern;
  return S.patternId;
}

function countLabel(pos) {
  if (pos % 4 === 0) return String(pos / 4 + 1);
  if (S.meter >= 6) return '';
  return pos % 2 === 0 ? 'y' : (pos % 4 === 1 ? 'e' : 'a');
}

function buildPatternCells(pid) {
  const p = PATTERNS[pid];
  const wrap = $('patternCells');
  wrap.style.gridTemplateColumns = `repeat(${p.grid.length}, minmax(0, 1fr))`;
  wrap.classList.toggle('dense', p.grid.length > 12);
  wrap.innerHTML = '';
  const spc = stepsPerChar(p);
  for (let i = 0; i < p.grid.length; i++) {
    const ch = p.grid[i];
    const pos = Math.round(i * spc);
    const cell = document.createElement('div');
    cell.className = 'cell' + (pos % 4 === 0 ? ' beat' : '');
    let arr = '<span class="arr gh">·</span>';
    if (ch === 'D' || ch === 'd') arr = `<span class="arr dn${ch === 'd' ? ' soft' : ''}">↓</span>`;
    else if (ch === 'U' || ch === 'u') arr = `<span class="arr up${ch === 'u' ? ' soft' : ''}">↑</span>`;
    else if (ch === 'B') arr = '<span class="arr pk bass">B</span>';
    else if (ch === 'b') arr = '<span class="arr pk bass">b</span>';
    else if (ch === 'P') arr = '<span class="arr pk bass">B+1</span>';
    else if (isPick(ch)) arr = `<span class="arr pk">${ch}ª</span>`;
    cell.innerHTML = `${arr}<span class="cnt">${countLabel(pos)}</span>`;
    wrap.appendChild(cell);
  }
  $('patternTag').textContent = `${S.patternId === 'auto' ? 'Por sección · ' : 'Rasgueo · '}${p.name}`;
  $('patternDesc').textContent = p.desc;
  const hasPick = [...p.grid].some(isPick), hasStrum = [...p.grid].some(isStrum);
  $('patternLegend').innerHTML = hasPick && !hasStrum
    ? '<i class="pk">B</i> bajo <i class="pk">3ª</i> cuerda'
    : hasPick ? '<i class="pk">B</i> bajo <i class="dn">↓</i> baja <i class="up">↑</i> sube'
      : '<i class="dn">↓</i> baja <i class="up">↑</i> sube <i class="gh">·</i> sin tocar';
}

function buildChips(inst) {
  const wrap = $('progression');
  wrap.innerHTML = '';
  const segs = S.segments.filter(s => s.secInst === inst);
  segs.forEach(sg => {
    const c = document.createElement('button');
    c.className = 'chip';
    c.dataset.idx = sg.idx;
    c.style.setProperty('--h', sg.hue);
    c.innerHTML = `<span class="nm">${esc(sg.display)}</span><small>${sg.beats} ${sg.beats === 1 ? 'tiempo' : 'tiempos'}</small>`;
    c.title = `${sg.chord.label} · ${tabString(sg.chord)} · toca para oírlo`;
    c.onclick = () => engine.preview(sg.chord);
    wrap.appendChild(c);
  });
  const nInst = new Set(S.segments.map(s => s.secInst)).size;
  $('progTag').textContent = segs[0] && S.version.sections.length > 1 ? `${segs[0].section}${nInst > 1 ? ` · ${inst + 1}/${nInst}` : ''}` : 'Progresión';
}

// ---------- Línea temporal ----------
function segAt(beat) {
  const pos = mod(beat, S.loopBeats);
  const loop = Math.floor(beat / S.loopBeats);
  let lo = 0, hi = S.segments.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (S.segments[mid].start <= pos) lo = mid; else hi = mid - 1;
  }
  const seg = S.segments[lo];
  return { seg, abs: loop * S.loopBeats + seg.start, loop };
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

const bassOf = chord => chord.frets.findIndex(f => f >= 0);
function altBassOf(chord) {
  const b = bassOf(chord);
  for (let s = Math.max(2, b + 1); s <= 3; s++) if (chord.frets[s] >= 0) return s;
  return b;
}

function eventAt(step) {
  if (step < S.liveFrom) return null;
  const { seg } = segAt(step / 4);
  const pid = patternIdFor(seg);
  const grid = S.grids[pid];
  if (!grid) return null;
  const barSteps = S.meter * 4;
  const ch = grid[mod(step, barSteps)];
  if (!ch) return null;
  const chord = seg.chord;
  if (ch === '-') {
    const p = PATTERNS[pid];
    if (![...p.grid].some(isStrum)) return null;
    const spc = stepsPerChar(p);
    const idx = Math.floor(mod(step, barSteps) / spc);
    return { ch, kind: 'rest', motion: spc >= 4 || idx % 2 === 0 ? 'down' : 'up', chord };
  }
  if (isStrum(ch)) {
    const dir = ch === 'D' || ch === 'd' ? 'down' : 'up';
    const played = [];
    chord.frets.forEach((f, s) => { if (f >= 0) played.push(s); });
    const strings = dir === 'down' ? played : played.filter(s => s >= 2).slice(-4);
    return { ch, kind: 'strum', dir, strings, chord, strong: ch === 'D' || ch === 'U' };
  }
  let strings;
  if (ch === 'B') strings = [bassOf(chord)];
  else if (ch === 'b') strings = [altBassOf(chord)];
  else if (ch === 'P') strings = [bassOf(chord), 5];
  else strings = [6 - parseInt(ch, 10)];
  strings = strings.filter(s => s >= 0 && chord.frets[s] >= 0);
  if (!strings.length) return null;
  return { ch, kind: 'pick', dir: null, strings, chord, strong: ch === 'B' || ch === 'P' };
}

// ---------- Reloj ----------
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
  bpm = Math.max(30, Math.min(260, Math.round(bpm)));
  if (S.playing) {
    const b = S.nextStep / 4;
    S.tempoMap.push({ t0: timeAt(b), b0: b, bpm });
    if (S.tempoMap.length > 6) S.tempoMap.splice(0, S.tempoMap.length - 6);
  }
  S.bpm = bpm;
  const tempo = $('tempo');
  tempo.value = bpm;
  $('bpmOut').textContent = bpm;
  fillRange(tempo);
  if (announce) remember();
}

function fillRange(el) {
  el.style.setProperty('--fill', ((el.value - el.min) / (el.max - el.min) * 100) + '%');
}

function play() {
  if (S.playing) return;
  const ctx = engine.ensure();
  engine.warmChords(S.segments.map(s => s.chord));
  S.startBeat = Math.max(0, Math.floor(S.pausedBeat / S.meter) * S.meter);
  const lead = settings.countIn ? S.meter : 0;
  const t0 = ctx.currentTime + 0.15 + lead * 60 / S.bpm;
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
  if (S.playing) S.pausedBeat = reset ? 0 : Math.max(S.startBeat, beatAt(visualTime()));
  else if (reset) S.pausedBeat = 0;
  const wasScoring = S.playing && S.scoring;
  S.playing = false;
  clearInterval(S.timer);
  engine.stopAll();
  document.body.classList.remove('playing');
  $('startOverlay').classList.remove('hidden');
  $('bigPlay').querySelector('span').textContent = S.pausedBeat > 0 ? 'Continuar' : 'Tocar';
  const back = $('backBtn');
  back.hidden = !(S.song && S.song.drill && S.returnSong);
  if (!back.hidden) back.textContent = `← Volver a ${S.returnSong.title}`;
  $('playBtn').setAttribute('aria-label', 'Tocar');
  releaseWakeLock();
  if (wasScoring) saveBest();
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
    const inBar = mod(step / 4, S.meter);
    engine.click(t, inBar === 0 ? 1 : (S.meter >= 6 && inBar % 3 === 0 ? 0.8 : 0.6));
  }
  if (counting) return;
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
  if (!ev) return;
  if (ev.kind === 'strum') engine.strum(t, ev.chord, ev.dir, ev.strong);
  else if (ev.kind === 'pick') engine.pick(t, ev.chord, ev.strings, ev.strong);
}

function later(audioTime, fn) {
  setTimeout(fn, Math.max(0, (audioTime - engine.now + engine.outLatency) * 1000));
}

// ---------- Puntuación ----------
const JUDGE = {
  perfect: { text: '¡Perfecto!', color: '#ffd23f', pts: 100 },
  good: { text: 'Bien', color: '#35d07f', pts: 70 },
  ok: { text: 'Casi', color: '#ff9f43', pts: 35 },
  miss: { text: 'Fallo', color: '#ff4d6d', pts: 0 },
};
const scorable = ev => ev && (ev.kind === 'strum' || ev.kind === 'pick');

function resetScore() {
  S.score = 0; S.combo = 0;
  S.counts = { perfect: 0, good: 0, ok: 0, miss: 0 };
  S.scoring = false;
  S.hits = new Map();
  $('hud').hidden = true;
  updateHud();
}

function input(audioTime, dir, source) {
  if (calib.active) { calib.onInput(audioTime - engine.outLatency); return; }
  if (!S.playing) return;
  const off = (source === 'mic' ? settings.micOffset : settings.tapOffset) / 1000;
  const t = audioTime - engine.outLatency - off;
  const stepF = beatAt(t) * 4;
  let best = null;
  for (let k = Math.round(stepF) - 3; k <= Math.round(stepF) + 3; k++) {
    if (S.hits.has(k)) continue;
    const ev = eventAt(k);
    if (!scorable(ev)) continue;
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
  if (dir && best.ev.kind === 'strum' && dir !== best.ev.dir) {
    kind = 'ok';
    sub = best.ev.dir === 'down' ? 'era hacia abajo ↓' : 'era hacia arriba ↑';
  }
  registerJudge(best.k, kind, sub, best.dt);
}

function registerJudge(step, kind, sub, dt) {
  const j = JUDGE[kind];
  S.hits.set(step, { kind, color: j.color });
  S.counts[kind]++;
  if (kind === 'miss') S.combo = 0;
  else {
    if (kind !== 'ok') S.combo++;
    S.score += j.pts * mult();
  }
  if (kind !== 'miss' || S.counts.miss % 2 === 1) highway.popup(j.text, j.color, sub);
  if (dt !== undefined) $('timingMark').style.left = `${50 + Math.max(-1, Math.min(1, dt / 0.16)) * 50}%`;
  updateHud();
}

const mult = () => Math.min(4, 1 + Math.floor(S.combo / 8));

function checkMisses(vt) {
  if (!S.scoring) return;
  const limit = Math.floor(beatAt(vt - settings.tapOffset / 1000 - 0.17) * 4);
  for (let k = S.missChecked + 1; k <= limit; k++) {
    S.missChecked = k;
    if (k < S.scoreFrom || S.hits.has(k)) continue;
    if (scorable(eventAt(k))) registerJudge(k, 'miss', '');
  }
}

function updateHud() {
  $('score').textContent = S.score.toLocaleString('es-ES');
  $('combo').innerHTML = `<b>${S.combo}</b> racha`;
  $('mult').textContent = `×${mult()}`;
  const c = S.counts, tot = c.perfect + c.good + c.ok + c.miss;
  $('acc').textContent = tot ? `${Math.round((c.perfect + c.good * 0.8 + c.ok * 0.4) / tot * 100)}% precisión · ${c.perfect} perfectos` : 'rasga para puntuar';
}

const bestKey = () => `${S.song.id}|${S.version.id}|${S.patternId}`;
function saveBest() {
  const bests = load('best', {});
  const k = bestKey();
  if (S.score > 0 && (!bests[k] || S.score > bests[k].score)) {
    bests[k] = { score: S.score, bpm: S.bpm };
    save('best', bests);
    toast(`🏆 Nuevo récord: ${S.score.toLocaleString('es-ES')}`);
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
  highway.render({
    beat, countBeat: S.playing ? beat - S.startBeat : 0, meter: S.meter,
    lookBeats: settings.look * (S.meter >= 6 ? 1.6 : 1), lefty: settings.lefty, playing: S.playing,
    hits: S.hits, combo: S.combo, current: cur.seg,
    firstName: segAt(S.startBeat).seg.display,
    segmentsIn: (b0, b1) => segmentsIn(b0, b1, cur.abs),
    eventAt,
  }, dt);
  updatePanel(live, cur);
  requestAnimationFrame(frame);
}

function updatePanel(beat, cur) {
  const sg = cur.seg;
  const n = S.segments.length;
  const nextSeg = S.segments[(sg.idx + 1) % n];
  const thenSeg = S.segments[(sg.idx + 2) % n];
  const inSeg = beat - cur.abs;
  const left = sg.beats - inSeg;
  const guide = settings.guide && S.playing && left <= Math.min(2, sg.beats / 2) && nextSeg.name !== sg.name;
  const key = `${cur.abs}|${guide}`;
  const root = document.documentElement;

  if (key !== S.lastSegKey) {
    const changed = !S.lastSegKey || S.lastSegKey.split('|')[0] !== String(cur.abs);
    S.lastSegKey = key;
    root.style.setProperty('--accent-h', sg.hue);
    $('nowCard').style.setProperty('--now-h', sg.hue);
    $('nextCard').style.setProperty('--next-h', nextSeg.hue);
    $('nowName').textContent = sg.display;
    $('nowLabel').textContent = sg.chord.label;
    $('nowTab').textContent = tabString(sg.chord);
    $('nowDiagram').innerHTML = chordSVG(sg.chord, { ghost: guide ? nextSeg.chord : null });
    $('nextName').textContent = nextSeg.display;
    $('nextLabel').textContent = nextSeg.chord.label;
    $('nextDiagram').innerHTML = chordSVG(nextSeg.chord);
    $('thenName').textContent = thenSeg.display;
    $('nextSection').textContent = nextSeg.secInst !== sg.secInst && S.version.sections.length > 1 ? `→ ${nextSeg.section}` : '';
    if (changed) {
      for (const id of ['nowCard', 'nextCard']) {
        const el = $(id);
        el.classList.remove('swap'); void el.offsetWidth; el.classList.add('swap');
      }
      if (S.playing && settings.haptic && navigator.vibrate) navigator.vibrate(40);
      $('nowBeats').innerHTML = '<i></i>'.repeat(Math.min(sg.beats, 16));
    }
    if (S.chipsInst !== sg.secInst) { S.chipsInst = sg.secInst; buildChips(sg.secInst); }
    document.querySelectorAll('#progression .chip').forEach(c => c.classList.toggle('cur', +c.dataset.idx === sg.idx));
  }

  const pid = patternIdFor(sg);
  if (pid !== S.cellsPid) { S.cellsPid = pid; buildPatternCells(pid); }

  const nb = Math.min(sg.beats, 16);
  const bi = Math.floor(inSeg * nb / sg.beats);
  const beatInt = Math.floor(beat);
  if (beatInt !== S.lastBeatInt || !S.playing) {
    S.lastBeatInt = beatInt;
    [...$('nowBeats').children].forEach((el, i) => {
      el.classList.toggle('done', i < bi);
      el.classList.toggle('cur', i === bi && S.playing);
    });
    const dots = $('beatDots').children;
    const inBar = mod(beatInt, S.meter);
    for (let i = 0; i < dots.length; i++) {
      dots[i].classList.toggle('on', S.playing && i === inBar);
      dots[i].classList.toggle('first', i === 0 || (S.meter >= 6 && i % 3 === 0));
    }
    const counting = S.playing && beat < S.startBeat;
    const bars = Math.ceil(S.loopBeats / S.meter);
    $('loopCount').textContent = counting ? 'Cuenta atrás'
      : `${S.version.sections.length > 1 ? sg.section + ' · ' : ''}Vuelta ${cur.loop + 1} · compás ${Math.floor(mod(beat, S.loopBeats) / S.meter) + 1}/${bars}`;
  }
  const frac = beat - Math.floor(beat);
  root.style.setProperty('--pulse', S.playing && beat >= S.startBeat ? (1 - frac) ** 3 : 0);

  const p = Math.min(1, inSeg / sg.beats);
  $('ringFg').style.strokeDashoffset = String(106.8 * (1 - p));
  const now = left <= 1 && S.playing;
  $('ringNum').textContent = now ? '¡Ya!' : String(Math.ceil(left));
  $('ringNum').style.fontSize = now ? '10px' : '';
  $('nextCard').classList.toggle('imminent', now);

  document.querySelectorAll('#progression .chip').forEach(c => c.style.setProperty('--p', +c.dataset.idx === sg.idx ? p : 0));

  const cellIdx = Math.floor(mod(beat, S.meter) * 4 / stepsPerChar(PATTERNS[pid]));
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
    if (!S.playing || e.target.closest('button, select')) return;
    wrap.setPointerCapture(e.pointerId);
    ptr = { id: e.pointerId, ext: e.clientY, t: audioTimeOf(e), dir: null, fired: false };
  });
  wrap.addEventListener('pointermove', e => {
    if (!ptr || e.pointerId !== ptr.id) return;
    const y = e.clientY;
    const TH = 16;
    if (ptr.dir === 'down') ptr.ext = Math.max(ptr.ext, y);
    else if (ptr.dir === 'up') ptr.ext = Math.min(ptr.ext, y);
    const d = y - ptr.ext;
    if (ptr.dir !== 'down' && d > TH) { ptr.dir = 'down'; ptr.ext = y; ptr.fired = true; input(audioTimeOf(e), 'down', 'tap'); }
    else if (ptr.dir !== 'up' && d < -TH) { ptr.dir = 'up'; ptr.ext = y; ptr.fired = true; input(audioTimeOf(e), 'up', 'tap'); }
  });
  wrap.addEventListener('pointerup', e => {
    if (!ptr || e.pointerId !== ptr.id) return;
    if (!ptr.fired) input(ptr.t, null, 'tap');
    ptr = null;
  });
  wrap.addEventListener('pointercancel', () => { ptr = null; });
})();

document.addEventListener('keydown', e => {
  if (currentView !== 'tocar') return;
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
    const btn = $('patternSeg').children[parseInt(k, 10) - 1];
    if (btn) btn.click();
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
$('versionSel').onchange = e => { const v = S.song.versions.find(x => x.id === e.target.value); if (v) setVersion(v); };
$('sectionSel').onchange = e => setSection(e.target.value);

function bindToggle(id, getter, setter) {
  const el = $(id);
  const sync = () => { el.classList.toggle('on', getter()); el.setAttribute('aria-pressed', String(getter())); };
  el.onclick = async () => { await setter(!getter()); sync(); };
  sync();
}
bindToggle('tglClick', () => settings.metronome, v => { settings.metronome = v; saveSettings(); toast(v ? 'Metrónomo activado' : 'Metrónomo desactivado'); });
bindToggle('tglGuitar', () => settings.guitar, v => { settings.guitar = v; engine.guitarOn = v; saveSettings(); toast(v ? 'Guitarra guía activada' : 'Guitarra guía en silencio: toca tú'); });
bindToggle('tglRamp', () => settings.ramp, v => {
  settings.ramp = v; saveSettings();
  toast(v ? `Auto-tempo: +${settings.rampStep} BPM cada ${settings.rampEvery} vueltas hasta ${S.song.bpm}` : 'Auto-tempo desactivado');
});
bindToggle('tglMic', () => mic.active, async v => {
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
let libFilter = 'all';
function openLibrary() {
  renderLibrary();
  if (!$('libraryDlg').open) $('libraryDlg').showModal();
}
function renderLibrary() {
  const list = $('songList');
  const q = $('songSearch').value.trim().toLowerCase();
  const bests = load('best', {});
  document.querySelectorAll('#libFilters button').forEach(b => b.classList.toggle('on', b.dataset.f === libFilter));
  const songs = allSongs()
    .filter(s => libFilter === 'all' || (libFilter === 'mine' ? s.custom : libFilter === '4' ? s.level >= 4 : String(s.level) === libFilter))
    .filter(s => !q || `${s.title} ${s.artist}`.toLowerCase().includes(q))
    .sort((a, b) => (a.custom ? 1 : 0) - (b.custom ? 1 : 0) || a.level - b.level || a.title.localeCompare(b.title, 'es'));
  list.innerHTML = songs.length ? '' : '<p class="muted">No hay canciones con ese filtro.</p>';
  songs.forEach(song => {
    const item = document.createElement('div');
    item.className = 'song-item' + (song.id === S.song.id ? ' cur' : '');
    item.setAttribute('role', 'button');
    item.tabIndex = 0;
    const lvl = song.level || 1;
    const best = Math.max(0, ...Object.entries(bests).filter(([k]) => k.startsWith(song.id + '|')).map(([, v]) => v.score || 0));
    const chords = chordNamesOf(song.versions[0]).map(displayName).filter((c, i, a) => a.indexOf(c) === i);
    item.innerHTML = `
      <div class="t">${esc(song.title)}</div>
      <div class="r"><span class="stars" title="${esc(LEVELS[lvl] || '')}">${'★'.repeat(lvl)}${'☆'.repeat(5 - lvl)}</span><span>${song.bpm} BPM · ${METER_LABEL[song.meter] || ''}</span>
      ${best ? `<span class="best">🏆 ${best.toLocaleString('es-ES')}</span>` : ''}
      ${song.custom ? '<button class="del" type="button">Borrar</button>' : ''}</div>
      <div class="a">${esc(song.artist)}${song.style ? ' · ' + esc(song.style) : ''}</div>
      <div class="chips">${chords.slice(0, 10).map(c => `<span>${esc(c)}</span>`).join('')}${chords.length > 10 ? `<span>+${chords.length - 10}</span>` : ''}</div>
      ${song.versions.length > 1 ? `<div class="vers">${song.versions.map(v => `<button type="button" class="ver" data-v="${esc(v.id)}">${esc(v.name)}</button>`).join('')}</div>` : ''}`;
    const pick = versionId => { setSong(song, { versionId }); $('libraryDlg').close(); if (currentView !== 'tocar') views.render(currentView); };
    item.onclick = e => {
      if (e.target.classList.contains('del')) {
        customSongs = customSongs.filter(s => s.id !== song.id);
        save('custom', customSongs);
        if (S.song.id === song.id) setSong(SONGS[0]);
        renderLibrary();
        return;
      }
      const vb = e.target.closest('.ver');
      pick(vb ? vb.dataset.v : undefined);
    };
    item.onkeydown = e => { if (e.key === 'Enter') pick(); };
    list.appendChild(item);
  });
}
$('songBtn').onclick = openLibrary;
$('songSearch').oninput = renderLibrary;
$('libFilters').innerHTML = [['all', 'Todas'], ['1', '★ Muy fácil'], ['2', '★★ Fácil'], ['3', '★★★ Intermedio'], ['4', '★★★★ Avanzado'], ['mine', 'Mías']]
  .map(([f, l]) => `<button type="button" data-f="${f}">${l}</button>`).join('');
$('libFilters').onclick = e => { const b = e.target.closest('button'); if (b) { libFilter = b.dataset.f; renderLibrary(); } };

$('chordAvail').textContent = `Formato «Acorde:tiempos». Disponibles: ${Object.keys(CHORDS).filter(k => !k.includes('*')).join(', ')}`;
const cp = $('customPattern');
const fillCustomPatterns = () => {
  const m = +$('customMeter').value;
  cp.innerHTML = Object.entries(PATTERNS).filter(([, p]) => p.meter === m).map(([id, p]) => `<option value="${id}">${esc(p.name)}</option>`).join('');
};
$('customMeter').onchange = fillCustomPatterns;
fillCustomPatterns();
$('customForm').onsubmit = e => {
  e.preventDefault();
  const fd = new FormData(e.target);
  try {
    const meter = +fd.get('meter') || 4;
    const progression = parseProgression(fd.get('prog'));
    const bpm = Math.max(30, Math.min(260, +fd.get('bpm') || 90));
    const pat = fd.get('pattern');
    const pats = [...new Set([pat, ...Object.keys(PATTERNS).filter(k => PATTERNS[k].meter === meter)])];
    const song = normalizeSong({
      id: 'custom-' + Date.now().toString(36), custom: true,
      title: String(fd.get('title')).trim() || 'Mi canción', artist: 'Mi progresión',
      bpm, practiceBpm: Math.max(30, Math.round(bpm * 0.7)), level: 1, meter,
      versions: [{ id: 'v', name: 'Versión', patterns: pats, defaultPattern: pat, sections: [{ id: 'prog', name: 'Progresión', prog: progression }] }],
    });
    customSongs.push(song);
    save('custom', customSongs);
    $('customError').textContent = '';
    e.target.reset();
    fillCustomPatterns();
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
    const t0 = ctx.currentTime + 1;
    this.clicks = Array.from({ length: 8 }, (_, i) => t0 + i * (60 / 90));
    $('calibDots').innerHTML = '<i></i>'.repeat(8);
    this.clicks.forEach((t, i) => {
      engine.click(t, i % 4 === 0 ? 1 : 0.6);
      later(t, () => {
        const d = $('calibDots').children[i];
        if (d) { d.classList.add('tick'); setTimeout(() => d.classList.remove('tick'), 120); }
      });
    });
    $('calibText').textContent = this.source === 'mic' ? 'Rasga la guitarra a la vez que cada clic…' : 'Toca aquí o pulsa Espacio a la vez que cada clic…';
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

function updateUrl() {
  if (!S.song || S.song.custom || S.song.drill) return;
  try {
    const u = new URL(location.href);
    u.search = '';
    u.searchParams.set('cancion', S.song.id);
    if (S.song.versions.length > 1) u.searchParams.set('version', S.version.id);
    if (S.version.sections.length > 1) u.searchParams.set('seccion', S.section);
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
document.addEventListener('visibilitychange', () => { if (document.hidden && S.playing) stop(); });

new ResizeObserver(() => highway.resize()).observe($('highwayWrap'));

// ---------- Ejercicios (cambios de acorde y ritmo) ----------
function startDrill({ chords, beats = 4, pattern, bpm = 60, meter = 4, title, target }) {
  if (!S.song.drill) S.returnSong = S.song;
  const pats = [...new Set([pattern, 'basico', 'blancas', 'estrofa', 'pop', 'arpegio', 'vals', 'vals2', 'arpegio3', 'seis8', 'arpegio68', 'doce8'])]
    .filter(id => id && PATTERNS[id] && PATTERNS[id].meter === meter);
  const song = normalizeSong({
    id: 'drill', drill: true, artist: 'Ejercicio', level: 1, meter,
    title: title || `Cambio ${chords.map(displayName).join(' → ')}`,
    bpm: target || Math.max(bpm + 40, 100), practiceBpm: bpm,
    versions: [{ id: 'v', name: 'Versión', patterns: pats, defaultPattern: pats[0], sections: [{ id: 'prog', name: 'Ejercicio', prog: chords.map(c => [c, beats]) }] }],
  });
  setSong(song, { patternId: pats[0], bpm });
  navigate('tocar');
  toast('Ejercicio en bucle: activa Auto-tempo para ir subiendo');
}
$('backBtn').onclick = () => {
  const s = S.returnSong;
  S.returnSong = null;
  if (s) { setSong(s); navigate('cancion'); }
};

// ---------- Navegación entre vistas ----------
let currentView = 'tocar';
const VIEWS = ['tocar', 'cancion', 'aprender'];
const views = initViews({
  S, engine, toast, allSongs, startDrill,
  setSong: (song, o) => setSong(song, o),
  setVersion: v => setVersion(v),
  setSection: id => setSection(id),
  setPattern: id => setPattern(id),
  navigate: v => navigate(v),
});
function navigate(view, fromHash = false) {
  if (!VIEWS.includes(view)) view = 'tocar';
  if (view !== 'tocar' && S.playing) stop();
  currentView = view;
  document.body.dataset.view = view;
  $('songView').hidden = view !== 'cancion';
  $('learnView').hidden = view !== 'aprender';
  document.querySelectorAll('.views-nav button').forEach(b => b.classList.toggle('on', b.dataset.view === view));
  views.render(view);
  if (view !== 'tocar') document.querySelector(view === 'cancion' ? '#songView' : '#learnView').scrollTo({ top: 0 });
  if (!fromHash) { try { history.replaceState(null, '', location.pathname + location.search + (view === 'tocar' ? '' : '#' + view)); } catch { /* iframe */ } }
}
document.querySelector('.views-nav').onclick = e => { const b = e.target.closest('[data-view]'); if (b) navigate(b.dataset.view); };
window.addEventListener('hashchange', () => navigate(location.hash.slice(1) || 'tocar', true));

// ---------- Inicio ----------
(function init() {
  const q = new URLSearchParams(location.search);
  const last = load('last', null);
  const id = q.get('cancion') || (last && last.id) || 'zombie';
  const song = allSongs().find(s => s.id === id) || SONGS[0];
  const src = q.get('cancion') === song.id
    ? { versionId: q.get('version'), section: q.get('seccion'), patternId: q.get('ritmo'), bpm: +q.get('bpm') || null }
    : last && last.id === song.id ? { versionId: last.version, section: last.section, patternId: last.pattern, bpm: last.bpm } : {};
  setSong(song, src);
  navigate(location.hash.slice(1) || 'tocar', true);
  requestAnimationFrame(frame);
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  }
})();

// Acceso para depuración desde la consola.
window.tabhero = { S, settings, engine, input, timeAt, beatAt, eventAt, setSong, allSongs };
