/* ============================================================
   StarSmuggler Web — Datos del juego
   Valores extraídos de data/*.json del repositorio original
   (balance.json, naves.json, mercancias.json, sectores.json,
    estaciones.json, armas_y_modulos.json)
   ============================================================ */

export type Faccion = 'comerciantes' | 'policia' | 'piratas' | 'cazarrecompensas' | 'jugador';

// ---------- MERCANCÍAS ----------
export interface Mercancia {
  id: string;
  nombre: string;
  base: number;
  legal: boolean;
  contrabando: boolean;
}

export const MERCANCIAS: Mercancia[] = [
  { id: 'minerales', nombre: 'Minerales', base: 40, legal: true, contrabando: false },
  { id: 'combustible', nombre: 'Combustible', base: 60, legal: true, contrabando: false },
  { id: 'comida', nombre: 'Comida', base: 30, legal: true, contrabando: false },
  { id: 'electronica', nombre: 'Electrónica', base: 150, legal: true, contrabando: false },
  { id: 'estimulantes', nombre: 'Estimulantes sintéticos', base: 300, legal: false, contrabando: true },
  { id: 'tecnologia_robada', nombre: 'Tecnología robada', base: 500, legal: false, contrabando: true },
];

export const ECONOMIA = {
  elasticidad: 0.5,
  stock_objetivo: 200,
  regeneracion_por_min: 0.04,
  diferencial_compra: 0.05,
  diferencial_venta: 0.05,
  contrabando_stock_objetivo: 40,
  contrabando_elasticidad: 1.0,
  contrabando_max_fraccion_bodega: 0.5,
  mercado_gris_mult_venta: 1.9,
};

// ---------- ESTACIONES ----------
export interface EstacionDef {
  id: string;
  nombre: string;
  sector: string;
  tipo: 'legal' | 'mercado_negro';
  servicios: string[];
  mult: Record<string, number>;
  mult_contrabando_compra?: number;
  compra_robado_fraccion?: number;
}

export const ESTACIONES: EstacionDef[] = [
  { id: 'alfa', nombre: 'Estación Alfa', sector: 's1', tipo: 'legal',
    servicios: ['mercado', 'astillero', 'contratos', 'reparacion'],
    mult: { combustible: 0.70, comida: 0.95, electronica: 1.30, minerales: 1.05 } },
  { id: 'beta', nombre: 'Puerto Beta', sector: 's2', tipo: 'legal',
    servicios: ['mercado', 'astillero', 'contratos', 'reparacion'],
    mult: { minerales: 0.70, comida: 1.35, combustible: 1.05, electronica: 1.20 } },
  { id: 'gamma', nombre: 'Gamma Industrial', sector: 's3', tipo: 'legal',
    servicios: ['mercado', 'mercado_gris', 'reparacion', 'contratos'],
    mult: { electronica: 0.75, minerales: 1.45, combustible: 1.35, comida: 1.10 } },
  { id: 'delta', nombre: 'Delta Agro', sector: 's4', tipo: 'legal',
    servicios: ['mercado', 'mercado_gris', 'reparacion', 'contratos'],
    mult: { comida: 0.70, electronica: 1.40, combustible: 1.30, minerales: 1.10 } },
  { id: 'sigma', nombre: 'Refugio Sigma', sector: 's5', tipo: 'mercado_negro',
    servicios: ['mercado_negro', 'reparacion', 'sobornos', 'mejoras_ilegales'],
    mult: {}, mult_contrabando_compra: 0.6, compra_robado_fraccion: 0.55 },
];

// ---------- SECTORES ----------
export interface SectorDef {
  id: string;
  nombre: string;
  seguridad: 'seguro' | 'medio' | 'peligroso';
  tiempo_respuesta_patrulla_s: number;
  prob_inspeccion: number;
  patrullas: number;
  piratas_max: number;
  cargueros_max: number;
  cielo: string;
  sin_ley?: boolean;
}

