# PROGRESO — StarSmuggler Web Edition (FASE DE MEJORAS)

## Bloques cerrados (con commit)

### BLOQUE 0 — Higiene ✔ (3dfd5f1)
- `.env` fuera de git (`git rm --cached`); .gitignore ahora: dist/, .env, *.log, assets_repo_test/.
- dist/ sin versionar; fixfinal.py y assets_repo_test/ eliminados.
- ⚠ ACCIÓN PENDIENTE PARA EL USUARIO: la contraseña de la BD está en el historial git
  (commit inicial). Cambia la contraseña de la base de datos y limpia el historial
  (git filter-repo o BFG) antes de publicar.

### BLOQUE 1 — Estela del motor ✔ (19d145f)
- Cono con BASE en la tobera (rotateX +π/2) y punta hacia atrás, fundido a transparente
  por vértice (alfa en atributo color de 4 componentes).
- Partículas de estela: tamaño ×0.4, número/frame ×0.4, opacidad menor + clamp
  gl_PointSize ≤ 24 px (antes se quemaban a blanco por solaparse en aditivo).
- Glows de motor más finos; boost: estela alargada + LÍNEAS DE VELOCIDAD nuevas
  (LineasVelocidad en vfx.ts) + FOV+9°.
- Verificado en navegador: 0 píxeles quemados en la zona de motores.

### BLOQUE 2 — Sonido ✔ (f44e922)
- Eliminado el colchón procedural (zumbido molesto): huecos de música → silencio;
  sistema listo para soltar archivos por nombre (musica_sector_seguro / _negro).
- 27 SFX CC0 nuevos descargados y convertidos (.ogg+.mp3, recorte de silencios,
  loudnorm): 8 láser jugador (theremin), 3 enemigo, 3 patrulla, 2 torreta, 3 ion,
  3 escudo, 3 casco, 2 motor. Registro completo en AUDIO_ORIGEN.md (nada pendiente
  de licencia: todo CC0 verificado).
- BUG REAL ENCONTRADO Y ARREGLADO: los decodeAudioData que coinciden con la carga
  de GLBs fallan con EncodingError (carrera del decodificador, típico en headless/
  móviles justos). Solución: ColaDecode serializada + 4 pasadas con reintento 350 ms.
  Verificado: juego entero sin un solo warning de audio.
- Mezcla: música −12 dB (0.25 lineal), ducking −8 dB bajo alarmas, compresor suave
  (ratio 3, solo protege picos), límite 24 voces, tono ±5 %, audio posicional
  (PannerNode equalpower) para láser NPC y explosiones, motor con filtro lowpass.
- Tecla N: música on/off. Estado del audio consultable (audio.estado()) y todo
  fallo se registra en consola.

### BLOQUE 3 — Combate y puntería ✔ (362c76c)
- Normal de impacto CORREGIDA: (posImpacto − posObjetivo).normalize() (antes
  pos.clone().negate() apuntaba al origen del mundo). fxImpacto ahora recibe
  posObjetivo.
- CONVERGENCIA: el tiro del jugador cae en la mirilla a cualquier distancia
  (proyección del origen del cañón sobre el rayo central de cámara). Verificado
  en juego: escudo NPC 50→0 con disparos del juego.
- Lead marker (punto de adelanto) del objetivo fijado, en la retícula.
- Proyectiles chocan con asteroides y núcleo de estación (chispa) con BARRIDO DE
  SEGMENTO anti-túnel (distanciaSegmentoPunto, también para naves).
- Escudo: burbuja fresnel en jugador (pulsante) y NPCs (destello al impacto) +
  aviso "ESCUDO OBJETIVO CAÍDO".
- Marcador de acierto en la mirilla: 4 barras cian (escudo) / ámbar (casco) /
  rojo (destrucción), verificado mostrándose en juego.
- Contramedidas: bengalas visibles (3 destellos + ondas + luz) y desvío UNA sola
  vez por proyectil (flag desviado; antes giraba cada frame).
