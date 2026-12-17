# Vitral vivo

Motor de animación para reels verticales (1080 × 1920) con estética de vitral de iglesia. Cada cuadro se dibuja con código sobre un `<canvas>` 2D, sin imágenes ni video de archivo: piezas de vidrio de color, emplomado oscuro, textura, relieve y la luz que entra por la ventana.

- Autor: [MiguxlVF](https://github.com/MiguxlVF)
- Creado: 14 de diciembre de 2026 (primer reel en este estilo: *¿Sobre qué estás construyendo tu vida?*, Mateo 7:24)
- Uso: reels bíblicos del canal Anilume en TikTok, Instagram y YouTube

## Las dos variantes

Las dos comparten el mismo motor (`serie-vitral/engine.js`). Hay un clip de 8 s de cada una en `serie-vitral/muestras/`, sin audio.

| Variante | Figuras | Función |
|---|---|---|
| Sin rostro | Siluetas de vidrio sin rasgos, armadas por articulaciones | `person()` |
| Con rostro | Santos de vidrio con túnica en pliegues, manto, halo y cara pintada en grisalla (cejas, ojos, nariz, boca, barba) | `saint()` |

Jesús es siempre la misma figura. El niño de la escena del pesebre tiene su propia función, `child()`.

## Qué hace el motor

- Fondo: la ventana detrás de cada escena. Ladrillos de vidrio parejos, con rayos de luz alrededor de un foco (`backdrop()` con `FOCUS`) o vidrio roto suelto para los momentos de caos (`chaos()`).
- Figuras: `person()` y `saint()`. Poses `stand`, `pray`, `open`, `hold`, `staff` y `reach`, además de `kneel`.
- Escenario: colinas (`glassHills`, `hills`), casas (`house`, que también se derrumba), cuartos con piso en perspectiva (`room`), mesas, puertas, ventanas en arco, vigas, estrellas, sol, agua, lluvia y rayos.
- Vidrio: cada pieza lleva degradado de luz, vetas, burbujas, un brillo, relieve en las figuras y plomo con bisel. Las puertas y ventanas usan rombos emplomados (`QUARRY`).
- Cámara: `cam(zoom, x, y)` por toma, con fundido corto entre tomas.

## Cómo se arma un reel

El reel es una composición [HyperFrames](https://hyperframes.heygen.com) (HTML + GSAP que se renderiza a MP4). Desde la carpeta que contiene `serie-vitral/`:

1. `python serie-vitral/nuevo.py <slug>` crea la carpeta del reel con `config.json`, `guion.md` y `scene.js`.
2. Se escribe el guion (70-80 s) y se graban la narración y los versículos en `assets/`.
3. `npx --yes hyperframes@0.9.91 transcribe assets/narracion-raw.mp3 -l es` saca los tiempos de cada palabra.
4. `python ../serie-vitral/build.py --groups` numera los subtítulos. Con esos números se indican en `config.json` las tomas (`shots`) y dónde entran los versículos (`mid_verses`).
5. En `scene.js` se escribe una función por toma con las piezas del motor.
6. `python ../serie-vitral/build.py` arma `index.html` a partir de `base.html`, `engine.js` y `scene.js`, con subtítulos animados palabra por palabra, tarjetas de versículo, título final y botón de seguir.
7. `npx --yes hyperframes@0.9.91 render -o render.mp4` y luego `python ../serie-vitral/mezcla.py` mezclan voz, versículos y música a −14 LUFS.

`serie-vitral/cola.sh` hace los pasos 6 y 7 para varios reels seguidos. El paso a paso completo, con las reglas de estilo, está en `serie-vitral/GUIA.md`.

`navidad-es-pecado/` es un reel completo de ejemplo (*¿Celebrar Navidad es pecado?*, Romanos 14:5-6 y Lucas 2:11): su `scene.js` y su `config.json`.

## Qué no está aquí

Narraciones, música, videos finales y el logo del canal quedan fuera: tienen licencias o derechos propios. `serie-vitral/nuevo.py` copia también un `plantilla/CLAUDE.md`, que es el archivo que genera `npx hyperframes init`; para usarlo, créalo con ese comando y ponlo en `serie-vitral/plantilla/`.

## Licencia

Ver [LICENSE](LICENSE).
