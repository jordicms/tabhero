# TabHero 🎸

Practica acordes y rasgueos de guitarra **al ritmo**, al estilo Guitar Hero pero con tablaturas.
Los acordes cambian solos, ves el siguiente antes de que llegue y la guitarra guía y el metrónomo marcan el tempo.

## Qué incluye

- **Autopista en perspectiva**: cada carril es una cuerda (6ª Mi grave a la izquierda, 1ª Mi aguda a la derecha).
  - Las **compuertas de colores** anuncian el próximo acorde con el traste y el dedo en cada carril (○ al aire, × no tocar).
  - Las **barras con flecha** son los rasgueos: azul ↓ hacia abajo, verde ↑ hacia arriba. Grandes = fuertes, finas = suaves. La barra cubre las cuerdas que conviene tocar.
  - Los **chevrones tenues** son huecos: no golpear, pero la mano sigue moviéndose.
- **Panel de acordes**: diagrama del acorde actual (mismo formato que la hoja de práctica), siguiente acorde con cuenta atrás y, en el último tiempo, **anillos discontinuos** que indican adónde mover cada dedo.
- **Patrón de rasgueo en directo** con el contador `1 y 2 y…` / `1 e y a…` resaltando la subdivisión que toca.
- **Sonido**: guitarra sintetizada (Karplus-Strong) con las posiciones reales y metrónomo, con cuenta atrás de un compás.
- **Puntuación**: rasga la autopista con el dedo hacia abajo/arriba (móvil), usa `↓`/`↑` o `J`/`K` (ordenador) o activa el **micrófono** y toca tu guitarra de verdad. Perfecto/Bien/Casi/Fallo, racha, multiplicador, precisión y récord por canción.
- **Auto-tempo**: sube X BPM cada N vueltas hasta el tempo original.
- **Calibración** de latencia para pantalla/teclado y micrófono.
- **Crea tus progresiones**: `G:4 D:4 Am:8 C:4`.
- Funciona en móvil (vertical y horizontal), mantiene la pantalla encendida mientras tocas y se puede instalar como app (PWA, también sin conexión).

## Tres vistas

- **Tocar**: la autopista con los acordes y rasgueos al ritmo.
- **Canción**: hoja de estudio de la canción elegida:
  - todos los acordes que necesitas, con diagrama, consejo y botón para oírlos;
  - tu progreso: marca los acordes que ya sabes;
  - los cambios de acorde ordenados por dificultad (qué dedos se quedan fijos y cuáles se mueven), con un botón para practicar cada cambio en bucle;
  - la estructura en compases y los rasgueos;
  - un plan para aprenderla. Se puede imprimir.
- **Aprender**: escuela general:
  - primeros pasos y cómo leer diagramas;
  - postura y manos, con ilustraciones y problemas frecuentes;
  - biblioteca de acordes por grupos;
  - constructor de ejercicios de cambios de acorde;
  - ritmo y patrones para practicar;
  - afinador por micrófono con notas de referencia;
  - una rutina de práctica y las canciones que ya puedes tocar con los acordes que sabes.

## Canciones incluidas

27 canciones de cinco niveles, muchas con **versión original y versión para principiantes** (sin cejillas, con capo o con acordes abiertos) y divididas en **secciones** (intro, estrofa, estribillo, puente…) que se pueden practicar sueltas o en la canción completa.

Entre otras: Wonderwall, She, Boulevard of Broken Dreams, Losing My Religion, Corazón de mimbre, Ya no existe la vida, La vereda de la puerta de atrás, While My Guitar Gently Weeps, Yesterday, Angie, Sweet Child O' Mine, Nothing Else Matters (6/8, arpegio), The Unforgiven II, Fade to Black, Mar adentro, La chispa adecuada, Pequeña gran revolución, Canon Rock, Recuerdos de la Alhambra (ejercicio de trémolo en 3/4) y Zombie.

Las progresiones se han contrastado con varias fuentes, pero son versiones de práctica: los rasgueos son aproximaciones y las partes en las que las fuentes no coinciden están marcadas «por confirmar».

### Formato de una canción (`js/songs.js`)

```js
{
  id: 'wonderwall', title: 'Wonderwall', artist: 'Oasis', level: 2, bpm: 87, meter: 4, capo: 2,
  versions: [{
    id: 'original', name: 'Original', patterns: ['wonderwall', 'pop'],
    sections: [
      { id: 'estrofa', name: 'Estrofa', prog: 'Em7:2 G*:2 Dsus4:2 A7sus4:2', pattern: 'pop' },
    ],
    form: ['estrofa', 'estrofa'],
  }],
}
```

Los patrones (`js/patterns.js`) admiten rasgueo (`D d U u -`) y arpegio (`B` bajo, `b` bajo alterno, `1`–`6` cuerda, `P` bajo + 1ª), en 3/4, 4/4, 6/8 y 12/8. Los acordes están en `js/chords.js`; las cejillas y los acordes por encima del 4º traste se dibujan solos.

## Ejecutar en local

No hace falta compilar nada: es HTML, CSS y JavaScript.

```bash
python3 -m http.server 8000
```

Abre <http://localhost:8000>. (El micrófono solo funciona en `localhost` o con HTTPS.)

## Publicar en GitHub Pages

Es una web estática: GitHub Pages la sirve directamente desde la rama `main`, sin compilar nada.
Solo hay que activarlo una vez: **Settings → Pages → Build and deployment → Source: Deploy from a branch → Branch: `main` / `(root)` → Save**.
A partir de ahí cada push a `main` se publica solo en `https://jordicms.github.io/tabhero/`.

## Atajos de teclado

| Tecla | Acción |
| --- | --- |
| `Espacio` | Tocar / pausa |
| `↓` / `J` | Rasgueo hacia abajo |
| `↑` / `K` | Rasgueo hacia arriba |
| `−` / `+` | Tempo −5 / +5 (con `Mayús`, de 1 en 1) |
| `1`–`4` | Cambiar rasgueo |
| `M` / `G` | Metrónomo / guitarra guía |
| `R` | Reiniciar |

## Estructura

```
index.html          interfaz
css/styles.css      estilos (escritorio, móvil vertical y horizontal)
js/chords.js        biblioteca de acordes
js/patterns.js      patrones de rasgueo y arpegio
js/songs.js         canciones, versiones y secciones
js/data.js          utilidades comunes
js/audio.js         guitarra sintetizada, metrónomo y detector de rasgueos por micrófono
js/highway.js       autopista en canvas
js/diagram.js       diagramas de acordes en SVG
js/app.js           reloj, programación del audio, puntuación, panel y navegación
js/views.js         vistas «Canción» y «Aprender», afinador
js/tips.js          consejos por acorde y grupos de la biblioteca
```

Para añadir una canción, agrega una entrada a `SONGS` en `js/songs.js` (y el acorde a `js/chords.js` si no existe).