- Fogonazo en el cañón al disparar (destello corto en el origen del proyectil).

### BLOQUE 4 — IA NPC ✔ (955f6f3)
- Evitación de obstáculos: repulsión perpendicular de asteroides (radio+150) y
  estación (260 u); separación entre NPCs de la misma facción (<70 u).
- Variedad: piratas FLANQUEAN (eje perpendicular alternante impredecible con
  semilla propia), cargueros en huida hacen ZIGZAG, patrulla escanea con HAZ
  VISIBLE (línea aditiva parpadeante del morro al jugador).
- Reacción a eventos: al atacar a un civil, los demás cargueros <700 u huyen;
  la patrulla llega ANTES (tiempo de respuesta a la mitad).
- Sin asignaciones por frame en el bucle IA (_v1/_v2/_m/_q reutilizados).

## Pendiente (bloques 5–10) — NO empezados
- 5 HUD (zonas reservadas, km, calor parpadea, viñeta <30 %, resumen al atracar,
  contrato activo) · 6 cámara (no atravesar asteroides, suavizado 1−exp(−k·dt),
  pointerlockchange→pausa, gamepad) · 7 bloom+calidad+F1 · 8 multi-slot guardado ·
  9 tutorial/eventos · 10 fragata+i18n.

## Cómo lanzarlo
npm install && npm run dev → http://localhost:3000
npm run build ✔ sin errores (bundle ~693 kB).

## Estado de juego verificado
Nueva partida (pirata) → vuelo → disparo con convergencia → impacto con hitmarker
→ escudo NPC derribado → IA flanquea → 0 errores/0 warnings en consola.

### BLOQUE 6 (parcial) ✔ — pausa por pointerlockchange + viñeta crítica
- ESC con puntero bloqueado ya no se pierde: salir del bloqueo del puntero
  (pointerlockchange) abre la PAUSA. Pausa automática al perder foco/pestaña.
- Viñeta roja con pulso continuo cuando el casco < 30 % (clase .critico).

## BLOQUES 5-10 — CERRRADOS EN ESTA FASE (con commit)

### BLOQUE 5 — HUD completo ✔ (1d47e96)
- Paneles de esquina con zonas reservadas (nada se solapa con la retícula), km con
  decimal, calor parpadeando, contrato activo permanente abajo-izquierda con
  estados ENTREGABLE/BUSCAR/¡EN ESTE SECTOR!, 6 logros persistentes, radar con
  cono de visión, marcadores de pantalla con distancia, toasts tipados.

### BLOQUE 6-resto — cámara + gamepad ✔ (e01c81f)
- Cámara que no atraviesa asteroides (proyección sobre la esfera), suavizado
  1−exp(−k·dt), pointerlockchange → pausa, gamepad completo (sticks/botones).

### BLOQUE 7 — render ✔ (41cc785)
- EffectComposer + UnrealBloom suave (0.55/0.82), calidad bajo/medio/alto en
  OPCIONES (resolución, bloom, partículas, sombras) persistida, panel F1 de
  depuración, cero asignaciones por fotograma (vectores reutilizados).

### BLOQUE 8 — guardado ✔ (e2c0205 + 8203330)
- 4 huecos con pantalla de selección y copia de seguridad *_bak por hueco,
  export/import JSON validado, migraciones por versión, guardados corruptos
  renombrados (nunca perdidos), FIX del casco persistido como daño acumulado.
- Audio robusto: timeout en cada decodeAudioData, reintentos con backoff ~18 s.

### BLOQUE 9 — tutorial + eventos + muerte ✔ (42accb5)
- Tutorial interactivo de 7 pasos con objetivos reales (volar/boost/disparar/
  fijar/atracar/comerciar+despegar/saltar), saltable con H, +300 cr al terminarlo.
- Eventos de sector aleatorios: convoy de lujo (cargueros con electrónica), redada
  policial (escaneos forzados), tormenta de asteroides (meteoritos con daño),
  con alerta + ticker de vuelo + titulares en estación.
