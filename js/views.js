// Vistas «Canción» (hoja de estudio) y «Aprender» (escuela general).
import { CHORDS, PATTERNS, LEVELS, STRING_MIDI, FINGER_COLORS, displayName, chordNamesOf } from './data.js';
import { stepsPerChar, isPick } from './patterns.js';
import { chordSVG, tabString, barreOf, baseFretOf } from './diagram.js';
import { CHORD_TIPS, CHORD_GROUPS } from './tips.js';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const LS = 'tabhero.v1.';
const load = (k, d) => { try { const v = localStorage.getItem(LS + k); return v === null ? d : JSON.parse(v); } catch { return d; } };
const save = (k, v) => { try { localStorage.setItem(LS + k, JSON.stringify(v)); } catch { /* sin almacenamiento */ } };
const METER_LABEL = { 3: '3/4', 4: '4/4', 6: '6/8', 12: '12/8' };

// ---------- Acordes que ya domino ----------
// Se guardan por nombre visible (G y G* cuentan como el mismo acorde).
let known = new Set(load('known', []));
const isKnown = n => known.has(displayName(n));
function toggleKnown(n) {
  const k = displayName(n);
  known.has(k) ? known.delete(k) : known.add(k);
  save('known', [...known]);
}

// ---------- Análisis de una versión ----------
function sequenceOf(v) {
  const seq = [];
  for (const id of v.form) {
    const sec = v.sections.find(s => s.id === id);
    if (sec) sec.prog.forEach(([n]) => seq.push({ n, sec: sec.name }));
  }
  return seq;
}

function chordUsage(v) {
  const map = new Map();
  for (const sec of v.sections) {
    for (const [n, beats] of sec.prog) {
      if (!map.has(n)) map.set(n, { n, beats: 0, sections: new Set() });
      const u = map.get(n);
      u.beats += beats;
      u.sections.add(sec.name);
    }
  }
  return [...map.values()];
}

// Posición de cada dedo: { dedo: [cuerda, traste] }
function fingerMap(chord) {
  const m = {};
  chord.frets.forEach((f, s) => {
    const d = chord.fingers[s];
    if (d && f > 0 && !m[d]) m[d] = [s, f];
  });
  return m;
}

export function changeInfo(a, b) {
  const A = fingerMap(CHORDS[a]), B = fingerMap(CHORDS[b]);
  const anchors = [], slides = [], moves = [];
  for (const d of new Set([...Object.keys(A), ...Object.keys(B)])) {
    const pa = A[d], pb = B[d];
    if (pa && pb && pa[0] === pb[0] && pa[1] === pb[1]) anchors.push(+d);
    else if (pa && pb && pa[0] === pb[0]) slides.push(+d);
    else if (pb) moves.push(+d);
  }
  const barre = !!barreOf(CHORDS[b]);
  const sameShape = shapeShift(CHORDS[a], CHORDS[b]);
  const score = moves.length + slides.length * 0.5 + (barre ? 2 : 0) + (baseFretOf(CHORDS[a]) !== baseFretOf(CHORDS[b]) ? 1 : 0) - (sameShape ? 1 : 0);
  return { anchors, slides, moves, barre, sameShape, score };
}

// ¿Es la misma forma desplazada una cuerda (como Cmaj7 → G6)?
function shapeShift(a, b) {
  const fa = fingerMap(a), fb = fingerMap(b);
  const ka = Object.keys(fa), kb = Object.keys(fb);
  if (ka.length < 2 || ka.length !== kb.length) return false;
  const shift = fb[ka[0]] && fb[ka[0]][0] - fa[ka[0]][0];
  if (!shift) return false;
  return ka.every(d => fb[d] && fb[d][0] - fa[d][0] === shift && fb[d][1] === fa[d][1]);
}

function transitions(v) {
  const seq = sequenceOf(v);
  const map = new Map();
  for (let i = 0; i < seq.length; i++) {
    const a = seq[i].n, b = seq[(i + 1) % seq.length].n;
    if (displayName(a) === displayName(b)) continue;
    const k = `${a}>${b}`;
    if (!map.has(k)) map.set(k, { a, b, count: 0 });
    map.get(k).count++;
  }
  return [...map.values()].map(t => ({ ...t, info: changeInfo(t.a, t.b) }))
    .sort((x, y) => y.info.score - x.info.score || y.count - x.count);
}

const fname = l => l.map(d => (d === 5 ? 'el pulgar' : `el dedo ${d}`)).join(' y ');
const cap = x => x[0].toUpperCase() + x.slice(1);
function changeAdvice(t) {
  const i = t.info;
  const parts = [];
  if (i.sameShape) parts.push('Es la misma forma desplazada: mueve todos los dedos juntos, sin levantarlos del todo.');
  if (i.anchors.length) parts.push(`Deja apoyado ${fname(i.anchors)}: no se mueve.`);
  if (i.slides.length) parts.push(`${cap(fname(i.slides))} se desliza por la misma cuerda.`);
  if (i.barre) parts.push('El destino tiene cejilla: prepara el índice plano antes de llegar.');
  if (!parts.length && i.moves.length >= 3) parts.push('Cambian todos los dedos: colócalos a la vez, como un bloque, en vez de uno a uno.');
  if (!parts.length) parts.push('Cambio sencillo: anticípalo en el último golpe del acorde anterior.');
  return parts.join(' ');
}

const fingerDots = list => list.map(d => `<i class="fd" style="background:${FINGER_COLORS[d]}">${d === 5 ? 'P' : d}</i>`).join('');

// Divide una progresión en compases para dibujarla como partitura de acordes.
function toBars(prog, meter) {
  const bars = [];
  let cur = [], room = meter;
  for (const [n, beats] of prog) {
    let left = beats, first = true;
    while (left > 0) {
      const take = Math.min(left, room);
      cur.push({ n, beats: take, cont: !first });
      left -= take; room -= take; first = false;
      if (room === 0) { bars.push(cur); cur = []; room = meter; }
    }
  }
  if (cur.length) bars.push(cur);
  return bars;
}

