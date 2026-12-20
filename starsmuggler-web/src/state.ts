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
}

const CLAVE = 'starsmuggler_save_v1';

export function crearEstado(inicio: 'carguero' | 'armada' | 'cazador'): Estado {
  const cfg = inicio === 'carguero' ? BALANCE.inicio.carguero : inicio === 'armada' ? BALANCE.inicio.armada : BALANCE.inicio.cazador;
  const e: Estado = {
    version: 1,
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

export function guardar(e: Estado) {
  try {
    localStorage.setItem(CLAVE, JSON.stringify(e));
  } catch (err) {
    console.warn('No se pudo guardar', err);
  }
}
export function cargar(): Estado | null {
  try {
    const raw = localStorage.getItem(CLAVE);
    if (!raw) return null;
    const e = JSON.parse(raw) as Estado;
    if (!e.version) return null;
    // migraciones simples por versión aquí
    return e;
  } catch {
    return null;
  }
}
export function borrarGuardado() {
  localStorage.removeItem(CLAVE);
}
export function hayGuardado(): boolean {
  return !!localStorage.getItem(CLAVE);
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
