// Motor de audio: guitarra sintetizada (Karplus-Strong), metrónomo y detector de rasgueos por micrófono.
import { STRING_MIDI } from './data.js';

const midiToFreq = m => 440 * Math.pow(2, (m - 69) / 12);

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.bufCache = new Map();
    this.ringing = new Array(6).fill(null);
    this.guitarOn = true;
    this.clickOn = true;
    this.volume = 0.9;
  }

  ensure() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return this.ctx;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    this.ctx = new AC({ latencyHint: 'interactive' });
    const ctx = this.ctx;
    this.master = ctx.createGain();
    this.master.gain.value = this.volume;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14; comp.ratio.value = 3; comp.attack.value = 0.003; comp.release.value = 0.2;
    this.master.connect(comp).connect(ctx.destination);

    // Cuerpo de la guitarra: un poco de graves y recorte de agudos.
    this.guitarBus = ctx.createGain();
    this.guitarBus.gain.value = 0.55;
    const body = ctx.createBiquadFilter();
    body.type = 'peaking'; body.frequency.value = 180; body.Q.value = 1.1; body.gain.value = 5;
    const air = ctx.createBiquadFilter();
    air.type = 'lowpass'; air.frequency.value = 5200; air.Q.value = 0.5;
    this.guitarBus.connect(body).connect(air).connect(this.master);

    this.clickBus = ctx.createGain();
    this.clickBus.gain.value = 0.5;
    this.clickBus.connect(this.master);
    return ctx;
  }

  get now() { return this.ctx ? this.ctx.currentTime : 0; }
  get outLatency() {
    if (!this.ctx) return 0;
    return (this.ctx.outputLatency || 0) + (this.ctx.baseLatency || 0);
  }

  setVolume(v) { this.volume = v; if (this.master) this.master.gain.value = v; }

  // Karplus-Strong con retardo fraccional; se cachea por nota y brillo.
  pluckBuffer(midi, bright) {
    const key = midi * 2 + (bright ? 1 : 0);
    if (this.bufCache.has(key)) return this.bufCache.get(key);
    const sr = this.ctx.sampleRate;
    const freq = midiToFreq(midi);
    const dur = 3.2;
    const n = Math.floor(sr * dur);
    const buf = this.ctx.createBuffer(1, n, sr);
    const y = buf.getChannelData(0);
    const L = sr / freq - 0.5;
    const L0 = Math.floor(L);
    const frac = L - L0;
    // Excitación: ruido suavizado (más suave = sonido menos metálico).
    let prev = 0;
    const smooth = bright ? 0.35 : 0.65;
    for (let i = 0; i <= L0 + 1 && i < n; i++) {
      const r = Math.random() * 2 - 1;
      prev = prev * smooth + r * (1 - smooth);
      y[i] = prev;
    }
    // Pérdida: las notas graves se sostienen más.
    const decay = 0.9965 + Math.min(0.0028, (110 / freq) * 0.0022);
    for (let i = L0 + 2; i < n; i++) {
      const a = y[i - L0] * (1 - frac) + y[i - L0 - 1] * frac;
      const b = y[i - L0 - 1] * (1 - frac) + y[i - L0 - 2] * frac;
      y[i] = decay * 0.5 * (a + b);
    }
    // Quitar continua y normalizar.
    let mean = 0;
    for (let i = 0; i < 2000 && i < n; i++) mean += y[i];
    mean /= Math.min(2000, n);
    let peak = 0;
    for (let i = 0; i < n; i++) { y[i] -= mean; peak = Math.max(peak, Math.abs(y[i])); }
    const g = peak > 0 ? 0.9 / peak : 1;
    for (let i = 0; i < n; i++) y[i] *= g;
    this.bufCache.set(key, buf);
    return buf;
  }

  warmChords(chords) {
    if (!this.ctx) return;
    for (const c of chords) {
      c.frets.forEach((f, s) => {
        if (f < 0) return;
        this.pluckBuffer(STRING_MIDI[s] + f, true);
        this.pluckBuffer(STRING_MIDI[s] + f, false);
      });
    }
  }

  // Rasgueo: abajo = de grave a agudo, arriba = de agudo a grave (solo cuerdas agudas).
  strum(time, chord, dir, strong) {
    if (!this.guitarOn || !this.ctx) return;
    const played = [];
    chord.frets.forEach((f, s) => { if (f >= 0) played.push(s); });
    let strings = dir === 'down' ? played : played.filter(s => s >= 2).reverse().slice(0, 4);
    if (!strong && dir === 'down') strings = strings.slice(0, Math.max(3, strings.length - 1));
    const spread = strong ? 0.011 : 0.008;
    const base = strong ? 0.85 : 0.5;
    strings.forEach((s, i) => {
      const t = time + i * spread;
      const midi = STRING_MIDI[s] + chord.frets[s];
      this.chokeString(s, t);
      const src = this.ctx.createBufferSource();
      src.buffer = this.pluckBuffer(midi, strong);
      const g = this.ctx.createGain();
      const lvl = base * (dir === 'up' ? 0.75 : 1) * (1 - i * 0.04);
      g.gain.setValueAtTime(lvl, t);
      src.connect(g).connect(this.guitarBus);
      src.start(t);
      src.stop(t + 3.2);
      this.ringing[s] = { src, g, t };
    });
  }

  // Notas sueltas de un arpegio.
  pick(time, chord, strings, strong) {
    if (!this.guitarOn || !this.ctx) return;
    strings.forEach(s => {
      const f = chord.frets[s];
      if (f < 0) return;
      this.chokeString(s, time);
      const src = this.ctx.createBufferSource();
      src.buffer = this.pluckBuffer(STRING_MIDI[s] + f, strong);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(strong ? 0.9 : 0.6, time);
      src.connect(g).connect(this.guitarBus);
      src.start(time);
      src.stop(time + 3.2);
      this.ringing[s] = { src, g, t: time };
    });
  }

  chokeString(s, t) {
    const r = this.ringing[s];
    if (!r || r.t >= t) return;
    try {
      r.g.gain.cancelScheduledValues(t);
      r.g.gain.setTargetAtTime(0, t, 0.012);
    } catch (e) { /* nota ya terminada */ }
  }

  stopAll() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.ringing.forEach((r, s) => { if (r) this.chokeString(s, t + 0.001); this.ringing[s] = null; });
  }

  click(time, level = 1) {
    if (!this.ctx) return;
    const ctx = this.ctx;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'square';
    o.frequency.value = level >= 1 ? 1760 : 1175;
    const peak = level >= 1 ? 0.55 : 0.32;
    g.gain.setValueAtTime(0.0001, time);
    g.gain.exponentialRampToValueAtTime(peak, time + 0.001);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.05);
    const f = ctx.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = o.frequency.value; f.Q.value = 3;
    o.connect(f).connect(g).connect(this.clickBus);
    o.start(time);
    o.stop(time + 0.06);
  }

  // Pequeño acorde de prueba cuando se toca una tarjeta.
  preview(chord) {
    this.ensure();
    const was = this.guitarOn;
    this.guitarOn = true;
    this.strum(this.ctx.currentTime + 0.02, chord, 'down', true);
    this.guitarOn = was;
  }
}