function patternCellsHTML(pid) {
  const p = PATTERNS[pid];
  const spc = stepsPerChar(p);
  return `<div class="mini-cells" style="grid-template-columns:repeat(${p.grid.length},minmax(0,1fr))">${[...p.grid].map((ch, i) => {
    const pos = Math.round(i * spc);
    let a = '<b class="gh">·</b>';
    if (ch === 'D' || ch === 'd') a = `<b class="dn${ch === 'd' ? ' soft' : ''}">↓</b>`;
    else if (ch === 'U' || ch === 'u') a = `<b class="up${ch === 'u' ? ' soft' : ''}">↑</b>`;
    else if (ch === 'B' || ch === 'b' || ch === 'P') a = `<b class="pk bass">${ch === 'P' ? 'B+1' : ch}</b>`;
    else if (isPick(ch)) a = `<b class="pk">${ch}</b>`;
    return `<span class="${pos % 4 === 0 ? 'beat' : ''}">${a}<small>${pos % 4 === 0 ? pos / 4 + 1 : ''}</small></span>`;
  }).join('')}</div>`;
}

function chordCard(n, extra = '') {
  const c = { ...CHORDS[n], name: displayName(n) };
  const tip = CHORD_TIPS[displayName(n)];
  const barre = barreOf(c);
  const k = isKnown(n);
  return `<article class="ccard${k ? ' known' : ''}" data-chord="${esc(n)}">
    <header><h3>${esc(c.name)}</h3><span class="lbl">${esc(c.label)}</span>
      ${barre ? '<span class="badge warn">Cejilla</span>' : ''}${baseFretOf(c) > 1 ? `<span class="badge">Traste ${baseFretOf(c)}</span>` : ''}</header>
    <div class="ccard-diagram">${chordSVG(c)}</div>
    <div class="ccard-meta"><code>${tabString(c)}</code>${extra}</div>
    ${tip ? `<p class="ccard-tip">${esc(tip)}</p>` : ''}
    <footer>
      <button type="button" class="mini-btn" data-act="hear">🔊 Oír</button>
      <button type="button" class="mini-btn know${k ? ' on' : ''}" data-act="know" aria-pressed="${k}">${k ? '✓ Lo sé' : 'Marcar como sabido'}</button>
    </footer>
  </article>`;
}

