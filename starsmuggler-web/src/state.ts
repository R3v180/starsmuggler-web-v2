/* ============================================================
   StarSmuggler Web — Estado de partida y guardado (localStorage)
   ============================================================ */
import { NAVES, BALANCE, MERCANCIAS, ESTACIONES, SECTORES, NOMBRES_PIRATAS, NOMBRES_EMPRESAS } from './data';
import { randInt, elegir } from './util';

export interface NaveEstado {
  id: string;              // id de naveDef
  casco: number;           // daño actual
  mejoras: string[];       // ids de mejoras
}

export interface Contenedor {
  mercanciaId: string;
  cantidad: number;
  robado: boolean;         // botín: solo mercado negro
}

export interface Contrato {
  id: number;
  nombre: string;
  nivel: 1 | 2 | 3;
  sectorVisto: string;
  recompensaMuerto: number;
  recompensaViva: number;
  estado: 'activo' | 'completado' | 'abandonado';
  vivo: boolean;           // se exigió vivo
}

export interface EstadoMercado {
  stocks: Record<string, number>;   // mercancía → stock
  tendencia: Record<string, number>; // para HUD ↑↓ (-1..1)
}

export interface Estado {
  version: number;
  // Perfil
  creditos: number;
  reputacion: number;
  calor: number;
  strikes: { t: number }[];        // marcas de tiempo de juego (min)
  suspensionLicenciaHasta: number; // min de juego
  licenciaCaza: boolean;
  // Flota
  flota: NaveEstado[];
  naveActiva: number;
  // Inventario de la nave activa: mercancíaId → unidades
  carga: Record<string, number>;
  cargaRobada: Record<string, number>; // botín pendiente de vender (solo negro)
  pruebaContrato: number | null;   // id del contrato con prueba recogida (muerto)
  remolcando: number | null;       // id del contrato capturado vivo
  contramedidas: number;
  // Mundo
  sector: string;
  ultimaEstacion: string;
  tiempoJuegoMin: number;
  mercados: Record<string, EstadoMercado>;
  contratos: Contrato[];
  refrescoContratosMin: number;
  contratosCompletados: number;
  eventos: { tipo: string; sector: string; hastaMin: number }[];
  // Estadísticas para resumen
  stats: { minutosJugados: number; creditosGanados: number; piratasCazados: number; contratosVivos: number };
  // Logros desbloqueados (id → true) y sectores visitados (explorador)
  logros?: Record<string, boolean>;
  visitados?: string[];
  // Config
  inicio: string | null; // arranque elegido
  guardadoEl?: number;   // fecha del último guardado (ms)
}

/* ================== GUARDADO MULTI-SLOT ==================
   4 huecos + copia de seguridad automática (la versión anterior
   de cada hueco se conserva en *_bak). Los archivos corruptos NO
   se pierden: se renombran a *_corrupto_<ts> y se intenta el bak.
   La clave antigua starsmuggler_save_v1 se migra sola al hueco 0. */

export const NUM_SLOTS = 4;
const CLAVE_LEGADO = 'starsmuggler_save_v1';
const CLAVE_SLOT = (i: number) => `starsmuggler_slot_${i}`;
const VERSION_ACTUAL = 2;

/** ¿localStorage disponible? (se comprueba al arrancar) */
let lsOk = true;
export function comprobarLocalStorage(): boolean {
  try {
    localStorage.setItem('__t', '1');
    localStorage.removeItem('__t');
    lsOk = true;
  } catch {
    lsOk = false;
  }
  return lsOk;
}
export function localStorageOk(): boolean { return lsOk; }

/** Migraciones reales por versión: v1 → v2 añade logros/visitados. */
function migrar(e: Estado): Estado {
  if (!e.version) e.version = 1;
  if (e.version < 2) {
    e.logros = e.logros ?? {};
    e.visitados = e.visitados ?? [e.sector];
    e.version = 2;
  }
  // defensivo ante JSON a medias
  e.stats = e.stats ?? { minutosJugados: 0, creditosGanados: 0, piratasCazados: 0, contratosVivos: 0 };
  if (!e.flota?.length) e.flota = [{ id: 'mulo', casco: 0, mejoras: [] }];
  if (typeof e.naveActiva !== 'number' || e.naveActiva >= e.flota.length) e.naveActiva = 0;
  return e;
}

