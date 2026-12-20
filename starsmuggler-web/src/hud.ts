/* ============================================================
   StarSmuggler Web — HUD
   Barras, radar, marcadores de pantalla, alertas, toasts.
   ============================================================ */
import * as THREE from 'three';
import { Npc } from './npc';
import { COLORES_FACCION } from './data';
import { formatear } from './data';
import { t } from './i18n';

const $ = (id: string) => document.getElementById(id)!;

export interface ContratoHud {
  nombre: string;
  detalle: string;      // sector visto / nivel
  accion: 'entregar' | 'buscar';
  enSector: boolean;    // el objetivo está en ESTE sector
}

export interface DatosHud {
  nave: string;
  sector: string;
  escudo: number; escudoMax: number;
  casco: number; cascoMax: number;
  energia: number;
  reputacion: number;
  calor: number;
  creditos: number;
  strikes: number; strikesMax: number;
  recompensa: number;
  carga: number; cargaMax: number; ilegal: boolean;
  vel: number;
  armaIon: boolean;
  velBoost: boolean;
  motoresOff: boolean;
  suspensionRestanteMin: number;
  contrato: ContratoHud | null;
}

export class Hud {
  private alertaTimeout: number | null = null;

  actualizar(d: DatosHud) {
    $('hud-nave').textContent = d.nave;
    $('hud-sector').textContent = d.sector;
    const pct = (a: number, b: number) => `${Math.max(0, Math.round((a / b) * 100))}%`;
    $('bar-escudo').style.width = pct(d.escudo, d.escudoMax);
    $('val-escudo').textContent = `${Math.ceil(Math.max(0, d.escudo))}/${d.escudoMax}`;
    $('bar-casco').style.width = pct(d.casco, d.cascoMax);
    $('val-casco').textContent = `${Math.ceil(Math.max(0, d.casco))}/${d.cascoMax}`;
    $('bar-energia').style.width = `${Math.round(d.energia)}%`;
    $('val-energia').textContent = `${Math.round(d.energia)}`;
    $('bar-rep').style.width = `${d.reputacion}%`;
    $('val-rep').textContent = `${Math.round(d.reputacion)}`;
    const barraCalor = $('bar-calor').parentElement!;
    $('bar-calor').style.width = `${d.calor}%`;
    $('val-calor').textContent = `${Math.round(d.calor)}`;
    barraCalor.classList.toggle('alta', d.calor >= 50);
    // icono de CALOR CRÍTICO: parpadeo rojo a partir de 70 (cazadores + vetos)
    const calorIco = $('calor-icono');
    calorIco.classList.toggle('hidden', d.calor < 70);
    barraCalor.classList.toggle('critica', d.calor >= 70);
    // widget de contrato activo (permanente, abajo-izquierda)
    const cw = $('hud-contrato');
    if (d.contrato) {
      cw.classList.remove('hidden');
      $('hc-nombre').textContent = d.contrato.nombre;
      $('hc-detalle').textContent = d.contrato.detalle;
      const est = $('hc-estado');
      if (d.contrato.accion === 'entregar') {
        est.textContent = t('entregar');
        est.className = 'hc-estado entregar';
        cw.classList.add('destacar');
      } else {
        est.textContent = d.contrato.enSector ? t('objetivo_aqui') : t('buscar');
        est.className = `hc-estado ${d.contrato.enSector ? 'aqui' : 'buscar'}`;
        cw.classList.toggle('destacar', d.contrato.enSector);
      }
    } else {
      cw.classList.add('hidden');
      cw.classList.remove('destacar');
    }
    $('val-creditos').textContent = formatear(d.creditos);
    $('val-strikes').textContent = '●'.repeat(d.strikes) + '○'.repeat(Math.max(0, d.strikesMax - d.strikes));
    $('hud-recompensa').classList.toggle('hidden', d.recompensa <= 0);
    $('val-recompensa').textContent = formatear(d.recompensa);
    $('val-carga').textContent = `${d.carga}/${d.cargaMax}`;
    $('carga-ilegal').classList.toggle('hidden', !d.ilegal);
    $('val-vel').textContent = `${Math.round(d.vel)}`;
    $('val-vel').classList.toggle('vel-boost', d.velBoost);
    $('arma-iones').style.display = d.armaIon ? '' : 'none';
    $('arma-row').style.display = d.armaIon ? 'flex' : 'block';
    if (d.motoresOff) {
      this.alerta('MOTORES INCAPACITADOS', 'rojo', 0.35);
    }
    $('hud-mods').innerHTML = d.suspensionRestanteMin > 0
      ? `<span class="usado">LICENCIA SUSPENDIDA ${Math.ceil(d.suspensionRestanteMin)} min</span>`
      : '';
  }

