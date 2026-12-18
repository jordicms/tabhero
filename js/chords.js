// Biblioteca de acordes. Formato: nombre: [nombre en español, trastes, dedos]
// Trastes y dedos van de la 6ª cuerda (Mi grave) a la 1ª (Mi aguda). x = no tocar.
// Si hay trastes de dos cifras, se separan por comas: '10,12,12,11,10,10'.
// Cuando el dedo 1 pisa varias cuerdas en el mismo traste se dibuja como cejilla. T = pulgar.

const RAW = {
  // Mayores abiertos
  'C':      ['Do mayor', 'x32010', '032010'],
  'D':      ['Re mayor', 'xx0232', '000132'],
  'E':      ['Mi mayor', '022100', '023100'],
  'G':      ['Sol mayor', '320003', '210003'],
  'G*':     ['Sol mayor (4 dedos)', '320033', '210034'],
  'A':      ['La mayor', 'x02220', '001230'],
  // Menores abiertos
  'Am':     ['La menor', 'x02210', '002310'],
  'Em':     ['Mi menor', '022000', '012000'],
  'Dm':     ['Re menor', 'xx0231', '000231'],
  // Séptimas
  'A7':     ['La séptima', 'x02020', '002030'],
  'B7':     ['Si séptima', 'x21202', '021304'],
  'C7':     ['Do séptima', 'x32310', '032410'],
  'D7':     ['Re séptima', 'xx0212', '000213'],
  'E7':     ['Mi séptima', '020100', '020100'],
  'G7':     ['Sol séptima', '320001', '320001'],
  'Am7':    ['La menor séptima', 'x02010', '002010'],
  'Em7':    ['Mi menor séptima', '022033', '012034'],
  'Dm7':    ['Re menor séptima', 'xx0211', '000211'],
  'Bm7':    ['Si menor séptima (abierto)', 'x20202', '010203'],
  'Cmaj7':  ['Do mayor séptima', 'x32000', '021000'],
  'Fmaj7':  ['Fa mayor séptima', 'xx3210', '003210'],
  'Gmaj7':  ['Sol mayor séptima', '320002', '320001'],
  'Amaj7':  ['La mayor séptima', 'x02120', '002130'],
  'Dmaj7':  ['Re mayor séptima', 'xx0222', '000111'],
  // Suspendidos y añadidos
  'Dsus2':  ['Re suspendido 2ª', 'xx0230', '000130'],
  'Dsus4':  ['Re suspendido 4ª', 'xx0233', '000134'],
  'Asus2':  ['La suspendido 2ª', 'x02200', '001200'],
  'Asus4':  ['La suspendido 4ª', 'x02230', '001230'],
  'Esus4':  ['Mi suspendido 4ª', '022200', '023400'],
  'A7sus4': ['La séptima suspendido 4ª', 'x02033', '001034'],
  'Cadd9':  ['Do novena añadida', 'x32033', '021034'],
  'G6':     ['Sol sexta', '320000', '210000'],
  'D6/9/F#':['Re sexta y novena con bajo en Fa♯', '200200', '100200'],
  // Con bajo
  'Am/G':   ['La menor con bajo en Sol', '3x2210', '402310'],
  'D/F#':   ['Re con bajo en Fa♯', '2x0232', 'T00132'],
  'G/B':    ['Sol con bajo en Si', 'x20033', '010034'],
  'C/G':    ['Do con bajo en Sol', '332010', '342010'],
  'C/B':    ['Do con bajo en Si', 'x22010', '023010'],
  'Em/D':   ['Mi menor con bajo en Re', 'xx0000', '000000'],
  // Con cejilla
  'F':      ['Fa mayor', '133211', '134211'],
  'Fm':     ['Fa menor', '133111', '134111'],
  'F#':     ['Fa♯ mayor', '244322', '134211'],
  'F#m':    ['Fa♯ menor', '244222', '134111'],
  'F#m7':   ['Fa♯ menor séptima', '242222', '131111'],
  'G#m':    ['Sol♯ menor', '466444', '134111'],
  'Gm':     ['Sol menor', '355333', '134111'],
  'Bb':     ['Si♭ mayor', 'x13331', '012341'],
  'B':      ['Si mayor', 'x24442', '012341'],
  'Bm':     ['Si menor', 'x24432', '013421'],
  'Cm':     ['Do menor', 'x35543', '013421'],
  'C#m':    ['Do♯ menor', 'x46654', '013421'],
  'C#m7':   ['Do♯ menor séptima', 'x46454', '013141'],
  'Eb':     ['Mi♭ mayor', 'x68886', '012341'],
  'Ab':     ['La♭ mayor', '466544', '134211'],
  // Quintas (power chords)
  'E5':     ['Mi quinta', '022xxx', '013000'],
  'A5':     ['La quinta', 'x022xx', '001300'],
  'D5':     ['Re quinta', 'xx023x', '000130'],
  'G5':     ['Sol quinta', '355xxx', '134000'],
  'C5':     ['Do quinta', 'x355xx', '013400'],
  'B5':     ['Si quinta', 'x244xx', '013400'],
  'F5':     ['Fa quinta', '133xxx', '134000'],
  'F#5':    ['Fa♯ quinta', '244xxx', '134000'],
  // Variantes y acordes de canciones concretas
  'F*':      ['Fa mayor (sin cejilla)', 'xx3211', '003211'],
  'F#m*':    ['Fa♯ menor (4 cuerdas)', 'xx4222', '003111'],
  'F#m7*':   ['Fa♯ menor séptima (sin cejilla)', '2x222x', '102340'],
  'F#m7b5':  ['Fa♯ semidisminuido', '2x2210', '203410'],
  'Gsus4':   ['Sol suspendido 4ª', '330013', '230014'],
  'Fsus4':   ['Fa suspendido 4ª', 'xx3311', '003411'],
  'Csus4':   ['Do suspendido 4ª', 'x33011', '034011'],
  'Csus2':   ['Do suspendido 2ª', 'x30010', '030010'],
  'C#m/E':   ['Do♯ menor con bajo en Mi', 'xx2120', '002130'],
  'Bm/A':    ['Si menor con bajo en La', 'x0443x', '003420'],
  'Bm/G':    ['Si menor con bajo en Sol', '3x443x', '203410'],
  'A/C#':    ['La con bajo en Do♯', 'x4222x', '031110'],
  'Dsus4/F#':['Re suspendido 4ª con bajo en Fa♯', '2x0233', '100234'],
  'Bbmaj7':  ['Si♭ mayor séptima', 'x13231', '013241'],
  'Am6':     ['La menor sexta', 'x02212', '002314'],
  'Em6':     ['Mi menor sexta', '022020', '012030'],
};

function parseFrets(s) {
  const parts = s.includes(',') ? s.split(',') : s.split('');
  return parts.map(c => (c === 'x' || c === 'X' ? -1 : parseInt(c, 10)));
}

export const CHORDS = {};
for (const [name, [label, frets, fingers]] of Object.entries(RAW)) {
  const f = parseFrets(frets);
  CHORDS[name] = {
    label,
    frets: f,
    fingers: fingers.split('').map((c, i) => (f[i] > 0 ? (c === 'T' ? 5 : parseInt(c, 10) || 0) : 0)),
  };
}

// Nombre visible: «G*» se muestra como «G».
export const displayName = n => n.replace('*', '');
