/* ============================================================
   StarSmuggler Web — NPCs: tráfico, patrullas, piratas y cazadores
   IA con estados: ruta / patrulla / acecho / atacar / huir /
   recoger / interceptar. Los piratas NPC se detienen 6 s a
   recoger la carga que suelta el jugador (tecla X).
   ============================================================ */
import * as THREE from 'three';
import { NpcDef, NPCS, sectorDef, Faccion, NOMBRES_EMPRESAS, MERCANCIAS } from './data';
import { NaveModelo, crearNave, actualizarGlows } from './ships';
import { SistemaVFX } from './vfx';
import { SistemaProyectiles, Impactable } from './combat';
import { audio } from './audio';
import { rand, elegir, randInt } from './util';
import { Puerta, Estacion3D } from './world';

export interface BotinContenedor {
  mesh: THREE.Group;
  vel: THREE.Vector3;
  contenido: { mercanciaId: string; cantidad: number }[];
  robado: boolean;
  vida: number;
  tipo: 'mercancia' | 'prueba' | 'soltada';
  contratoId?: number;
  giro: THREE.Vector3;
}

/** Info del jugador que necesita la IA */
export interface InfoJugador {
  pos: THREE.Vector3;
  muerto: boolean;
  hostilALaPolicia: boolean;   // calor ≥ 50
  atracado: boolean;
}

export class Npc implements Impactable {
  def: NpcDef;
  modelo: NaveModelo;
  grupo: THREE.Group;
  vel = new THREE.Vector3();
  estado: 'ruta' | 'patrulla' | 'acecho' | 'atacar' | 'huir' | 'recoger' | 'interceptar' = 'patrulla';
  waypoint = new THREE.Vector3();
  objetivoNpc: Npc | null = null;
  objetivoJugador = false;
  casco: number;
  escudo: number;
  escudoMax: number;
  cdDisparo = 0;
  oscilacion = rand(0, Math.PI * 2);
  carga: { mercanciaId: string; cantidad: number }[] = [];
  nombreEmpresa = '';
  nombrePropio = '';
  // pirata objetivo de contrato
  contratoId = 0;
  capturado = false;
  inhibidoSalto = 0;
  motoresOff = 0;
  hitsIon = 0;
  contramedidas = 0;
  muerto = false;
  timerEstado = 0;
  cdRepos = 0;
  radio: number;
  esJugador = false;
  faccion: Faccion;
  escaneoProgreso = -1; // patrulla escaneando al jugador (-1 = no)
  smokeTimer = 0;
  enginePotencia = 0;
  atacadoUnaVez = false;
  ultimoGolpeador: 'jugador' | 'npc' | null = null;
  flashEscudo = 0;         // destello de la burbuja al recibir impacto
  escudoBajadoAvisado = false;

  constructor(def: NpcDef, modelo: NaveModelo, pos: THREE.Vector3) {
    this.def = def;
    this.modelo = modelo;
    this.grupo = modelo.grupo;
    this.grupo.position.copy(pos);
    this.casco = def.casco;
    this.escudo = def.escudo;
    this.escudoMax = def.escudo;
    this.radio = modelo.radio;
    this.faccion = def.faccion;
    if (def.faccion === 'comerciantes') {
      this.nombreEmpresa = elegir(NOMBRES_EMPRESAS);
      const n = randInt(3, def.bodega);
      const m = elegir(MERCANCIAS.filter(x => x.legal));
      this.carga = [{ mercanciaId: m.id, cantidad: n }];
      if (Math.random() < 0.4) {
        const m2 = elegir(MERCANCIAS.filter(x => x.legal));
        this.carga.push({ mercanciaId: m2.id, cantidad: randInt(1, Math.max(1, def.bodega - n)) });
      }
    }
  }

  get pos() { return this.grupo.position; }

