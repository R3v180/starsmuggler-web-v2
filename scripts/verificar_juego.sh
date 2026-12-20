#!/usr/bin/env bash
# Verificación headless de StarSmuggler Web:
#  - arranca vite preview (dist) en puerto 3100
#  - abre el juego, inicia partida PIRATA (Cuervo), vuela, dispara,
#    fija objetivo (R), escanea (V), abre mapa (M) y pausa (ESC)
#  - comprueba que no haya errores ni warnings en consola
# Uso: ./verificar_juego.sh [segundos_vuelo]
set -u
VUELO="${1:-14}"
cd /home/z/my-project/starsmuggler-web

npx vite preview --host 127.0.0.1 --port 3100 --strictPort >/tmp/vite_preview.log 2>&1 &
VITE_PID=$!
sleep 2.5

agent-browser close >/dev/null 2>&1 || true
agent-browser open http://127.0.0.1:3100 >/dev/null
agent-browser wait 2600
agent-browser console --clear >/dev/null 2>&1 || true

# 1) gesto de activación de audio en zona NEUTRA (sin botones)
agent-browser mouse move 60 660 >/dev/null; agent-browser mouse down left >/dev/null; agent-browser mouse up left >/dev/null
agent-browser wait 600

# 2) NUEVA PARTIDA
agent-browser find role button click --name "NUEVA PARTIDA" >/dev/null 2>&1
agent-browser wait 700
agent-browser eval "document.querySelectorAll('.arranque').length" 2>/dev/null

# 3) arranque PIRATA (tarjeta 2: NAVE ARMADA) + hueco de guardado
agent-browser find text "NAVE ARMADA" click >/dev/null 2>&1
agent-browser wait 600
agent-browser find text "EMPEZAR AQUÍ" click >/dev/null 2>&1
agent-browser wait 5000

# 4) vuelo: acelerar + girar + disparar + habilidades
agent-browser keydown w >/dev/null
agent-browser mouse move 760 380 >/dev/null
agent-browser wait 900
for i in 1 2 3; do
  agent-browser mouse down left >/dev/null; agent-browser mouse up left >/dev/null
  agent-browser wait 420
done
agent-browser press r >/dev/null 2>&1 || true
agent-browser press v >/dev/null 2>&1 || true
agent-browser wait "${VUELO}"000
agent-browser keyup w >/dev/null

# 5) mapa y pausa
agent-browser press m >/dev/null 2>&1 || true
agent-browser wait 700
agent-browser press Escape >/dev/null 2>&1 || true
agent-browser wait 500

echo "===== ESTADO ====="
agent-browser eval "({hud: !document.getElementById('hud')?.classList.contains('hidden'), sector: document.getElementById('hud-sector')?.textContent, nave: document.getElementById('hud-nave')?.textContent, calor: document.getElementById('val-calor')?.textContent, contratoHud: !document.getElementById('hud-contrato')?.classList.contains('hidden'), vel: document.getElementById('val-vel')?.textContent})"
echo "===== CONSOLE ====="
agent-browser console
echo "===== PAGE ERRORS ====="
agent-browser errors
agent-browser close >/dev/null 2>&1 || true
kill $VITE_PID 2>/dev/null
echo "===== FIN ====="
