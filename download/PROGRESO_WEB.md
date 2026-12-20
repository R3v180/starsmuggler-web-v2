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

## SIGUIENTE PASO RECOMENDADO
Continuar con el BLOQUE 5 (HUD) y 7 (bloom/calidad/F1) — son los de más impacto
visual restante. La base de código está limpia: 0 errores de compilación y 0
warnings en consola en la última verificación completa de partida.

## Verificación final de la sesión
- `npm run build` ✔ sin errores (bundle 703 kB / 189 kB gzip).
- Partida pirata completa en navegador headless: vuelo, disparo con convergencia,
  escudo NPC derribado (50→0), hitmarker visible, 0 errores/0 warnings en consola.
- 27 SFX nuevos en .ogg+.mp3, todo CC0 documentado en AUDIO_ORIGEN.md.
- 12 commits, estado limpio, sin push (como se pidió).

## Lo que NO llegó a hacerse en esta sesión (por límite de tiempo del agente)
- BLOQUE 5 completo (HUD: zonas reservadas de paneles, km con decimal, calor
  parpadeando, resumen al atracar mejorado, contrato activo permanente).
- BLOQUE 7 (bloom EffectComposer + calidad bajo/medio/alto + panel F1).
- BLOQUE 8 (multi-slot de guardado, export/import JSON, migraciones).
- BLOQUE 9 (tutorial interactivo, eventos de sector, resumen de muerte con stats).
- BLOQUE 10 (fragata, i18n).
- Del BLOQUE 6 quedan pendientes: cámara sin atravesar asteroides, suavizado
  1−exp(−k·dt), vista cinemática al atracar/saltar, gamepad.
- Todo lo anterior está especificado arriba y el código base está limpio para
  continuar: la siguiente sesión puede empezar directamente por BLOQUE 5.