  /* ---------- IA principal ---------- */
  actualizar(
    dt: number, t: number,
    jugador: InfoJugador, jugadorImpactable: Impactable | null,
    npcs: Npc[], botin: BotinContenedor[],
    puertas: Puerta[], estacion: Estacion3D,
    proyectiles: SistemaProyectiles, vfx: SistemaVFX,
    asteroides: { pos: THREE.Vector3; radio: number }[] = [],
  ) {
    if (this.muerto) return;
    this.cdRepos += dt;
    if (this.cdRepos > 3 && this.escudo < this.escudoMax) {
      this.escudo = Math.min(this.escudoMax, this.escudo + dt * (this.escudoMax / 12));
    }
    if (this.motoresOff > 0) this.motoresOff -= dt;
    if (this.inhibidoSalto > 0) this.inhibidoSalto -= dt;
    if (this.contramedidas > 0) this.contramedidas -= dt;

    const distJugador = jugador.pos.distanceTo(this.pos);
    const pirata = this.faccion === 'piratas';

    /* --- selección de estado --- */
    switch (this.estado) {
      case 'ruta':
        if (this.pos.distanceTo(this.waypoint) < 130) { this.muerto = true; return; }
        if (pirata && this.casco < this.def.casco * 0.3) this.estado = 'huir';
        break;
      case 'patrulla': {
        if (this.pos.distanceTo(this.waypoint) < 100) this.nuevoWaypointOrbita(estacion);
        // policía: atacar si el jugador es buscado
        if (this.faccion === 'policia' && jugador.hostilALaPolicia && !jugador.muerto && !jugador.atracado && distJugador < 850) {
          this.estado = 'atacar'; this.objetivoJugador = true;
        }
        // pirata avisa / acecha
        if (pirata && !jugador.muerto && !jugador.atracado && distJugador < 620) {
          this.estado = 'atacar'; this.objetivoJugador = true;
        }
        // pirata elige presa NPC
        if (pirata && !this.objetivoNpc && npcs.length) {
          const presa = npcs.find(n => n !== this && !n.muerto && n.faccion === 'comerciantes' && n.pos.distanceTo(this.pos) < 650);
          if (presa) { this.objetivoNpc = presa; this.estado = 'atacar'; }
        }
        // cazador NPC siempre tras el jugador
        if (this.faccion === 'cazarrecompensas' && !jugador.muerto && !jugador.atracado) {
          this.estado = 'atacar'; this.objetivoJugador = true;
        }
        break;
      }
      case 'acecho': {
        this.timerEstado -= dt;
        if (!jugador.muerto && !jugador.atracado && distJugador < 700) { this.estado = 'atacar'; this.objetivoJugador = true; }
        else if (this.timerEstado <= 0) this.estado = 'patrulla';
        break;
      }
      case 'atacar': {
        if (this.objetivoJugador && (jugador.muerto || jugador.atracado || distJugador > 1600)) {
          this.estado = pirata ? 'acecho' : 'patrulla';
          this.objetivoJugador = false;
        }
        if (this.objetivoNpc && this.objetivoNpc.muerto) { this.objetivoNpc = null; this.estado = 'patrulla'; }
        // pirata: ir a por botín cercano
        if (pirata && botin.some(b => b.tipo === 'soltada' && b.mesh.position.distanceTo(this.pos) < 340)) {
          this.estado = 'recoger'; this.objetivoJugador = false; this.objetivoNpc = null;
        }
        // huida con casco bajo (policía también puede retirarse)
        if (this.casco < this.def.casco * 0.28) {
          this.estado = 'huir'; this.objetivoJugador = false; this.objetivoNpc = null;
        }
        break;
      }
      case 'huir': {
        const puerta = this.puertaMasCercana(puertas);
        if (puerta && this.pos.distanceTo(puerta.pos) < 130) { this.muerto = true; return; }
        break;
      }
      case 'recoger': {
        const b = botin.find(x => x.tipo === 'soltada');
        if (!b) { this.estado = 'patrulla'; break; }
        if (b.mesh.position.distanceTo(this.pos) < 30) {
          // recoge la carga soltada: se detiene 6 s y la absorbe
          this.recogerSoltada = b;
          this.estado = 'patrulla'; // vuelve a patrullar (la carga la gestiona el juego)
        }
        break;
      }
      case 'interceptar': {
        if (this.escaneoProgreso >= 0) {
          this.escaneoProgreso += dt / 5;
          if (this.escaneoProgreso >= 1) { this.escaneoProgreso = -1; this.estado = 'patrulla'; }
        } else if (jugador.muerto || jugador.atracado || distJugador > 3200) {
          this.estado = 'patrulla';
        } else if (jugador.hostilALaPolicia && distJugador < 900) {
          this.estado = 'atacar'; this.objetivoJugador = true;
        }
        break;
      }
    }

    /* --- movimiento --- */
    // destino en temp reutilizado (cero asignaciones por fotograma)
    const destino = this._dest;
    destino.copy(this.waypoint);
    let velDeseada = this.def.vel_max;
    switch (this.estado) {
      case 'ruta': break; // ya copia el waypoint
      case 'huir': {
        const puerta = this.puertaMasCercana(puertas);
        if (puerta) destino.copy(puerta.pos);
        // carguero en huida: zigzag evasivo
        if (this.faccion === 'comerciantes') {
          this._perp.set(-this.vel.z, 0, this.vel.x).normalize();
          destino.addScaledVector(this._perp, Math.sin(t * 1.4 + this.oscilacion) * 90);
        }
        velDeseada = this.def.vel_max * 1.2;
        break;
      }
      case 'recoger': {
        const b = botin.find(x => x.tipo === 'soltada');
        if (b) destino.copy(b.mesh.position);
        velDeseada = this.def.vel_max * 0.8;
        break;
      }
      case 'atacar': {
        const objPos = this.objetivoJugador ? jugador.pos : (this.objetivoNpc ? this.objetivoNpc.pos : this.waypoint);
        const dir = this._dir.copy(objPos).sub(this.pos);
        const dist = dir.length() || 1;
        // VARIEDAD por facción:
        //  · piratas: flanquean — pasan por delante del objetivo de forma impredecible
        //  · cargueros armados/cazadores: órbita clásica
        //  · policía: se acerca directo y contundente
        if (pirata) {
          // el eje de flanqueo alterna cada ~6 s con semilla propia → impredecible
          const fase = Math.sin(t * 0.35 + this.oscilacion);
          const lado = Math.sign(Math.sin(t * 0.55 + this.oscilacion * 3)) || 1;
          this._perp.set(-dir.z, 0, dir.x).normalize();
          destino.copy(this.pos).addScaledVector(dir, Math.max(0, dist - 120) / dist)
            .addScaledVector(this._perp, lado * 90 * Math.abs(fase));
        } else {
          this._perp.set(-dir.z, 0, dir.x).normalize().multiplyScalar(Math.sin(t * 0.55 + this.oscilacion) * 140);
          if (dist > 260) destino.copy(this.pos).addScaledVector(dir, (dist - 220) / dist);
          else if (dist < 140) destino.copy(this.pos).addScaledVector(dir, -(140 - dist) / dist);
          else destino.copy(this.pos);
          destino.add(this._perp);
        }
        this.dispararSiToca(dt, objPos, dist, jugador, jugadorImpactable, proyectiles, vfx);
        break;
      }
      case 'interceptar': {
        destino.copy(jugador.pos);
        // HAZ DE ESCANEO visible: línea del morro de la patrulla al jugador
        if (this.escaneoProgreso >= 0 && !jugador.muerto) {
          if (!this.meshHaz) {
            const mat = new THREE.LineBasicMaterial({
              color: 0x6fb4ff, transparent: true, opacity: 0.4,
              blending: THREE.AdditiveBlending, depthWrite: false,
            });
            const geo = new THREE.BufferGeometry();
            geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
            this.meshHaz = new THREE.Line(geo, mat);
            this.meshHaz.frustumCulled = false;
            this.grupo.parent ? this.grupo.parent.add(this.meshHaz) : vfx.scene.add(this.meshHaz);
          }
          const arr = this.meshHaz.geometry.attributes.position.array as Float32Array;
          this._v1.set(0, 0, -1).applyQuaternion(this.grupo.quaternion).multiplyScalar(this.radio).add(this.pos);
          arr[0] = this._v1.x; arr[1] = this._v1.y; arr[2] = this._v1.z;
          arr[3] = jugador.pos.x; arr[4] = jugador.pos.y; arr[5] = jugador.pos.z;
          this.meshHaz.geometry.attributes.position.needsUpdate = true;
          (this.meshHaz.material as THREE.LineBasicMaterial).opacity = 0.25 + Math.abs(Math.sin(t * 6)) * 0.35;
          this.meshHaz.visible = true;
        }
        break;
      }
    }
    // ocultar el haz si no está escaneando
    if (this.meshHaz && this.escaneoProgreso < 0) this.meshHaz.visible = false;

    if (this.motoresOff > 0) {
      this.vel.multiplyScalar(1 - dt * 0.5);
    } else {
      // EVITACIÓN DE OBSTÁCULOS: repulsión simple de asteroides y la estación
      // (empuje perpendicular cuando el destino cruza el obstáculo)
      const dirBase = this._dirBase.copy(destino).sub(this.pos).normalize();
      for (const a of asteroides) {
        const rel = this._v1.copy(a.pos).sub(this.pos);
        const d = rel.length();
        if (d < a.radio + 150) {
          const fuerza = (a.radio + 150 - d) / 150;      // 0..1
          this._v1.set(-rel.z, 0, rel.x).normalize();     // perpendicular en el plano
          dirBase.addScaledVector(this._v1, fuerza * 2.4);
        }
      }
      // núcleo de la estación: repulsión más amplia
      {
        const rel = this._v2.copy(estacion.pos).sub(this.pos);
        const d = rel.length();
        if (d < 260) {
          const fuerza = (260 - d) / 160;
          this._v2.set(-rel.z, 0, rel.x).normalize();
          dirBase.addScaledVector(this._v2, fuerza * 3);
        }
      }
      // SEPARACIÓN entre NPCs de la misma facción (evita apelotonamiento)
      for (const otro of npcs) {
        if (otro === this || otro.muerto || otro.faccion !== this.faccion) continue;
        const d = otro.pos.distanceTo(this.pos);
        if (d < 70 && d > 0.01) {
          this._v1.copy(this.pos).sub(otro.pos).setLength((70 - d) / 70);
          dirBase.addScaledVector(this._v1, 1.6);
        }
      }
      dirBase.normalize();
      const acel = this.def.vel_max / 2.2;
      this.vel.addScaledVector(dirBase, acel * dt);
      const sp = this.vel.length();
      if (sp > velDeseada) this.vel.multiplyScalar(velDeseada / sp);
      if (sp > 2) {
        this._m.lookAt(new THREE.Vector3(), this.vel, this.grupo.up);
        this._q.setFromRotationMatrix(this._m);
        this.grupo.quaternion.slerp(this._q, Math.min(1, dt * 3));
      }
    }
    this.pos.addScaledVector(this.vel, dt);

    if (this.casco < this.def.casco * 0.3) {
      this.smokeTimer -= dt;
      if (this.smokeTimer <= 0) { vfx.humoDano(this.pos.clone(), 1); this.smokeTimer = 0.14; }
    }

    // burbuja de escudo fresnel (visible al recibir impactos)
    if (this.flashEscudo > 0) {
      this.flashEscudo = Math.max(0, this.flashEscudo - dt * 1.6);
      if (!this.meshEscudo) {
        const geo = new THREE.SphereGeometry(this.radio * 1.55, 16, 12);
        const mat = new THREE.ShaderMaterial({
          transparent: true, depthWrite: false, side: THREE.DoubleSide,
          blending: THREE.AdditiveBlending,
          uniforms: { uIntensidad: { value: 0 } },
          vertexShader: `
            varying vec3 vN; varying vec3 vV;
            void main(){
              vN = normalize(normalMatrix * normal);
              vec4 mv = modelViewMatrix * vec4(position,1.0);
              vV = normalize(-mv.xyz);
              gl_Position = projectionMatrix * mv;
            }`,
          fragmentShader: `
            uniform float uIntensidad; varying vec3 vN; varying vec3 vV;
            void main(){
              float f = pow(1.0 - abs(dot(vN, vV)), 2.0);
              gl_FragColor = vec4(vec3(0.45,0.8,1.0), f * uIntensidad);
            }`,
        });
        this.meshEscudo = new THREE.Mesh(geo, mat);
        this.meshEscudo.frustumCulled = false;
        this.grupo.add(this.meshEscudo);
      }
      (this.meshEscudo.material as THREE.ShaderMaterial).uniforms.uIntensidad.value = this.flashEscudo;
      this.meshEscudo.visible = true;
    } else if (this.meshEscudo) {
      this.meshEscudo.visible = false;
    }

    this.enginePotencia = THREE.MathUtils.clamp(this.vel.length() / this.def.vel_max, 0, 1.3);
    actualizarGlows(this.modelo, this.enginePotencia, this.estado === 'huir');
    if (this.modelo.motores[0]) this._atr.copy(this.modelo.motores[0]);
    else this._atr.set(0, 0, this.radio);
    const atras = this.grupo.localToWorld(this._atr);
    vfx.estelaMotor(atras, this.faccion === 'comerciantes' ? 0x7dffb0 : this.faccion === 'policia' ? 0x6fb4ff : this.faccion === 'cazarrecompensas' ? 0xffa64f : 0xff5a3d, this.enginePotencia * 0.55, dt);
  }