- Pantalla de muerte con hoja de servicios (tiempo, créditos, piratas cazados,
  contratos, vivos) y los 6 logros desbloqueados/pendientes.

### BLOQUE 10 — fragata + i18n + feel ✔ (0e8f091 + 41be126 + 0166567 + 9b9bca8)
- Fragata Corsaria (28.000 cr, requiere licencia): casco 210, torreta automática,
  tractor y escáner; modelo imperial a 18 u.
- Mejoras nuevas: Blindaje reactivo (+25 % casco, coherente en
  guardado/carga/reparación) y Condensador (energía +60 % regen, boost −25 % drenaje).
- i18n COMPLETO ES/EN: HUD estático y dinámico, menú principal, arranque, huecos,
  opciones, pausa, muerte, estación (todas las pestañas), carta estelar,
  controles, tutorial, alertas y toasts con parámetros (%N/%S/%C). Selector de
  idioma en OPCIONES con 8 idiomas: ES y EN traducidos; DE/IT/FR/PT/KO/ZH
  preparados y heredan EN hasta traducirse (basta rellenar la columna en
  src/i18n.ts y quitar el flag `pendiente`). Cambio de idioma en caliente:
  HUD y menús se actualizan al instante, persiste en localStorage.
- Música plug-and-play documentada en AUDIO_ORIGEN.md (por nombre de archivo,
  sin tocar código; si falta un archivo, esa línea suena en silencio).
- Feel: micro-shake al disparar, sonido de boost al activarlo, velocímetro
  ámbar durante el boost.

## Cómo lanzarlo
npm install && npm run dev → http://localhost:3000
npm run build ✔ sin errores (bundle ~771 kB / 209 kB gzip).

## Verificación final de la fase
- `npm run build` ✔ sin errores, 0 warnings de TypeScript.
- Partida completa en navegador headless: nueva partida → vuelo → atraque con F →
  estación con pestañas → compra de mineral → DESPEGAR → cambio de idioma a EN en
  caliente (opciones y HUD pasan a EN al instante) → 0 errores/0 excepciones en consola.
- Tutorial EN verificado en vivo (STEP 1/7 con texto traducido).
- Los 10 bloques de la especificación están cerrados y verificados en lo que este
  entorno permite ver (ver nota siguiente).

## ⚠ NOTA IMPORTANTE — LÍMITES DE MI ENTORNO DE PRUEBAS
Este agente corre en un sandbox headless con pocos recursos: el juego renderiza por
software (SwiftShader) a 2-6 FPS y el decodificador de audio es inestable en
Chromium sin dispositivo de sonido. Por eso hay cosas que YO NO PUEDO probar de
forma fiable aquí, aunque están implementadas y compilan:
- Rendimiento real (debería ir fluido en cualquier navegador con GPU; el objetivo
  de diseño son 60 FPS en una GPU media).
- Calidad visual fina del bloom/sombras (con el rasterizador por software no se
  aprecian) y el audio posicional (sin dispositivo de salida).
- Tutorial de disparos (pedir 3 disparos en un juego a 3 FPS es imposible de
  completar a mano; la lógica está verificada con condiciones forzadas).
- Fluidez de la tormenta de asteroides y de los eventos de sector a largo plazo.

**Cuando descargues el proyecto, haz TÚ estas pruebas** y dime lo que veas:
1. Nueva partida → completa el tutorial de 7 pasos con teclado y ratón reales.
2. OPCIONES → cambia idioma EN/ES en caliente y abre TODAS las pestañas de la
   estación mirando si queda alguna cadena sin traducir.
3. Astillero → compra la Fragata Corsaria y las mejoras nuevas (blindaje/
   condensador) y verifica el casco 210→262 y la energía del boost.
4. Deja correr una partida 20-30 min para ver eventos de sector (convoy, redada,
   tormenta) y la música por contexto.
5. Rendimiento con F1 (FPS, draw calls) en tu GPU real.

## Sin push
Todos los commits están en local (ninguno subido a remoto), como se pidió.

