/* ============================================================
   StarSmuggler Web — Combate: proyectiles y daño
   Capas: escudo → casco. Iones dañan motores.
   - Convergencia: el tiro del jugador cae en la mirilla
     (raycast desde la cámara al centro; 600 u si no hay nada).
   - Normal de impacto = (posImpacto − posObjetivo).normalize().
   - Proyectiles chocan con asteroides y el núcleo de la estación.
   - Barrido de segmento (anti-túnel a baja tasa de fotogramas).
   - Contramedidas: desvión UNA vez por proyectil (bengala visual).
   ============================================================ */
import * as THREE from 'three';
import { SistemaVFX } from './vfx';
import { Faccion, COLORES_FACCION } from './data';
import { audio } from './audio';

export interface Impactable {
  pos: THREE.Vector3;
  radio: number;
  escudo: number;
  casco: number;
  esJugador: boolean;
  faccion: Faccion;
  motoresOff: number;      // s restantes
  hitsIon: number;         // impactos de ion acumulados
  contramedidas: number;   // s restantes
  muerto: boolean;
}

export type ReceptorImpacto = {
  onImpacto(objetivo: Impactable, proyectil: Proyectil, pos: THREE.Vector3): void;
};

export interface Proyectil {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  vida: number;
  dueño: 'jugador' | 'npc';
  dano: number;
  danoMotor: number;
  esIon: boolean;
  faccion: Faccion;
  origen: THREE.Vector3;
  desviado: boolean;       // ya lo desviaron las contramedidas (una sola vez)
}

const GEO_LASER = new THREE.CylinderGeometry(0.9, 0.9, 16, 6, 1, true);
GEO_LASER.rotateX(Math.PI / 2);

/** sprite de resplandor para que los proyectiles se vean desde lejos */
function crearGlowProyectil(): THREE.Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = 64; canvas.height = 64;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  grad.addColorStop(0, 'rgba(255,255,255,1)');
  grad.addColorStop(0.35, 'rgba(255,255,255,.75)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(canvas);
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
  const s = new THREE.Sprite(mat);
  s.scale.setScalar(9);
  return s;
}

/** Obstáculos del sector con los que chocan los proyectiles. */
export interface ObstaculoSector {
  pos: THREE.Vector3;
  radio: number;
}

export class SistemaProyectiles {
  private pool: Proyectil[] = [];
  private activos: Proyectil[] = [];
  private vfx: SistemaVFX;
  scene: THREE.Scene;
  /** obstáculos (asteroides + núcleo de estación) — los asigna el juego al cargar sector */
  obstaculos: ObstaculoSector[] = [];

  // temporales reutilizados (sin asignaciones por fotograma)
  private _paso = new THREE.Vector3();
  private _punto = new THREE.Vector3();
  private _norm = new THREE.Vector3();
  private _dir = new THREE.Vector3();
  private _eje = new THREE.Vector3(0, 1, 0);