  /** botín soltado que este NPC acaba de recoger (lo consume el juego) */
  recogerSoltada: BotinContenedor | null = null;
  /** burbuja de escudo (solo visible al recibir impacto) */
  meshEscudo: THREE.Mesh | null = null;
  /** haz de escaneo de la patrulla (visible durante interceptar) */
  meshHaz: THREE.Line | null = null;
  // temporales reutilizados (evitan asignaciones por fotograma)
  private _v1 = new THREE.Vector3();
  private _v2 = new THREE.Vector3();
  private _m = new THREE.Matrix4();
  private _q = new THREE.Quaternion();
  private _dest = new THREE.Vector3();
  private _dir = new THREE.Vector3();
  private _perp = new THREE.Vector3();
  private _dirBase = new THREE.Vector3();
  private _atr = new THREE.Vector3();
  private _d1 = new THREE.Vector3();
  private _d2 = new THREE.Vector3();
  private _d3 = new THREE.Vector3();
  private _d4 = new THREE.Vector3();
  private static readonly EJE_Y = new THREE.Vector3(0, 1, 0);
  private static readonly EJE_X = new THREE.Vector3(1, 0, 0);

  private puertaMasCercana(puertas: Puerta[]): Puerta | null {
    let mejor: Puerta | null = null, d = Infinity;
    for (const p of puertas) { const dd = p.pos.distanceTo(this.pos); if (dd < d) { d = dd; mejor = p; } }
    return mejor;
  }

