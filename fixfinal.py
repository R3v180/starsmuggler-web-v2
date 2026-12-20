#!/usr/bin/env python3
"""fixfinal.py — Correcciones finales Star Smuggler.

1. Orientación del jugador al spawn: el morro del modelo es −Z pero
   Object3D.lookAt apunta +Z al objetivo → la nave miraba de espaldas.
   Se apunta lookAt al punto reflejado de la estación respecto del jugador
   (2*playerPos − estacionPos), de modo que −Z (morro) mire a la estación.
2. Tiras de neón más gruesas (1.3 → 2.6) y neón rojo del mercado negro
   más alto (1.6 → 2.6) para que se vean a distancia de spawn.

Semántica: reemplazos EXACTOS; cada cadena buscada debe aparecer exactamente
1 vez en su archivo. Fase de verificación previa: si alguno falla (0 o >1
ocurrencias) se ABORTA sin modificar ningún archivo.
"""
import sys
from pathlib import Path

BASE = Path("/home/z/my-project/starsmuggler-web")
GAME = BASE / "src/game.ts"
WORLD = BASE / "src/world.ts"

# NOTA (tira transversal): la consigna indicaba BoxGeometry(52, 1.3, 1.3),
# pero el código real tiene BoxGeometry(42, 1.3, 1.3). "52" es la POSICIÓN x
# de la tira (tiraX.position.set(52, 26.7, 53)); su largo real es 42 (el
# techo del hangar abarca x∈[31,73] = 42 unidades). La intención del cambio
# es engrosar 1.3→2.6 SIN alterar el largo, por lo que se conserva el largo
# real 42.
REPLACEMENTS = [
    # ---- 1a. crearJugador(): orientación al spawn ----
    (
        GAME,
        "      this.player.pos.copy(this.sector.estacion.pos).add(new THREE.Vector3(Math.cos(angSalida) * 110, rand(-15, 25), Math.sin(angSalida) * 110));\n"
        "      this.player.grupo.lookAt(this.sector.estacion.pos);\n",
        "      this.player.pos.copy(this.sector.estacion.pos).add(new THREE.Vector3(Math.cos(angSalida) * 110, rand(-15, 25), Math.sin(angSalida) * 110));\n"
        "      this.player.grupo.lookAt(this.player.pos.clone().multiplyScalar(2).sub(this.sector.estacion.pos));\n",
        "1a  crearJugador: lookAt reflejado (morro hacia la estación)",
    ),
    # ---- 1b. cargarSector(): reubicación tras salto por puerta ----
    (
        GAME,
        "        if (puerta) {\n"
        "          this.player.pos.copy(puerta.pos).add(new THREE.Vector3(rand(60, 100), rand(-20, 20), rand(60, 100)));\n"
        "          this.player.grupo.lookAt(this.sector.estacion.pos);\n"
        "        }\n",
        "        if (puerta) {\n"
        "          this.player.pos.copy(puerta.pos).add(new THREE.Vector3(rand(60, 100), rand(-20, 20), rand(60, 100)));\n"
        "          this.player.grupo.lookAt(this.player.pos.clone().multiplyScalar(2).sub(this.sector.estacion.pos));\n"
        "        }\n",
        "1b  cargarSector (puerta): lookAt reflejado",
    ),
    # ---- 2. Tiras cian más gruesas ----
    (
        WORLD,
        "      const tira = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.3, 70), tiraMat);\n",
        "      const tira = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.6, 70), tiraMat);\n",
        "2a  tiras longitudinales techo hangar: 1.3 → 2.6",
    ),
    (
        WORLD,
        "    const tiraX = new THREE.Mesh(new THREE.BoxGeometry(42, 1.3, 1.3), tiraMat);\n",
        "    const tiraX = new THREE.Mesh(new THREE.BoxGeometry(42, 2.6, 2.6), tiraMat);\n",
        "2b  tira transversal techo: 1.3 → 2.6 (largo real 42, ver NOTA arriba)",
    ),
    (
        WORLD,
        "      const tiraF = new THREE.Mesh(new THREE.BoxGeometry(1.3, 16, 1.3), tiraMat);\n",
        "      const tiraF = new THREE.Mesh(new THREE.BoxGeometry(2.6, 16, 2.6), tiraMat);\n",
        "2c  tiras verticales frontal hangar: 1.3 → 2.6",
    ),
    # ---- 3. Neón rojo del mercado negro más alto ----
    (
        WORLD,
        "        const tira = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.6, largo), neonRojo);\n",
        "        const tira = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.6, largo), neonRojo);\n",
        "2d  neón rojo mercado negro: alto 1.6 → 2.6",
    ),
]


def main() -> int:
    # ---------- FASE 1: verificación (no se modifica nada si algo falla) ----------
    fallos: list[str] = []
    for path, old, _new, desc in REPLACEMENTS:
        if not path.exists():
            fallos.append(f"  FALLO [{desc}] archivo no encontrado: {path}")
            continue
        n = path.read_text(encoding="utf-8").count(old)
        if n != 1:
            fallos.append(f"  FALLO [{desc}] {n} ocurrencias en {path.name} (se esperaba exactamente 1)")
        else:
            print(f"  ok   [{desc}] 1 ocurrencia exacta en {path.name}")

    if fallos:
        print("\nABORTADO — no se modificó ningún archivo:")
        print("\n".join(fallos))
        return 1

    # ---------- FASE 2: aplicación (por archivo, una sola escritura) ----------
    archivos = {}
    for path, old, new, _desc in REPLACEMENTS:
        archivos.setdefault(path, []).append((old, new))

    aplicados = 0
    for path, pares in archivos.items():
        texto = path.read_text(encoding="utf-8")
        for old, new in pares:
            texto = texto.replace(old, new, 1)
            aplicados += 1
        path.write_text(texto, encoding="utf-8")
        print(f"  aplicado → {path}")

    print(f"\nLISTO: {aplicados}/{len(REPLACEMENTS)} reemplazos aplicados.")
    return 0 if aplicados == len(REPLACEMENTS) else 1


if __name__ == "__main__":
    sys.exit(main())