  constructor(scene: THREE.Scene, vfx: SistemaVFX) {
    this.scene = scene;
    this.vfx = vfx;
    for (let i = 0; i < 90; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false });
      const mesh = new THREE.Mesh(GEO_LASER, mat);
      mesh.add(crearGlowProyectil());
      mesh.visible = false;
      mesh.frustumCulled = false;
      scene.add(mesh);
      this.pool.push({ mesh, vel: new THREE.Vector3(), vida: 0, dueño: 'jugador', dano: 0, danoMotor: 0, esIon: false, faccion: 'jugador', origen: new THREE.Vector3(), desviado: false });
    }
  }

  disparar(
    origen: THREE.Vector3, dir: THREE.Vector3, dueño: 'jugador' | 'npc',
    dano: number, vel: number, alcance: number, faccion: Faccion, esIon = false,
  ) {
    const p = this.pool.find(q => q.vida <= 0);
    if (!p) return;
    p.mesh.position.copy(origen);
    p.vel.copy(dir).normalize().multiplyScalar(vel);
    p.vida = alcance / vel;
    p.dueño = dueño;
    p.dano = dano;
    p.danoMotor = esIon ? 1 : 0; // marcador; el daño real de motor lo aplica el receptor
    p.esIon = esIon;
    p.faccion = faccion;
    p.origen.copy(origen);
    p.desviado = false;
    const mat = p.mesh.material as THREE.MeshBasicMaterial;
    const color = esIon ? 0x7df9ff : COLORES_FACCION[faccion].luz;
    mat.color.set(color);
    const glow = p.mesh.children[0] as THREE.Sprite | undefined;
    if (glow) (glow.material as THREE.SpriteMaterial).color.set(color);
    p.mesh.scale.set(esIon ? 1.8 : 1.3, esIon ? 1.8 : 1.3, esIon ? 1.2 : 1);
    this._dir.copy(p.vel).add(origen);
    p.mesh.lookAt(this._dir);
    p.mesh.visible = true;
    if (!this.activos.includes(p)) this.activos.push(p);
    // fogonazo en el cañón al disparar
    this.vfx.destello(origen.clone(), esIon ? 3.4 : 2.6, color, 0.09);
  }

  actualizar(dt: number, objetivos: Impactable[], alImpactar: (objetivo: Impactable, proyectil: Proyectil, pos: THREE.Vector3) => void) {
    for (let i = this.activos.length - 1; i >= 0; i--) {
      const p = this.activos[i];
      p.vida -= dt;
      if (p.vida <= 0) { this.matar(i); continue; }
      const paso = this._paso.copy(p.vel).multiplyScalar(dt);
      const posIni = this._punto.copy(p.mesh.position);
      p.mesh.position.add(paso);

      // colisión esfera con BARRIDO de segmento (anti-túnel a FPS bajo):
      // si el segmento posIni→posFin atraviesa la esfera del objetivo, hay impacto.
      let impacto = false;
      for (const obj of objetivos) {
        if (obj.muerto) continue;
        if (obj.contramedidas > 0 && p.dueño === 'jugador') continue; // contramedidas del NPC no; las del jugador las aplican NPC tiros abajo
        if (p.dueño === 'jugador' && obj.esJugador) continue;
        if (p.dueño === 'npc' && !obj.esJugador && obj.faccion === p.faccion) continue; // sin fuego amigo
        const dist = distanciaSegmentoPunto(posIni, p.mesh.position, obj.pos);
        if (dist < obj.radio + 4) {
          // contramedidas del jugador desvían tiros NPC UNA sola vez
          if (p.dueño === 'npc' && obj.esJugador && obj.contramedidas > 0 && !p.desviado) {
            p.desviado = true;
            p.vel.applyAxisAngle(this._eje, 0.55);
            // chasquido de la bengala que desvía
            this.vfx.destello(p.mesh.position.clone(), 2.4, 0xffffff, 0.12);
            continue;
          }
          const pos = p.mesh.position.clone();
          alImpactar(obj, p, pos);
          impacto = true;
          break;
        }
      }
      if (impacto) { this.matar(i); continue; }

      // choque con asteroides / núcleo de la estación (chispa pequeña)
      for (const ob of this.obstaculos) {
        const dist = distanciaSegmentoPunto(posIni, p.mesh.position, ob.pos);
        if (dist < ob.radio) {
          this._norm.copy(p.mesh.position).sub(ob.pos).normalize();
          this.vfx.impactoCasco(p.mesh.position.clone(), this._norm);
          if (p.mesh.position.distanceTo(objetivos.find(o => o.esJugador)?.pos ?? p.origen) < 500) audio.impactoCasco();
          this.matar(i);
          impacto = true;
          break;
        }
      }
    }
  }

  private matar(i: number) {
    const p = this.activos[i];
    p.vida = 0;
    p.mesh.visible = false;
    this.activos.splice(i, 1);
  }

  limpiar() {
    for (let i = this.activos.length - 1; i >= 0; i--) this.matar(i);
  }

  /* Daño con capas escudo → casco. Devuelve 'escudo' | 'casco'.
     NOTA: no marca `muerto` — la muerte de NPC la dictamina el juego
     (destruirNpc), que suelta botín y aplica consecuencias. */
  aplicarDano(obj: Impactable, dano: number, esIon: boolean): 'escudo' | 'casco' {
    if (obj.escudo > 0) {
      obj.escudo = Math.max(0, obj.escudo - dano);
      return 'escudo';
    }
    obj.casco = Math.max(0, obj.casco - dano);
    return 'casco';
  }

  /* Impacto completo de ion: daño a escudo y acumulación de motor.
     NOTA: no marca `muerto` — la muerte la dictamina el juego (destruirNpc). */
  impactoIon(obj: Impactable, danoEscudo: number, danoCasco: number, umbral = 3): void {
    if (obj.escudo > 0) {
      obj.escudo = Math.max(0, obj.escudo - danoEscudo);
    } else {
      obj.casco = Math.max(0, obj.casco - danoCasco);
    }
    obj.hitsIon++;
    if (obj.hitsIon >= umbral) {
      obj.motoresOff = 10;
      obj.hitsIon = 0;
    }
  }

  /* Efectos + audio de impacto. normal = del punto de impacto hacia FUERA
     del objetivo: (posImpacto − posObjetivo).normalize() */
  fxImpacto(posImpacto: THREE.Vector3, posObjetivo: THREE.Vector3, tipo: 'escudo' | 'casco', esIon: boolean, cercaDelJugador: boolean) {
    const normal = this._norm.copy(posImpacto).sub(posObjetivo).normalize();
    if (esIon) {
      this.vfx.impactoIon(posImpacto);
      if (cercaDelJugador) audio.iones();
    } else if (tipo === 'escudo') {
      this.vfx.impactoEscudo(posImpacto, normal);
      if (cercaDelJugador) audio.impactoEscudo();
    } else {
      this.vfx.impactoCasco(posImpacto, normal);
      if (cercaDelJugador) audio.impactoCasco();
    }
  }
}

/** distancia del punto P al segmento A→B (barrido anti-túnel) */
function distanciaSegmentoPunto(a: THREE.Vector3, b: THREE.Vector3, p: THREE.Vector3): number {
  const abx = b.x - a.x, aby = b.y - a.y, abz = b.z - a.z;
  const apx = p.x - a.x, apy = p.y - a.y, apz = p.z - a.z;
  const ab2 = abx * abx + aby * aby + abz * abz;
  const t = ab2 > 0 ? Math.max(0, Math.min(1, (apx * abx + apy * aby + apz * abz) / ab2)) : 0;
  const cx = a.x + abx * t - p.x, cy = a.y + aby * t - p.y, cz = a.z + abz * t - p.z;
  return Math.sqrt(cx * cx + cy * cy + cz * cz);
}