export const SECTORES: SectorDef[] = [
  { id: 's1', nombre: 'Alfa Centinela', seguridad: 'seguro', tiempo_respuesta_patrulla_s: 40, prob_inspeccion: 0.35, patrullas: 3, piratas_max: 0, cargueros_max: 8, cielo: 'cielo_nebulosa_seguro.png' },
  { id: 's2', nombre: 'Beta Remanso', seguridad: 'seguro', tiempo_respuesta_patrulla_s: 40, prob_inspeccion: 0.30, patrullas: 3, piratas_max: 1, cargueros_max: 8, cielo: 'cielo_estrellas_simple.png' },
  { id: 's3', nombre: 'Gamma Forja', seguridad: 'medio', tiempo_respuesta_patrulla_s: 70, prob_inspeccion: 0.18, patrullas: 2, piratas_max: 2, cargueros_max: 7, cielo: 'cielo_banda_espacial.png' },
  { id: 's4', nombre: 'Delta Cosecha', seguridad: 'medio', tiempo_respuesta_patrulla_s: 70, prob_inspeccion: 0.15, patrullas: 2, piratas_max: 3, cargueros_max: 7, cielo: 'cielo_nebulosa_seguro.png' },
  { id: 's5', nombre: 'Sigma Sombra', seguridad: 'peligroso', tiempo_respuesta_patrulla_s: 120, prob_inspeccion: 0, patrullas: 0, piratas_max: 5, cargueros_max: 4, cielo: 'cielo_nebulosa_peligroso.png', sin_ley: true },
];

export const PUERTAS: [string, string][] = [
  ['s1', 's2'], ['s1', 's3'], ['s2', 's4'], ['s3', 's4'], ['s3', 's5'], ['s4', 's5'],
];

export const MUNDO = {
  max_naves_por_sector: 20,
  tiempo_salto_s: 5,
};

// ---------- NAVES DEL JUGADOR ----------
export interface NaveDef {
  id: string;
  nombre: string;
  rol: 'comerciante' | 'pirata' | 'cazarrecompensas';
  precio: number;
  casco: number;
  escudo: number;
  escudo_regen_por_s: number;
  vel_max: number;
  vel_boost: number;
  aceleracion: number;
  giro_deg_s: number;
  bodega: number;
  armas: string[];
  slots_modulos: number;
  equipo_fijo?: string[];
  requiere_licencia_caza?: boolean;
  modelo: string;
  desc: string;
}

export const NAVES: NaveDef[] = [
  { id: 'mulo', nombre: 'Mulo', rol: 'comerciante', precio: 0,
    casco: 120, escudo: 80, escudo_regen_por_s: 4, vel_max: 55, vel_boost: 95,
    aceleracion: 30, giro_deg_s: 95, bodega: 20, armas: ['laser_ligero'], slots_modulos: 2,
    modelo: 'craft_cargo_a',
    desc: 'Carguero de arranque. Lento pero con bodega decente. Vende barato, compra barato: el negocio está en la ruta.' },
  { id: 'cuervo', nombre: 'Cuervo', rol: 'pirata', precio: 6000,
    casco: 90, escudo: 60, escudo_regen_por_s: 4, vel_max: 80, vel_boost: 135,
    aceleracion: 48, giro_deg_s: 140, bodega: 8, armas: ['laser', 'canon_iones'], slots_modulos: 3,
    equipo_fijo: ['rayo_tractor', 'inhibidor_salto'],
    modelo: 'striker',
    desc: 'Rápido y letal. Cañón de iones, rayo tractor e inhibidor de salto: el kit completo del saqueador.' },
  { id: 'sabueso', nombre: 'Sabueso', rol: 'cazarrecompensas', precio: 7000,
    casco: 100, escudo: 70, escudo_regen_por_s: 4, vel_max: 78, vel_boost: 130,
    aceleracion: 46, giro_deg_s: 135, bodega: 6, armas: ['laser', 'canon_iones'], slots_modulos: 3,
    equipo_fijo: ['rayo_tractor', 'escaner_rastreo'], requiere_licencia_caza: true,
    modelo: 'challenger',
    desc: 'Cazador con licencia. Escáner de rastreo y tractor para capturar objetivos vivos. Requiere licencia de caza.' },
  { id: 'mercante_pesado', nombre: 'Mercante pesado', rol: 'comerciante', precio: 18000,
    casco: 260, escudo: 140, escudo_regen_por_s: 5, vel_max: 45, vel_boost: 75,
    aceleracion: 22, giro_deg_s: 60, bodega: 50, armas: ['laser_ligero', 'torreta_defensa'], slots_modulos: 3,
    modelo: 'space_truck',
    desc: 'Una fábrica con motores. Bodega de 50 y torreta automática de defensa. Los piratas lo llaman «el salary».' },
  { id: 'fragata', nombre: 'Fragata Corsaria', rol: 'cazarrecompensas', precio: 28000,
    casco: 210, escudo: 150, escudo_regen_por_s: 6, vel_max: 72, vel_boost: 120,
    aceleracion: 38, giro_deg_s: 100, bodega: 26, armas: ['laser', 'canon_iones', 'torreta_defensa'], slots_modulos: 4,
    equipo_fijo: ['rayo_tractor', 'escaner_rastreo'], requiere_licencia_caza: true,
    modelo: 'imperial',
    desc: 'La nave de guerra de un solo piloto: casco de 210, doble cañón y torreta automática. Lenta de giro, dura de matar. Requiere licencia de caza.' },
];

