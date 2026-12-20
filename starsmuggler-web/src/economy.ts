/* ============================================================
   StarSmuggler Web — Economía
   precio = base × mult_estación × factor_stock
   factor_stock = clamp(1 + elasticidad·(1 − stock/stock_objetivo), 0.6, 1.8)
   compra = precio×1.05 · venta = precio×0.95 · regeneración 4 %/min
   ============================================================ */
import { EstadoMercado } from './state';
import { ECONOMIA, MERCANCIAS, ESTACIONES, Mercancia, EstacionDef } from './data';
import { clamp } from './util';

export function factorStock(stock: number, objetivo: number, elasticidad: number): number {
  return clamp(1 + elasticidad * (1 - stock / objetivo), 0.6, 1.8);
}

export interface InfoPrecio {
  base: number;
  compra: number;   // precio al comprar
  venta: number;    // precio al vender
  stock: number;
  tendencia: number;
}

/** Precio para mercancía legal en estación legal. */
export function precioLegal(m: Mercancia, est: EstacionDef, mercado: EstadoMercado): InfoPrecio {
  const mult = est.mult[m.id] ?? 1;
  const f = factorStock(mercado.stocks[m.id], ECONOMIA.stock_objetivo, ECONOMIA.elasticidad);
  const p = m.base * mult * f;
  return {
    base: p,
    compra: Math.max(1, Math.round(p * (1 + ECONOMIA.diferencial_compra))),
    venta: Math.max(1, Math.round(p * (1 - ECONOMIA.diferencial_venta))),
    stock: mercado.stocks[m.id],
    tendencia: mercado.tendencia[m.id] ?? 0,
  };
}

/** Precio de CONTRABANDO en mercado negro (Sigma, compra) y mercado gris (Gamma/Delta, venta). */
export function precioContrabando(m: Mercancia, est: EstacionDef, mercado: EstadoMercado, modo: 'sigma' | 'gris'): InfoPrecio {
  if (modo === 'sigma') {
    // Sigma: compra contrabando a 0.6×base (con stock); se puede revender ahí mismo (poco rentable)
    const f = factorStock(mercado.stocks[m.id], ECONOMIA.contrabando_stock_objetivo, ECONOMIA.contrabando_elasticidad);
    const base = m.base * (est.mult_contrabando_compra ?? 0.6) * f;
    return {
      base,
      compra: Math.max(1, Math.round(base * (1 + ECONOMIA.diferencial_compra))),
      venta: Math.max(1, Math.round(base * (1 - ECONOMIA.diferencial_venta))),
      stock: mercado.stocks[m.id],
      tendencia: mercado.tendencia[m.id] ?? 0,
    };
  }
  // Mercado gris (Gamma/Delta): pagan caro el contrabando (1.9× base)
  const f = factorStock(mercado.stocks[m.id], ECONOMIA.contrabando_stock_objetivo, ECONOMIA.contrabando_elasticidad);
  const base = m.base * ECONOMIA.mercado_gris_mult_venta * f;
  return {
    base,
    compra: 0, // el mercado gris no vende contrabando
    venta: Math.max(1, Math.round(base * (1 - ECONOMIA.diferencial_venta))),
    stock: mercado.stocks[m.id],
    tendencia: mercado.tendencia[m.id] ?? 0,
  };
}

/** Regeneración de stock hacia objetivo (llamar cada tick de un minuto). */
export function tickMercado(mercado: EstadoMercado) {
  for (const m of MERCANCIAS) {
    const objetivo = m.contrabando ? ECONOMIA.contrabando_stock_objetivo : ECONOMIA.stock_objetivo;
    const actual = mercado.stocks[m.id];
    const regen = objetivo * ECONOMIA.regeneracion_por_min;
    const nuevo = actual < objetivo ? Math.min(objetivo, actual + regen) : Math.max(objetivo, actual - regen);
    mercado.tendencia[m.id] = nuevo > actual ? 1 : nuevo < actual ? -1 : 0;
    mercado.stocks[m.id] = Math.round(nuevo * 10) / 10;
  }
}

/** Mejor precio de venta estimado entre todas las estaciones LEGALES (para HUD de ganancia). */
export function mejorVenta(m: Mercancia): { estacion: string; venta: number } {
  let mejor = { estacion: '—', venta: 0 };
  for (const est of ESTACIONES) {
    // usamos stock objetivo como aproximación de mercado desconocido
    const mult = est.tipo === 'mercado_negro'
      ? (m.contrabando ? 0.55 : 1)  // el robado se vende al 55 %
      : (est.mult[m.id] ?? 1);
    const venta = m.base * mult * (m.contrabando && est.tipo === 'legal' ? 0 : 1);
    if (venta > mejor.venta && (est.mult[m.id] || est.tipo === 'mercado_negro')) {
      mejor = { estacion: est.nombre, venta: Math.round(venta * (1 - ECONOMIA.diferencial_venta)) };
    }
  }
  return mejor;
}