export function initViews(api) {
  const { S, engine } = api;

  // Delegación común para tarjetas de acorde.
  function bindChordCards(root, rerender) {
    root.addEventListener('click', e => {
      const btn = e.target.closest('[data-act]');
      const card = e.target.closest('.ccard');
      if (!btn || !card) return;
      const n = card.dataset.chord;
      if (btn.dataset.act === 'hear') engine.preview({ ...CHORDS[n] });
      if (btn.dataset.act === 'know') { toggleKnown(n); rerender(); }
    });
  }

  // ======================= Vista «Canción» =======================
  const sheet = $('songSheet');
  function renderSong() {
    const song = S.song, v = S.version;
    if (!song) return;
    const usage = chordUsage(v);
    const order = [...new Set(sequenceOf(v).map(x => x.n))];
    usage.sort((a, b) => order.indexOf(a.n) - order.indexOf(b.n));
    const uniq = [...new Set(usage.map(u => displayName(u.n)))];
    const nKnown = uniq.filter(n => known.has(n)).length;
    const trans = transitions(v);
    const capo = v.capo ?? song.capo;
    const tuning = v.tuning ?? song.tuning;
    const totalBeats = v.form.reduce((t, id) => t + (v.sections.find(s => s.id === id)?.prog.reduce((a, [, b]) => a + b, 0) || 0), 0);
    const mins = totalBeats * 60 / song.bpm / 60;
    const hues = {};
    v.sections.forEach((s, i) => { hues[s.id] = [205, 145, 32, 320, 265, 50, 175, 0][i % 8]; });

    sheet.innerHTML = `
      <section class="sheet-hero">
        <div>
          <p class="eyebrow">${esc(LEVELS[song.level] || '')} · ${'★'.repeat(song.level)}${'☆'.repeat(5 - song.level)}</p>
          <h1>${esc(song.title)}</h1>
          <p class="by">${esc(song.artist)}</p>
          ${song.versions.length > 1 ? `<div class="seg ver-seg">${song.versions.map(x => `<button type="button" data-ver="${esc(x.id)}" class="${x.id === v.id ? 'on' : ''}">${esc(x.name)}</button>`).join('')}</div>` : ''}
          <dl class="facts">
            <div><dt>Tempo original</dt><dd>${song.bpm} BPM${song.beatNote ? ` <small>(${esc(song.beatNote)})</small>` : ''}</dd></div>
            <div><dt>Compás</dt><dd>${METER_LABEL[song.meter] || ''}</dd></div>
            <div><dt>Cejilla (capo)</dt><dd>${capo ? `${capo}º traste` : 'No'}</dd></div>
            <div><dt>Afinación</dt><dd>${tuning ? esc(tuning) : 'Estándar'}</dd></div>
            <div><dt>Duración aprox.</dt><dd>${mins >= 1 ? Math.round(mins) + ' min' : Math.round(mins * 60) + ' s'}</dd></div>
          </dl>
          ${v.desc || song.tip ? `<p class="lead">${esc([v.desc, song.tip].filter(Boolean).join(' '))}</p>` : ''}
          ${song.note ? `<p class="note">⚠︎ ${esc(song.note)}</p>` : ''}
          <div class="hero-actions">
            <button type="button" class="primary" data-go="all">▶ Practicar la canción</button>
            <button type="button" class="ghost" id="printSheet">Imprimir hoja</button>
          </div>
        </div>
        <div class="progress-ring" style="--p:${uniq.length ? nKnown / uniq.length : 0}">
          <div><b>${nKnown}/${uniq.length}</b><span>acordes que ya sabes</span></div>
        </div>
      </section>

      <section class="block">
        <h2>Acordes que necesitas <small>${uniq.length} acordes, en orden de aparición</small></h2>
        <p class="block-sub">Marca los que ya te salen limpios: la app recordará tu progreso y te dirá qué canciones puedes tocar.</p>
        <div class="ccards">${usage.filter((u, i, a) => a.findIndex(x => displayName(x.n) === displayName(u.n)) === i).map(u => chordCard(u.n, `<span class="where">${esc([...u.sections].join(' · '))}</span>`)).join('')}</div>
      </section>

      ${trans.length ? `<section class="block">
        <h2>Cambios que hay que dominar <small>de más difícil a más fácil</small></h2>
        <p class="block-sub">Practica cada cambio por separado antes de tocar la canción: dos acordes en bucle, despacio, hasta que no se corte el ritmo.</p>
        <div class="changes">${trans.map(t => `
          <article class="change">
            <div class="change-chords"><span>${esc(displayName(t.a))}</span><i>→</i><span>${esc(displayName(t.b))}</span></div>
            <div class="change-info">
              <div class="change-tags">
                <span class="diff d${t.info.score >= 4 ? 3 : t.info.score >= 2 ? 2 : 1}">${t.info.score >= 4 ? 'Difícil' : t.info.score >= 2 ? 'Medio' : 'Fácil'}</span>
                <span>${t.count}× en la canción</span>
                ${t.info.anchors.length ? `<span>Ancla ${fingerDots(t.info.anchors)}</span>` : ''}
                ${t.info.moves.length ? `<span>Se mueven ${fingerDots([...t.info.moves, ...t.info.slides])}</span>` : ''}
              </div>
              <p>${esc(changeAdvice(t))}</p>
            </div>
            <button type="button" class="mini-btn go" data-drill="${esc(t.a)}|${esc(t.b)}">Practicar cambio</button>
          </article>`).join('')}</div>
      </section>` : ''}

      <section class="block">
        <h2>Estructura <small>${v.form.length} partes</small></h2>
        <div class="form-bar">${v.form.map(id => {
          const sec = v.sections.find(s => s.id === id);
          const beats = sec.prog.reduce((a, [, b]) => a + b, 0);
          return `<button type="button" style="flex:${beats};--h:${hues[id]}" data-go="${esc(id)}" title="${esc(sec.name)}">${esc(sec.name)}</button>`;
        }).join('')}</div>
        <div class="sections">${v.sections.map(sec => {
          const bars = toBars(sec.prog, song.meter);
          const times = v.form.filter(x => x === sec.id).length;
          return `<article class="sec" style="--h:${hues[sec.id]}">
            <header><h3>${esc(sec.name)}</h3><span>${bars.length} compases${times > 1 ? ` · ${times} veces` : ''}${sec.pattern ? ` · ${esc(PATTERNS[sec.pattern].name)}` : ''}</span>
              <button type="button" class="mini-btn go" data-go="${esc(sec.id)}">Practicar</button></header>
            <div class="bars">${bars.map(bar => `<div class="bar">${bar.map(c => `<span style="flex:${c.beats}" class="${c.cont ? 'cont' : ''}">${c.cont ? '·' : esc(displayName(c.n))}</span>`).join('')}</div>`).join('')}</div>
          </article>`;
        }).join('')}</div>
      </section>

      <section class="block">
        <h2>Ritmo</h2>
        <p class="block-sub">${song.meter >= 6 ? 'En 6/8 se cuentan seis corcheas por compás con apoyo en el 1 y el 4.' : song.meter === 3 ? 'En 3/4 hay tres tiempos por compás: «un, dos, tres».' : 'Cuenta en voz alta «1 y 2 y 3 y 4 y»: los golpes hacia abajo caen en los números y los de subida en las «y».'}</p>
        <div class="patterns">${v.patterns.map(pid => `
          <article class="pat">
            <header><h3>${esc(PATTERNS[pid].name)}</h3>${pid === v.defaultPattern ? '<span class="badge">Recomendado</span>' : ''}</header>
            ${patternCellsHTML(pid)}
            <p>${esc(PATTERNS[pid].desc)}</p>
            <button type="button" class="mini-btn go" data-pat="${esc(pid)}">Tocar con este ritmo</button>
          </article>`).join('')}</div>
      </section>

      <section class="block plan">
        <h2>Cómo aprenderla</h2>
        <ol>
          <li><b>Acordes sueltos.</b> Forma cada acorde, toca cuerda a cuerda y corrige las que no suenen. Márcalo como sabido cuando salga limpio sin mirar.</li>
          <li><b>Cambios.</b> Practica los cambios de arriba en bucle a ${Math.max(40, Math.round(song.bpm * 0.5))}–${Math.max(50, Math.round(song.bpm * 0.6))} BPM con el rasgueo básico.</li>
          <li><b>Una sección.</b> Elige la parte más repetida y tócala con «Básico» hasta encadenar 4 vueltas sin parar.</li>
          <li><b>El ritmo real.</b> Cambia al rasgueo recomendado y activa Auto-tempo para llegar poco a poco a ${song.bpm} BPM.</li>
          <li><b>Canción completa.</b> Practica la canción entera y, cuando vaya sola, quita la guitarra guía y toca tú.</li>
        </ol>
      </section>`;
  }

  sheet.addEventListener('click', e => {
    const t = e.target.closest('button');
    if (!t) return;
    if (t.dataset.ver) { const v = S.song.versions.find(x => x.id === t.dataset.ver); if (v) { api.setVersion(v); renderSong(); } return; }
    if (t.dataset.go) { api.setSection(t.dataset.go === 'all' ? (S.version.sections.length > 1 ? 'all' : S.version.sections[0].id) : t.dataset.go); api.navigate('tocar'); return; }
    if (t.dataset.pat) { api.setPattern(t.dataset.pat); api.navigate('tocar'); return; }
    if (t.dataset.drill) {
      const [a, b] = t.dataset.drill.split('|');
      api.startDrill({ chords: [a, b], beats: S.meter >= 6 ? 6 : 4, meter: S.meter === 3 ? 3 : S.meter >= 6 ? S.meter : 4, bpm: Math.max(40, Math.round(S.song.bpm * 0.5)), target: S.song.bpm });
      return;
    }
    if (t.id === 'printSheet') { try { window.print(); } catch { api.toast('No se puede imprimir desde aquí'); } }
  });
  bindChordCards(sheet, renderSong);

  // ======================= Vista «Aprender» =======================
  const TOPICS = [
    ['empezar', 'Primeros pasos'],
    ['postura', 'Postura y manos'],
    ['acordes', 'Acordes'],
    ['cambios', 'Cambios de acorde'],
    ['ritmo', 'Ritmo y rasgueo'],
    ['afinar', 'Afinar'],
    ['rutina', 'Rutina y progreso'],
  ];
  let topic = load('learnTopic', 'empezar');
  let chordGroup = 'abiertos';
  let drillSel = ['Em', 'C'];
  let drillBeats = 4;
  const nav = $('learnNav'), body = $('learnBody');

  function renderLearn() {
    nav.innerHTML = TOPICS.map(([id, name]) => `<button type="button" data-topic="${id}" class="${id === topic ? 'on' : ''}">${name}</button>`).join('');
    if (topic !== 'afinar') tuner.stop();
    body.innerHTML = RENDER[topic]();
    body.scrollTop = 0;
  }
  nav.addEventListener('click', e => {
    const b = e.target.closest('[data-topic]');
    if (!b) return;
    topic = b.dataset.topic;
    save('learnTopic', topic);
    renderLearn();
    document.getElementById('learnView').scrollTo({ top: 0 });
  });

  const RENDER = {
    empezar: () => `
      <h1>Primeros pasos</h1>
      <p class="lead">TabHero convierte cada canción en una autopista: los acordes y los golpes de la mano derecha bajan hacia ti al ritmo del metrónomo, y siempre ves el siguiente acorde antes de que llegue.</p>
      <div class="howto">
        <article><h3>1 · Lee el diagrama</h3>
          <div class="ccard-diagram">${chordSVG({ ...CHORDS.Em, name: 'Em' })}</div>
          <p>Las líneas horizontales son las cuerdas (arriba la 1ª, la más fina) y las verticales los trastes. Los círculos de color son los dedos: <i class="fd" style="background:${FINGER_COLORS[1]}">1</i> índice, <i class="fd" style="background:${FINGER_COLORS[2]}">2</i> medio, <i class="fd" style="background:${FINGER_COLORS[3]}">3</i> anular, <i class="fd" style="background:${FINGER_COLORS[4]}">4</i> meñique, <i class="fd" style="background:${FINGER_COLORS[5]}">P</i> pulgar. ○ cuerda al aire, × no se toca.</p></article>
        <article><h3>2 · Lee la autopista</h3>
          <p>Cada carril es una cuerda: la 6ª (grave) a la izquierda y la 1ª (aguda) a la derecha, como la ves al mirar hacia abajo con la guitarra.</p>
          <ul><li><b>Franja de color con números</b>: llega un acorde nuevo; cada número es el traste de esa cuerda.</li>
          <li><b style="color:var(--down)">Flecha azul ↓</b>: rasgueo hacia abajo. <b style="color:var(--up)">Verde ↑</b>: hacia arriba.</li>
          <li><b>Chevrón tenue</b>: no golpees, pero la mano sigue moviéndose.</li>
          <li><b>Notas sueltas</b>: arpegio, toca solo esa cuerda.</li></ul></article>
        <article><h3>3 · Practica en este orden</h3>
          <ol><li>Abre <b>Canción</b> y aprende los acordes que te faltan.</li><li>Practica los <b>cambios</b> difíciles en bucle.</li><li>Toca la canción en <b>Tocar</b> a poco tempo con «Básico».</li><li>Activa <b>Auto-tempo</b> y sube hasta el original.</li></ol></article>
      </div>`,

    postura: () => `
      <h1>Postura y manos</h1>
      <p class="lead">La mitad de los problemas de un principiante (cuerdas que no suenan, dolor, cambios lentos) se arreglan con la postura. Revísala al empezar cada sesión.</p>
      <div class="lessons">
        <article class="lesson"><div class="illus">${ILLUS.fret}</div><div>
          <h3>Mano izquierda: dónde apretar</h3>
          <ul><li>Pisa <b>justo detrás del traste</b>, no en el centro de la casilla: necesitas mucha menos fuerza y no zumba.</li>
          <li>Usa la <b>yema</b>, con el dedo arqueado como un martillo, para no tocar la cuerda de al lado.</li>
          <li>Aprieta lo justo para que suene: si te duele la mano, aprietas de más.</li>
          <li>Uñas de la mano izquierda <b>cortas</b>.</li></ul></div></article>
        <article class="lesson"><div class="illus">${ILLUS.thumb}</div><div>
          <h3>El pulgar y la muñeca</h3>
          <ul><li>El pulgar va <b>detrás del mástil</b>, más o menos a la altura del dedo medio, sin asomar mucho por arriba.</li>
          <li>Deja un hueco entre la palma y el mástil: así los dedos llegan arqueados.</li>
          <li>Muñeca relajada y algo adelantada; el codo cae suelto junto al cuerpo.</li>
          <li>En la cejilla, el índice va plano y un poco girado hacia su lado huesudo; empuja también con el peso del brazo, no solo con el pulgar.</li></ul></div></article>
        <article class="lesson"><div class="illus">${ILLUS.strum}</div><div>
          <h3>Mano derecha: el rasgueo</h3>
          <ul><li>El movimiento sale de la <b>muñeca</b>, como si sacudieras agua de la mano, no del codo ni del hombro.</li>
          <li>La mano <b>nunca se para</b>: baja en cada número y sube en cada «y». En los huecos, pasa sin tocar las cuerdas.</li>
          <li>Hacia abajo, empieza por la cuerda grave correcta (mira las × del diagrama). Hacia arriba, basta con las 3-4 agudas.</li>
          <li>Púa media (0,6–0,7 mm) sujeta entre el pulgar y el lateral del índice, asomando poco y sin apretar.</li></ul></div></article>
        <article class="lesson"><div class="illus">${ILLUS.sit}</div><div>
          <h3>Sentado y con la guitarra</h3>
          <ul><li>Espalda recta, guitarra pegada al cuerpo y el mástil un poco hacia arriba.</li>
          <li>No inclines la guitarra hacia ti para ver el diapasón: mira por encima, o usa la pantalla de TabHero.</li>
          <li>Haz pausas cada 15-20 minutos y estira dedos y muñecas.</li></ul></div></article>
      </div>
      <h2>Problemas frecuentes</h2>
      <div class="faq">
        ${[
          ['Una cuerda no suena (sordina)', 'Otro dedo la está rozando. Arquea más los dedos y apoya con la punta. Toca el acorde cuerda a cuerda para localizar cuál es.'],
          ['Suena un zumbido', 'Estás pisando lejos del traste o con poca presión. Acerca el dedo al traste.'],
          ['Me duelen las yemas', 'Es normal las primeras semanas: se forman callos. Practica poco y a menudo (15 min al día mejor que 2 h el domingo).'],
          ['El cambio de acorde corta el ritmo', 'Que la mano derecha no se pare nunca: suelta el acorde en el último golpe y deja sonar las cuerdas al aire mientras llegas. Practica el cambio en «Cambios de acorde».'],
          ['La cejilla no suena', 'Gira un poco el índice, acércalo al traste y tira del brazo hacia atrás en vez de apretar con el pulgar. Mientras tanto usa las versiones para principiantes.'],
        ].map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')}
      </div>`,

    acordes: () => {
      const g = CHORD_GROUPS.find(x => x.id === chordGroup) || CHORD_GROUPS[0];
      return `
      <h1>Acordes</h1>
      <p class="lead">Toca un acorde para oírlo y márcalo como sabido cuando te salga limpio. Ya sabes <b>${known.size}</b>.</p>
      <div class="chips-row" id="chordGroups">${CHORD_GROUPS.map(x => `<button type="button" data-group="${x.id}" class="${x.id === g.id ? 'on' : ''}">${x.name}</button>`).join('')}</div>
      <p class="block-sub">${esc(g.desc)}</p>
      <div class="ccards">${g.chords.filter(n => CHORDS[n]).map(n => chordCard(n)).join('')}</div>`;
    },

    cambios: () => {
      const pool = ['C', 'D', 'E', 'G', 'A', 'Am', 'Em', 'Dm', 'E7', 'A7', 'D7', 'B7', 'G7', 'Cmaj7', 'Fmaj7', 'Em7', 'Cadd9', 'Dsus4', 'F', 'Bm', 'F#m', 'C#m', 'Bm7'];
      const sel = drillSel.filter(n => CHORDS[n]);
      const ideas = [['Em', 'C'], ['G', 'D'], ['C', 'G'], ['Am', 'E'], ['D', 'A'], ['G', 'Em'], ['Am', 'Dm'], ['C', 'Am'], ['D', 'G'], ['A', 'E'], ['Am', 'F'], ['G', 'Bm']];
      return `
      <h1>Cambios de acorde</h1>
      <p class="lead">Lo que separa «saber acordes» de «tocar canciones» es cambiar sin cortar el ritmo. Elige 2–4 acordes y practícalos en bucle con la autopista.</p>
      <div class="drill-builder">
        <h3>Tu ejercicio</h3>
        <div class="drill-seq">${sel.length ? sel.map((n, i) => `<span class="dchip">${esc(displayName(n))}<button type="button" data-rm="${i}" aria-label="Quitar">×</button></span>`).join('<i>→</i>') : '<span class="muted">Elige acordes abajo</span>'}</div>
        <div class="chips-row" id="drillPool">${pool.filter(n => CHORDS[n]).map(n => `<button type="button" data-add="${n}" class="${isKnown(n) ? 'known' : ''}">${esc(n)}</button>`).join('')}</div>
        <div class="drill-opts">
          <label>Tiempos por acorde <select id="drillBeats">${[1, 2, 4, 8].map(b => `<option ${b === drillBeats ? 'selected' : ''}>${b}</option>`).join('')}</select></label>
          <button type="button" class="primary" id="drillGo" ${sel.length < 2 ? 'disabled' : ''}>▶ Practicar</button>
        </div>
        ${sel.length >= 2 ? `<p class="block-sub">${esc(changeAdvice({ info: changeInfo(sel[0], sel[1]) }))}</p>` : ''}
      </div>
      <h2>Cambios clásicos</h2>
      <div class="changes compact">${ideas.filter(([a, b]) => CHORDS[a] && CHORDS[b]).map(([a, b]) => {
        const info = changeInfo(a, b);
        return `<article class="change"><div class="change-chords"><span>${a}</span><i>↔</i><span>${b}</span></div>
          <div class="change-info"><p>${esc(changeAdvice({ info }))}</p></div>
          <button type="button" class="mini-btn go" data-pair="${a}|${b}">Practicar</button></article>`;
      }).join('')}</div>
      <h2>Trucos para cambiar más rápido</h2>
      <ul class="tips">
        <li><b>Dedo ancla:</b> si un dedo está en la misma posición en los dos acordes, no lo levantes.</li>
        <li><b>Mueve los dedos en bloque:</b> forma la figura en el aire y baja todos los dedos a la vez.</li>
        <li><b>Mira el siguiente acorde:</b> en TabHero, en el último tiempo aparecen anillos discontinuos que te dicen adónde va cada dedo.</li>
        <li><b>Cambia antes:</b> suelta el acorde en el último golpe («y» del 4) aunque suenen cuerdas al aire. El oído perdona eso; no perdona que se pare el ritmo.</li>
        <li><b>Un minuto:</b> cronometra un minuto cambiando entre dos acordes y cuenta cuántos cambios haces. Apúntalo y repite cada día.</li>
      </ul>`;
    },

    ritmo: () => `
      <h1>Ritmo y rasgueo</h1>
      <p class="lead">El ritmo es más importante que los acordes: una canción con acordes sencillos y buen ritmo suena mejor que una con acordes perfectos y ritmo cortado.</p>
      <div class="lessons two">
        <article class="lesson"><div>
          <h3>Cómo se divide un compás de 4/4</h3>
          <ul><li><b>Negras</b>: un golpe por tiempo → «1, 2, 3, 4».</li>
          <li><b>Corcheas</b>: dos por tiempo → «1 y 2 y 3 y 4 y». Abajo en los números, arriba en las «y».</li>
          <li><b>Semicorcheas</b>: cuatro por tiempo → «1 e y a 2 e y a…». La mano va el doble de rápido.</li></ul>
          <p>El metrónomo marca los números. Tu mano puede ir al doble o al cuádruple, pero siempre igual de regular.</p></div></article>
        <article class="lesson"><div>
          <h3>La regla de oro</h3>
          <p>La mano derecha es un péndulo que <b>no se para nunca</b>: baja en cada número y sube en cada «y». Un patrón como ↓ ↓↑ ↑↓↑ no son movimientos distintos, sino el mismo vaivén en el que <b>a veces no tocas</b> las cuerdas.</p>
          <p>Si te pierdes, vuelve a «Básico» (un golpe por tiempo) sin parar la música.</p></div></article>
        <article class="lesson"><div>
          <h3>Arpegio (dedos)</h3>
          <ul><li><b>p</b> (pulgar) toca los bajos: 6ª, 5ª y 4ª cuerda.</li>
          <li><b>i</b> (índice) 3ª, <b>m</b> (medio) 2ª, <b>a</b> (anular) 1ª.</li>
          <li>En la autopista, «B» es el bajo del acorde, que cambia con cada acorde.</li></ul></div></article>
        <article class="lesson"><div>
          <h3>Otros compases</h3>
          <ul><li><b>3/4</b>: tres tiempos, como un vals («UN dos tres»).</li>
          <li><b>6/8</b>: seis corcheas en dos grupos de tres («UN dos tres CUA tro cin»). Nothing Else Matters va así.</li></ul></div></article>
      </div>
      <h2>Patrones para practicar</h2>
      <p class="block-sub">Cada botón abre la autopista con un solo acorde (Em) para que te concentres solo en la mano derecha.</p>
      <div class="patterns">${Object.entries(PATTERNS).map(([pid, p]) => `
        <article class="pat">
          <header><h3>${esc(p.name)}</h3><span class="badge">${METER_LABEL[p.meter]}</span></header>
          ${patternCellsHTML(pid)}
          <p>${esc(p.desc)}</p>
          <button type="button" class="mini-btn go" data-rhythm="${pid}">Practicar</button>
        </article>`).join('')}</div>`,

    afinar: () => `
      <h1>Afinar</h1>
      <p class="lead">Afina siempre antes de tocar: una guitarra desafinada hace que hasta los acordes bien puestos suenen mal.</p>
      <div class="tuner">
        <div class="tuner-display">
          <div class="tuner-note" id="tunerNote">—</div>
          <div class="tuner-meter"><i id="tunerNeedle"></i><span class="zero"></span></div>
          <div class="tuner-cents" id="tunerCents">Activa el micrófono y toca una cuerda al aire</div>
        </div>
        <button type="button" class="primary" id="tunerBtn">🎤 Activar afinador</button>
      </div>
      <h2>Notas de referencia</h2>
      <p class="block-sub">Toca una cuerda en pantalla y ajusta la clavija de tu guitarra hasta que suenen igual.</p>
      <div class="ref-strings">${[['6ª', 'Mi', 'E2'], ['5ª', 'La', 'A2'], ['4ª', 'Re', 'D3'], ['3ª', 'Sol', 'G3'], ['2ª', 'Si', 'B3'], ['1ª', 'Mi', 'E4']].map(([n, name, sci], i) =>
        `<button type="button" data-ref="${i}"><b>${n}</b><span>${name}</span><small>${sci}</small></button>`).join('')}</div>
      <ul class="tips">
        <li>Afina siempre <b>subiendo</b> hacia la nota: si te pasas, baja un poco y vuelve a subir.</li>
        <li>Para canciones con afinación «medio tono abajo» (She, Sweet Child, Unforgiven II), baja todas las cuerdas un semitono.</li>
        <li>Con cejilla (capo), afina primero sin ella y colócala después, justo detrás del traste.</li>
      </ul>`,

    rutina: () => {
      const songs = api.allSongs().filter(s => !s.drill && !s.custom);
      const playable = [];
      const almost = [];
      for (const s of songs) {
        let best = null;
        for (const v of s.versions) {
          const need = [...new Set(chordNamesOf(v).map(displayName))];
          const missing = need.filter(n => !known.has(n));
          if (!best || missing.length < best.missing.length) best = { v, missing };
        }
        if (!best.missing.length) playable.push({ s, ...best });
        else if (best.missing.length <= 2) almost.push({ s, ...best });
      }
      const songLink = ({ s, v, missing }) => `<button type="button" class="song-link" data-song="${esc(s.id)}" data-v="${esc(v.id)}"><b>${esc(s.title)}</b><span>${esc(s.artist)}${s.versions.length > 1 ? ' · ' + esc(v.name) : ''}</span>${missing && missing.length ? `<em>te falta: ${missing.map(esc).join(', ')}</em>` : ''}</button>`;
      return `
      <h1>Rutina y progreso</h1>
      <p class="lead">Mejor 20 minutos al día que dos horas el fin de semana. Esta es una sesión equilibrada:</p>
      <ol class="routine">
        <li><b>2 min · Afinar</b><span>Usa el afinador o las notas de referencia.</span></li>
        <li><b>3 min · Calentar</b><span>Acordes que ya sabes, cuerda a cuerda, comprobando que suenan todas.</span></li>
        <li><b>5 min · Un acorde nuevo</b><span>Elige uno en «Acordes» y fórmalo, suéltalo y vuelve a formarlo 20 veces.</span></li>
        <li><b>5 min · Cambios</b><span>El cambio más difícil de tu canción, en bucle, despacio.</span></li>
        <li><b>5 min · Canción</b><span>Toca una sección o la canción completa; termina siempre con algo que te salga bien.</span></li>
      </ol>
      <h2>Canciones que ya puedes tocar <small>${playable.length}</small></h2>
      <p class="block-sub">Según los acordes que has marcado como sabidos (${known.size}).</p>
      <div class="song-links">${playable.length ? playable.map(songLink).join('') : '<p class="muted">Marca los acordes que ya sabes en «Acordes» o en la hoja de cada canción.</p>'}</div>
      <h2>A uno o dos acordes de distancia <small>${almost.length}</small></h2>
      <div class="song-links">${almost.length ? almost.map(songLink).join('') : '<p class="muted">—</p>'}</div>
      ${known.size ? '<button type="button" class="ghost" id="resetKnown">Borrar acordes marcados</button>' : ''}`;
    },
  };

  body.addEventListener('click', e => {
    const t = e.target.closest('button');
    if (!t) return;
    if (t.dataset.group) { chordGroup = t.dataset.group; renderLearn(); return; }
    if (t.dataset.add) { if (drillSel.length < 4) drillSel.push(t.dataset.add); else drillSel = [drillSel[1], drillSel[2], drillSel[3], t.dataset.add]; renderLearn(); return; }
    if (t.dataset.rm !== undefined) { drillSel.splice(+t.dataset.rm, 1); renderLearn(); return; }
    if (t.id === 'drillGo') { api.startDrill({ chords: drillSel, beats: drillBeats, bpm: 60 }); return; }
    if (t.dataset.pair) { api.startDrill({ chords: t.dataset.pair.split('|'), beats: 4, bpm: 60 }); return; }
    if (t.dataset.rhythm) {
      const p = PATTERNS[t.dataset.rhythm];
      api.startDrill({ chords: ['Em'], beats: p.meter, meter: p.meter, pattern: t.dataset.rhythm, bpm: p.meter >= 6 ? 90 : 60, title: `Ritmo: ${p.name}` });
      return;
    }
    if (t.dataset.ref !== undefined) {
      engine.ensure();
      const was = engine.guitarOn;
      engine.guitarOn = true;
      engine.pick(engine.now + 0.02, { frets: [0, 0, 0, 0, 0, 0] }, [+t.dataset.ref], true);
      engine.guitarOn = was;
      return;
    }
    if (t.id === 'tunerBtn') { tuner.active ? tuner.stop() : tuner.start(); return; }
    if (t.dataset.song) {
      const s = api.allSongs().find(x => x.id === t.dataset.song);
      if (s) { api.setSong(s, { versionId: t.dataset.v }); api.navigate('cancion'); }
      return;
    }
    if (t.id === 'resetKnown') { known = new Set(); save('known', []); renderLearn(); }
  });
  body.addEventListener('change', e => { if (e.target.id === 'drillBeats') drillBeats = +e.target.value; });
  bindChordCards(body, renderLearn);

  // ---------- Afinador por micrófono ----------
  const NOTE = ['Do', 'Do♯', 'Re', 'Re♯', 'Mi', 'Fa', 'Fa♯', 'Sol', 'Sol♯', 'La', 'La♯', 'Si'];
  const tuner = {
    active: false, stream: null, raf: 0, smooth: null,
    async start() {
      const ctx = engine.ensure();
      try {
        this.stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      } catch {
        api.toast('No se pudo usar el micrófono');
        return;
      }
      this.active = true;
      const src = ctx.createMediaStreamSource(this.stream);
      const an = ctx.createAnalyser();
      an.fftSize = 4096;
      src.connect(an);
      this.src = src;
      const buf = new Float32Array(an.fftSize);
      const btn = $('tunerBtn');
      if (btn) btn.textContent = 'Detener afinador';
      const loop = () => {
        if (!this.active) return;
        an.getFloatTimeDomainData(buf);
        const f = autoCorrelate(buf, ctx.sampleRate);
        if (f > 60 && f < 1000) {
          const midi = 69 + 12 * Math.log2(f / 440);
          this.smooth = this.smooth === null || Math.abs(this.smooth - midi) > 1 ? midi : this.smooth * 0.8 + midi * 0.2;
          const m = this.smooth;
          const near = Math.round(m);
          const cents = Math.round((m - near) * 100);
          const str = STRING_MIDI.reduce((best, sm, i) => (Math.abs(sm - m) < Math.abs(STRING_MIDI[best] - m) ? i : best), 0);
          const note = $('tunerNote'), needle = $('tunerNeedle'), c = $('tunerCents');
          if (note) {
            note.textContent = `${NOTE[((near % 12) + 12) % 12]}${Math.floor(near / 12) - 1}`;
            needle.style.left = `${50 + Math.max(-50, Math.min(50, cents))}%`;
            const ok = Math.abs(cents) <= 5;
            needle.classList.toggle('ok', ok);
            note.classList.toggle('ok', ok);
            const diff = Math.round((m - STRING_MIDI[str]) * 100);
            c.textContent = ok && near === STRING_MIDI[str] ? `✓ ${6 - str}ª cuerda afinada`
              : `${cents > 0 ? '+' : ''}${cents} cents · cuerda más cercana: ${6 - str}ª (${diff > 0 ? 'baja' : 'sube'} ${Math.abs(diff) > 60 ? 'bastante' : 'un poco'})`;
          }
        }
        this.raf = requestAnimationFrame(loop);
      };
      loop();
    },
    stop() {
      this.active = false;
      cancelAnimationFrame(this.raf);
      if (this.stream) this.stream.getTracks().forEach(t => t.stop());
      if (this.src) this.src.disconnect();
      this.stream = null; this.smooth = null;
      const btn = $('tunerBtn');
      if (btn) btn.textContent = '🎤 Activar afinador';
    },
  };

  return {
    render(view) {
      if (view === 'cancion') renderSong();
      if (view === 'aprender') renderLearn();
      if (view !== 'aprender') tuner.stop();
    },
  };
}