  nuevoWaypointOrbita(estacion: Estacion3D) {
    const a = rand(0, Math.PI * 2);
    const r = rand(280, 560);
    this.waypoint.set(estacion.pos.x + Math.cos(a) * r, estacion.pos.y + rand(-90, 90), estacion.pos.z + Math.sin(a) * r);
  }

  nuevoWaypointPuerta(puertas: Puerta[]) {
    const p = elegir(puertas);
    this.waypoint.copy(p.pos);
  }

  private dispararSiToca(
    dt: number, objPos: THREE.Vector3, dist: number,
    jugador: InfoJugador, jugadorImpactable: Impactable | null,
    proyectiles: SistemaProyectiles, vfx: SistemaVFX,
  ) {
    void jugador;
    this.cdDisparo -= dt;
    if (this.cdDisparo > 0 || !this.def.dps) return;
    const alcance = 430;
    if (dist > alcance) return;
    const objContra = this.objetivoJugador ? (jugadorImpactable?.contramedidas ?? 0) : (this.objetivoNpc?.contramedidas ?? 0);
    if (objContra > 0) return;
    const delante = this._d1.set(0, 0, -1).applyQuaternion(this.grupo.quaternion);
    const dirObj = this._d2.copy(objPos).sub(this.pos).normalize();
    if (delante.dot(dirObj) < 0.86) return;
    this.cdDisparo = 0.55;
    const dirFinal = this._d3.copy(dirObj)
      .applyAxisAngle(Npc.EJE_Y, rand(-0.028, 0.028))
      .applyAxisAngle(Npc.EJE_X, rand(-0.028, 0.028));
    const origen = this._d4.copy(this.pos).addScaledVector(delante, this.radio + 4);
    proyectiles.disparar(origen, dirFinal, 'npc', this.def.dps * 0.6, 240, alcance, this.faccion);
    // audio posicional: la patrulla suena distinta (láser de policía)
    const cerca = this.pos.distanceTo(jugadorImpactable?.pos ?? VACIO) < 1500;
    if (cerca) {
      if (this.faccion === 'policia') audio.laserPatrulla(this.pos);
      else audio.laserEnemigo(this.pos);
    }
    vfx.destello(origen, 1.5, this.faccion === 'policia' ? 0x6fb4ff : 0xff7050, 0.1);
  }
}

