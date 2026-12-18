// Canciones. Versiones de práctica: simplificadas y con rasgueos aproximados, no transcripciones exactas.
//
// Formato:
// { id, title, artist, level (1–5), bpm, meter (3, 4, 6 o 12), beatNote?, tuning?, capo?, tip?, note?,
//   versions: [{ id, name, desc?, capo?, patterns: [...], defaultPattern?,
//                sections: [{ id, name, prog: 'Em:4 C:4', pattern? }], form: [ids de sección] }] }
// `pattern` en una sección es el rasgueo sugerido cuando se elige «Por sección».

const x = (prog, n) => Array(n).fill(prog).join(' ');
const PENDIENTE = 'Partes marcadas «por confirmar»: las fuentes no coinciden; revísalas de oído.';

export const SONGS = [
  {
    id: 'zombie', title: 'Zombie', artist: 'The Cranberries', level: 2, bpm: 82, practiceBpm: 50, meter: 4,
    versions: [
      {
        id: 'profe', name: 'Del profe', desc: 'Em · G · D/F♯: el bajo baja Sol → Fa♯ → Mi y vuelve a empezar.',
        patterns: ['basico', 'estrofa', 'estribillo', 'avanzado'], defaultPattern: 'basico',
        sections: [
          { id: 'estrofa', name: 'Estrofa', prog: 'Em:4 G:4 D/F#:4', pattern: 'estrofa' },
          { id: 'estribillo', name: 'Estribillo', prog: 'Em:4 G:4 D/F#:4', pattern: 'estribillo' },
        ],
        form: ['estrofa', 'estrofa', 'estribillo', 'estribillo'],
      },
      {
        id: 'original', name: 'Sonoridad original', desc: 'Em · Cmaj7 · G6 · D6/9/F♯ con solo dos dedos. Cmaj7 y G6 son la misma forma desplazada una cuerda: mueve los dos dedos juntos hacia la 6ª.',
        patterns: ['basico', 'estrofa', 'estribillo', 'avanzado'], defaultPattern: 'estrofa',
        sections: [
          { id: 'estrofa', name: 'Estrofa', prog: 'Em:4 Cmaj7:4 G6:4 D6/9/F#:4', pattern: 'estrofa' },
          { id: 'estribillo', name: 'Estribillo', prog: 'Em:4 Cmaj7:4 G6:4 D6/9/F#:4', pattern: 'estribillo' },
        ],
        form: ['estrofa', 'estrofa', 'estribillo', 'estribillo'],
      },
      {
        id: 'facil', name: 'Principiante', desc: 'Los cuatro acordes abiertos básicos: Em · C · G · D.',
        patterns: ['basico', 'estrofa', 'estribillo', 'avanzado'], defaultPattern: 'basico',
        sections: [
          { id: 'estrofa', name: 'Estrofa', prog: 'Em:4 C:4 G:4 D:4', pattern: 'estrofa' },
          { id: 'estribillo', name: 'Estribillo', prog: 'Em:4 C:4 G:4 D:4', pattern: 'estribillo' },
        ],
        form: ['estrofa', 'estrofa', 'estribillo', 'estribillo'],
      },
    ],
  },
  {
    id: 'heavens-door', title: "Knockin' on Heaven's Door", artist: 'Bob Dylan', level: 1, bpm: 69, practiceBpm: 55, meter: 4,
    tip: 'Lenta y repetitiva: perfecta para practicar los cambios G → D.',
    versions: [{
      id: 'v', name: 'Original', patterns: ['basico', 'balada', 'pop', 'arpegio'], defaultPattern: 'balada',
      sections: [
        { id: 'estrofa', name: 'Estrofa', prog: 'G:4 D:4 Am:8 G:4 D:4 C:8' },
        { id: 'estribillo', name: 'Estribillo', prog: 'G:4 D:4 Am:8 G:4 D:4 C:8' },
      ],
      form: ['estrofa', 'estribillo'],
    }],
  },
  {
    id: 'stand-by-me', title: 'Stand by Me', artist: 'Ben E. King', level: 1, bpm: 118, practiceBpm: 75, meter: 4,
    tip: 'Ideal para empezar a cantar mientras tocas.',
    versions: [{
      id: 'v', name: 'Versión sencilla', patterns: ['basico', 'pop', 'country'], defaultPattern: 'basico',
      sections: [{ id: 'prog', name: 'Progresión', prog: 'G:8 Em:8 C:4 D:4 G:8' }],
    }],
  },
  {
    id: 'three-little-birds', title: 'Three Little Birds', artist: 'Bob Marley', level: 1, bpm: 76, practiceBpm: 60, meter: 4,
    tip: 'El reggae se toca a contratiempo: golpes cortos entre los tiempos.',
    versions: [{
      id: 'v', name: 'Versión sencilla', patterns: ['basico', 'reggae', 'pop'], defaultPattern: 'reggae',
      sections: [{ id: 'prog', name: 'Progresión', prog: 'A:8 D:4 A:4 A:8 E:4 A:4' }],
    }],
  },
  {
    id: 'sweet-home', title: 'Sweet Home Alabama', artist: 'Lynyrd Skynyrd', level: 2, bpm: 98, practiceBpm: 70, meter: 4,
    tip: 'El G dura el doble: aprovecha para preparar el D.',
    versions: [{
      id: 'v', name: 'Acordes básicos', patterns: ['basico', 'pop', 'rock'], defaultPattern: 'pop',
      sections: [{ id: 'prog', name: 'Progresión', prog: 'D:4 C:4 G:8' }],
    }],
  },
  {
    id: 'love-me-do', title: 'Love Me Do', artist: 'The Beatles', level: 1, bpm: 148, practiceBpm: 90, meter: 4,
    tip: 'Solo tres acordes. Empieza lento: el original es rápido.',
    versions: [{
      id: 'v', name: 'Versión sencilla', patterns: ['basico', 'pop', 'rock'], defaultPattern: 'basico',
      sections: [{ id: 'prog', name: 'Progresión', prog: 'G:4 C:4 G:4 C:4 D:4 C:4 G:8' }],
    }],
  },
  {
    id: 'achy-breaky', title: 'Achy Breaky Heart', artist: 'Billy Ray Cyrus', level: 1, bpm: 122, practiceBpm: 80, meter: 4,
    tip: 'Solo dos acordes: céntrate en el ritmo.',
    versions: [{
      id: 'v', name: 'Dos acordes', patterns: ['basico', 'country', 'pop'], defaultPattern: 'country',
      sections: [{ id: 'prog', name: 'Progresión', prog: 'A:8 E:8' }],
    }],
  },
  // ===================== Lista de Jordi =====================
  {
    id: 'wonderwall', title: 'Wonderwall', artist: 'Oasis', level: 2, bpm: 87, practiceBpm: 65, meter: 4, capo: 2,
    tip: 'Los dedos 3 y 4 se quedan fijos en el 3er traste de la 2ª y la 1ª cuerda en casi todos los acordes.',
    versions: [
      {
        id: 'original', name: 'Original', desc: 'Formas del disco con cejilla (capo) en el 2º traste.',
        patterns: ['wonderwall', 'semis', 'pop', 'basico'], defaultPattern: 'wonderwall',
        sections: [
          { id: 'intro', name: 'Intro', prog: x('Em7:2 G*:2 Dsus4:2 A7sus4:2', 4) },
          { id: 'estrofa', name: 'Estrofa', prog: x('Em7:2 G*:2 Dsus4:2 A7sus4:2', 4) },
          { id: 'pre', name: 'Pre-estribillo', prog: 'Cadd9:2 Dsus4:2 Em7:4 Cadd9:2 Dsus4:2 Em7:4 Cadd9:2 Dsus4:2 G*:2 Dsus4/F#:1 Em7:1 A7sus4:8' },
          { id: 'estribillo', name: 'Estribillo', prog: x('Cadd9:2 Em7:2 G*:2 Em7:2', 4) },
        ],
        form: ['intro', 'estrofa', 'pre', 'intro', 'estrofa', 'pre', 'estribillo', 'intro', 'pre', 'estribillo', 'estribillo'],
      },
      {
        id: 'facil', name: 'Principiante', capo: 2, desc: 'Acordes básicos (Em, G, D, A, C) con la misma cejilla: suena igual que el disco.',
        patterns: ['pop', 'basico', 'wonderwall'], defaultPattern: 'pop',
        sections: [
          { id: 'intro', name: 'Intro', prog: x('Em:2 G:2 D:2 A:2', 4) },
          { id: 'estrofa', name: 'Estrofa', prog: x('Em:2 G:2 D:2 A:2', 4) },
          { id: 'pre', name: 'Pre-estribillo', prog: 'C:2 D:2 Em:4 C:2 D:2 Em:4 C:2 D:2 G:2 D:2 A:8' },
          { id: 'estribillo', name: 'Estribillo', prog: x('C:2 Em:2 G:2 Em:2', 4) },
        ],
        form: ['intro', 'estrofa', 'pre', 'intro', 'estrofa', 'pre', 'estribillo', 'intro', 'pre', 'estribillo', 'estribillo'],
      },
    ],
  },
  {
    id: 'she', title: 'She', artist: 'Green Day', level: 2, bpm: 92, practiceBpm: 70, meter: 4, tuning: 'medio tono abajo',
    tip: 'Contado a medio tiempo: corcheas hacia abajo constantes, como en el punk.',
    note: 'Para tocar encima del disco, afina medio tono abajo.',
    versions: [
      {
        id: 'abiertos', name: 'Acordes abiertos', patterns: ['rock', 'basico', 'pop'], defaultPattern: 'rock',
        sections: [
          { id: 'estrofa', name: 'Estrofa', prog: x('G:2 D:2 C:2 G:2', 2) },
          { id: 'estribillo', name: 'Estribillo', prog: x('D:2 C:2 G:4', 2) + ' C:1 G:1 C:1 G:1 C:1 G:1 D:2' },
        ],
        form: ['estrofa', 'estrofa', 'estribillo', 'estrofa', 'estrofa', 'estribillo', 'estrofa', 'estribillo'],
      },
      {
        id: 'quintas', name: 'Quintas (eléctrica)', desc: 'Power chords de dos dedos, como en la grabación.', patterns: ['rock', 'basico'], defaultPattern: 'rock',
        sections: [
          { id: 'estrofa', name: 'Estrofa', prog: x('G5:2 D5:2 C5:2 G5:2', 2) },
          { id: 'estribillo', name: 'Estribillo', prog: x('D5:2 C5:2 G5:4', 2) + ' C5:1 G5:1 C5:1 G5:1 C5:1 G5:1 D5:2' },
        ],
        form: ['estrofa', 'estrofa', 'estribillo', 'estrofa', 'estrofa', 'estribillo', 'estrofa', 'estribillo'],
      },
    ],
  },
  {
    id: 'boulevard', title: 'Boulevard of Broken Dreams', artist: 'Green Day', level: 2, bpm: 84, practiceBpm: 65, meter: 4, capo: 1,
    tip: 'En la estrofa, corcheas hacia abajo; en el estribillo, abre el rasgueo.',
    versions: [{
      id: 'v', name: 'Cejilla 1º', patterns: ['rock', 'pop', 'basico'], defaultPattern: 'rock',
      sections: [
        { id: 'intro', name: 'Intro', prog: x('Em:4 G:4 D:4 A:4', 2), pattern: 'rock' },
        { id: 'estrofa', name: 'Estrofa', prog: x('Em:4 G:4 D:4 A:4', 4), pattern: 'rock' },
        { id: 'estribillo', name: 'Estribillo', prog: x('C:4 G:4 D:4 Em:4', 3) + ' C:4 G:4 D:4 B7:4', pattern: 'pop' },
        { id: 'interludio', name: 'Interludio / solo', prog: x('Em:4 G:4 D:4 A:4', 2), pattern: 'rock' },
      ],
      form: ['intro', 'estrofa', 'estribillo', 'interludio', 'estrofa', 'estribillo', 'interludio', 'estribillo'],
    }],
  },
  {
    id: 'losing-my-religion', title: 'Losing My Religion', artist: 'R.E.M.', level: 3, bpm: 125, practiceBpm: 85, meter: 4,
    tip: 'El riff famoso es de mandolina; aquí tocas el acompañamiento de guitarra.',
    versions: [
      {
        id: 'original', name: 'Original', patterns: ['pop', 'semis', 'basico'], defaultPattern: 'pop',
        sections: [
          { id: 'intro', name: 'Intro', prog: 'F:8 Am:8 F:8 Am:4 G:4' },
          { id: 'estrofa', name: 'Estrofa', prog: 'Am:8 Em:8 Am:8 Em:8 Dm:8 G:8' },
          { id: 'estribillo', name: 'Estribillo', prog: x('F:4 Dm:4 G:4 Am:4', 2) },
        ],
        form: ['intro', 'estrofa', 'estrofa', 'estribillo', 'intro', 'estrofa', 'estribillo', 'estribillo', 'intro'],
      },
      {
        id: 'facil', name: 'Principiante', desc: 'Fmaj7 en lugar de la cejilla de F.', patterns: ['pop', 'basico'], defaultPattern: 'basico',
        sections: [
          { id: 'intro', name: 'Intro', prog: 'Fmaj7:8 Am:8 Fmaj7:8 Am:4 G:4' },
          { id: 'estrofa', name: 'Estrofa', prog: 'Am:8 Em:8 Am:8 Em:8 Dm:8 G:8' },
          { id: 'estribillo', name: 'Estribillo', prog: x('Fmaj7:4 Dm:4 G:4 Am:4', 2) },
        ],
        form: ['intro', 'estrofa', 'estrofa', 'estribillo', 'intro', 'estrofa', 'estribillo', 'estribillo', 'intro'],
      },
    ],
  },
  {
    id: 'corazon-de-mimbre', title: 'Corazón de mimbre', artist: 'Marea', level: 2, bpm: 90, practiceBpm: 65, meter: 4,
    tip: 'Rasgueo de acordes llenos; en la intro hay un punteo por encima que aquí no se incluye.',
    note: 'El estribillo varía entre fuentes.',
    versions: [
      {
        id: 'original', name: 'Original', patterns: ['estrofa', 'rock', 'basico'], defaultPattern: 'estrofa',
        sections: [
          { id: 'intro', name: 'Intro', prog: 'Am:4 F:4 G:4 E:4 F:4 G:4 Am:4' },
          { id: 'estrofa', name: 'Estrofa', prog: x('Am:4 F:4 G:4 E:4', 2) },
          { id: 'estribillo', name: 'Estribillo', prog: 'F:4 G:4 Am:4 Em:4 F:4 G:4 Am:4' },
          { id: 'final', name: 'Final', prog: 'Am:4 C:4 G:4 F:4 Am:8' },
        ],
        form: ['intro', 'estrofa', 'estribillo', 'intro', 'estrofa', 'estribillo', 'estribillo', 'final'],
      },
      {
        id: 'facil', name: 'Principiante', desc: 'Fmaj7 en lugar de la cejilla de F.', patterns: ['estrofa', 'basico'], defaultPattern: 'basico',
        sections: [
          { id: 'intro', name: 'Intro', prog: 'Am:4 Fmaj7:4 G:4 E:4 Fmaj7:4 G:4 Am:4' },
          { id: 'estrofa', name: 'Estrofa', prog: x('Am:4 Fmaj7:4 G:4 E:4', 2) },
          { id: 'estribillo', name: 'Estribillo', prog: 'Fmaj7:4 G:4 Am:4 Em:4 Fmaj7:4 G:4 Am:4' },
          { id: 'final', name: 'Final', prog: 'Am:4 C:4 G:4 Fmaj7:4 Am:8' },
        ],
        form: ['intro', 'estrofa', 'estribillo', 'intro', 'estrofa', 'estribillo', 'estribillo', 'final'],
      },
    ],
  },
  {
    id: 'ya-no-existe-la-vida', title: 'Ya no existe la vida', artist: 'Platero y Tú', level: 2, bpm: 176, practiceBpm: 120, meter: 4,
    tip: 'Rock and roll rápido: empieza a negras y, cuando vaya solo, sube el tempo.',
    note: 'Tonalidad según los cancioneros (Sol); algún análisis automático dice Do. Estructura aproximada.',
    versions: [
      {
        id: 'original', name: 'Original', patterns: ['basico', 'estrofa', 'blancas'], defaultPattern: 'basico',
        sections: [
          { id: 'intro', name: 'Intro', prog: x('G:4 Bm:4 C:4 D:4', 2) },
          { id: 'estrofa', name: 'Estrofa', prog: 'G:4 Bm:4 C:4 D:4 C:4 Em:4 C:4 Em:4 G:4 Bm:4 C:4 D:4' },
        ],
        form: ['intro', 'estrofa', 'intro', 'estrofa', 'intro', 'estrofa', 'intro'],
      },
      {
        id: 'facil', name: 'Principiante', desc: 'Bm7 abierto en lugar de la cejilla de Bm.', patterns: ['basico', 'blancas'], defaultPattern: 'blancas',
        sections: [
          { id: 'intro', name: 'Intro', prog: x('G:4 Bm7:4 C:4 D:4', 2) },
          { id: 'estrofa', name: 'Estrofa', prog: 'G:4 Bm7:4 C:4 D:4 C:4 Em:4 C:4 Em:4 G:4 Bm7:4 C:4 D:4' },
        ],
        form: ['intro', 'estrofa', 'intro', 'estrofa', 'intro', 'estrofa', 'intro'],
      },
    ],
  },
  {
    id: 'la-vereda', title: 'La vereda de la puerta de atrás', artist: 'Extremoduro', level: 2, bpm: 141, practiceBpm: 95, meter: 4,
    tip: 'El bucle Am–G–F–G de la intro vuelve al final: es lo primero que hay que soltar.',
    note: PENDIENTE,
    versions: [
      {
        id: 'original', name: 'Original', patterns: ['rock', 'estrofa', 'basico'], defaultPattern: 'rock',
        sections: [
          { id: 'intro', name: 'Intro', prog: x('Am:4 G:4 F:4 G:4', 4) },
          { id: 'estrofa', name: 'Estrofa', prog: x('F:4 G:4 Am:8', 2) },
          { id: 'estribillo', name: 'Estribillo (por confirmar)', prog: x('G:4 Em:4 Bm:4 C:4', 2) },
        ],
        form: ['intro', 'estrofa', 'estribillo', 'intro', 'estrofa', 'estribillo', 'intro'],
      },
      {
        id: 'facil', name: 'Principiante', desc: 'Fmaj7 y Bm7 sin cejilla.', patterns: ['estrofa', 'basico'], defaultPattern: 'basico',
        sections: [
          { id: 'intro', name: 'Intro', prog: x('Am:4 G:4 Fmaj7:4 G:4', 4) },
          { id: 'estrofa', name: 'Estrofa', prog: x('Fmaj7:4 G:4 Am:8', 2) },
          { id: 'estribillo', name: 'Estribillo (por confirmar)', prog: x('G:4 Em:4 Bm7:4 C:4', 2) },
        ],
        form: ['intro', 'estrofa', 'estribillo', 'intro', 'estrofa', 'estribillo', 'intro'],
      },
    ],
  },
  {
    id: 'el-peligro', title: 'El peligro', artist: 'Revólver (por confirmar)', level: 2, bpm: 96, practiceBpm: 70, meter: 4, capo: 2,
    tip: 'Cuatro acordes que se repiten en casi toda la canción.',
    note: 'Artista y tempo por confirmar; el tempo es aproximado.',
    versions: [
      {
        id: 'original', name: 'Cejilla 2º', patterns: ['pop', 'balada', 'basico'], defaultPattern: 'pop',
        sections: [{ id: 'prog', name: 'Progresión', prog: x('D:4 Bm:4 Em7:4 G:4', 2) }],
      },
      {
        id: 'facil', name: 'Principiante', capo: 2, desc: 'Bm7 abierto en lugar de la cejilla.', patterns: ['basico', 'balada'], defaultPattern: 'basico',
        sections: [{ id: 'prog', name: 'Progresión', prog: x('D:4 Bm7:4 Em7:4 G:4', 2) }],
      },
    ],
  },
  {
    id: 'while-my-guitar', title: 'While My Guitar Gently Weeps', artist: 'The Beatles', level: 3, bpm: 115, practiceBpm: 75, meter: 4,
    tip: 'Fíjate en el bajo que baja La–Sol–Fa♯–Fa en los cuatro primeros acordes.',
    versions: [
      {
        id: 'original', name: 'Original', patterns: ['estrofa', 'pop', 'basico'], defaultPattern: 'estrofa',
        sections: [
          { id: 'intro', name: 'Intro', prog: 'Am:2 Am/G:2 D/F#:2 Fmaj7:2 Am:2 G:2 D:2 E:2' },
          { id: 'estrofa', name: 'Estrofa', prog: x('Am:2 Am/G:2 D/F#:2 Fmaj7:2 Am:2 G:2 D:2 E:2', 3) + ' Am:2 Am/G:2 D/F#:2 Fmaj7:2 Am:2 G:2 C:2 E:2' },
          { id: 'puente', name: 'Puente', prog: x('A:2 C#m:2 F#m:2 C#m:2 Bm:4 E:4', 2) },
        ],
        form: ['intro', 'estrofa', 'estrofa', 'puente', 'estrofa', 'estrofa', 'puente', 'estrofa', 'intro'],
      },
      {
        id: 'facil', name: 'Principiante', desc: 'Puente sin cejillas: C♯m/E, F♯m de 4 cuerdas y Bm7.', patterns: ['estrofa', 'basico'], defaultPattern: 'basico',
        sections: [
          { id: 'intro', name: 'Intro', prog: 'Am:2 Am/G:2 D/F#:2 Fmaj7:2 Am:2 G:2 D:2 E:2' },
          { id: 'estrofa', name: 'Estrofa', prog: x('Am:2 Am/G:2 D/F#:2 Fmaj7:2 Am:2 G:2 D:2 E:2', 3) + ' Am:2 Am/G:2 D/F#:2 Fmaj7:2 Am:2 G:2 C:2 E:2' },
          { id: 'puente', name: 'Puente', prog: x('A:2 C#m/E:2 F#m*:2 C#m/E:2 Bm7:4 E:4', 2) },
        ],
        form: ['intro', 'estrofa', 'estrofa', 'puente', 'estrofa', 'estrofa', 'puente', 'estrofa', 'intro'],
      },
    ],
  },
  {
    id: 'yesterday', title: 'Yesterday', artist: 'The Beatles', level: 3, bpm: 96, practiceBpm: 65, meter: 4,
    tip: 'Pulgar en el bajo en el 1 y rasgueos suaves en el resto del compás.',
    versions: [
      {
        id: 'original', name: 'Original (un tono abajo)', tuning: 'afinación un tono abajo', desc: 'Formas de Sol con la guitarra afinada un tono abajo, como McCartney: suena en Fa.',
        patterns: ['bajo3', 'arpegio', 'balada'], defaultPattern: 'bajo3',
        sections: [
          { id: 'intro', name: 'Intro', prog: 'G:8' },
          { id: 'estrofa', name: 'Estrofa', prog: 'G:4 F#m7*:2 B7:2 Em:1 D:1 C:1 D:1 G:2 D/F#:2 Em:2 A:2 C:2 G:2 G:4' },
          { id: 'puente', name: 'Puente', prog: x('F#m7*:2 B7:2 Em:2 D:1 C:1 Am:2 D7:2 G:4', 2) },
          { id: 'final', name: 'Final', prog: 'G:2 A7:2 C:2 G:2' },
        ],
        form: ['intro', 'estrofa', 'estrofa', 'puente', 'estrofa', 'puente', 'estrofa', 'final'],
      },
      {
        id: 'facil', name: 'Principiante', tuning: '', desc: 'Afinación normal (suena un tono más agudo que el disco) y B7 en lugar de F♯m7.',
        patterns: ['bajo3', 'basico', 'balada'], defaultPattern: 'basico',
        sections: [
          { id: 'intro', name: 'Intro', prog: 'G:8' },
          { id: 'estrofa', name: 'Estrofa', prog: 'G:4 B7:4 Em:1 D:1 C:1 D:1 G:2 D:2 Em:2 A:2 C:2 G:2 G:4' },
          { id: 'puente', name: 'Puente', prog: x('B7:4 Em:2 D:1 C:1 Am:2 D7:2 G:4', 2) },
          { id: 'final', name: 'Final', prog: 'G:2 A7:2 C:2 G:2' },
        ],
        form: ['intro', 'estrofa', 'estrofa', 'puente', 'estrofa', 'puente', 'estrofa', 'final'],
      },
    ],
  },
  {
    id: 'angie', title: 'Angie', artist: 'The Rolling Stones', level: 3, bpm: 69, practiceBpm: 55, meter: 4,
    tip: 'Los «sus4» se tocan añadiendo un dedo y quitándolo enseguida: Gsus4 → G, Fsus4 → F.',
    versions: [
      {
        id: 'original', name: 'Original', patterns: ['balada', 'estrofa', 'arpegio', 'basico'], defaultPattern: 'balada',
        sections: [
          { id: 'intro', name: 'Intro', prog: 'Am:4 E7:4 Gsus4:2 G:2 Fsus4:2 F*:2 Csus4:2 C:1 C/B:1' },
          { id: 'estrofa', name: 'Estrofa', prog: x('Am:4 E7:4 Gsus4:2 G:2 Fsus4:2 F*:2 C:3 C/B:1', 2) },
          { id: 'puente', name: 'Puente', prog: 'G:4 Dm:4 Am:8 C:4 F*:4 G:8' },
        ],
        form: ['intro', 'estrofa', 'estrofa', 'puente', 'estrofa', 'estrofa', 'puente', 'estrofa', 'intro'],
      },
      {
        id: 'facil', name: 'Principiante', desc: 'Sin «sus» y con Fmaj7 en lugar de F.', patterns: ['balada', 'basico'], defaultPattern: 'basico',
        sections: [
          { id: 'intro', name: 'Intro', prog: 'Am:4 E7:4 G:4 Fmaj7:4 C:4' },
          { id: 'estrofa', name: 'Estrofa', prog: x('Am:4 E7:4 G:4 Fmaj7:4 C:4', 2) },
          { id: 'puente', name: 'Puente', prog: 'G:4 Dm:4 Am:8 C:4 Fmaj7:4 G:8' },
        ],
        form: ['intro', 'estrofa', 'estrofa', 'puente', 'estrofa', 'estrofa', 'puente', 'estrofa', 'intro'],
      },
    ],
  },
  {
    id: 'sweet-child', title: "Sweet Child O' Mine", artist: "Guns N' Roses", level: 3, bpm: 125, practiceBpm: 85, meter: 4, tuning: 'medio tono abajo',
    tip: 'Aquí tocas la guitarra rítmica; el riff de la intro es un punteo nota a nota y no está incluido.',
    note: 'El final («Where do we go») varía entre fuentes: A o Am.',
    versions: [{
      id: 'v', name: 'Guitarra rítmica', patterns: ['estrofa', 'rock', 'pop', 'basico'], defaultPattern: 'estrofa',
      sections: [
        { id: 'intro', name: 'Intro / riff', prog: 'D:8 C:8 G:8 D:8', pattern: 'estrofa' },
        { id: 'estrofa', name: 'Estrofa', prog: x('D:8 C:8 G:8 D:8', 2), pattern: 'estrofa' },
        { id: 'estribillo', name: 'Estribillo', prog: x('A:4 C:4 D:8', 2), pattern: 'rock' },
        { id: 'final', name: 'Final (Where do we go)', prog: x('Em:4 G:4 A:4 C:2 D:2', 4), pattern: 'rock' },
      ],
      form: ['intro', 'intro', 'estrofa', 'estribillo', 'intro', 'estrofa', 'estribillo', 'intro', 'estribillo', 'final'],
    }],
  },
  {
    id: 'nothing-else-matters', title: 'Nothing Else Matters', artist: 'Metallica', level: 3, bpm: 142, practiceBpm: 100, meter: 6, beatNote: 'corcheas',
    tip: 'En 6/8 se cuentan seis corcheas por compás, con apoyo en el 1 y el 4. El arpegio de la intro son las cuerdas al aire 6-3-2-1-2-3.',
    note: 'En el estribillo algunas fuentes ponen Am en lugar de A.',
    versions: [{
      id: 'v', name: 'Acompañamiento', patterns: ['arpegio68', 'seis8', 'seis8b'], defaultPattern: 'arpegio68',
      sections: [
        { id: 'intro', name: 'Intro', prog: 'Em:24', pattern: 'arpegio68' },
        { id: 'estrofa', name: 'Estrofa', prog: x('Em:6 D:3 C:3', 3) + ' G:3 B7:3 Em:6', pattern: 'arpegio68' },
        { id: 'estribillo', name: 'Estribillo', prog: x('C:3 A:3 D:6', 2) + ' C:3 A:3 Em:6', pattern: 'seis8' },
      ],
      form: ['intro', 'estrofa', 'estrofa', 'estrofa', 'estribillo', 'estrofa', 'estribillo', 'estribillo', 'estrofa', 'intro'],
    }],
  },
  {
    id: 'unforgiven-2', title: 'The Unforgiven II', artist: 'Metallica', level: 3, bpm: 66, practiceBpm: 55, meter: 4, tuning: 'medio tono abajo',
    tip: 'Arpegio limpio: bajo y cuerdas 3-2-1-2-3, un acorde por compás.',
    note: 'Solo intro y estrofa: el estribillo no coincide entre fuentes y queda pendiente. ' + PENDIENTE,
    versions: [{
      id: 'v', name: 'Arpegios (intro y estrofa)', patterns: ['arpegio', 'arpegio2', 'estrofa'], defaultPattern: 'arpegio',
      sections: [
        { id: 'intro', name: 'Intro', prog: x('Am:4 C:4 G:4 Em:4', 2) },
        { id: 'estrofa', name: 'Estrofa (por confirmar)', prog: x('Asus2:4 Am:4 Asus2:4 G/B:4', 2) },
      ],
      form: ['intro', 'estrofa', 'intro', 'estrofa'],
    }],
  },
  {
    id: 'fade-to-black', title: 'Fade to Black', artist: 'Metallica', level: 4, bpm: 125, practiceBpm: 80, meter: 4,
    tip: 'La estrofa (Am–C–G–Em) es arpegio limpio y es la parte más segura para empezar.',
    note: 'El tempo de la grabación varía. La intro está por confirmar y las partes distorsionadas aún no están incluidas.',
    versions: [
      {
        id: 'original', name: 'Original', patterns: ['arpegio', 'arpegio2', 'estrofa'], defaultPattern: 'arpegio',
        sections: [
          { id: 'intro', name: 'Intro (por confirmar)', prog: x('Bm:4 Bm/A:4 Bm/G:4 A:4', 2) },
          { id: 'estrofa', name: 'Estrofa', prog: x('Am:4 C:4 G:4 Em:4', 4) },
        ],
        form: ['intro', 'estrofa', 'intro', 'estrofa'],
      },
      {
        id: 'facil', name: 'Principiante', desc: 'Bm7 abierto en la intro.', patterns: ['arpegio2', 'arpegio', 'basico'], defaultPattern: 'arpegio2',
        sections: [
          { id: 'intro', name: 'Intro (por confirmar)', prog: x('Bm7:4 Bm/A:4 G:4 A:4', 2) },
          { id: 'estrofa', name: 'Estrofa', prog: x('Am:4 C:4 G:4 Em:4', 4) },
        ],
        form: ['intro', 'estrofa', 'intro', 'estrofa'],
      },
    ],
  },
  {
    id: 'mar-adentro', title: 'Mar adentro', artist: 'Héroes del Silencio', level: 3, bpm: 140, practiceBpm: 95, meter: 4,
    tip: 'Con cejilla en el 5º traste se toca entera sin cejillas de dedo y suena igual.',
    note: 'Las fuentes no coinciden en qué es estrofa y qué es estribillo. ' + PENDIENTE,
    versions: [
      {
        id: 'original', name: 'Original', patterns: ['estrofa', 'pop', 'basico'], defaultPattern: 'estrofa',
        sections: [
          { id: 'riff', name: 'Intro / riff', prog: x('Dm:4 F:4 Bbmaj7:4 Am6:4', 2) },
          { id: 'estrofa', name: 'Estrofa', prog: 'Am:4 C:4 Em:4 G:4' },
          { id: 'estribillo', name: 'Estribillo (por confirmar)', prog: x('C:4 Em:4 G:8', 2) },
        ],
        form: ['riff', 'estrofa', 'riff', 'estribillo', 'riff', 'estrofa', 'riff', 'estribillo', 'riff'],
      },
      {
        id: 'facil', name: 'Principiante (cejilla 5º)', capo: 5, desc: 'Formas abiertas con la cejilla en el 5º traste: suena igual que el disco.',
        patterns: ['estrofa', 'basico'], defaultPattern: 'basico',
        sections: [
          { id: 'riff', name: 'Intro / riff', prog: x('Am:4 C:4 Fmaj7:4 Em6:4', 2) },
          { id: 'estrofa', name: 'Estrofa', prog: 'Em:4 G:4 Bm7:4 D:4' },
          { id: 'estribillo', name: 'Estribillo (por confirmar)', prog: x('G:4 Bm7:4 D:8', 2) },
        ],
        form: ['riff', 'estrofa', 'riff', 'estribillo', 'riff', 'estrofa', 'riff', 'estribillo', 'riff'],
      },
    ],
  },
  {
    id: 'la-chispa-adecuada', title: 'La chispa adecuada', artist: 'Héroes del Silencio', level: 3, bpm: 113, practiceBpm: 80, meter: 4,
    tip: 'Empieza en arpegio y crece hasta rasgueo lleno: «Por sección» lo hace solo.',
    note: 'Las fuentes coinciden en los tres bloques de acordes pero no en sus nombres ni en el orden. ' + PENDIENTE,
    versions: [
      {
        id: 'original', name: 'Original', patterns: ['arpegio', 'estrofa', 'rock', 'basico'], defaultPattern: 'estrofa',
        sections: [
          { id: 'intro', name: 'Intro', prog: 'Dm:4 Am:4 Bb:4 C:4 Dm:4 Am:4 Bb:4 F:4', pattern: 'arpegio' },
          { id: 'estrofa', name: 'Estrofa', prog: 'Dm:4 Am:4 Bb:4 C:4 Dm:4 Am:4 Bb:4 F:4', pattern: 'estrofa' },
          { id: 'estribillo', name: 'Estribillo', prog: x('D:4 F#m:4 G:4 A:4', 2), pattern: 'rock' },
          { id: 'coda', name: 'Coda', prog: x('Dm:4 Bb:4 C:8', 2), pattern: 'rock' },
        ],
        form: ['intro', 'estrofa', 'estribillo', 'estrofa', 'estribillo', 'coda', 'estribillo', 'coda'],
      },
      {
        id: 'facil', name: 'Principiante (cejilla 5º)', capo: 5, desc: 'Formas abiertas con la cejilla en el 5º traste: suena igual que el disco.',
        patterns: ['arpegio', 'estrofa', 'basico'], defaultPattern: 'basico',
        sections: [
          { id: 'intro', name: 'Intro', prog: 'Am:4 Em:4 Fmaj7:4 G:4 Am:4 Em:4 Fmaj7:4 C:4', pattern: 'arpegio' },
          { id: 'estrofa', name: 'Estrofa', prog: 'Am:4 Em:4 Fmaj7:4 G:4 Am:4 Em:4 Fmaj7:4 C:4', pattern: 'estrofa' },
          { id: 'estribillo', name: 'Estribillo', prog: x('A:4 C#m/E:4 D:4 E:4', 2), pattern: 'estrofa' },
          { id: 'coda', name: 'Coda', prog: x('Am:4 Fmaj7:4 G:8', 2), pattern: 'estrofa' },
        ],
        form: ['intro', 'estrofa', 'estribillo', 'estrofa', 'estribillo', 'coda', 'estribillo', 'coda'],
      },
    ],
  },
  {
    id: 'pequena-gran-revolucion', title: 'Pequeña gran revolución', artist: 'Izal', level: 3, bpm: 103, practiceBpm: 75, meter: 4,
    tip: 'Con cejilla en el 2º traste todo se toca con acordes abiertos.',
    note: 'Incluye intro y estribillo; la estrofa está pendiente de verificar.',
    versions: [
      {
        id: 'original', name: 'Original', patterns: ['estrofa', 'pop', 'basico'], defaultPattern: 'estrofa',
        sections: [
          { id: 'intro', name: 'Intro', prog: x('D:4 A:4', 4) },
          { id: 'estribillo', name: 'Estribillo', prog: 'F#m:4 D:4 A:4 F#m:4 D:4 A:4 C#m:4 B:4 D:4 A:4 C#m:4 B:4 A:4' },
        ],
        form: ['intro', 'estribillo', 'intro', 'estribillo', 'estribillo', 'intro'],
      },
      {
        id: 'facil', name: 'Principiante (cejilla 2º)', capo: 2, desc: 'Formas abiertas con la cejilla en el 2º traste: suena igual que el disco.',
        patterns: ['estrofa', 'basico'], defaultPattern: 'basico',
        sections: [
          { id: 'intro', name: 'Intro', prog: x('C:4 G:4', 4) },
          { id: 'estribillo', name: 'Estribillo', prog: 'Em:4 C:4 G:4 Em:4 C:4 G:4 Bm7:4 A:4 C:4 G:4 Bm7:4 A:4 G:4' },
        ],
        form: ['intro', 'estribillo', 'intro', 'estribillo', 'estribillo', 'intro'],
      },
    ],
  },
  {
    id: 'canon-rock', title: 'Canon Rock', artist: 'JerryC', level: 4, bpm: 100, practiceBpm: 70, meter: 4,
    tip: 'Es la progresión del Canon de Pachelbel. Aquí tocas la base rítmica; el solo no está incluido.',
    note: 'Tempo contado a medio tiempo (el original va a unos 200).',
    versions: [
      {
        id: 'original', name: 'Original (Re)', patterns: ['rock', 'pop', 'semis', 'basico'], defaultPattern: 'rock',
        sections: [{ id: 'prog', name: 'Progresión', prog: 'D:2 A:2 Bm:2 F#m:2 G:2 D:2 G:2 A:2' }],
      },
      {
        id: 'quintas', name: 'Quintas (eléctrica)', patterns: ['rock', 'basico'], defaultPattern: 'rock',
        sections: [{ id: 'prog', name: 'Progresión', prog: 'D5:2 A5:2 B5:2 F#5:2 G5:2 D5:2 G5:2 A5:2' }],
      },
      {
        id: 'facil', name: 'Principiante (cejilla 2º)', capo: 2, desc: 'Formas de Do con la cejilla en el 2º traste: suena igual, en Re.',
        patterns: ['basico', 'pop'], defaultPattern: 'basico',
        sections: [{ id: 'prog', name: 'Progresión', prog: 'C:2 G:2 Am:2 Em:2 Fmaj7:2 C:2 Fmaj7:2 G:2' }],
      },
    ],
  },
  {
    id: 'recuerdos-alhambra', title: 'Recuerdos de la Alhambra', artist: 'Francisco Tárrega', level: 5, bpm: 60, practiceBpm: 40, meter: 3,
    tip: 'Trémolo p-a-m-i: el pulgar toca el bajo y anular, medio e índice repiten la nota aguda.',
    note: 'Ejercicio de técnica sobre la tónica y la dominante de cada parte, no la pieza nota a nota. La melodía necesita tablatura completa (futuro modo melodía).',
    versions: [{
      id: 'v', name: 'Ejercicio de trémolo', patterns: ['tremolo', 'arpegio3', 'vals'], defaultPattern: 'arpegio3',
      sections: [
        { id: 'menor', name: 'Parte I (La menor)', prog: x('Am:6 E7:6', 2) },
        { id: 'mayor', name: 'Parte II (La mayor)', prog: x('A:6 E7:6', 2) },
      ],
      form: ['menor', 'menor', 'mayor', 'mayor', 'menor'],
    }],
  },
];