  alerta(texto: string, tipo: '' | 'rojo' | 'cian' = '', duracionS = 2.4) {
    const el = $('alerta');
    el.className = '';
    if (tipo) el.classList.add(tipo);
    el.textContent = texto;
    if (this.alertaTimeout) clearTimeout(this.alertaTimeout);
    this.alertaTimeout = window.setTimeout(() => el.classList.add('hidden'), duracionS * 1000);
  }

  toast(texto: string, tipo: '' | 'dinero' | 'error' | 'reputacion' = '') {
    const cont = $('toasts');
    const el = document.createElement('div');
    el.className = `toast ${tipo}`;
    el.textContent = texto;
    cont.appendChild(el);
    setTimeout(() => el.classList.add('toast-out'), 3400);
    setTimeout(() => el.remove(), 3900);
  }

  prompt(visible: boolean, texto = '') {
    $('prompt-f').classList.toggle('hidden', !visible);
    if (visible) $('prompt-texto').textContent = texto;
  }

  escaneo(visible: boolean, progreso = 0) {
    $('escaneo').classList.toggle('hidden', !visible);
    if (visible) $('escaneo-fill').style.width = `${Math.round(progreso * 100)}%`;
  }

  patrullaTimer(visible: boolean, seg = 0) {
    $('patrulla-timer').classList.toggle('hidden', !visible);
    if (visible) $('patrulla-seg').textContent = `${Math.ceil(seg)}`;
  }

  hints(texto: string) {
    $('hud-hints').innerHTML = texto;
  }

  /** Marcador de acierto en la mirilla: escudo (cian) / casco (ámbar) / destrucción (rojo). */
  hitmarker(tipo: 'escudo' | 'casco' | 'destrozado') {
    const el = $('hitmarker');
    el.className = tipo === 'destrozado' ? 'destrozado' : tipo;
    el.innerHTML = '<span></span><span></span><span></span><span></span>';
    // reiniciar animación
    el.classList.remove('mostrar');
    void el.offsetWidth;
    el.classList.add('mostrar');
  }

  /** Lead marker (punto de adelanto) en la posición dada de pantalla; null = ocultar. */
  lead(x: number | null, y?: number) {
    const el = $('reticle-lead');
    if (x === null || x === undefined) { el.style.display = 'none'; return; }
    el.style.display = '';
    el.style.left = `${x - 5}px`;
    el.style.top = `${(y as number) - 5}px`;
  }
}

/* ---------- RADAR ---------- */
export class Radar {
  private ctx: CanvasRenderingContext2D;
  private w = 200;
  private h = 200;
  alcance = 1400;
  // temporales reutilizados (el radar se dibuja cada fotograma)
  private _rel = new THREE.Vector3();
  private _inv = new THREE.Quaternion();

  constructor(private canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d')!;
  }

