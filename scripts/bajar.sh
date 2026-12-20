#!/bin/bash
# Uso: bajar.sh <fichero_urls> <dir_destino>
# El fichero tiene una URL por línea. Descarga en paralelo y reporta.
URLS="$1"
DIR="$2"
mkdir -p "$DIR"
cd "$DIR" || exit 1
PIDS=()
NAMES=()
while IFS= read -r url; do
  [ -z "$url" ] && continue
  name="$(basename "${url%%\?*}")"
  NAMES+=("$name")
  curl -s -o "$name" "$url" &
  PIDS+=($!)
done < "$URLS"
FAIL=0
for i in "${!PIDS[@]}"; do
  if ! wait "${PIDS[$i]}"; then
    echo "FALLO: ${NAMES[$i]}"; rm -f "${NAMES[$i]}"; FAIL=$((FAIL+1))
  fi
done
echo "== Descargados $(ls | wc -l) ficheros, fallos: $FAIL ="