// Autocorrelación para detectar la frecuencia fundamental.
function autoCorrelate(buf, sr) {
  const n = buf.length;
  let rms = 0;
  for (let i = 0; i < n; i++) rms += buf[i] * buf[i];
  if (Math.sqrt(rms / n) < 0.01) return -1;
  let r1 = 0, r2 = n - 1;
  for (let i = 0; i < n / 2; i++) if (Math.abs(buf[i]) < 0.2) { r1 = i; break; }
  for (let i = 1; i < n / 2; i++) if (Math.abs(buf[n - i]) < 0.2) { r2 = n - i; break; }
  const b = buf.slice(r1, r2);
  const m = b.length;
  const c = new Float32Array(m);
  for (let lag = 0; lag < m; lag++) {
    let s = 0;
    for (let j = 0; j < m - lag; j++) s += b[j] * b[j + lag];
    c[lag] = s;
  }
  let d = 0;
  while (d < m - 1 && c[d] > c[d + 1]) d++;
  let maxv = -1, maxp = -1;
  for (let i = d; i < m; i++) if (c[i] > maxv) { maxv = c[i]; maxp = i; }
  if (maxp <= 0 || maxp >= m - 1) return -1;
  const x1 = c[maxp - 1], x2 = c[maxp], x3 = c[maxp + 1];
  const a = (x1 + x3 - 2 * x2) / 2, bb = (x3 - x1) / 2;
  const T0 = a ? maxp - bb / (2 * a) : maxp;
  return sr / T0;
}