  dibujar(
    jugadorPos: THREE.Vector3, jugadorQuat: THREE.Quaternion,
    npcs: Npc[], botin: { mesh: THREE.Group; tipo: string }[],
    estacion: { pos: THREE.Vector3 }, puertas: { pos: THREE.Vector3 }[],
  ) {
    const ctx = this.ctx;
    const cx = this.w / 2, cy = this.h / 2;
    const R = this.w / 2 - 8;
    ctx.clearRect(0, 0, this.w, this.h);

    // anillos
    ctx.strokeStyle = 'rgba(110,247,228,.14)';
    ctx.lineWidth = 1;
    for (const r of [R, R * 0.66, R * 0.33]) {
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
    }
    ctx.beginPath(); ctx.moveTo(cx - R, cy); ctx.lineTo(cx + R, cy); ctx.moveTo(cx, cy - R); ctx.lineTo(cx, cy + R);
    ctx.strokeStyle = 'rgba(110,247,228,.08)'; ctx.stroke();

    // cono de visión
    ctx.fillStyle = 'rgba(110,247,228,.05)';
    ctx.beginPath(); ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, R, -Math.PI / 2 - 0.6, -Math.PI / 2 + 0.6); ctx.closePath(); ctx.fill();

    const proyectar = (pos: THREE.Vector3) => {
      const rel = this._rel.copy(pos).sub(jugadorPos);
      // rotar al espacio del jugador (yaw)
      const inv = this._inv.copy(jugadorQuat).invert();
      rel.applyQuaternion(inv);
      const x = cx + (rel.x / this.alcance) * R;
      const y = cy + (rel.z / this.alcance) * R;
      const dy = rel.y / this.alcance; // altura relativa
      return { x, y, dentro: Math.abs(x - cx) <= R && Math.abs(y - cy) <= R && rel.length() <= this.alcance, dy, dist: rel.length() };
    };

    const punto = (x: number, y: number, color: string, tam = 3, altura = 0) => {
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.arc(x, y, tam, 0, Math.PI * 2); ctx.fill();
      if (Math.abs(altura) > 0.05) {
        ctx.strokeStyle = color; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - altura * 18); ctx.stroke();
      }
    };

    // estación
    {
      const p = proyectar(estacion.pos);
      if (p.dentro) {
        ctx.strokeStyle = '#6ef7e4'; ctx.lineWidth = 1.6;
        ctx.strokeRect(p.x - 4, p.y - 4, 8, 8);
      }
    }
    // puertas
    for (const g of puertas) {
      const p = proyectar(g.pos);
      if (p.dentro) {
        ctx.fillStyle = '#c9a4ff';
        ctx.beginPath();
        ctx.moveTo(p.x, p.y - 4); ctx.lineTo(p.x + 4, p.y + 3); ctx.lineTo(p.x - 4, p.y + 3);
        ctx.closePath(); ctx.fill();
      }
    }
    // botín
    for (const b of botin) {
      const p = proyectar(b.mesh.position);
      if (p.dentro) punto(p.x, p.y, '#ffb020', 2);
    }
    // naves
    for (const n of npcs) {
      if (n.muerto) continue;
      const p = proyectar(n.pos);
      if (!p.dentro) continue;
      const color = '#' + new THREE.Color(COLORES_FACCION[n.faccion].luz).getHexString();
      punto(p.x, p.y, color, n.estado === 'atacar' ? 3.6 : 2.8, p.dy);
    }

    // jugador (centro)
    ctx.fillStyle = '#fff';
    ctx.save();
    ctx.translate(cx, cy);
    ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(4, 5); ctx.lineTo(-4, 5); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}

/* ---------- MARCADORES EN PANTALLA ---------- */
interface MarkerInterno {
  el: HTMLDivElement;
  objetivo: () => THREE.Vector3 | null;
  clase: string;
  texto: string;
  verDist: boolean;
}

export interface MarkerRef {
  remover(): void;
}

export class Marcadores {
  private markers: MarkerInterno[] = [];
  private cont = $('markers');
  /** zonas reservadas de paneles del HUD (px de pantalla): el marcador se aparta */
  private zonas: { x0: number; y0: number; x1: number; y1: number }[] = [];
  // temporales reutilizados (sin asignaciones por fotograma)
  private v = new THREE.Vector3();

