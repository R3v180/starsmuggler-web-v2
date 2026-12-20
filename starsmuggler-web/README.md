# StarSmuggler — Web Edition

Un juego espacial 3D de comercio, contrabando, piratería y cazarrecompensas que corre entero en el navegador. Compra barato, vende caro… o incapacita cargueros con tu cañón de iones y saquea el botín. O cobra contratos: los objetivos VIVOS pagan un 60 % más.

Construido con **Three.js + TypeScript + Vite**, con los modelos, audio, cielos y fuentes CC0 del proyecto original y las reglas de juego completas de `docs/` (economía dinámica, reputación, calor policial, strikes, inspecciones, tres roles jugables).

## Ejecutar

npm install
npm run dev

Abre http://localhost:3000, haz clic en NUEVA PARTIDA y elige tu arranque: Carguero (comerciante), Nave armada (pirata) o Cazador con licencia.

## Los tres bucles

- **Comerciante**: compra en el mercado, vuela a otro sector (las rutas rentables cambian solas por oferta y demanda), vende, compra naves y mejoras.
- **Pirata**: escanea cargueros (V), incapacítalos con iones (clic der.), remolca el botín con el tractor (T) y blanquéalo en el Refugio Sigma. Ojo con el calor: a 50 las patrullas te atacan y ponen precio a tu cabeza.
- **Cazarrecompensas**: acepta contratos del tablón, rastrea con el escáner, captura VIVO (iones + tractor hasta una estación legal, ×1,6) o recoge la prueba si lo destruyes.

Sin game over: morir cuesta una multa y tu carga, nada más.

## Estructura

- `src/data.ts` — todo el balance del juego (naves, mercancías, sectores, armas, reglas).
- `src/game.ts` — orquestador: bucles, reputación/calor, inspecciones, contratos, patrullas.
- `src/world.ts` — construcción de sectores: estaciones, puertas de salto, asteroides, planetas, cielos.
- `src/npc.ts` — IA de cargueros, patrullas, piratas y cazadores.
- `src/combat.ts` / `src/vfx.ts` — proyectiles y partículas pooled.
- `public/assets/` — assets CC0 del repositorio original (naves, estaciones, entorno, audio, cielos, fuentes).

Guardado automático en `localStorage` al atracar.
