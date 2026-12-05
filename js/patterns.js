// Patrones de mano derecha. Cada patrón ocupa un compás de `meter` tiempos;
// la longitud de `grid` fija la subdivisión (4 caracteres en 4/4 = negras, 8 = corcheas, 16 = semicorcheas).
//
// Rasgueo:  D = abajo fuerte · d = abajo suave · U = arriba fuerte · u = arriba suave
// Arpegio:  B = bajo del acorde · b = bajo alterno · 1–6 = cuerda (1ª aguda … 6ª grave) · P = bajo + 1ª a la vez
// Común:    - = no tocar (en rasgueo la mano sigue moviéndose)

export const PATTERNS = {
  // ---- 4/4 rasgueo
  basico:     { name: 'Básico',     meter: 4, grid: 'DDDD',             desc: 'Negras: un golpe por tiempo. Para memorizar los cambios.' },
  blancas:    { name: 'Lento',      meter: 4, grid: 'D-D-',             desc: 'Un golpe cada dos tiempos: deja sonar el acorde.' },
  estrofa:    { name: 'Estrofa',    meter: 4, grid: 'D-DU-UDU',         desc: 'Corcheas: el clásico ↓ ↓↑ ↑↓↑. La mano no para nunca.' },
  pop:        { name: 'Pop',        meter: 4, grid: 'D-DU-UDU',         desc: 'Rasgueo universal de pop en 4/4: ↓ ↓↑ ↑↓↑.' },
  estribillo: { name: 'Estribillo', meter: 4, grid: 'DdDdDdDd',         desc: 'Ocho corcheas hacia abajo, alternando fuerte y suave.' },
  rock:       { name: 'Rock',       meter: 4, grid: 'DDDDDDDD',         desc: 'Ocho corcheas hacia abajo con energía (púa).' },
  balada:     { name: 'Balada',     meter: 4, grid: 'D-D-DUDU',         desc: 'Corcheas tranquilas para canciones lentas.' },
  avanzado:   { name: 'Avanzado',   meter: 4, grid: 'D-D-D-DU-UD--UDU', desc: 'Semicorcheas: hay golpes separados por una sola semicorchea.' },
  semis:      { name: 'Semicorcheas', meter: 4, grid: 'D-DUD-DUD-DUD-DU', desc: 'Semicorcheas con acento en cada tiempo (Wonderwall, She…).' },
  wonderwall: { name: 'Sincopado', meter: 4, grid: 'D-DU-UDUD-DU-UDU', desc: 'Semicorcheas sincopadas: la mano baja y sube sin parar.' },
  reggae:     { name: 'Reggae',     meter: 4, grid: '-u-u-u-u',         desc: 'Contratiempo: golpes cortos hacia arriba entre los tiempos.' },
  country:    { name: 'Bajo-rasgueo', meter: 4, grid: 'B-DUb-DU',       desc: 'Bajo del acorde, rasgueo, bajo alterno, rasgueo.' },
  bajo3:      { name: 'Bajo + 3',   meter: 4, grid: 'BDDD',             desc: 'Pulgar en el bajo en el 1 y tres rasgueos suaves.' },
  // ---- 4/4 arpegio
  arpegio:    { name: 'Arpegio',    meter: 4, grid: 'B3212323',         desc: 'Bajo y luego cuerdas 3-2-1-2-3-2-3, una por corchea.' },
  arpegio2:   { name: 'Arpegio lento', meter: 4, grid: 'B-3-2-1-',      desc: 'Bajo, 3ª, 2ª y 1ª dejando sonar cada nota.' },
  travis:     { name: 'Travis',     meter: 4, grid: 'B2b1B2b1',         desc: 'Pulgar alternando bajos en cada tiempo; dedos entre medias.' },
  pinza:      { name: 'Pinza',      meter: 4, grid: 'P-3-2-3-',         desc: 'Bajo y 1ª a la vez, luego 3ª-2ª-3ª.' },
  // ---- 3/4
  vals:       { name: 'Vals',       meter: 3, grid: 'BDD',              desc: 'Tres tiempos: bajo, rasgueo, rasgueo.' },
  vals2:      { name: 'Vals corcheas', meter: 3, grid: 'D-DUDU',        desc: 'Tres tiempos en corcheas: ↓ ↓↑ ↓↑.' },
  arpegio3:   { name: 'Arpegio 3/4', meter: 3, grid: 'B32123',          desc: 'Bajo y cuerdas 3-2-1-2-3 en corcheas.' },
  tremolo:    { name: 'Trémolo (p-a-m-i)', meter: 3, grid: 'B111B111B111', desc: 'Pulgar en el bajo y tres repeticiones en la 1ª cuerda por tiempo (aproximación al trémolo).' },
  // ---- 6/8 (el tiempo es la corchea: 6 por compás, acentos en 1 y 4)
  seis8:      { name: 'Rasgueo 6/8', meter: 6, grid: 'DduDdu',          desc: '6/8: fuerte en 1 y 4.' },
  seis8b:     { name: 'Balada 6/8', meter: 6, grid: 'D--D-u',           desc: '6/8 tranquilo: abajo en 1 y 4.' },
  arpegio68:  { name: 'Arpegio 6/8', meter: 6, grid: 'B32123',          desc: 'Bajo y cuerdas 3-2-1-2-3, una por corchea.' },
  // ---- 12/8 (cuatro grupos de tres)
  doce8:      { name: 'Rasgueo 12/8', meter: 12, grid: 'DduDduDduDdu',  desc: '12/8: cuatro grupos de tres, fuerte en cada grupo.' },
  arpegio128: { name: 'Arpegio 12/8', meter: 12, grid: 'B32123B32123',  desc: 'Arpegio de tresillos.' },
};

export const isPick = ch => ch === 'B' || ch === 'b' || ch === 'P' || (ch >= '1' && ch <= '6');
export const isStrum = ch => ch === 'D' || ch === 'd' || ch === 'U' || ch === 'u';

// Rejilla del compás en semicorcheas (meter * 4 posiciones).
export function patternGrid(p, meter) {
  const steps = meter * 4;
  const out = new Array(steps).fill('');
  if (p.meter !== meter) return out;
  const step = steps / p.grid.length;
  for (let i = 0; i < p.grid.length; i++) out[Math.round(i * step)] = p.grid[i];
  return out;
}

export function stepsPerChar(p) { return (p.meter * 4) / p.grid.length; }