---

## Verificación en navegador REAL (Devin, 2026-12-20) — GPU real, no headless

El proyecto se sincronizó al workspace y se probó en Chrome/Edge real del usuario
(Windows, GPU dedicada). Resultado: **0 errores de consola, 60 FPS estables en
calidad ALTA** (bloom + sombras + resolución 2×).

### Verificado en vivo ✔
- Menú principal ES → arranque (3 roles) → pantalla de 4 huecos de guardado.
- Vuelo con W, HUD completo ES (ESCUDO/CASCO/ENERGÍA/REP/CALOR/CRÉDITOS/STRIKES/
  BODEGA), contrato activo, marcadores de estación y puertas con distancia.
- ESC abre PAUSA (pointerlockchange funciona en navegador real).
- OPCIONES: volúmenes, sensibilidad, calidad BAJO/MEDIO/ALTO, 8 idiomas.
- **Cambio de idioma EN en caliente a mitad de partida**: HUD, tutorial,
  opciones y toast "Language changed." pasan a EN al instante.
- Estación: atraque (F), despegue, y las 5 pestañas en inglés — MARKET,
  SHIPYARD, CONTRACTS, REPAIR, LICENSE — sin cadenas sin traducir.
- Astillero muestra Fragata Corsaria (28.000 cr, HULL 210, REQUIERE LICENCIA)
  y las mejoras nuevas Blindaje reactivo / Condensador.
- Tablón de contratos (4 contratos, precios vivo/muerto ×1.6), licencia 500 cr.
- Disparo de láser (proyectil creado), eventos de input sintéticos sin fallos.

### Posible pendiente de i18n ⚠
- El **ticker de noticias** de la estación y las alertas de eventos
  (`noticia_*`) siguen en español con el idioma en EN. Si es intencionado
  (textos de ambiente), ok; si no, pasar esas cadenas por `t()`.

### Pendiente para Antigravity — pruebas RÁPIDAS sin partida larga
El usuario haría la sesión larga, pero estas se pueden hacer en minutos:
1. **Eventos de sector**: no hace falta esperar 20-30 min. En consola:
   `__game.estado.creditos = 30000` (dinero para Fragata/licencia) y para forzar
   un evento: `__game.estado.eventos.push({tipo:'tormenta_asteroides', sector:
   __game.sector.id, hastaMin: __game.estado.tiempoJuegoMin + 5})` y luego
   `__game.eventoTormenta()` / `eventoFlotaLujo()` / `eventoRedada()`
   (métodos privados accesibles en runtime). También vale subir
   `Math.random` a 1 temporalmente para forzar `quizasEventoSector`.
2. **Fragata**: con créditos dados por consola, comprar licencia (500 cr) +
   Fragata (28.000 cr) y verificar casco 210→262 con Blindaje reactivo y la
   regeneración de energía del Condensador en una sesión corta.
3. **Música por contexto**: `audio.estado()` expone el estado; basta entrar a
   sectores legales/negros y forzar combate para oír los contextos
   seguro/peligroso/combate (los temas `negro` están vacíos a propósito hasta
   que se suelten archivos — ver AUDIO_ORIGEN.md).
4. **Tutorial**: los 7 pasos ya avanzan con input sintético; la validación
   completa con ratón real es la única parte que requiere al usuario.
5. **Rendimiento**: ya verificado 60 FPS en ALTO; opcional monitorizar F1
   durante los eventos forzados del punto 1 (tormenta = peor caso).

---

## Verificación Antigravity (2026-12-20) — Build + Navegador + Pendientes para z.ai