// ---------- NPC ----------
export interface NpcDef {
  id: string;
  faccion: Faccion;
  nombre: string;
  casco: number;
  escudo: number;
  vel_max: number;
  bodega: number;
  dps: number;
  nivel?: number;
  recompensa_viva?: number;
  recompensa_muerto?: number;
  modelo: string;
}

export const NPCS: NpcDef[] = [
  { id: 'carguero_a', faccion: 'comerciantes', nombre: 'Carguero ligero', casco: 100, escudo: 50, vel_max: 45, bodega: 15, dps: 0, modelo: 'craft_cargo_b' },
  { id: 'carguero_b', faccion: 'comerciantes', nombre: 'Carguero pesado', casco: 180, escudo: 90, vel_max: 38, bodega: 25, dps: 0, modelo: 'space_truck' },
  { id: 'pirata_t1', faccion: 'piratas', nombre: 'Corsario', casco: 70, escudo: 40, vel_max: 75, bodega: 8, dps: 14, nivel: 1, recompensa_viva: 960, recompensa_muerto: 600, modelo: 'insurgent' },
  { id: 'pirata_t2', faccion: 'piratas', nombre: 'Depredador', casco: 110, escudo: 70, vel_max: 70, bodega: 8, dps: 20, nivel: 2, recompensa_viva: 1920, recompensa_muerto: 1200, modelo: 'omen' },
  { id: 'pirata_t3', faccion: 'piratas', nombre: 'Segador', casco: 170, escudo: 110, vel_max: 66, bodega: 8, dps: 28, nivel: 3, recompensa_viva: 3840, recompensa_muerto: 2400, modelo: 'imperial' },
  { id: 'patrulla', faccion: 'policia', nombre: 'Patrulla', casco: 120, escudo: 80, vel_max: 85, bodega: 0, dps: 22, modelo: 'dispatcher' },
  { id: 'patrulla_pesada', faccion: 'policia', nombre: 'Patrulla pesada', casco: 220, escudo: 140, vel_max: 70, bodega: 0, dps: 34, modelo: 'imperial' },
  { id: 'cazador_npc', faccion: 'cazarrecompensas', nombre: 'Cazador de recompensas', casco: 130, escudo: 90, vel_max: 82, bodega: 4, dps: 24, modelo: 'zenith' },
];

// NOMBRES para NPCs generados
export const NOMBRES_PIRATAS = ['«Colmillo» Vex', 'Raspa Estelar', 'Doble K', 'Mala Espina', 'Kruela', 'Ojo de Plasma', 'Fideo', 'Chatarra Volante', 'Viuda Negra', 'Perla Sucia', 'Cuchilla', 'Zumbido', 'Mano Corta', 'Tres Dedos', 'La Hiena', 'Vapor', 'Ronquido', 'Ceniza'];
export const NOMBRES_EMPRESAS = ['Trasgos Hnos.', 'NovaFeed', 'Ceres Logistics', 'Grupo Cinturón', 'Hollín y Cía.', 'Aurora Cargo', 'Patatas Órbita'];

// ---------- ARMAS Y EQUIPO ----------
export interface ArmaDef {
  id: string;
  nombre: string;
  dano?: number;
  dano_motor?: number;
  dano_casco?: number;
  dano_escudo?: number;
  cadencia_s: number;
  vel_proyectil?: number;
  alcance: number;
  energia?: number;
  auto?: boolean;
}

