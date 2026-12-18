// Datos y utilidades compartidas.
// Cuerdas ordenadas de grave a aguda: 6ª Mi, 5ª La, 4ª Re, 3ª Sol, 2ª Si, 1ª Mi.
import { CHORDS, displayName } from './chords.js';
import { PATTERNS } from './patterns.js';
import { SONGS as RAW_SONGS } from './songs.js';

export { CHORDS, PATTERNS, displayName };

export const STRING_NAMES = ['Mi', 'La', 'Re', 'Sol', 'Si', 'Mi'];
export const STRING_MIDI = [40, 45, 50, 55, 59, 64];
export const FINGER_COLORS = { 1: '#3b6cf6', 2: '#3fae5a', 3: '#f2913d', 4: '#e2508f', 5: '#8a93ad' };
export const CHORD_HUES = [205, 145, 32, 320, 265, 50, 175, 0, 100, 235];

export const LEVELS = { 1: 'Muy fácil', 2: 'Fácil', 3: 'Intermedio', 4: 'Avanzado', 5: 'Experto' };

// Analiza una progresión escrita a mano: "Em:4 Cmaj7:4 G6 D6/9/F#:8"
export function parseProgression(text) {
  const parts = String(text).trim().split(/[\s,|]+/).filter(Boolean);
  const prog = [];
  for (const part of parts) {
    const m = part.match(/^(.+?)(?::(\d+))?$/);
    if (!m) continue;
    const name = m[1].replace('♯', '#');
    const beats = Math.max(1, Math.min(48, parseInt(m[2] || '4', 10)));
    const key = CHORDS[name] ? name : Object.keys(CHORDS).find(k => k.toLowerCase() === name.toLowerCase());
    if (!key) throw new Error(`No conozco el acorde «${name}». Disponibles: ${Object.keys(CHORDS).filter(k => !k.includes("*")).join(', ')}`);
    prog.push([key, beats]);
  }
  if (!prog.length) throw new Error('Escribe al menos un acorde.');
  return prog;
}

// Convierte cualquier canción (incluidas las guardadas con el formato antiguo) al formato con versiones y secciones.
export function normalizeSong(raw) {
  const s = { meter: 4, level: raw.difficulty || 2, ...raw };
  if (!s.versions) {
    s.versions = [{
      id: 'v', name: raw.version || 'Versión',
      patterns: raw.patterns, defaultPattern: raw.defaultPattern,
      sections: [{ id: 'prog', name: 'Progresión', prog: raw.progression }],
      form: ['prog'],
    }];
  }
  s.versions = s.versions.map(v => {
    const sections = v.sections.map(sec => ({
      ...sec,
      prog: Array.isArray(sec.prog) ? sec.prog : parseProgression(sec.prog),
    }));
    const patterns = (v.patterns || s.patterns || []).filter(p => PATTERNS[p] && PATTERNS[p].meter === s.meter);
    return {
      ...v, sections, patterns,
      defaultPattern: v.defaultPattern && patterns.includes(v.defaultPattern) ? v.defaultPattern : patterns[0],
      form: v.form || sections.map(x => x.id),
    };
  });
  return s;
}

export const SONGS = RAW_SONGS.map(normalizeSong);

export function chordNamesOf(version) {
  const set = new Set();
  version.sections.forEach(sec => sec.prog.forEach(([n]) => set.add(n)));
  return [...set];
}
