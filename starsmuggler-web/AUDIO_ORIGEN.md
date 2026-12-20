# AUDIO_ORIGEN — Origen de los archivos de audio incorporados

Todos los archivos listados son **CC0 (dominio público)**, verificado en su página de OpenGameArt.
No se ha incorporado ningún audio de películas, series o videojuegos comerciales.

## Packs descargados

| Pack | Autor | URL | Licencia |
|---|---|---|---|
| 60 CC0 Sci-Fi SFX | rubberduck | https://opengameart.org/content/60-cc0-sci-fi-sfx | CC0 |
| 50 CC0 Sci-Fi SFX | Q-Effective | https://opengameart.org/content/50-cc0-sci-fi-sfx | CC0 |
| Digital SFX Set (63) | Kenney Vleugels (kenney.nl) | https://opengameart.org/content/63-digital-sound-effects-lasers-phasers-space-etc | CC0 |
| Theremin Laser SFX (83) | Zane Little Music | https://opengameart.org/content/theremin-laser-sfx | CC0 |

## Archivos incorporados (public/assets/audio/sfx/)

Conversión: recorte de silencios + normalización (loudnorm I=-18) + .ogg (vorbis q5) y .mp3 (lame q4).

| Archivo | Origen | Pack | Licencia | Formato entregado |
|---|---|---|---|---|
| laser_jugador_n1 | Short/Smooth 3.wav | Theremin Laser SFX (Zane Little) | CC0 | .ogg + .mp3 |
| laser_jugador_n2 | Short/Smooth 4.wav | Theremin | CC0 | .ogg + .mp3 |
| laser_jugador_n3 | Short/Smooth 5.wav | Theremin | CC0 | .ogg + .mp3 |
| laser_jugador_n4 | Short/Space 10.wav | Theremin | CC0 | .ogg + .mp3 |
| laser_jugador_n5 | Short/Smooth 2.wav | Theremin | CC0 | .ogg + .mp3 |
| laser_jugador_n6 | laser4.mp3 | Digital SFX Set (Kenney) | CC0 | .ogg + .mp3 |
| laser_jugador_n7 | laser6.mp3 | Digital SFX Set (Kenney) | CC0 | .ogg + .mp3 |
| laser_jugador_n8 | laser7.mp3 | Digital SFX Set (Kenney) | CC0 | .ogg + .mp3 |
| laser_enemigo_n1 | Short/Smooth 7.wav | Theremin | CC0 | .ogg + .mp3 |
| laser_enemigo_n2 | Short/Smooth 14.wav | Theremin | CC0 | .ogg + .mp3 |
| laser_enemigo_n3 | Short/Smooth 16.wav | Theremin | CC0 | .ogg + .mp3 |
| laser_patrulla_n1 | sfx_05a.ogg | 60 Sci-Fi SFX (rubberduck) | CC0 | .ogg + .mp3 |
| laser_patrulla_n2 | sfx_05c.ogg | 60 Sci-Fi SFX (rubberduck) | CC0 | .ogg + .mp3 |
| laser_patrulla_n3 | sfx_14a.ogg | 60 Sci-Fi SFX (rubberduck) | CC0 | .ogg + .mp3 |
| torreta_n1 | Short/Hyper 4.wav | Theremin | CC0 | .ogg + .mp3 |
| torreta_n2 | Short/Hyper 6.wav | Theremin | CC0 | .ogg + .mp3 |
| ion_n1 | zap1.mp3 | Digital SFX Set (Kenney) | CC0 | .ogg + .mp3 |
| ion_n2 | sfx_15c.ogg | 60 Sci-Fi SFX (rubberduck) | CC0 | .ogg + .mp3 |
| ion_n3 | sfx_15b.ogg | 60 Sci-Fi SFX (rubberduck) | CC0 | .ogg + .mp3 |
| escudo_n1 | phaserUp2.mp3 | Digital SFX Set (Kenney) | CC0 | .ogg + .mp3 |
| escudo_n2 | phaserUp3.mp3 | Digital SFX Set (Kenney) | CC0 | .ogg + .mp3 |
| escudo_n3 | Short/Hyper 2.wav | Theremin | CC0 | .ogg + .mp3 |
| casco_n1 | shoot_01.ogg | 50 Sci-Fi SFX (Q-Effective) | CC0 | .ogg + .mp3 |
| casco_n2 | shoot_02.ogg | 50 Sci-Fi SFX (Q-Effective) | CC0 | .ogg + .mp3 |
| casco_n3 | sfx_10c.ogg | 60 Sci-Fi SFX (rubberduck) | CC0 | .ogg + .mp3 |
| motor_nuevo_01 | loop_machine_01.ogg | 50 Sci-Fi SFX (Q-Effective) | CC0 | .ogg + .mp3 |
| motor_nuevo_02 | loop_machine_02.ogg | 50 Sci-Fi SFX (Q-Effective) | CC0 | .ogg + .mp3 |

## Archivos previos del proyecto (sin cambios)

- laser_jugador_01..03, laser_enemigo_01..02, canon_iones_01..02, impacto_*, explosion_*,
  boost_*, salto_*, escaner_ping_*, atraque_*, despegue_*, motor_loop_*, rayo_tractor_*,
  ui_* y music/* — provenían del repositorio original StarSmuggler-Web (assets CC0 del proyecto).
- Los SFX previos siguen como respaldo: el gestor elige primero las variantes _n* (nuevas).

## Descartes de Theremin Laser SFX (por carácter no apto)

- Long/* (más de 1 s), Up/*, Space 1-3 (cánticos largos), Star 1-2, Hyper 5 (sin barrido).
  Conservados solo los de 0.2–0.6 s con barrido descendente claro (los que funcionan como blaster).

## PENDIENTES_LICENCIA

(nada pendiente: todo lo incorporado es CC0 verificado en la página de origen)

## Música plug-and-play (sistema por nombre de archivo)

La música funciona **por convención de nombres**: el motor NO conoce archivos concretos,
solo claves. Coloca archivos OGG (y opcionalmente MP3) en `public/music/` siguiendo
esta tabla y se cargarán solos; si un archivo falta, esa línea simplemente suena en
silencio (nunca rompe nada):

| Clave (contexto) | Archivo(s) esperado(s) |
| --- | --- |
| Menú principal | `music/musica_menu_principal.ogg` |
| Sector seguro | `music/musica_sector_seguro.ogg` |
| Sector peligroso | `music/musica_sector_peligroso.ogg` |
| Sector mercado negro | `music/musica_sector_negro.ogg` |
| Combate | `music/musica_combate_01.ogg`, `music/musica_combate_02.ogg` (elige al azar) |

Para cambiar la banda sonora basta con sustituir esos archivos (misma ruta y nombre);
no hay que tocar código. Formato preferido OGG (Chromium/Firefox), MP3 como respaldo.