// Ilustraciones de postura (SVG esquemáticos).
const ILLUS = {
  fret: `<svg viewBox="0 0 240 120" role="img" aria-label="Dónde pisar la cuerda">
    <rect x="10" y="30" width="220" height="60" rx="6" fill="#3a2a1c"/>
    ${[40, 120, 200].map(x => `<rect x="${x - 3}" y="30" width="6" height="60" fill="#c9ced9"/>`).join('')}
    ${[42, 54, 66, 78].map((y, i) => `<line x1="10" y1="${y}" x2="230" y2="${y}" stroke="#d8dbe4" stroke-width="${1 + i * 0.4}"/>`).join('')}
    <circle cx="186" cy="54" r="9" fill="#35d07f"/><text x="186" y="20" fill="#35d07f" font-size="12" font-weight="800" text-anchor="middle">✓ justo detrás</text>
    <circle cx="160" cy="66" r="9" fill="#ffd23f"/><text x="164" y="110" fill="#ffd23f" font-size="12" font-weight="700" text-anchor="end">más fuerza</text>
    <circle cx="200" cy="78" r="9" fill="#ff4d6d" opacity=".85"/><text x="234" y="110" fill="#ff4d6d" font-size="12" font-weight="700" text-anchor="end">✗ encima</text>
  </svg>`,
  thumb: `<svg viewBox="0 0 240 150" role="img" aria-label="Pulgar detrás del mástil y dedos arqueados">
    <path d="M70 60 Q120 40 170 60 L170 100 Q120 120 70 100 Z" fill="#3a2a1c"/>
    <path d="M70 60 Q120 40 170 60" stroke="#d8dbe4" stroke-width="3" fill="none"/>
    <ellipse cx="120" cy="118" rx="16" ry="10" fill="#e6b694"/>
    <text x="120" y="144" fill="#9aa3bd" font-size="11" text-anchor="middle">pulgar detrás</text>
    <path d="M200 120 C200 60 175 20 140 22 C120 24 112 36 118 50" stroke="#e6b694" stroke-width="16" fill="none" stroke-linecap="round"/>
    <circle cx="118" cy="50" r="5" fill="#35d07f"/>
    <text x="8" y="16" fill="#35d07f" font-size="11" font-weight="800">yema y dedo arqueado</text>
    <path d="M70 21 L112 46" stroke="#35d07f" stroke-width="1.5"/>
  </svg>`,
  strum: `<svg viewBox="0 0 240 140" role="img" aria-label="Movimiento de rasgueo desde la muñeca">
    <circle cx="60" cy="70" r="10" fill="#9aa3bd"/><text x="60" y="100" fill="#9aa3bd" font-size="11" text-anchor="middle">muñeca</text>
    <path d="M70 70 L160 70" stroke="#e6b694" stroke-width="14" stroke-linecap="round"/>
    <path d="M175 20 A 115 115 0 0 1 175 120" stroke="#4f80ff" stroke-width="4" fill="none" stroke-dasharray="6 5"/>
    <path d="M168 112 L176 124 L184 110" stroke="#4f80ff" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path d="M195 120 A 135 135 0 0 0 195 20" stroke="#35d07f" stroke-width="4" fill="none" stroke-dasharray="6 5"/>
    <path d="M187 30 L195 18 L203 31" stroke="#35d07f" stroke-width="4" fill="none" stroke-linecap="round"/>
    <text x="150" y="136" fill="#4f80ff" font-size="11" font-weight="800" text-anchor="end">↓ en los números</text>
    <text x="150" y="14" fill="#35d07f" font-size="11" font-weight="800" text-anchor="end">↑ en las «y»</text>
  </svg>`,
  sit: `<svg viewBox="0 0 240 140" role="img" aria-label="Postura sentado">
    <circle cx="70" cy="28" r="14" fill="#9aa3bd"/>
    <path d="M70 42 L70 95 L110 95 L110 132" stroke="#9aa3bd" stroke-width="10" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
    <ellipse cx="105" cy="78" rx="30" ry="24" fill="#c47a3a"/><circle cx="105" cy="78" r="7" fill="#2a1a10"/>
    <path d="M128 66 L215 30" stroke="#5a3a20" stroke-width="10" stroke-linecap="round"/>
    <path d="M150 52 L215 30" stroke="#d8dbe4" stroke-width="1.5"/>
    <text x="175" y="70" fill="#35d07f" font-size="12" font-weight="800">mástil hacia arriba</text>
    <text x="20" y="70" fill="#35d07f" font-size="12" font-weight="800" transform="rotate(-90 20 70)">espalda recta</text>
  </svg>`,
};