  /** Mide las zonas reservadas leyendo los paneles reales del DOM (con margen). */
  medirZonas() {
    const margen = 14;
    this.zonas = [];
    for (const sel of ['.hud-tl', '.hud-tr', '.hud-bl', '.hud-br']) {
      const el = document.querySelector(sel) as HTMLElement | null;
      if (!el || el.classList.contains('hidden')) continue;
      const r = el.getBoundingClientRect();
      if (r.width <= 0) continue;
      this.zonas.push({
        x0: r.left - margen, y0: r.top - margen,
        x1: r.right + margen, y1: r.bottom + margen,
      });
    }
  }

  agregar(clase: string, texto: string, objetivo: () => THREE.Vector3 | null, verDist = true): MarkerRef {
    // DEDUPLICACIÓN: si ya existe un marcador igual (misma clase+texto) se quita antes
    const dup = this.markers.find(m => m.clase === clase && m.texto === texto);
    if (dup) { dup.el.remove(); this.markers.splice(this.markers.indexOf(dup), 1); }
    const el = document.createElement('div');
    el.className = `marker ${clase}`;
    el.innerHTML = `<div class="m-icono">${texto}</div>${verDist ? '<div class="m-dist"></div>' : ''}`;
    this.cont.appendChild(el);
    this.markers.push({ el, objetivo, clase, texto, verDist });
    const markers = this.markers;
    return {
      remover() {
        const i = markers.findIndex(m => m.el === el);
        if (i >= 0) markers.splice(i, 1);
        el.remove();
      },
    };
  }

  limpiar() {
    for (const m of this.markers) m.el.remove();
    this.markers = [];
  }

  actualizar(cam: THREE.PerspectiveCamera, ancho: number, alto: number) {
    const v = this.v;
    for (const m of this.markers) {
      const pos = m.objetivo();
      if (!pos) { m.el.style.display = 'none'; continue; }
      v.copy(pos).project(cam);
      const detras = v.z > 1;
      let x = (v.x * 0.5 + 0.5) * ancho;
      let y = (-v.y * 0.5 + 0.5) * alto;
      if (detras || x < 30 || x > ancho - 30 || y < 30 || y > alto - 30) {
        // clamp al borde como flecha
        if (detras) { x = ancho - x; y = alto - 60; }
        x = Math.max(40, Math.min(ancho - 40, x));
        y = Math.max(70, Math.min(alto - 70, y));
        m.el.style.opacity = '0.45';
      } else {
        m.el.style.opacity = '1';
        // ZONAS RESERVADAS: si cae dentro de un panel, se desplaza al hueco libre más cercano
        for (const z of this.zonas) {
          if (x > z.x0 && x < z.x1 && y > z.y0 && y < z.y1) {
            const arriba = y - z.y0, abajo = z.y1 - y;
            const izq = x - z.x0, der = z.x1 - x;
            const minV = Math.min(arriba, abajo), minH = Math.min(izq, der);
            if (minV < minH) y = arriba < abajo ? z.y0 : z.y1;
            else x = izq < der ? z.x0 : z.x1;
            x = Math.max(20, Math.min(ancho - 20, x));
            y = Math.max(20, Math.min(alto - 20, y));
            m.el.style.opacity = '0.85';
          }
        }
      }
      m.el.style.display = '';
      m.el.style.left = `${x}px`;
      m.el.style.top = `${y}px`;
      // distancia legible: km con 1 decimal a partir de 1.000 m
      const dist = cam.position.distanceTo(pos);
      const d = m.el.querySelector('.m-dist');
      if (d) d.textContent = dist >= 1000 ? `${(dist / 1000).toFixed(1)} km` : `${Math.round(dist)} m`;
    }
  }
}

/** Formatea una distancia para paneles (m / km con un decimal). */
export function formatearDist(m: number): string {
  return m >= 1000 ? `${(m / 1000).toFixed(1)} km` : `${Math.round(m)} m`;
}

export function mostrarHud(vis: boolean) {
  $('hud').classList.toggle('hidden', !vis);
}
