// Diagramas de acordes en SVG, con el mismo formato de la hoja de práctica:
// cuerdas en horizontal, 1ª (Mi aguda) arriba, trastes de izquierda a derecha.
import { STRING_NAMES, FINGER_COLORS } from './data.js';

const NFRETS = 4;

export function chordSVG(chord, opts = {}) {
  const { ghost = null, labels = true, flash = false } = opts;
  const left = labels ? 62 : 26;
  const nutX = left + 20;
  const right = 314;
  const top = 30, bottom = 186;
  const fw = (right - nutX) / NFRETS;
  const rowY = s => top + (5 - s) * ((bottom - top) / 5);
  const fretCx = f => nutX + (f - 0.5) * fw;

  let svg = `<svg viewBox="0 0 320 200" class="chord-svg${flash ? ' flash' : ''}" role="img" aria-label="Diagrama de ${chord.name || ''}">`;
  // números de traste
  for (let f = 1; f <= NFRETS; f++) {
    svg += `<text x="${fretCx(f)}" y="16" class="cd-fretnum">${f}</text>`;
  }
  // trastes
  for (let f = 1; f <= NFRETS; f++) {
    const x = nutX + f * fw;
    svg += `<line x1="${x}" y1="${top}" x2="${x}" y2="${bottom}" class="cd-fret"/>`;
  }
  // cejuela
  svg += `<rect x="${nutX - 5}" y="${top - 3}" width="6" height="${bottom - top + 6}" rx="2" class="cd-nut"/>`;
  // cuerdas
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
  // guía del siguiente acorde: anillos discontinuos
  if (ghost) {
    for (let s = 0; s < 6; s++) {
      const f = ghost.frets[s];
      if (f > 0 && f <= NFRETS) {
        const same = chord.frets[s] === f;
        if (same) continue;
        const col = FINGER_COLORS[ghost.fingers[s]] || '#fff';
        svg += `<circle cx="${fretCx(f)}" cy="${rowY(s)}" r="15" class="cd-ghost" stroke="${col}"/>`;
        svg += `<text x="${fretCx(f)}" y="${rowY(s) + 5}" class="cd-ghost-num" fill="${col}">${ghost.fingers[s] || ''}</text>`;
      }
    }
  }
  // dedos
  for (let s = 0; s < 6; s++) {
    const f = chord.frets[s];
    if (f > 0 && f <= NFRETS) {
      const fin = chord.fingers[s];
      const col = FINGER_COLORS[fin] || '#ddd';
      const keep = ghost && ghost.frets[s] === f && ghost.fingers[s] === fin;
      svg += `<circle cx="${fretCx(f)}" cy="${rowY(s)}" r="15" fill="${col}" class="cd-dot${keep ? ' keep' : ''}"/>`;
      svg += `<text x="${fretCx(f)}" y="${rowY(s) + 6}" class="cd-dot-num">${fin || ''}</text>`;
    }
  }
  svg += '</svg>';
  return svg;
}

export function tabString(chord) {
  return chord.frets.map(f => (f < 0 ? 'x' : f)).join('');
}
