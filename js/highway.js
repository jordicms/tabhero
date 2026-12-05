// Autopista en perspectiva: las seis cuerdas son carriles, los rasgueos bajan hacia la línea de golpe.
import { STRING_NAMES, FINGER_COLORS } from './data.js';

const DOWN = '#4f80ff';
const UP = '#35d07f';
const P = 2.4; // fuerza de la perspectiva

export class Highway {
  constructor(canvas) {
    this.c = canvas;
    this.g = canvas.getContext('2d');
    this.vib = new Array(6).fill(0);
    this.vibPhase = 0;
    this.particles = [];
    this.popups = [];
    this.lastStep = null;
    this.flash = 0;
    this.resize();
  }

  resize() {
    const r = this.c.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    this.w = Math.max(1, r.width);
    this.h = Math.max(1, r.height);
    this.c.width = Math.round(this.w * dpr);
    this.c.height = Math.round(this.h * dpr);
    this.g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const narrow = this.w < 560;
    this.hitY = this.h * (narrow ? 0.84 : 0.85);
    this.topY = this.h * (narrow ? 0.13 : 0.07);
    this.halfW = Math.min(this.w * (narrow ? 0.42 : 0.36), Math.max(this.h * 0.55, this.w * 0.32), 380);
    // En autopistas bajas se ven menos tiempos para que no se amontonen.
    this.lookScale = Math.max(0.6, Math.min(1, this.h / 480));
    this.cx = this.w / 2 + (narrow ? this.w * 0.04 : 0);
    this.s1 = 1 / (1 + P);
  }

  scaleAt(z) { return 1 / (1 + z * P); }
  yAt(z) {
    const s = this.scaleAt(z);
    return this.hitY - (this.hitY - this.topY) * (1 - s) / (1 - this.s1);
  }
  laneU(i, lefty) {
    const k = lefty ? 5 - i : i;
    return -1 + (k + 0.5) / 3;
  }
  xAt(u, z) { return this.cx + u * this.halfW * this.scaleAt(z); }

  // Efectos al pasar un rasgueo por la línea de golpe.
  strike(strings, dir, strong, lefty, color) {
    const col = color || (dir === 'down' ? DOWN : UP);
    for (const s of strings) {
      this.vib[s] = Math.min(1.4, this.vib[s] + (strong ? 1 : 0.6));
      const x = this.xAt(this.laneU(s, lefty), 0);
      const n = strong ? 7 : 4;
      for (let i = 0; i < n; i++) {
        this.particles.push({
          x, y: this.hitY,
          vx: (Math.random() - 0.5) * 180,
          vy: -80 - Math.random() * 260,
          life: 0.5 + Math.random() * 0.4, age: 0, col,
          r: 1.5 + Math.random() * 2.5,
        });
      }
    }
    this.flash = Math.max(this.flash, strong ? 1 : 0.6);
  }

  popup(text, color, sub) {
    this.popups.push({ text, color, sub, age: 0 });
    if (this.popups.length > 4) this.popups.shift();
  }

