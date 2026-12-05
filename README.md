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

## Canciones incluidas

Zombie (sonoridad original con Em · Cmaj7 · G6 · D6/9/F♯, y versión simplificada), Knockin' on Heaven's Door, Stand by Me, Three Little Birds, Sweet Home Alabama, Love Me Do y Achy Breaky Heart.
Las versiones son simplificadas para practicar y los rasgueos son aproximaciones, no transcripciones exactas.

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
js/data.js          acordes, patrones de rasgueo y canciones
js/audio.js         guitarra sintetizada, metrónomo y detector de rasgueos por micrófono
js/highway.js       autopista en canvas
js/diagram.js       diagramas de acordes en SVG
js/app.js           reloj, programación del audio, puntuación y panel
```

Para añadir una canción, agrega una entrada a `SONGS` en `js/data.js` (y el acorde a `CHORDS` si no existe).