/* ---------- GESTOR ---------- */
const VACIO = new THREE.Vector3();
export class GestorNpcs {
  npcs: Npc[] = [];
  botin: BotinContenedor[] = [];
  private scene: THREE.Scene;
  private vfx: SistemaVFX;
  private proyectiles: SistemaProyectiles;
  private texGlow: THREE.Texture;
  cdSpawn = 0;

  constructor(scene: THREE.Scene, vfx: SistemaVFX, proyectiles: SistemaProyectiles, texGlow: THREE.Texture) {
    this.scene = scene;
    this.vfx = vfx;
    this.proyectiles = proyectiles;
    this.texGlow = texGlow;
  }

  async spawnInicial(sectorId: string, estacion: Estacion3D, puertas: Puerta[], piratasExtra = 0) {
    this.limpiar();
    const def = sectorDef(sectorId);
    for (let i = 0; i < def.cargueros_max; i++) {
      if (Math.random() < 0.7) await this.spawnCarguero(estacion, puertas);
    }
    for (let i = 0; i < def.patrullas; i++) await this.spawnPatrulla(estacion, i === 0 && def.seguridad !== 'seguro');
    for (let i = 0; i < def.piratas_max + piratasExtra; i++) {
      if (def.piratas_max > 0 && Math.random() < 0.7) await this.spawnPirata(sectorId, estacion, puertas);
    }
  }

