# Fábrica de reels de vitral

Desde la carpeta `vitral/`. Un reel = una historia con un personaje y un problema, en un escenario que cambia con la historia, con cada frase mostrada tal cual (lo que hizo funcionar Mateo 7:24 y Pedro).

1. `python serie-vitral/nuevo.py <slug>`: crea la carpeta con `config.json`, `guion.md` y `scene.js` de plantilla.
2. Guion en `guion.md` (70-80 s), con OK del usuario. Versículo nunca repetido. Pasar por `humanizer`.
3. Voces (ElevenLabs, una toma): Brian narra en `assets/narracion-raw.mp3`; Philemon lee cada versículo en `assets/versiculo-*.mp3`. Música en `assets/musica/`.
4. `npx --yes hyperframes@0.9.91 transcribe assets/narracion-raw.mp3 -l es`, y mover `transcript.json` a `assets/`.
5. `python ../serie-vitral/build.py --groups`: lista los subtítulos numerados (se arman solos de hasta 3 palabras). Con esos números se llenan `shots` y `mid_verses.after` en `config.json`.
6. `scene.js`: una escena por toma. Piezas del motor:
   - Figuras: `saint({x, y, s, pose, ...})` con poses stand, pray, open, hold, staff, reach, y `kneel`.
   - Fondos: `chaos(fn)` para el caos y `backdrop(fn)` con `FOCUS` para los rayos de Dios; `skyGlow(...)` da el color.
   - `FOCUS` queda fijo en cada toma, en la fuente de luz (sol, estrella, Jesús, puerta). Nunca con `lerp`: el círculo de rayos se desliza con cada frase y molesta (Navidad v2). Así lo hacía Pedro.
   - Jesús nunca con las palmas levantadas (parece que se rinde). `open` ya baja los brazos para recibir; en la mesa, `hold` y `bread: true`.
   - El niño Jesús usa `child()`, que ya trae cara de bebé dormido; nunca una cara de adulto.
   - Figuras siempre derechas: sin `lean`. Girar la figura entera inclina la cara y se ve raro.
   - `RAGGED_RAYS = true` arriba del `scene.js` (ya viene en la plantilla): cada rayo termina a otro largo, sin el anillo que rodeaba la luz. El sol se queda.
   - Alrededor de un sol, nada de rayos: `FOCUS = null` y `chaos(fn)`, solo vidrios sueltos sin forma, con el `sun()` encima.
   - Escenario: `glassHills`, `timber`, `starPane`, `pane`, `cuts`, `room`, `table`, `archWindow`, `house`.
   - Botón de seguir (usuario, 2026-12-16): con `"follow": true` en `config.json` (ya viene en `nuevo.py`), cuando la voz dice «sígueme» aparece grande el avatar del canal (`serie-vitral/avatar.png`, el logo: cruz con rayos dorados) con el «+» rojo de seguir y una etiqueta dorada «SÍGUEME»; el «+» late, se vuelve check y estallan vidrios dorados. Va sobre el mantel o el suelo, nunca sobre caras. Sin flechas: el botón real de seguir está en otro lugar en cada red. El cierre hablado tiene que decir «sígueme».
   - Cada parte del escenario lleva su propio vidrio para que no se mezclen (Navidad v2). Bajo techo la pared es de ladrillos sin rayos: `FOCUS = null`. Puertas y ventanas usan rombos emplomados: `glassShape(forma, color, 4, 9, QUARRY)`. El piso se queda como está. Las figuras tienen que resaltar por su silueta: si se pierden, se oscurece o se apaga la pared (`room({ wall, panel })`), nunca las figuras.
7. Revisión barata: `python ../serie-vitral/build.py` y luego `npx --yes hyperframes@0.9.91 check --json` (cero errores y cero textos fuera de zona segura). Después, UNA hoja de `snapshot --at` con un cuadro por toma.
8. Render y mezcla, varios reels de noche: `bash serie-vitral/cola.sh reel-a reel-b`, con el registro en `serie-vitral/cola.log`. Para uno solo: render y luego `python ../serie-vitral/mezcla.py`. El MP4 final queda en `vitral/<slug>.mp4`.

Límites reales: unas 520 créditos de voz por reel (30 545 al mes da para unos 58 reels), 20 publicaciones al mes en el plan gratis de Metricool, y unos 25-30 min de render por reel en esta PC.