/** La partida legada (v1) pasa sola al hueco 0 si este está libre. */
function migrarLegado() {
  try {
    const legado = localStorage.getItem(CLAVE_LEGADO);
    if (legado && !localStorage.getItem(CLAVE_SLOT(0))) {
      localStorage.setItem(CLAVE_SLOT(0), legado);
    }
  } catch { /* sin localStorage */ }
}

export function guardar(e: Estado, slot = 0) {
  if (!lsOk) return;
  try {
    e.guardadoEl = Date.now();
    const clave = CLAVE_SLOT(slot);
    const previo = localStorage.getItem(clave);
    // copia de seguridad: la versión anterior queda en *_bak
    if (previo) localStorage.setItem(`${clave}_bak`, previo);
    localStorage.setItem(clave, JSON.stringify(e));
  } catch (err) {
    console.warn('[guardado] no se pudo guardar', err);
  }
}

function interpretar(raw: string, slot: number, esBackup: boolean): Estado | null {
  try {
    const e = JSON.parse(raw) as Estado;
    if (typeof e.version !== 'number') throw new Error('sin versión');
    return migrar(e);
  } catch (err) {
    // archivo corrupto: NO se pierde — se conserva renombrado
    try { localStorage.setItem(`${CLAVE_SLOT(slot)}_corrupto_${Date.now()}`, raw); } catch { /* lleno */ }
    if (!esBackup) {
      const bak = localStorage.getItem(`${CLAVE_SLOT(slot)}_bak`);
      if (bak) return interpretar(bak, slot, true);
    }
    console.warn(`[guardado] hueco ${slot} ilegible (${err instanceof Error ? err.message : err}); se conserva copia`);
    return null;
  }
}

export function cargarSlot(slot: number): Estado | null {
  try {
    migrarLegado();
    const raw = localStorage.getItem(CLAVE_SLOT(slot));
    if (!raw) {
      const bak = localStorage.getItem(`${CLAVE_SLOT(slot)}_bak`);
      return bak ? interpretar(bak, slot, true) : null;
    }
    return interpretar(raw, slot, false);
  } catch {
    return null;
  }
}

export function borrarSlot(slot: number) {
  try {
    localStorage.removeItem(CLAVE_SLOT(slot));
    localStorage.removeItem(`${CLAVE_SLOT(slot)}_bak`);
  } catch { /* sin localStorage */ }
}

export interface InfoSlot {
  sector: string; creditos: number; nave: string;
  tiempoMin: number; fecha: string; nivel: number;
}

/** Resumen de un hueco para la pantalla de selección (sin cargar la partida). */
export function infoSlot(slot: number): InfoSlot | null {
  try {
    const raw = localStorage.getItem(CLAVE_SLOT(slot));
    if (!raw) return null;
    const e = JSON.parse(raw) as Estado;
    const nave = e.flota?.[e.naveActiva ?? 0];
    const def = NAVES.find(n => n.id === nave?.id);
    return {
      sector: e.sector ?? '—',
      creditos: e.creditos ?? 0,
      nave: def?.nombre ?? '—',
      tiempoMin: e.tiempoJuegoMin ?? 0,
      fecha: e.guardadoEl ? new Date(e.guardadoEl).toLocaleString('es-ES', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) : '—',
      nivel: e.contratosCompletados ?? 0,
    };
  } catch {
    return null;
  }
}

export function hayAlgunSlot(): boolean {
  migrarLegado();
  for (let i = 0; i < NUM_SLOTS; i++) {
    if (localStorage.getItem(CLAVE_SLOT(i))) return true;
  }
  return !!localStorage.getItem(CLAVE_LEGADO);
}

/** Exporta el JSON crudo de un hueco (para descargar como archivo). */
export function exportarSlot(slot: number): string | null {
  try {
    return localStorage.getItem(CLAVE_SLOT(slot));
  } catch {
    return null;
  }
}

/** Importa un JSON en un hueco (validado). Devuelve el estado o null. */
export function importarSlot(slot: number, texto: string): Estado | null {
  try {
    const e = JSON.parse(texto) as Estado;
    if (typeof e.version !== 'number' || !Array.isArray(e.flota) || typeof e.creditos !== 'number') {
      throw new Error('estructura no válida');
    }
    const m = migrar(e);
    guardar(m, slot);
    return m;
  } catch (err) {
    console.warn('[guardado] importación rechazada:', err);
    return null;
  }
}