  async spawnCarguero(estacion: Estacion3D, puertas: Puerta[]) {
    const idNpc = Math.random() < 0.6 ? 'carguero_a' : 'carguero_b';
    const def = NPCS.find(n => n.id === idNpc)!;
    const modelo = await crearNave(def.modelo, 'comerciantes', this.texGlow);
    const pos = estacion.pos.clone().add(new THREE.Vector3(rand(-90, 90), rand(-30, 30), rand(-90, 90)));
    const npc = new Npc(def, modelo, pos);
    npc.estado = 'ruta';
    npc.nuevoWaypointPuerta(puertas);
    this.scene.add(npc.grupo);
    this.npcs.push(npc);
  }

  async spawnPatrulla(estacion: Estacion3D, pesada = false) {
    const def = NPCS.find(n => n.id === (pesada ? 'patrulla_pesada' : 'patrulla'))!;
    const modelo = await crearNave(def.modelo, 'policia', this.texGlow);
    const pos = estacion.pos.clone().add(new THREE.Vector3(rand(-300, 300), rand(-60, 60), rand(-300, 300)));
    const npc = new Npc(def, modelo, pos);
    npc.estado = 'patrulla';
    npc.nuevoWaypointOrbita(estacion);
    this.scene.add(npc.grupo);
    this.npcs.push(npc);
    return npc;
  }

  async spawnPirata(sectorId: string, estacion: Estacion3D, puertas: Puerta[], nivel?: 1 | 2 | 3, nombre?: string, contratoId = 0) {
    const defSector = sectorDef(sectorId);
    let nivelReal = nivel;
    if (!nivelReal) {
      nivelReal = defSector.seguridad === 'seguro' ? 1
        : defSector.seguridad === 'medio' ? (elegir([1, 2]) as 1 | 2)
        : (elegir([1, 2, 2, 3]) as 1 | 2 | 3);
    }
    const def = NPCS.find(n => n.id === `pirata_t${nivelReal}`)!;
    const modelo = await crearNave(def.modelo, 'piratas', this.texGlow);
    const puerta = elegir(puertas);
    const pos = puerta.pos.clone().add(new THREE.Vector3(rand(-260, 260), rand(-110, 110), rand(-260, 260)));
    const npc = new Npc(def, modelo, pos);
    npc.estado = 'acecho';
    npc.timerEstado = rand(8, 22);
    npc.contratoId = contratoId;
    npc.nombrePropio = nombre ?? '';
    this.scene.add(npc.grupo);
    this.npcs.push(npc);
    return npc;
  }

  async spawnCazador(pos: THREE.Vector3) {
    const def = NPCS.find(n => n.id === 'cazador_npc')!;
    const modelo = await crearNave(def.modelo, 'cazarrecompensas', this.texGlow);
    const npc = new Npc(def, modelo, pos.clone().add(new THREE.Vector3(rand(-220, 220), rand(-110, 110), rand(-220, 220))));
    npc.estado = 'atacar';
    npc.objetivoJugador = true;
    this.scene.add(npc.grupo);
    this.npcs.push(npc);
    return npc;
  }

  async spawnObjetivoContrato(sectorId: string, nivel: 1 | 2 | 3, nombre: string, contratoId: number, estacion: Estacion3D, puertas: Puerta[]) {
    const npc = await this.spawnPirata(sectorId, estacion, puertas, nivel, nombre, contratoId);
    npc.timerEstado = 40;
    return npc;
  }