export const ARMAS: Record<string, ArmaDef> = {
  laser_ligero: { id: 'laser_ligero', nombre: 'Láser ligero', dano: 8, cadencia_s: 0.30, vel_proyectil: 260, alcance: 520, energia: 4 },
  laser: { id: 'laser', nombre: 'Láser', dano: 12, cadencia_s: 0.22, vel_proyectil: 300, alcance: 600, energia: 5 },
  canon_iones: { id: 'canon_iones', nombre: 'Cañón de iones', dano_motor: 34, dano_casco: 2, dano_escudo: 18, cadencia_s: 1.2, vel_proyectil: 220, alcance: 450, energia: 10 },
  torreta_defensa: { id: 'torreta_defensa', nombre: 'Torreta de defensa', dano: 6, cadencia_s: 0.2, alcance: 350, auto: true },
};

export const EQUIPO: Record<string, { nombre: string; desc: string }> = {
  rayo_tractor: { nombre: 'Rayo tractor', desc: 'Recoge contenedores a 60 u. Mantén T.' },
  inhibidor_salto: { nombre: 'Inhibidor de salto', desc: 'Impide el salto del objetivo 20 s.' },
  escaner_rastreo: { nombre: 'Escáner de rastreo', desc: 'Ping direccional cada 6 s. Pulsa V.' },
  contramedidas: { nombre: 'Contramedidas', desc: 'Desvía proyectiles 4 s. 2 cargas. Pulsa C.' },
};

// ---------- MEJORAS ----------
export interface MejoraDef {
  id: string;
  nombre: string;
  precio: number;
  desc: string;
}
export const MEJORAS: MejoraDef[] = [
  { id: 'compartimento_oculto', nombre: 'Compartimento oculto', precio: 2500, desc: 'Prob. de inspección ×0,4 · contrabando hasta 50 % de bodega (necesario para llevarlo).' },
  { id: 'bodega_extra', nombre: 'Bodega extra', precio: 1800, desc: '+25 % de capacidad de bodega.' },
  { id: 'escudo_mejorado', nombre: 'Escudo mejorado', precio: 2200, desc: '+40 de escudo máximo.' },
  { id: 'motor_mejorado', nombre: 'Motor mejorado', precio: 2000, desc: '+12 % de velocidad máxima.' },
  { id: 'seguro_basico', nombre: 'Seguro básico', precio: 1200, desc: 'Si te destruyen, recuperas el 60 % del valor de la carga.' },
  { id: 'blindaje_reactivo', nombre: 'Blindaje reactivo', precio: 3400, desc: '+25 % de casco máximo.' },
  { id: 'condensador', nombre: 'Condensador', precio: 2600, desc: 'La energía se recarga un 60 % más rápido y el boost consume un 25 % menos.' },
];

// ---------- BALANCE ----------
export const BALANCE = {
  inicio: {
    carguero: { creditos: 1500, reputacion: 50, calor: 0, nave: 'mulo', licencia_caza: false },
    armada: { creditos: 800, reputacion: 40, calor: 15, nave: 'cuervo', licencia_caza: false },
    cazador: { creditos: 1000, reputacion: 60, calor: 0, nave: 'sabueso', licencia_caza: true },
  },
  reputacion: {
    umbral_contratos: 40,
    umbral_recargo: 25,
    recargo_estaciones: 0.15,
    umbral_veto: 10,
    venta_honrada: 0.5,
    tope_venta_honrada_10min: 3,
    contrato_cumplido: 4,
    atacar_civil: -8,
    destruir_civil: -15,
    contrabando_confiscado: -5,
    disparar_patrulla: -12,
    limpiar_nombre: 10,
  },
  calor: {
    umbrales: { escaneo: 30, ataque_y_recompensa: 50, veto_y_cazadores: 70 },
    atacar_civil: 15,
    destruir_civil: 25,
    contrabando_escaneado: 20,
    disparar_patrulla: 30,
    decaimiento_por_min: { seguro: 1, medio: 1, peligroso: 3 },
    soborno_cr_por_punto: 50,
  },
  strikes: {
    max: 3, ventana_min: 30, suspension_min: 10,
    multa_fraccion: 0.10, multa_min: 200,
  },
  recompensa_por_punto_calor: 100,
  pirateria: {
    botin_fraccion: [0.3, 0.6],
    contenedores: [1, 3],
    vida_contenedor_s: 45,
    venta_robado_fraccion: 0.55,
  },
  cazarrecompensas: {
    contratos: 4, refresco_min: 5,
    incautacion_fraccion: 0.4,
    vivo_multiplicador: 1.6,
    perdida_rep_civil: -8,
  },
  muerte: { multa_fraccion: 0.05, multa_min: 150, seguro_recuperacion: 0.6 },
  reparacion_cr_por_punto: 3,
  licencia_caza_precio: 500,
};

