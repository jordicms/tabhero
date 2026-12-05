// Datos musicales: acordes, patrones de rasgueo y canciones.
// Cuerdas ordenadas de grave a aguda: 6ª Mi, 5ª La, 4ª Re, 3ª Sol, 2ª Si, 1ª Mi.
// frets: -1 = no tocar, 0 = al aire, n = traste. fingers: 0 = sin dedo, 1..4 = dedo.

export const STRING_NAMES = ['Mi', 'La', 'Re', 'Sol', 'Si', 'Mi'];
export const STRING_MIDI = [40, 45, 50, 55, 59, 64];

export const FINGER_NAMES = { 1: 'Índice', 2: 'Medio', 3: 'Anular', 4: 'Meñique' };

export const CHORDS = {
  'Em':      { label: 'Mi menor',                          frets: [0, 2, 2, 0, 0, 0],   fingers: [0, 1, 2, 0, 0, 0] },
  'Cmaj7':   { label: 'Do mayor séptima',                  frets: [-1, 3, 2, 0, 0, 0],  fingers: [0, 2, 1, 0, 0, 0] },
  'G6':      { label: 'Sol sexta',                         frets: [3, 2, 0, 0, 0, 0],   fingers: [2, 1, 0, 0, 0, 0] },
  'D6/9/F#': { label: 'Re sexta y novena con bajo en Fa♯', frets: [2, 0, 0, 2, 0, 0],   fingers: [1, 0, 0, 2, 0, 0] },
  'C':       { label: 'Do mayor',                          frets: [-1, 3, 2, 0, 1, 0],  fingers: [0, 3, 2, 0, 1, 0] },
  'G':       { label: 'Sol mayor',                         frets: [3, 2, 0, 0, 0, 3],   fingers: [2, 1, 0, 0, 0, 3] },
  'D':       { label: 'Re mayor',                          frets: [-1, -1, 0, 2, 3, 2], fingers: [0, 0, 0, 1, 3, 2] },
  'Am':      { label: 'La menor',                          frets: [-1, 0, 2, 2, 1, 0],  fingers: [0, 0, 2, 3, 1, 0] },
  'A':       { label: 'La mayor',                          frets: [-1, 0, 2, 2, 2, 0],  fingers: [0, 0, 1, 2, 3, 0] },
  'E':       { label: 'Mi mayor',                          frets: [0, 2, 2, 1, 0, 0],   fingers: [0, 2, 3, 1, 0, 0] },
  'Dm':      { label: 'Re menor',                          frets: [-1, -1, 0, 2, 3, 1], fingers: [0, 0, 0, 2, 3, 1] },
  'E7':      { label: 'Mi séptima',                        frets: [0, 2, 0, 1, 0, 0],   fingers: [0, 2, 0, 1, 0, 0] },
  'A7':      { label: 'La séptima',                        frets: [-1, 0, 2, 0, 2, 0],  fingers: [0, 0, 2, 0, 3, 0] },
  'Cadd9':   { label: 'Do novena añadida',                 frets: [-1, 3, 2, 0, 3, 3],  fingers: [0, 2, 1, 0, 3, 4] },
};

// Patrones de un compás de 4/4. `grid` tiene `sub` caracteres:
// D = abajo fuerte · d = abajo suave · U = arriba fuerte · u = arriba suave · - = no golpear (la mano sigue moviéndose)
export const PATTERNS = {
  basico:     { name: 'Básico',     sub: 4,  grid: 'DDDD',             desc: 'Negras: un golpe por tiempo. Para memorizar los cambios.' },
  estrofa:    { name: 'Estrofa',    sub: 8,  grid: 'D-DU-UDU',         desc: 'Corcheas: el clásico ↓ ↓↑ ↑↓↑. La mano no para nunca.' },
  estribillo: { name: 'Estribillo', sub: 8,  grid: 'DdDdDdDd',         desc: 'Ocho corcheas hacia abajo, alternando fuerte y suave.' },
  avanzado:   { name: 'Avanzado',   sub: 16, grid: 'D-D-D-DU-UD--UDU', desc: 'Semicorcheas: hay golpes separados por una sola semicorchea.' },
  balada:     { name: 'Balada',     sub: 8,  grid: 'D-D-DUDU',         desc: 'Corcheas tranquilas para canciones lentas.' },
  pop:        { name: 'Pop',        sub: 8,  grid: 'D-DU-UDU',         desc: 'Rasgueo universal de pop en 4/4.' },
  reggae:     { name: 'Reggae',     sub: 8,  grid: '-u-u-u-u',         desc: 'Contratiempo: golpes cortos hacia arriba entre los tiempos.' },
  country:    { name: 'Country',    sub: 8,  grid: 'D-DUD-DU',         desc: 'Bajo-rasgueo con aire de country.' },
  rock:       { name: 'Rock',       sub: 8,  grid: 'DDDDDDDD',         desc: 'Ocho corcheas hacia abajo con energía.' },
};