  /** Botín de una víctima: 1–3 contenedores con 30–60 % de su carga. */
  soltarBotin(npc: Npc, fraccion: number) {
    const totalCarga = npc.carga.reduce((s, c) => s + c.cantidad, 0);
    if (totalCarga <= 0) return;
    const aSoltar = Math.max(1, Math.round(totalCarga * fraccion));
    const nCont = randInt(1, 3);
    let pendiente = aSoltar;
    for (let i = 0; i < nCont && pendiente > 0; i++) {
      const cant = i === nCont - 1 ? pendiente : Math.max(1, Math.round(pendiente * rand(0.35, 0.7)));
      const porc = cant / totalCarga;
      const contenido = npc.carga
        .map(c => ({ mercanciaId: c.mercanciaId, cantidad: Math.max(1, Math.round(c.cantidad * porc)) }))
        .filter(c => c.cantidad > 0);
      const pos = npc.pos.clone().add(new THREE.Vector3(rand(-16, 16), rand(-8, 8), rand(-16, 16)));
      this.crearMeshBotin().then(mesh => {
        mesh.position.copy(pos);
        const b: BotinContenedor = {
          mesh, vel: new THREE.Vector3().randomDirection().multiplyScalar(rand(2, 7)),
          contenido, robado: true, vida: 45, tipo: 'mercancia',
          giro: new THREE.Vector3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).multiplyScalar(0.8),
        };
        this.scene.add(mesh);
        this.botin.push(b);
      });
      pendiente -= cant;
    }
  }

  async soltarPrueba(pos: THREE.Vector3, contratoId: number) {
    const mesh = await this.crearMeshBotin();
    mesh.position.copy(pos);
    const b: BotinContenedor = {
      mesh, vel: new THREE.Vector3().randomDirection().multiplyScalar(3),
      contenido: [], robado: false, vida: 180, tipo: 'prueba', contratoId,
      giro: new THREE.Vector3(0.4, 0.8, 0.2),
    };
    this.scene.add(mesh);
    this.botin.push(b);
  }

  async soltarCargaJugador(pos: THREE.Vector3, contenido: { mercanciaId: string; cantidad: number }[]) {
    const mesh = await this.crearMeshBotin();
    mesh.position.copy(pos);
    const b: BotinContenedor = {
      mesh, vel: new THREE.Vector3().randomDirection().multiplyScalar(4),
      contenido, robado: false, vida: 60, tipo: 'soltada',
      giro: new THREE.Vector3(0.5, 0.9, 0.3),
    };
    this.scene.add(mesh);
    this.botin.push(b);
  }

  async crearMeshBotin(): Promise<THREE.Group> {
    const g = new THREE.Group();
    const caja = new THREE.Mesh(
      new THREE.BoxGeometry(3, 2.4, 4.4),
      new THREE.MeshStandardMaterial({ color: 0xb87a2e, roughness: 0.6, metalness: 0.35 }),
    );
    g.add(caja);
    const borde = new THREE.Mesh(
      new THREE.BoxGeometry(3.4, 2.8, 4.8),
      new THREE.MeshBasicMaterial({ color: 0xffb020, transparent: true, opacity: 0.14, blending: THREE.AdditiveBlending }),
    );
    g.add(borde);
    return g;
  }

  actualizarBotin(dt: number) {
    for (let i = this.botin.length - 1; i >= 0; i--) {
      const b = this.botin[i];
      b.vida -= dt;
      b.mesh.position.addScaledVector(b.vel, dt);
      b.vel.multiplyScalar(1 - dt * 0.5);
      b.mesh.rotation.x += b.giro.x * dt;
      b.mesh.rotation.y += b.giro.y * dt;
      if (b.vida <= 0) { this.scene.remove(b.mesh); this.botin.splice(i, 1); }
    }
  }

  recogerBotin(b: BotinContenedor) {
    const idx = this.botin.indexOf(b);
    if (idx >= 0) { this.scene.remove(b.mesh); this.botin.splice(idx, 1); }
  }

  limpiar() {
    for (const n of this.npcs) this.scene.remove(n.grupo);
    for (const b of this.botin) this.scene.remove(b.mesh);
    this.npcs = [];
    this.botin = [];
  }
}
