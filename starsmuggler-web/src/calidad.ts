/* ============================================================
   StarSmuggler Web — Calidad de render (bajo / medio / alto)
   Persistida en localStorage; afecta a: resolución (pixelRatio),
   bloom, cantidad de partículas, luces puntuales de VFX y sombras.
   Las sombras se aplican al construir el sector (cambio de sector).
   ============================================================ */

export type NivelCalidad = 'bajo' | 'medio' | 'alto';

export interface ParamsCalidad {
  pixelRatio: number;      // escalado de resolución
  bloom: boolean;          // UnrealBloomPass
  escalaParticulas: number; // multiplicador de emisión de partículas
  lucesVfx: number;        // luces puntuales simultáneas
  sombras: boolean;        // sombras direccionales (naves + estación)
}

export const PARAMS_CALIDAD: Record<NivelCalidad, ParamsCalidad> = {
  bajo: { pixelRatio: 1, bloom: false, escalaParticulas: 0.55, lucesVfx: 2, sombras: false },
  medio: { pixelRatio: 1.5, bloom: true, escalaParticulas: 0.8, lucesVfx: 3, sombras: false },
  alto: { pixelRatio: 2, bloom: true, escalaParticulas: 1, lucesVfx: 5, sombras: true },
};

const CLAVE = 'starsmuggler_calidad';

/** Calidad por defecto: alto en escritorio, medio en pantallas de alta densidad. */
export function calidadPorDefecto(): NivelCalidad {
  return window.devicePixelRatio > 2 ? 'medio' : 'alto';
}

export function cargarCalidad(): NivelCalidad {
  try {
    const q = localStorage.getItem(CLAVE) as NivelCalidad | null;
    if (q === 'bajo' || q === 'medio' || q === 'alto') return q;
  } catch { /* sin localStorage */ }
  return calidadPorDefecto();
}

export function guardarCalidad(q: NivelCalidad) {
  try {
    localStorage.setItem(CLAVE, q);
  } catch { /* sin localStorage */ }
}

/** ¿Hay sombras direccionales activas ahora mismo? (lo consulta world.ts al construir) */
export let sombrasActivas = false;
export function fijarSombrasActivas(v: boolean) { sombrasActivas = v; }

/** PixelRatio efectivo limitado por el dispositivo. */
export function pixelRatioEfectivo(q: NivelCalidad): number {
  return Math.min(window.devicePixelRatio || 1, PARAMS_CALIDAD[q].pixelRatio);
}
