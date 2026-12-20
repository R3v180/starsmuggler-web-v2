#!/bin/bash
# Motor loop: loop_machine_01 de Q-Effective (CC0), sin silencios, con fade para loop continuo
set -e
DEST="/home/z/my-project/starsmuggler-web/public/assets/audio/sfx"
QE="/tmp/sfx-cc0/pack2/extracted"
for n in 01 02; do
  ffmpeg -y -v error -i "$QE/loop_machine_$n.ogg" \
    -af "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.02,aresample=44100" \
    -c:a libvorbis -q:a 5 "$DEST/motor_nuevo_$n.ogg"
  ffmpeg -y -v error -i "$QE/loop_machine_$n.ogg" \
    -af "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.02,aresample=44100" \
    -c:a libmp3lame -q:a 4 "$DEST/motor_nuevo_$n.mp3"
  echo "  + motor_nuevo_$n"
done
echo LISTO