// Lista de canciones. Versiones de práctica: algunas simplificadas o transportadas.
export const SONGS = [
  {
    id: 'zombie',
    title: 'Zombie',
    artist: 'The Cranberries',
    version: 'Sonoridad original (2 dedos)',
    bpm: 82, practiceBpm: 50, difficulty: 2,
    progression: [['Em', 4], ['Cmaj7', 4], ['G6', 4], ['D6/9/F#', 4]],
    patterns: ['basico', 'estrofa', 'estribillo', 'avanzado'],
    defaultPattern: 'estrofa',
    tip: 'Cmaj7 y G6 son la misma forma desplazada una cuerda: mueve los dos dedos juntos hacia la 6ª.',
  },
  {
    id: 'zombie-simple',
    title: 'Zombie',
    artist: 'The Cranberries',
    version: 'Simplificada',
    bpm: 82, practiceBpm: 55, difficulty: 2,
    progression: [['Em', 4], ['C', 4], ['G', 4], ['D', 4]],
    patterns: ['basico', 'estrofa', 'estribillo', 'avanzado'],
    defaultPattern: 'basico',
    tip: 'Los cuatro acordes abiertos más usados del pop.',
  },
  {
    id: 'heavens-door',
    title: "Knockin' on Heaven's Door",
    artist: 'Bob Dylan',
    version: 'Versión sencilla',
    bpm: 69, practiceBpm: 55, difficulty: 2,
    progression: [['G', 4], ['D', 4], ['Am', 8], ['G', 4], ['D', 4], ['C', 8]],
    patterns: ['basico', 'balada', 'pop'],
    defaultPattern: 'balada',
    tip: 'Lenta y repetitiva: perfecta para practicar los cambios G → D.',
  },
  {
    id: 'stand-by-me',
    title: 'Stand by Me',
    artist: 'Ben E. King',
    version: 'Versión sencilla',
    bpm: 118, practiceBpm: 75, difficulty: 2,
    progression: [['G', 8], ['Em', 8], ['C', 4], ['D', 4], ['G', 8]],
    patterns: ['basico', 'pop', 'country'],
    defaultPattern: 'basico',
    tip: 'Ideal para empezar a cantar mientras tocas.',
  },
  {
    id: 'three-little-birds',
    title: 'Three Little Birds',
    artist: 'Bob Marley',
    version: 'Versión sencilla',
    bpm: 76, practiceBpm: 60, difficulty: 1,
    progression: [['A', 8], ['D', 4], ['A', 4], ['A', 8], ['E', 4], ['A', 4]],
    patterns: ['basico', 'reggae', 'pop'],
    defaultPattern: 'reggae',
    tip: 'El reggae se toca a contratiempo: golpes cortos entre los tiempos.',
  },
  {
    id: 'sweet-home',
    title: 'Sweet Home Alabama',
    artist: 'Lynyrd Skynyrd',
    version: 'Acordes básicos',
    bpm: 98, practiceBpm: 70, difficulty: 2,
    progression: [['D', 4], ['C', 4], ['G', 8]],
    patterns: ['basico', 'pop', 'rock'],
    defaultPattern: 'pop',
    tip: 'El G dura el doble: aprovecha para preparar el D.',
  },
  {
    id: 'love-me-do',
    title: 'Love Me Do',
    artist: 'The Beatles',
    version: 'Versión sencilla',
    bpm: 148, practiceBpm: 90, difficulty: 1,
    progression: [['G', 4], ['C', 4], ['G', 4], ['C', 4], ['D', 4], ['C', 4], ['G', 8]],
    patterns: ['basico', 'pop', 'rock'],
    defaultPattern: 'basico',
    tip: 'Solo tres acordes. Empieza lento: el original es rápido.',
  },
  {
    id: 'achy-breaky',
    title: 'Achy Breaky Heart',
    artist: 'Billy Ray Cyrus',
    version: 'Dos acordes',
    bpm: 122, practiceBpm: 80, difficulty: 1,
    progression: [['A', 8], ['E', 8]],
    patterns: ['basico', 'country', 'pop'],
    defaultPattern: 'country',
    tip: 'Solo dos acordes: céntrate en el ritmo.',
  },
];

// Colores asociados a cada posición dentro de la progresión.
export const CHORD_HUES = [205, 145, 32, 320, 265, 50, 175, 0];

export const FINGER_COLORS = { 1: '#3b6cf6', 2: '#3fae5a', 3: '#f2913d', 4: '#e2508f' };

// Convierte un patrón a una rejilla de 16 semicorcheas.
export function patternTo16(p) {
  const out = new Array(16).fill('');
  const step = 16 / p.sub;
  for (let i = 0; i < p.sub; i++) out[i * step] = p.grid[i];
  return out; // '' = sin evento en esta semicorchea, '-' = hueco marcado
}

// Analiza una progresión escrita a mano: "Em:4 Cmaj7:4 G6 D6/9/F#:8"
export function parseProgression(text) {
  const parts = text.trim().split(/[\s,|]+/).filter(Boolean);
  const prog = [];
  for (const part of parts) {
    const m = part.match(/^(.+?)(?::(\d+))?$/);
    if (!m) continue;
    let name = m[1].replace('♯', '#');
    const beats = Math.max(1, Math.min(32, parseInt(m[2] || '4', 10)));
    const key = Object.keys(CHORDS).find(k => k.toLowerCase() === name.toLowerCase());
    if (!key) throw new Error(`No conozco el acorde «${name}». Disponibles: ${Object.keys(CHORDS).join(', ')}`);
    prog.push([key, beats]);
  }
  if (!prog.length) throw new Error('Escribe al menos un acorde.');
  return prog;
}
