// Diagramas de acordes en SVG, con el mismo formato de la hoja de práctica:
// cuerdas en horizontal, 1ª (Mi aguda) arriba, trastes de izquierda a derecha.
// Si el acorde está por encima del 4º traste, el diagrama empieza en su traste más bajo.
import { STRING_NAMES, FINGER_COLORS } from './data.js';

const NFRETS = 4;

export function baseFretOf(chord) {
  const pos = chord.frets.filter(f => f > 0);
  if (!pos.length || Math.max(...pos) <= NFRETS) return 1;
  return Math.min(...pos);
}

// Cejilla: el dedo 1 pisando varias cuerdas en el mismo traste.
export function barreOf(chord) {
  const ones = chord.frets.map((f, s) => (chord.fingers[s] === 1 && f > 0 ? s : -1)).filter(s => s >= 0);
  if (ones.length < 2) return null;
  const fret = chord.frets[ones[0]];
  if (!ones.every(s => chord.frets[s] === fret)) return null;
  const from = Math.min(...ones), to = Math.max(...ones);
  // Solo es cejilla si todas las cuerdas intermedias están pisadas en ese traste o más arriba.
  for (let s = from; s <= to; s++) if (chord.frets[s] < fret) return null;
  return { fret, from, to };
}

export function chordSVG(chord, opts = {}) {
  const { ghost = null, labels = true } = opts;
  const base = baseFretOf(chord);
  const left = labels ? 62 : 26;
  const nutX = left + 20;
  const right = 314;
  const top = 30, bottom = 186;
  const fw = (right - nutX) / NFRETS;
  const rowY = s => top + (5 - s) * ((bottom - top) / 5);
  const col = f => f - base + 1;
  const fretCx = f => nutX + (col(f) - 0.5) * fw;
  const visible = f => f > 0 && col(f) >= 1 && col(f) <= NFRETS;

  let svg = `<svg viewBox="0 0 320 200" class="chord-svg" role="img" aria-label="Diagrama de ${chord.name || ''}">`;
  for (let i = 1; i <= NFRETS; i++) {
    svg += `<text x="${nutX + (i - 0.5) * fw}" y="16" class="cd-fretnum${base > 1 && i === 1 ? ' base' : ''}">${base + i - 1}</text>`;
  }
  for (let i = 1; i <= NFRETS; i++) {
    const x = nutX + i * fw;
    svg += `<line x1="${x}" y1="${top}" x2="${x}" y2="${bottom}" class="cd-fret"/>`;
  }
  svg += base === 1
    ? `<rect x="${nutX - 5}" y="${top - 3}" width="6" height="${bottom - top + 6}" rx="2" class="cd-nut"/>`
    : `<line x1="${nutX}" y1="${top}" x2="${nutX}" y2="${bottom}" class="cd-fret"/>`;
  for (let s = 0; s < 6; s++) {
    const y = rowY(s);
    const w = 1 + (5 - s) * 0.35;
    svg += `<line x1="${nutX}" y1="${y}" x2="${right}" y2="${y}" class="cd-string" stroke-width="${w}"/>`;
    if (labels) svg += `<text x="4" y="${y + 6}" class="cd-strname">${STRING_NAMES[s]}</text>`;
    const f = chord.frets[s];
    const mx = left + 2;
    if (f === 0) svg += `<circle cx="${mx}" cy="${y}" r="8" class="cd-open"/>`;
    if (f < 0) svg += `<g class="cd-mute"><line x1="${mx - 7}" y1="${y - 7}" x2="${mx + 7}" y2="${y + 7}"/><line x1="${mx + 7}" y1="${y - 7}" x2="${mx - 7}" y2="${y + 7}"/></g>`;
  }
  // Guía del siguiente acorde: anillos discontinuos (solo si comparte la misma zona del mástil).
  if (ghost && baseFretOf(ghost) === base) {
    for (let s = 0; s < 6; s++) {
      const f = ghost.frets[s];
      if (!visible(f) || chord.frets[s] === f) continue;
      const c = FINGER_COLORS[ghost.fingers[s]] || '#fff';
      svg += `<circle cx="${fretCx(f)}" cy="${rowY(s)}" r="15" class="cd-ghost" stroke="${c}"/>`;
      svg += `<text x="${fretCx(f)}" y="${rowY(s) + 5}" class="cd-ghost-num" fill="${c}">${ghost.fingers[s] === 5 ? 'P' : ghost.fingers[s] || ''}</text>`;
    }
  }
  const barre = barreOf(chord);
  if (barre && visible(barre.fret)) {
    const x = fretCx(barre.fret);
    const y1 = rowY(barre.to), y2 = rowY(barre.from);
    svg += `<rect x="${x - 15}" y="${y1 - 15}" width="30" height="${y2 - y1 + 30}" rx="15" fill="${FINGER_COLORS[1]}" class="cd-dot"/>`;
  }
  for (let s = 0; s < 6; s++) {
    const f = chord.frets[s];
    if (!visible(f)) continue;
    const fin = chord.fingers[s];
    if (barre && fin === 1 && f === barre.fret && s !== barre.from) continue;
    const c = FINGER_COLORS[fin] || '#ddd';
    const keep = ghost && ghost.frets[s] === f && ghost.fingers[s] === fin;
    svg += `<circle cx="${fretCx(f)}" cy="${rowY(s)}" r="15" fill="${c}" class="cd-dot${keep ? ' keep' : ''}"/>`;
    svg += `<text x="${fretCx(f)}" y="${rowY(s) + 6}" class="cd-dot-num">${fin === 5 ? 'P' : fin || ''}</text>`;
  }
  svg += '</svg>';
  return svg;
}

export function tabString(chord) {
  const multi = chord.frets.some(f => f > 9);
  return chord.frets.map(f => (f < 0 ? 'x' : f)).join(multi ? '-' : '');
}
