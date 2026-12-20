import { t } from './i18n';

/* ============================================================
   StarSmuggler Web — Tutorial interactivo (~2 minutos)
   Siete pasos con objetivo real: volar, boost, disparar, fijar
   objetivo, atracar, comerciar+despegar y saltar de sector.
   Se salta con H. Solo en partidas nuevas.
   ============================================================ */

export interface CtxTutorial {
  vel: number;
  boost: boolean;
  disparos: number;          // disparos del jugador acumulados
  objetivoFijado: boolean;   // hay objetivo fijado (R/Tab)
  enEstacion: boolean;        // está atracado ahora
  comercio: boolean;          // ha comprado o vendido algo
  despego: boolean;           // ha despegado alguna vez
  saltoHecho: boolean;        // ha saltado de sector
}

interface Paso {
  texto: string;
  superado(ctx: CtxTutorial): boolean;
}

const PASOS: Paso[] = [
  { texto: t('tu1'), superado: c => c.vel > 25 },
  { texto: t('tu2'), superado: c => c.boost },
  { texto: t('tu3'), superado: c => c.disparos >= 3 },
  { texto: t('tu4'), superado: c => c.objetivoFijado },
  { texto: t('tu5'), superado: c => c.enEstacion },
  { texto: t('tu6'), superado: c => c.comercio && c.despego && !c.enEstacion },
  { texto: t('tu7'), superado: c => c.saltoHecho },
];

export class Tutorial {
  private paso = -1;          // -1 = inactivo
  private terminado = false;
  /** aviso por paso superado (número de paso 0-based) */
  onPasoCompletado: ((paso: number) => void) | null = null;
  onTerminado: (() => void) | null = null;

  get activo(): boolean { return this.paso >= 0 && !this.terminado; }

  empezar() { this.paso = 0; this.terminado = false; }
  saltar() {
    if (!this.activo) return;
    this.paso = -1;
    this.terminado = true;
  }

  /** Devuelve el HTML del panel (null si no está activo) y qué paso se acaba
   *  de superar en esta llamada (o −1). */
  actualizar(ctx: CtxTutorial): { html: string | null; pasoSuperado: number } {
    if (!this.activo) return { html: null, pasoSuperado: -1 };
    let superado = -1;
    if (PASOS[this.paso].superado(ctx)) {
      superado = this.paso;
      this.onPasoCompletado?.(superado);
      this.paso++;
      if (this.paso >= PASOS.length) {
        this.paso = -1;
        this.terminado = true;
        this.onTerminado?.();
      }
    }
    if (!this.activo) return { html: null, pasoSuperado: superado };
    return {
      html: `<div class="tut-paso">${t('paso_de')} ${this.paso + 1}/${PASOS.length}</div>
             <div class="tut-texto">${PASOS[this.paso].texto}</div>
             <div class="tut-saltar">${t('tut_saltar')}</div>`,
      pasoSuperado: superado,
    };
  }
}