// ---------- COLORES DE FACCIÓN ----------
export const COLORES_FACCION: Record<Faccion, { primario: number; luz: number; etiqueta: string }> = {
  policia: { primario: 0x2f6bff, luz: 0x6fb4ff, etiqueta: 'POLICÍA' },
  piratas: { primario: 0xd8281e, luz: 0xff5a3d, etiqueta: 'PIRATA' },
  cazarrecompensas: { primario: 0xff8a1f, luz: 0xffb066, etiqueta: 'CAZADOR' },
  comerciantes: { primario: 0x3dbb6a, luz: 0x62e08c, etiqueta: 'COMERCIANTE' },
  jugador: { primario: 0x6ef7e4, luz: 0x9fffe8, etiqueta: 'JUGADOR' },
};

// ---------- LOGROS ----------
export interface LogroDef { id: string; nombre: string; desc: string }
export const LOGROS: LogroDef[] = [
  { id: 'primer_blood', nombre: 'Perro de guerra', desc: 'Caza a tu primer pirata' },
  { id: 'cazador_vivo', nombre: 'Los vivos pagan más', desc: 'Cobra un contrato con el objetivo VIVO' },
  { id: 'contrabandista', nombre: 'Alma de contrabandista', desc: 'Vende 50 unidades de contrabando' },
  { id: 'millonario', nombre: 'Millonario del cinturón', desc: 'Acumula 100.000 créditos' },
  { id: 'explorador', nombre: 'Cartógrafo', desc: 'Visita los 5 sectores' },
  { id: 'flota', nombre: 'Armador', desc: 'Ten 3 naves en tu flota' },
];

// ---------- NOTICIAS ----------
/** Titulares para los eventos de sector activos (ticker de vuelo y estación). */
export const NOTICIA_EVENTO: Record<string, string> = {
  flota_lujo: 'Un convoy de lujo sin escolta cruza el sector cargado de electrónica.',
  redada: 'Redada policial en marcha: inspecciones garantizadas en todo el sector.',
  tormenta_asteroides: 'Alerta de tormenta de asteroides: los cascos ligeros corren peligro.',
};
export const NOTICIAS_BASE = [
  'La Patrulla de Alfa recuerda: el contrabando de estimulantes sigue penalizado con 3 strikes.',
  'Ceres Logistics sube el precio del combustible tras el último ataque pirata.',
  'Se busca vivo o muerto: consultad el tablón de contratos de vuestra estación más cercana.',
  'El Refugio Sigma niega ser un mercado negro. También niega existir.',
  'Rumores de un convoy de lujo cruzando Gamma sin escolta.',
  'Delta Agro celebra su cosecha récord de comida sintética.',
  'Aviso a cargueros: asteroides desplazados cerca de las puertas de Beta.',
  'La licencia de caza se tramita en estaciones legales por 500 cr.',
  'Los cazadores informan: los objetivos vivos pagan un 60 % más.',
  'Se desaconseja volar con calor superior a 50. No preguntéis por qué.',
];

// Utilidades
export function mercancia(id: string): Mercancia {
  return MERCANCIAS.find(m => m.id === id)!;
}
export function naveDef(id: string): NaveDef {
  return NAVES.find(n => n.id === id)!;
}
export function sectorDef(id: string): SectorDef {
  return SECTORES.find(s => s.id === id)!;
}
export function estacionDeSector(sectorId: string): EstacionDef {
  return ESTACIONES.find(e => e.sector === sectorId)!;
}
export function sectoresVecinos(id: string): string[] {
  return PUERTAS.filter(p => p[0] === id || p[1] === id).map(p => (p[0] === id ? p[1] : p[0]));
}
export function formatear(n: number): string {
  return Math.round(n).toLocaleString('es-ES').replace(/\./g, '.');
}