// Detector de ataques (rasgueos) por micrófono mediante AudioWorklet.
const WORKLET_SRC = `
class OnsetProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.prevX = 0; this.hp = 0; this.env = 0; this.floor = 0.002; this.last = -1;
    this.sens = 1;
    this.port.onmessage = e => { if (e.data && e.data.sens) this.sens = e.data.sens; };
  }
  process(inputs) {
    const ch = inputs[0] && inputs[0][0];
    if (!ch) return true;
    let sum = 0;
    for (let i = 0; i < ch.length; i++) {
      const x = ch[i];
      this.hp = 0.94 * (this.hp + x - this.prevX); // paso alto
      this.prevX = x;
      sum += this.hp * this.hp;
    }
    const rms = Math.sqrt(sum / ch.length);
    const t = currentTime;
    const ratio = 3.2 / this.sens;
    if (rms > this.floor * ratio && rms > this.env * 1.9 && rms > 0.012 / this.sens && t - this.last > 0.085) {
      this.last = t;
      this.port.postMessage({ t, level: rms });
    }
    this.env = Math.max(rms, this.env * 0.93);
    this.floor = this.floor * 0.999 + Math.min(rms, this.floor * 3) * 0.001;
    if (Math.random() < 0.03) this.port.postMessage({ meter: rms });
    return true;
  }
}
registerProcessor('onset-processor', OnsetProcessor);
`;

export class MicDetector {
  constructor(engine) {
    this.engine = engine;
    this.node = null;
    this.stream = null;
    this.onOnset = null;
    this.onMeter = null;
    this.sens = 1;
  }

  async start() {
    const ctx = this.engine.ensure();
    this.stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false },
    });
    if (!this.loaded) {
      const url = URL.createObjectURL(new Blob([WORKLET_SRC], { type: 'application/javascript' }));
      await ctx.audioWorklet.addModule(url);
      this.loaded = true;
    }
    this.src = ctx.createMediaStreamSource(this.stream);
    this.node = new AudioWorkletNode(ctx, 'onset-processor');
    this.node.port.postMessage({ sens: this.sens });
    this.node.port.onmessage = e => {
      if (e.data.meter !== undefined) { this.onMeter && this.onMeter(e.data.meter); return; }
      this.onOnset && this.onOnset(e.data.t, e.data.level);
    };
    const sink = ctx.createGain();
    sink.gain.value = 0;
    this.src.connect(this.node).connect(sink).connect(ctx.destination);
  }

  setSensitivity(s) {
    this.sens = s;
    if (this.node) this.node.port.postMessage({ sens: s });
  }

  stop() {
    if (this.stream) this.stream.getTracks().forEach(t => t.stop());
    if (this.node) this.node.disconnect();
    if (this.src) this.src.disconnect();
    this.stream = null; this.node = null; this.src = null;
  }

  get active() { return !!this.stream; }
}