/* ---------- compatibilidad (partida rápida en hueco 0) ---------- */
export function cargar(): Estado | null { return cargarSlot(0); }
export function borrarGuardado() { borrarSlot(0); }
export function hayGuardado(): boolean { return hayAlgunSlot(); }

export function crearEstado(inicio: 'carguero' | 'armada' | 'cazador'): Estado {
  const cfg = inicio === 'carguero' ? BALANCE.inicio.carguero : inicio === 'armada' ? BALANCE.inicio.armada : BALANCE.inicio.cazador;
  const e: Estado = {
    version: VERSION_ACTUAL,
    creditos: cfg.creditos,
    reputacion: cfg.reputacion,
    calor: cfg.calor,
    strikes: [],
    suspensionLicenciaHasta: 0,
    licenciaCaza: cfg.licencia_caza,
    flota: [{ id: cfg.nave, casco: 0, mejoras: [] }],
    naveActiva: 0,
    carga: {},
    cargaRobada: {},
    pruebaContrato: null,
    remolcando: null,
    contramedidas: 2,
    sector: cfg.nave === 'sabueso' ? 's1' : 's1',
    ultimaEstacion: 'alfa',
    tiempoJuegoMin: 0,
    mercados: {},
    contratos: [],
    refrescoContratosMin: 0,
    contratosCompletados: 0,
    eventos: [],
    stats: { minutosJugados: 0, creditosGanados: 0, piratasCazados: 0, contratosVivos: 0 },
    logros: {},
    visitados: ['s1'],
    inicio,
  };
  for (const est of ESTACIONES) {
    const stocks: Record<string, number> = {};
    const tend: Record<string, number> = {};
    for (const m of MERCANCIAS) {
      stocks[m.id] = m.contrabando ? 40 : 200;
      tend[m.id] = 0;
    }
    e.mercados[est.id] = { stocks, tendencia: tend };
  }
  refrescarContratos(e);
  return e;
}

let idContrato = 1;
export function refrescarContratos(e: Estado) {
  e.contratos = [];
  const nombresDisponibles = [...NOMBRES_PIRATAS].sort(() => Math.random() - 0.5);
  for (let i = 0; i < BALANCE.cazarrecompensas.contratos; i++) {
    const nivel = elegir([1, 1, 2, 2, 3]) as 1 | 2 | 3;
    const sector = elegir(SECTORES.filter(s => s.id !== 's1')).id;
    const base = nivel === 1 ? 600 : nivel === 2 ? 1200 : 2400;
    e.contratos.push({
      id: idContrato++,
      nombre: nombresDisponibles[i % nombresDisponibles.length],
      nivel,
      sectorVisto: sector,
      recompensaMuerto: base,
      recompensaViva: Math.round(base * BALANCE.cazarrecompensas.vivo_multiplicador),
      estado: 'activo',
      vivo: Math.random() < 0.5,
    });
  }
  e.refrescoContratosMin = BALANCE.cazarrecompensas.refresco_min;
}

/* ---------- consultas ---------- */
export function naveActiva(e: Estado) {
  return e.flota[e.naveActiva];
}
export function defNaveActiva(e: Estado) {
  return NAVES.find(n => n.id === naveActiva(e).id)!;
}
export function bodegaMax(e: Estado): number {
  const def = defNaveActiva(e);
  let b = def.bodega;
  if (naveActiva(e).mejoras.includes('bodega_extra')) b = Math.round(b * 1.25);
  return b;
}
export function cargaTotal(e: Estado): number {
  let t = 0;
  for (const k in e.carga) t += e.carga[k];
  for (const k in e.cargaRobada) t += e.cargaRobada[k];
  return t;
}
export function tieneEquipo(e: Estado, equipo: string): boolean {
  const def = defNaveActiva(e);
  return (def.equipo_fijo ?? []).includes(equipo) || (equipo === 'contramedidas');
}
export function suspendido(e: Estado): boolean {
  return e.tiempoJuegoMin < e.suspensionLicenciaHasta;
}
export function recompensaJugador(e: Estado): number {
  return Math.max(0, (e.calor - 50)) * BALANCE.recompensa_por_punto_calor;
}