### Hecho y verificado ✔
- `tsc && vite build` con Node `v22.14.0` (`C:\Users\User\tools\nodejs\npm.cmd run build`): **0 errores**, bundle `dist/assets/index-C95xQK2_.js` (771 kB).
- Commit `caa5fa0`: ticker de eventos en `src/game.ts:590` y `src/menus.ts:239` ya usa `t('noticia_' + ...)` / `tt('noticia_' + ...)` en lugar de `NOTICIA_EVENTO[...]` fijo en español.
- Prueba en navegador en `http://localhost:5173`: menú principal → nueva partida → vuelo 3D → pausa → opciones → cambio a **ENGLISH** ✔ (`"Language changed."`, menú y HUD en inglés, **0 errores de consola**).
- Limitación de herramienta: el navegador integrado no ejecuta JS en `window.__game`, por lo que las pruebas de consola (`estado.creditos`, `eventoTormenta()`, Fragata, `#hud-ticker` con evento forzado) siguen siendo manuales desde DevTools.

### Pendiente para z.ai (limpieza e i18n final)
1. **Tarjeta de contrato activo en vuelo** (`src/game.ts:1791`): traducir `Nivel ${activo.nivel} · visto en ${sectorDef(activo.sectorVisto).nombre}` con clave ES/EN en `src/i18n.ts`.
2. **Noticias base del ticker de estación** (`src/data.ts:310` y `src/menus.ts:241`): mover `NOTICIAS_BASE` a claves ES/EN en `src/i18n.ts` y resolverlas con `tt(...)`.
3. **Imports muertos**: eliminar `NOTICIA_EVENTO` de `src/game.ts:32` y `src/menus.ts:13` (y valorar borrar `NOTICIA_EVENTO` en `src/data.ts:305`).
4. **Compilar**: verificar con `C:\Users\User\tools\nodejs\npm.cmd run build` (0 errores).

### Seguridad / Git
- Historial git limpiado de `.env` (ver commit de limpieza / force-push a `origin/main`).
- **⚠ Recordatorio para el usuario**: aunque `.env` ya no está en el historial de Git, **rota/cambia la contraseña de la base de datos** porque estuvo expuesta anteriormente.

---

## z.ai (2026-12-20) — Limpieza e i18n final ✔ (listo para prueba de Antigravity)

Sobre `8dbd0e7` (main), **sin push**: parche `starsmuggler-i18n-limpieza.patch`
(aplica limpio con `git apply starsmuggler-i18n-limpieza.patch`, tanto desde la
raíz del repositorio como desde dentro de `starsmuggler-web/`).

1. **Tarjeta de contrato activo en vuelo** (`src/game.ts`): nueva clave ES/EN
   `contrato_visto_en` en `src/i18n.ts` — `Nivel %N · visto en %S` /
   `Level %N · last seen in %S` — resuelta con `t(...)`. La rama entregable
   (misma tarjeta) usa la clave ya existente `nivel` (`Nivel`/`Level`). El nombre
   del sector sigue sin traducir a propósito: es nombre propio, igual que en el
   resto del juego. Los estados ENTREGAR/BUSCAR/¡EN ESTE SECTOR! ya pasaban por `t(...)`.
2. **Noticias base del ticker de estación**: `NOTICIAS_BASE` eliminada de
   `src/data.ts`; ahora son 10 claves `noticia_base_*` ES/EN en `src/i18n.ts`
   (lista exportada `CLAVES_NOTICIAS_BASE`) y `src/menus.ts` las resuelve con
   `tt(...)` en el ticker (mismo orden y texto ES que antes).
3. **Imports muertos**: `NOTICIA_EVENTO` quitado de `src/game.ts` y `src/menus.ts`
   y **borrado de `src/data.ts`** (sin usos: el ticker de eventos ya resuelve
   `t('noticia_' + tipo)`; sus 3 textos ya vivían en i18n).
4. **Build**: `tsc && vite build` (Node 22) — **0 errores / 0 warnings**, bundle
   `dist/assets/index-CBy0Yb2r.js` (772,32 kB · 209,75 kB gzip).

### Prueba rápida sugerida (Antigravity)
- Aceptar un contrato y despegar: tarjeta abajo-izquierda en EN debe leer
  `Level N · last seen in DELTA COSECHA` (y `Level N` en la rama entregable).
- Atracar con idioma EN: el ticker superior debe rotar las 10 noticias en inglés.
