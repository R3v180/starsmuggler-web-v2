#!/bin/bash
# Prepara los SFX CC0 para StarSmuggler Web: recorta silencios, normaliza,
# convierte a .ogg y .mp3 y los coloca en public/assets/audio/sfx/
set -e
DEST="/home/z/my-project/starsmuggler-web/public/assets/audio/sfx"
T="/tmp/sfx-cc0"

convertir() {
  local src="$1" nombre="$2" extra="${3:-}"
  # recorte de silencios (silenceremove), normalización a -16 dBFS RMS aprox
  ffmpeg -y -v error -i "$src" -af "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.02,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.02,areverse,loudnorm=I=-18:TP=-3,aresample=44100 $extra" \
    -c:a libvorbis -q:a 5 "$DEST/${nombre}.ogg"
  ffmpeg -y -v error -i "$src" -af "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.02,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.02,areverse,loudnorm=I=-18:TP=-3,aresample=44100 $extra" \
    -c:a libmp3lame -q:a 4 "$DEST/${nombre}.mp3"
  echo "  + $nombre"
}

TH="$T/pack4/extracted/Zane's Theremin Lasers"
RD="$T/pack1/extracted"
KE="$T/pack3/extracted"
QE="$T/pack2/extracted"

echo "== LÁSER JUGADOR (theremin, agudo barrido descendente) =="
convertir "$TH/Short/Smooth 3.wav"  laser_jugador_n1
convertir "$TH/Short/Smooth 4.wav"  laser_jugador_n2
convertir "$TH/Short/Smooth 5.wav"  laser_jugador_n3
convertir "$TH/Short/Space 10.wav" laser_jugador_n4
convertir "$TH/Short/Smooth 2.wav"  laser_jugador_n5

echo "== LÁSER ENEMIGO (grave) =="
convertir "$TH/Short/Smooth 7.wav"  laser_enemigo_n1
convertir "$TH/Short/Smooth 14.wav" laser_enemigo_n2
convertir "$TH/Short/Smooth 16.wav" laser_enemigo_n3

echo "== LÁSER PATRULLA =="
convertir "$RD/sfx_05a.ogg" laser_patrulla_n1
convertir "$RD/sfx_05c.ogg" laser_patrulla_n2
convertir "$RD/sfx_14a.ogg" laser_patrulla_n3

echo "== TORRETA (rápida) =="
convertir "$TH/Short/Hyper 4.wav" torreta_n1
convertir "$TH/Short/Hyper 6.wav" torreta_n2

echo "== CAÑÓN DE IONES =="
convertir "$KE/zap1.mp3" ion_n1
convertir "$RD/sfx_15c.ogg" ion_n2
convertir "$RD/sfx_15b.ogg" ion_n3

echo "== IMPACTO ESCUDO =="
convertir "$KE/phaserUp2.mp3" escudo_n1
convertir "$KE/phaserUp3.mp3" escudo_n2
convertir "$TH/Short/Hyper 2.wav" escudo_n3

echo "== IMPACTO CASCO =="
convertir "$QE/shoot_01.ogg" casco_n1
convertir "$QE/shoot_02.ogg" casco_n2
convertir "$RD/sfx_10c.ogg" casco_n3

echo "== MOTOR (loop suave) =="
convertir "$QE/loop_machine_01.ogg" motor_nuevo_01 "aloop=loop=0:2"
convertir "$QE/loop_machine_02.ogg" motor_nuevo_02 "aloop=loop=0:2"

echo "== EXTRA JUGADOR (Kenney, tono completo) =="
convertir "$KE/laser4.mp3" laser_jugador_n6
convertir "$KE/laser6.mp3" laser_jugador_n7
convertir "$KE/laser7.mp3" laser_jugador_n8

echo "LISTO"
