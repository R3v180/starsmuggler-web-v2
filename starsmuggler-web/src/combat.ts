/* ============================================================
   StarSmuggler Web — Combate: proyectiles y daño
   Capas: escudo → casco. Iones dañan motores.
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

export class SistemaProyectiles {
  private pool: Proyectil[] = [];
  private activos: Proyectil[] = [];
  private vfx: SistemaVFX;
  scene: THREE.Scene;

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
      this.pool.push({ mesh, vel: new THREE.Vector3(), vida: 0, dueño: 'jugador', dano: 0, danoMotor: 0, esIon: false, faccion: 'jugador', origen: new THREE.Vector3() });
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
    const mat = p.mesh.material as THREE.MeshBasicMaterial;
    const color = esIon ? 0x7df9ff : COLORES_FACCION[faccion].luz;
    mat.color.set(color);
    const glow = p.mesh.children[0] as THREE.Sprite | undefined;
    if (glow) (glow.material as THREE.SpriteMaterial).color.set(color);
    p.mesh.scale.set(esIon ? 1.8 : 1.3, esIon ? 1.8 : 1.3, esIon ? 1.2 : 1);
    p.mesh.lookAt(origen.clone().add(p.vel));
    p.mesh.visible = true;
    if (!this.activos.includes(p)) this.activos.push(p);
  }

  actualizar(dt: number, objetivos: Impactable[], alImpactar: (objetivo: Impactable, proyectil: Proyectil, pos: THREE.Vector3) => void) {
    for (let i = this.activos.length - 1; i >= 0; i--) {
      const p = this.activos[i];
      p.vida -= dt;
      if (p.vida <= 0) { this.matar(i); continue; }
      const paso = p.vel.clone().multiplyScalar(dt);
      p.mesh.position.add(paso);
      // colisión esfera (proyectil vs objetivos)
      let impacto = false;
      for (const obj of objetivos) {
        if (obj.muerto) continue;
        if (obj.contramedidas > 0 && p.dueño === 'jugador') continue; // contramedidas del NPC no; las del jugador las aplican NPC tiros abajo
        if (p.dueño === 'jugador' && obj.esJugador) continue;
        if (p.dueño === 'npc' && !obj.esJugador && obj.faccion === p.faccion) continue; // sin fuego amigo
        const dist = p.mesh.position.distanceTo(obj.pos);
        if (dist < obj.radio + 4) {
          // contramedidas del jugador desvían tiros NPC
          if (p.dueño === 'npc' && obj.esJugador && obj.contramedidas > 0) {
            p.vel.applyAxisAngle(new THREE.Vector3(0, 1, 0), 0.5);
            continue;
          }
          const pos = p.mesh.position.clone();
          alImpactar(obj, p, pos);
          impacto = true;
          break;
        }
      }
      if (impacto) { this.matar(i); continue; }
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

  /* Efectos + audio de impacto */
  fxImpacto(pos: THREE.Vector3, tipo: 'escudo' | 'casco', esIon: boolean, cercaDelJugador: boolean) {
    if (esIon) {
      this.vfx.impactoIon(pos);
      if (cercaDelJugador) audio.iones();
    } else if (tipo === 'escudo') {
      this.vfx.impactoEscudo(pos, pos.clone().negate());
      if (cercaDelJugador) audio.impactoEscudo();
    } else {
      this.vfx.impactoCasco(pos, pos.clone().negate());
      if (cercaDelJugador) audio.impactoCasco();
    }
  }
}