  render(st, dt) {
    const g = this.g;
    const { w, h } = this;
    const look = st.lookBeats * this.lookScale;
    const behind = 0.18; // fracción por debajo de la línea
    const zOf = b => (b - st.beat) / look;

    // Fondo
    g.clearRect(0, 0, w, h);
    const bg = g.createRadialGradient(this.cx, this.topY, 10, this.cx, this.topY, h * 1.1);
    const cur = st.current;
    const hue = cur ? cur.hue : 220;
    bg.addColorStop(0, `hsla(${hue}, 70%, 22%, 0.55)`);
    bg.addColorStop(0.6, 'rgba(8, 10, 20, 0.0)');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    // Superficie
    const zTop = 1, zBot = -behind;
    const L = this.xAt(-1.08, zTop), R = this.xAt(1.08, zTop);
    const Lb = this.xAt(-1.08, zBot), Rb = this.xAt(1.08, zBot);
    const yT = this.yAt(zTop), yB = this.yAt(zBot);
    g.beginPath();
    g.moveTo(L, yT); g.lineTo(R, yT); g.lineTo(Rb, yB); g.lineTo(Lb, yB); g.closePath();
    const surf = g.createLinearGradient(0, yT, 0, yB);
    surf.addColorStop(0, 'rgba(20, 24, 40, 0.15)');
    surf.addColorStop(0.7, 'rgba(22, 26, 44, 0.85)');
    surf.addColorStop(1, 'rgba(16, 18, 30, 0.95)');
    g.fillStyle = surf;
    g.fill();

    // Bandas de color por acorde
    const b0 = st.beat - behind * look, b1 = st.beat + look;
    const segs = st.segmentsIn(b0, b1);
    for (const sg of segs) {
      const za = Math.max(zBot, zOf(sg.start)), zb = Math.min(zTop, zOf(sg.start + sg.beats));
      if (zb <= za) continue;
      const ya = this.yAt(za), yb = this.yAt(zb);
      g.beginPath();
      g.moveTo(this.xAt(-1.08, za), ya); g.lineTo(this.xAt(1.08, za), ya);
      g.lineTo(this.xAt(1.08, zb), yb); g.lineTo(this.xAt(-1.08, zb), yb); g.closePath();
      g.fillStyle = `hsla(${sg.hue}, 80%, 55%, ${sg.isCurrent ? 0.11 : 0.07})`;
      g.fill();
      // raíles laterales
      g.lineWidth = 3;
      g.strokeStyle = `hsla(${sg.hue}, 90%, 62%, 0.9)`;
      g.shadowColor = `hsla(${sg.hue}, 90%, 60%, 1)`;
      g.shadowBlur = 12;
      for (const u of [-1.08, 1.08]) {
        g.beginPath(); g.moveTo(this.xAt(u, za), ya); g.lineTo(this.xAt(u, zb), yb); g.stroke();
      }
      g.shadowBlur = 0;
    }

    // Llamas de racha en los laterales
    if (st.combo >= 8) {
      const k = Math.min(1, (st.combo - 8) / 24);
      const pulse = 0.6 + 0.4 * Math.sin(st.beat * Math.PI * 2);
      for (const u of [-1.08, 1.08]) {
        const grad = g.createLinearGradient(0, yT, 0, yB);
        grad.addColorStop(0, 'rgba(255,120,40,0)');
        grad.addColorStop(1, `rgba(255,${140 + 80 * k},60,${0.35 * pulse * (0.4 + k)})`);
        g.strokeStyle = grad;
        g.lineWidth = 10 + 10 * k;
        g.beginPath(); g.moveTo(this.xAt(u, 0.7), this.yAt(0.7)); g.lineTo(this.xAt(u, zBot), yB); g.stroke();
      }
    }

    // Cuerdas (carriles), con vibración cerca de la línea de golpe
    this.vibPhase += dt * 60;
    for (let s = 0; s < 6; s++) {
      const u = this.laneU(s, st.lefty);
      const amp = this.vib[s];
      const thick = 1 + (5 - s) * 0.45;
      g.strokeStyle = `rgba(210, 220, 240, ${0.28 + amp * 0.4})`;
      g.lineWidth = thick;
      g.beginPath();
      const N = 40;
      for (let i = 0; i <= N; i++) {
        const z = zTop + (zBot - zTop) * (i / N);
        let x = this.xAt(u, z);
        const y = this.yAt(z);
        if (amp > 0.01 && z < 0.35) {
          const env = Math.sin(Math.PI * Math.min(1, (0.35 - z) / (0.35 + behind)));
          x += Math.sin(i * 1.7 + this.vibPhase * (1.3 + s * 0.15)) * amp * 6 * env * this.scaleAt(z);
        }
        if (i === 0) g.moveTo(x, y); else g.lineTo(x, y);
      }
      g.stroke();
      this.vib[s] *= Math.pow(0.02, dt);
    }

    // Líneas de tiempo
    const firstBeat = Math.ceil(b0), lastBeat = Math.floor(b1);
    g.textAlign = 'right';
    for (let b = firstBeat; b <= lastBeat; b++) {
      const z = zOf(b);
      const y = this.yAt(z), s = this.scaleAt(z);
      const m = st.meter || 4;
      const inBar = ((b % m) + m) % m;
      const isBar = inBar === 0;
      const isGroup = !isBar && m >= 6 && inBar % 3 === 0;
      const fade = Math.min(1, (1 - z) * 4);
      g.strokeStyle = isBar ? `rgba(255,255,255,${0.42 * fade})` : `rgba(255,255,255,${(isGroup ? 0.26 : m >= 6 ? 0.08 : 0.13) * fade})`;
      g.lineWidth = isBar ? 2.2 * s : 1 * s;
      g.beginPath(); g.moveTo(this.xAt(-1.08, z), y); g.lineTo(this.xAt(1.08, z), y); g.stroke();
      if (b >= 0 && z > -0.05) {
        g.fillStyle = `rgba(200,210,235,${(isBar ? 0.85 : 0.5) * fade})`;
        g.font = `${isBar ? 700 : 500} ${Math.round(13 + 7 * s)}px Inter, system-ui, sans-serif`;
        g.fillText(String(inBar + 1), this.xAt(1.08, z) + (16 + 14 * s), y + 5 * s);
      }
    }
    g.textAlign = 'left';

    // Compuertas de acorde (posición de los dedos en cada carril)
    for (const sg of segs) {
      if (sg.start < b0 - 0.5 || sg.start > b1) continue;
      const z = zOf(sg.start);
      if (z < zBot - 0.02) continue;
      const y = this.yAt(z), s = this.scaleAt(z);
      const fade = Math.min(1, (1 - z) * 5);
      g.globalAlpha = fade * (z < 0 ? Math.max(0, 1 + z / behind) : 1);
      // línea de cambio
      g.strokeStyle = `hsla(${sg.hue}, 95%, 65%, 1)`;
      g.shadowColor = `hsla(${sg.hue}, 95%, 60%, 1)`;
      g.shadowBlur = 18;
      g.lineWidth = 4 * s;
      g.beginPath(); g.moveTo(this.xAt(-1.08, z), y); g.lineTo(this.xAt(1.08, z), y); g.stroke();
      g.shadowBlur = 0;
      // cartel de sección
      if (sg.sectionStart) {
        const bs = Math.round(11 + 9 * s);
        g.font = `800 ${bs}px Inter, system-ui, sans-serif`;
        const label = sg.sectionStart.toUpperCase();
        const tw = g.measureText(label).width;
        const by = y - (this.w < 560 ? 40 : 30) * s - 10;
        g.fillStyle = 'rgba(255,255,255,0.92)';
        roundRect(g, this.cx - tw / 2 - 10 * s - 4, by - bs, tw + 20 * s + 8, bs * 1.5, bs * 0.75);
        g.fill();
        g.fillStyle = '#0a0c16';
        g.textAlign = 'center';
        g.fillText(label, this.cx, by + bs * 0.12);
        g.textAlign = 'left';
      }
      // nombre
      const fs = Math.round(this.w < 560 ? 12 + 14 * s : 16 + 26 * s);
      g.font = `800 ${fs}px Inter, system-ui, sans-serif`;
      g.fillStyle = `hsla(${sg.hue}, 95%, 72%, 1)`;
      const xl = this.xAt(-1.08, z) - 12 * s;
      if (xl - g.measureText(sg.display).width < 6) {
        // Sin sitio a la izquierda (móvil): el nombre va encima de la compuerta.
        g.textAlign = 'left';
        g.shadowColor = 'rgba(0,0,0,0.9)'; g.shadowBlur = 8;
        g.fillText(sg.display, this.xAt(-1.0, z), y - 16 * s - 4);
        g.shadowBlur = 0;
      } else {
        g.textAlign = 'right';
        g.fillText(sg.display, xl, y + fs * 0.35);
      }
      g.textAlign = 'center';
      // gemas
      for (let i = 0; i < 6; i++) {
        const f = sg.chord.frets[i];
        const x = this.xAt(this.laneU(i, st.lefty), z);
        const r = 11 * s + 3;
        if (f > 0) {
          const col = FINGER_COLORS[sg.chord.fingers[i]] || '#ccc';
          g.fillStyle = col;
          g.shadowColor = col; g.shadowBlur = 10 * s;
          g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
          g.shadowBlur = 0;
          g.fillStyle = '#fff';
          g.font = `800 ${Math.round(r * 1.25)}px Inter, system-ui, sans-serif`;
          g.fillText(String(f), x, y + r * 0.44);
        } else if (f === 0) {
          g.strokeStyle = 'rgba(255,255,255,0.85)';
          g.lineWidth = 2 * s + 0.5;
          g.beginPath(); g.arc(x, y, r * 0.72, 0, Math.PI * 2); g.stroke();
        } else {
          g.strokeStyle = 'rgba(255,90,90,0.9)';
          g.lineWidth = 2.5 * s + 0.5;
          const k = r * 0.6;
          g.beginPath(); g.moveTo(x - k, y - k); g.lineTo(x + k, y + k); g.moveTo(x + k, y - k); g.lineTo(x - k, y + k); g.stroke();
        }
      }
      g.textAlign = 'left';
      g.globalAlpha = 1;
    }

    // Rasgueos (de lejos a cerca)
    const sFirst = Math.ceil(b0 * 4), sLast = Math.floor(b1 * 4);
    for (let step = sLast; step >= sFirst; step--) {
      if (step < 0) continue;
      const ev = st.eventAt(step);
      if (!ev) continue;
      const z = zOf(step / 4);
      const y = this.yAt(z), s = this.scaleAt(z);
      const fade = Math.min(1, (1 - z) * 5);
      const past = z < 0;
      const judged = st.hits.get(step);
      let alpha = fade * (past ? Math.max(0, 1 + z / behind) * 0.6 : 1);
      if (judged && past) alpha *= 0.3;
      if (alpha <= 0.01) continue;
      g.globalAlpha = alpha;

      if (ev.ch === '-') {
        // hueco: la mano sigue moviéndose sin tocar
        const x = this.cx;
        g.strokeStyle = 'rgba(200,210,240,0.35)';
        g.lineWidth = 2 * s;
        const k = 5 * s + 1;
        const d = ev.motion === 'down' ? 1 : -1;
        g.beginPath(); g.moveTo(x - k, y - k * 0.5 * d); g.lineTo(x, y + k * 0.5 * d); g.lineTo(x + k, y - k * 0.5 * d); g.stroke();
        g.globalAlpha = 1;
        continue;
      }

      if (ev.kind === 'pick') {
        // notas de arpegio: una gema por cuerda con su traste, como en una tablatura
        for (const i of ev.strings) {
          const x = this.xAt(this.laneU(i, st.lefty), z);
          const f = ev.chord.frets[i];
          const fin = ev.chord.fingers[i];
          const c = judged ? judged.color : (f > 0 ? (FINGER_COLORS[fin] || '#cfd6ea') : '#e9edf8');
          const r = 12 * s + 4;
          g.shadowColor = c; g.shadowBlur = 12 * s;
          g.fillStyle = f > 0 ? c : '#0d1020';
          g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
          g.shadowBlur = 0;
          g.lineWidth = 2.5 * s + 1;
          g.strokeStyle = c;
          g.stroke();
          g.fillStyle = f > 0 ? '#fff' : '#e9edf8';
          g.font = `800 ${Math.round(r * 1.15)}px Inter, system-ui, sans-serif`;
          g.textAlign = 'center';
          g.fillText(String(f), x, y + r * 0.4);
          g.textAlign = 'left';
        }
        g.globalAlpha = 1;
        continue;
      }

      const strong = ev.strong;
      const col = judged ? judged.color : (ev.dir === 'down' ? DOWN : UP);
      const xs = ev.strings.map(i => this.xAt(this.laneU(i, st.lefty), z));
      const xa = Math.min(...xs), xb = Math.max(...xs);
      const pad = 14 * s;
      // barra con degradado en el sentido del rasgueo
      const lowFirst = ev.dir === 'down';
      const xStart = this.xAt(this.laneU(lowFirst ? ev.strings[0] : ev.strings[ev.strings.length - 1], st.lefty), z);
      const xEnd = this.xAt(this.laneU(lowFirst ? ev.strings[ev.strings.length - 1] : ev.strings[0], st.lefty), z);
      const grad = g.createLinearGradient(xStart, 0, xEnd, 0);
      grad.addColorStop(0, hexA(col, 0.25));
      grad.addColorStop(1, hexA(col, 1));
      const bh = (strong ? 12 : 7) * s + 2;
      g.fillStyle = grad;
      g.shadowColor = col; g.shadowBlur = strong ? 14 * s : 6 * s;
      roundRect(g, xa - pad, y - bh / 2, xb - xa + pad * 2, bh, bh / 2);
      g.fill();
      g.shadowBlur = 0;
      // gema con flecha
      const gx = (xa + xb) / 2;
      const r = (strong ? 17 : 13) * s + 3;
      g.fillStyle = '#0d1020';
      g.beginPath(); g.arc(gx, y, r, 0, Math.PI * 2); g.fill();
      g.lineWidth = 3 * s + 1;
      g.strokeStyle = col;
      g.stroke();
      drawArrow(g, gx, y, r * 0.62, ev.dir, col, s);
      g.globalAlpha = 1;
    }

    // Línea de golpe
    const beatFrac = st.beat - Math.floor(st.beat);
    const pulse = st.playing && st.countBeat >= 0 ? Math.pow(1 - beatFrac, 3) : 0;
    this.flash *= Math.pow(0.004, dt);
    const glow = 0.45 + pulse * 0.35 + this.flash * 0.4;
    const hl = this.xAt(-1.12, 0), hr = this.xAt(1.12, 0);
    g.strokeStyle = `rgba(255,255,255,${glow})`;
    g.shadowColor = `hsla(${hue}, 100%, 70%, 1)`;
    g.shadowBlur = 20 + 25 * (pulse + this.flash);
    g.lineWidth = 4;
    g.beginPath(); g.moveTo(hl, this.hitY); g.lineTo(hr, this.hitY); g.stroke();
    g.shadowBlur = 0;
    // etiquetas de cuerda
    g.textAlign = 'center';
    g.font = `600 ${this.w < 560 ? 11 : 12}px Inter, system-ui, sans-serif`;
    for (let s = 0; s < 6; s++) {
      const x = this.xAt(this.laneU(s, st.lefty), 0);
      g.fillStyle = 'rgba(14,16,28,0.95)';
      g.beginPath(); g.arc(x, this.hitY, 9, 0, Math.PI * 2); g.fill();
      g.strokeStyle = `rgba(255,255,255,${0.35 + this.vib[s] * 0.5})`;
      g.lineWidth = 2;
      g.stroke();
      g.fillStyle = 'rgba(220,226,245,0.75)';
      g.fillText(`${6 - s}ª`, x, this.hitY + 28);
      g.fillStyle = 'rgba(220,226,245,0.45)';
      g.fillText(STRING_NAMES[s], x, this.hitY + 43);
    }
    g.textAlign = 'left';

    // Detectar rasgueos que cruzan la línea → efectos
    const nowStep = Math.floor(st.beat * 4 + 1e-6);
    if (this.lastStep !== null && st.playing && nowStep > this.lastStep) {
      for (let k = this.lastStep + 1; k <= nowStep && k - this.lastStep < 8; k++) {
        if (k < 0) continue;
        const ev = st.eventAt(k);
        if (ev && ev.ch !== '-') {
          const j = st.hits.get(k);
          const pc = ev.kind === 'pick' ? (FINGER_COLORS[ev.chord.fingers[ev.strings[0]]] || '#e9edf8') : null;
          this.strike(ev.strings, ev.dir, ev.strong, st.lefty, (j && j.color) || pc);
        }
      }
    }
    this.lastStep = st.playing ? nowStep : null;

    // Partículas
    for (const p of this.particles) {
      p.age += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt;
      const a = Math.max(0, 1 - p.age / p.life);
      g.fillStyle = hexA(p.col, a);
      g.beginPath(); g.arc(p.x, p.y, p.r, 0, Math.PI * 2); g.fill();
    }
    this.particles = this.particles.filter(p => p.age < p.life);

    // Valoraciones
    g.textAlign = 'center';
    this.popups.forEach((p, i) => {
      p.age += dt;
      const a = Math.max(0, 1 - p.age / 0.9);
      const y = this.hitY - 70 - p.age * 50 - (this.popups.length - 1 - i) * 4;
      const sc = 1 + Math.max(0, 0.25 - p.age) * 1.2;
      g.globalAlpha = a;
      g.font = `900 ${Math.round(26 * sc)}px Inter, system-ui, sans-serif`;
      g.fillStyle = p.color;
      g.shadowColor = p.color; g.shadowBlur = 16;
      g.fillText(p.text, this.cx, y);
      g.shadowBlur = 0;
      if (p.sub) {
        g.font = '600 13px Inter, system-ui, sans-serif';
        g.fillStyle = 'rgba(230,235,255,0.8)';
        g.fillText(p.sub, this.cx, y + 20);
      }
    });
    g.globalAlpha = 1;
    this.popups = this.popups.filter(p => p.age < 0.9);

    // Cuenta atrás
    if (st.playing && st.countBeat < 0) {
      const n = Math.floor(st.countBeat) + (st.meter || 4) + 1;
      const frac = st.countBeat - Math.floor(st.countBeat);
      const sc = 1 + (1 - frac) * 0.5;
      g.globalAlpha = 0.25 + 0.75 * (1 - frac);
      g.font = `900 ${Math.round(Math.min(w, h) * 0.22 * sc)}px Inter, system-ui, sans-serif`;
      g.fillStyle = '#fff';
      g.shadowColor = `hsla(${hue}, 100%, 65%, 1)`; g.shadowBlur = 40;
      g.fillText(String(n), this.cx, h * 0.45);
      g.shadowBlur = 0;
      g.globalAlpha = 1;
      g.font = '700 16px Inter, system-ui, sans-serif';
      g.fillStyle = 'rgba(230,235,255,0.85)';
      g.fillText(`Prepárate: ${st.firstName}`, this.cx, h * 0.45 + Math.min(w, h) * 0.1);
    }
    g.textAlign = 'left';
  }
}

function drawArrow(g, x, y, r, dir, col, s) {
  const d = dir === 'down' ? 1 : -1;
  g.strokeStyle = col;
  g.lineWidth = 3 * s + 1.2;
  g.lineCap = 'round';
  g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(x, y - r * d);
  g.lineTo(x, y + r * d);
  g.moveTo(x - r * 0.65, y + r * 0.3 * d);
  g.lineTo(x, y + r * d);
  g.lineTo(x + r * 0.65, y + r * 0.3 * d);
  g.stroke();
  g.lineCap = 'butt';
}

function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

function hexA(hex, a) {
  if (hex.startsWith('hsl') || hex.startsWith('rgb')) return hex;
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
}
