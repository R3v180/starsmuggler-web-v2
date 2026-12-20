# PROGRESO — StarSmuggler Web Edition

Versión web 3D de **StarSmuggler** (comercio · piratería · cazarrecompensas) construida con **Three.js + TypeScript + Vite**, usando los assets CC0 del repositorio y los datos de balance de `data/*.json` trasladados fielmente a `src/data.ts`.

## Estado: MVP COMPLETO

Los tres perfiles se pueden jugar de principio a fin (definición de "MVP terminado" del doc 00).

## Fases (docs/09_PLAN_DE_FASES) — todas implementadas

| Fase | Contenido | Estado |
|---|---|---|
| F0 | Base Vite + TS, estructura, bucle de juego | ✔ |
| F1 | Assets resueltos y cargados desde `public/assets/` (naves reales del catálogo, escalado normalizado por bounding box, tinte de facción por código) | ✔ |
| F2 | Vuelo arcade (ratón yaw/pitch con giro limitado, W/S/A/D, Espacio/Ctrl, Q/E alabeo, boost con FOV+9°), cámara 3ª persona con suavizado, cielo equirectangular por sector (fondo + environment PBR), asteroides instanciados, colisiones con daño por velocidad | ✔ |
| F3 | Láser/iones con proyectiles pooled + glow, escudo→casco, explosiones (destello+chispas+fuego+humo+onda+luz), NPCs destructibles | ✔ |
| F4 | Economía completa: fórmula `precio = base × mult × factor_stock`, stock regenera 4 %/min, diferencial 5 %+5 %, mercado legal / gris (×1,9) / negro (×0,6 compra, 55 % botín), tendencia y "mejor venta", astillero (4 naves + 5 mejoras + cambio de nave en flota), reparación, guardado en `localStorage` + autoguardado al atracar | ✔ |
| F5 | 5 sectores con puertas de salto (portal animado con shader), salto con túnel de 5 s, tráfico NPC (cargueros con rutas, patrullas orbitando, piratas acechando), límites por sector del JSON | ✔ |
| F6 | Reputación y calor con todos los umbrales (30/50/70), strikes (3/30 min → suspensión 10 min), inspecciones al entrar (prob. ×0,4 con compartimento oculto), recompensa sobre la cabeza, HUD completo | ✔ |
| F7 | Bucle pirata: cañón de iones (3 impactos → motores off 10 s), rayo tractor, inhibidor, botín 30–60 % en 1–3 contenedores (45 s), cuenta atrás de patrulla en el HUD, venta de robado solo en Sigma al 55 %, sobornos 50 cr/punto | ✔ |
| F8 | Tablón de 4 contratos refrescados cada 5 min, cobro vivo (×1,6, remolque con tractor) o muerto (prueba en contenedor), licencia de caza (500 cr), escáner de rastreo | ✔ |
| F9 | Contramedidas (2 cargas, recarga al atracar), soltar 20 % de la carga (los piratas NPC van a por ella 6 s), compartimento oculto obligatorio para contrabando (máx. 50 % bodega), mercado gris | ✔ |
| F10 | Opciones (volúmenes 4 buses + sensibilidad), controles, 3 arranques del balance, muerte sin game over (multa 5 % mín. 150, seguro recupera 60 %), tutorial contextual | ✔ |

## Extras añadidos (mejoras sobre el suelo)

- Música con sistema de "huecos": menú/peligroso/combate con archivos reales; huecos sin archivo → colchón generativo procedural sutil con fundidos.
- Audio completo (31 SFX + 15 UI) con variantes aleatorias y tono ±5 %, motor y tractor en loop modulado por velocidad, MP3s generados para compatibilidad con Safari.
- Radar 2D con conos de visión, altura relativa y colores de facción; marcadores en pantalla con distancia y flechas de borde.
- Torreta automática del Mercante pesado; cazadores NPC a calor ≥ 70; respuesta de patrulla con cuenta atrás visible.
- Noticias/ticker en la estación, resumen de ruta al atracar, tooltips en botones deshabilitados.
- Polvo espacial para sensación de velocidad, estelas de motor por facción, faros parpadeantes, tiras de neón en estaciones (legal cian / Sigma rojo), platos satélite giratorios.

## Tests de juego realizados (headless + visión IA)

1. Menú → arranque → mundo 3D: sin errores.
2. Vuelo, boost, colisiones: OK.
3. Atraque con F → menú de estación con pestañas: OK.
4. Mercado: compra verificada (créditos, stock, bodega, botones de venta): OK.
5. Salto s1→s2 con túnel + reanudación: OK.
6. Contratos y astillero renderizan datos correctos: OK.
7. Guardar → CONTINUAR restaura todo: OK.
8. Bucle pirata: destruir carguero → contenedores → tractor → cargaRobada: OK. Calor 15→55 y rep 40→17 exactos.
9. Patrullas de respuesta e inspecciones: se disparan correctamente.
10. Muerte: multa 150 → REAPARECER con casco lleno: OK.
11. `npm run build` sin errores; bundle 687 kB (184 kB gzip).

## Bugs corregidos durante el desarrollo

- `Math.random()` dentro del callback de `find()` en `spawnCarguero`.
- Atributo GLSL `tamaño` (ñ) inválido → shader de partículas no compilaba.
- Índice fuera de rango en el reciclado del polvo espacial.
- Menú de estación no visible al atracar; HUD no se ocultaba.
- Proyectiles invisibles → geometría engordada + sprite de glow.
- Spawn fuera del radio de atraque; orientación invertida al spawnear (`lookAt` apunta +Z).
- NPCs muertos por proyectil no soltaban botín (doble autoridad de muerte).
- Nombres duplicados en contratos.

## Cómo ejecutar

npm install
npm run dev        # http://localhost:3000
npm run build      # dist/ listo para servir

## Controles

Ratón apuntar · W/S acelerar · A/D lateral · Espacio/Ctrl subir/bajar · Q/E alabeo · Shift boost · clic izq. láser · clic der. iones · T tractor · R/Tab objetivo · V escáner · C contramedidas · X soltar carga · F atracar/saltar · M mapa · Esc pausa.
