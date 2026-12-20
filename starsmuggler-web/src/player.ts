/* ============================================================
   StarSmuggler Web — Jugador: vuelo arcade + cámara
   Ratón (yaw/pitch con giro limitado), W/S aceleración,
   A/D lateral, Espacio/Ctrl vertical, Q/E alabeo, Shift boost.
   ============================================================ */
import * as THREE from 'three';
import { NaveModelo, actualizarGlows } from './ships';
import { NaveDef, ARMAS } from './data';
import { SistemaVFX } from './vfx';
import { audio } from './audio';
import { clamp, lerp } from './util';

export class Player implements ImpactableLike {
  naveDef: NaveDef;
  modelo: NaveModelo;
  grupo: THREE.Group;
  vel = new THREE.Vector3();
  escudo: number;
  escudoMax: number;
  casco: number;
  cascoMax: number;
  energia = 100;
  motoresOff = 0;
  hitsIon = 0;
  contramedidas = 0;
  muerto = false;
  esJugador = true;
  faccion: 'jugador' = 'jugador';
  calor = 0; // espejo del estado para la IA

  // control
  teclas = new Set<string>();
  ratonX = 0; ratonY = 0;          // acumulado (apuntado)
  disparando = false;
  disparandoIon = false;
  tractorActivo = false;
  cdLaser = 0;
  cdIon = 0;
  boostSostenido = false;

  // mejoras efectivas
  velMaxEfectiva: number;
  velBoostEfectiva: number;
  escudoMaxEfectivo: number;

  // cámara
  camObjetivo = new THREE.Vector3();
  shake = 0;
  fovBase = 70;

  // eventos
  onMuerte: (() => void) | null = null;
  onDisparo: ((tipo: 'laser' | 'ion') => void) | null = null;

  // módulos
  regenEnergiaPorS = 16;
  drenajeBoostPorS = 14;
  tieneIones = false;
  tieneTractor = false;
  tieneInhibidor = false;
  tieneEscanner = false;

  constructor(naveDef: NaveDef, modelo: NaveModelo, mejoras: string[]) {
    this.naveDef = naveDef;
    this.modelo = modelo;
    this.grupo = modelo.grupo;
    this.cascoMax = Math.round(naveDef.casco * (mejoras.includes('blindaje_reactivo') ? 1.25 : 1));
    this.casco = this.cascoMax;
    this.escudoMax = naveDef.escudo;
    this.escudo = naveDef.escudo;
    this.velMaxEfectiva = naveDef.vel_max * (mejoras.includes('motor_mejorado') ? 1.12 : 1);
    this.velBoostEfectiva = naveDef.vel_boost * (mejoras.includes('motor_mejorado') ? 1.12 : 1);
    this.escudoMaxEfectivo = naveDef.escudo + (mejoras.includes('escudo_mejorado') ? 40 : 0);
    this.escudo = this.escudoMaxEfectivo;
    this.tieneIones = naveDef.armas.includes('canon_iones');
    this.tieneTractor = (naveDef.equipo_fijo ?? []).includes('rayo_tractor');
    this.tieneInhibidor = (naveDef.equipo_fijo ?? []).includes('inhibidor_salto');
    this.tieneEscanner = (naveDef.equipo_fijo ?? []).includes('escaner_rastreo');
    this.regenEnergiaPorS = 16 * (mejoras.includes('condensador') ? 1.6 : 1);
    this.drenajeBoostPorS = 14 * (mejoras.includes('condensador') ? 0.75 : 1);
  }

  get pos() { return this.grupo.position; }
  get radio() { return this.modelo.radio; }

  /* ---------- ENTRADA ---------- */
  private entradaInstalada = false;
  instalarEntrada(canvas: HTMLCanvasElement) {
    if (this.entradaInstalada) return;
    this.entradaInstalada = true;
    window.addEventListener('keydown', (e) => {
      this.teclas.add(e.code);
      if (e.code === 'Tab') e.preventDefault();
    });
    window.addEventListener('keyup', (e) => this.teclas.delete(e.code));
    canvas.addEventListener('mousedown', (e) => {
      if (e.button === 0) this.disparando = true;
      if (e.button === 2) this.disparandoIon = true;
    });
    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) this.disparando = false;
      if (e.button === 2) this.disparandoIon = false;
    });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
    window.addEventListener('mousemove', (e) => {
      if (document.pointerLockElement) {
        const s = this.sensibilidad ?? 1;
        this.ratonX = clamp(this.ratonX + e.movementX * 0.0032 * s, -1, 1);
        this.ratonY = clamp(this.ratonY + e.movementY * 0.0032 * s, -1, 1);
      }
    });
  }

  sensibilidad = 1;

  /* ---------- ACTUALIZAR ---------- */
  actualizar(dt: number, vfx: SistemaVFX, sinControl: boolean): void {
    // gamepad (mismo esquema que ratón+teclado)
    if (!sinControl) this.pollGamepad();
    // energía
    const boost = !sinControl && this.teclas.has('ShiftLeft') && this.energia > 1 && this.motoresOff <= 0;
    if (boost && !this.boostSostenido && !sinControl) audio.boost();
    this.boostSostenido = boost;
    if (boost) this.energia = Math.max(0, this.energia - this.drenajeBoostPorS * dt);
    else this.energia = Math.min(100, this.energia + this.regenEnergiaPorS * dt);

    // giro: el morro persigue el puntero con límite
    const k = sinControl ? 0 : 1;
    const giro = THREE.MathUtils.degToRad(this.naveDef.giro_deg_s);
    const yawObjetivo = -this.ratonX * giro * 1.05;
    const pitchObjetivo = -this.ratonY * giro * 1.05;
    const alabeo = ((this.teclas.has('KeyQ') ? 1 : 0) - (this.teclas.has('KeyE') ? 1 : 0) - this.ejeAlabeo) * giro * 0.7 * k;

    const yawRate = lerp(0, yawObjetivo, 0.25) * k;
    const pitchRate = lerp(0, pitchObjetivo, 0.25) * k;

    // aplicar rotación local
    this.grupo.rotateY(yawRate * dt);
    this.grupo.rotateX(pitchRate * dt);
    this.grupo.rotateZ(alabeo * dt);

    // auto-nivel suave del alabeo cuando no se pulsa Q/E
    if (!this.teclas.has('KeyQ') && !this.teclas.has('KeyE')) {
      this._pQInv.copy(this.grupo.quaternion).invert();
      this._pUpLocal.set(0, 1, 0).applyQuaternion(this._pQInv);
      this.grupo.rotateZ(-this._pUpLocal.x * dt * 1.2);
    }

    // el puntero vuelve al centro despacio
    this.ratonX *= 1 - dt * 1.4;
    this.ratonY *= 1 - dt * 1.4;

    // aceleración
    const acel = this.naveDef.aceleracion;
    this._pDirA.set(0, 0, -1).applyQuaternion(this.grupo.quaternion);
    this._pDirD.set(1, 0, 0).applyQuaternion(this.grupo.quaternion);
    this._pDirU.set(0, 1, 0).applyQuaternion(this.grupo.quaternion);

    if (this.motoresOff > 0) {
      this.motoresOff -= dt;
      this.vel.multiplyScalar(1 - dt * 0.35);
      this.disparando = false;
    } else {
      if (sinControl) this._pInp.set(0, 0, 0);
      else this._pInp.set(
        (this.teclas.has('KeyD') ? 1 : 0) - (this.teclas.has('KeyA') ? 1 : 0),
        (this.teclas.has('Space') ? 1 : 0) - ((this.teclas.has('ControlLeft') || this.teclas.has('ControlRight')) ? 1 : 0),
        (this.teclas.has('KeyW') ? 1 : 0) - (this.teclas.has('KeyS') ? 1 : 0),
      );
      this.vel.addScaledVector(this._pDirA, this._pInp.z * acel * dt);
      this.vel.addScaledVector(this._pDirD, this._pInp.x * acel * 0.6 * dt);
      this.vel.addScaledVector(this._pDirU, this._pInp.y * acel * 0.6 * dt);

      const max = boost ? this.velBoostEfectiva : this.velMaxEfectiva;
      const sp = this.vel.length();
      if (sp > max) this.vel.multiplyScalar(max / sp);
      // ligera amortiguación
      this.vel.multiplyScalar(1 - dt * 0.12);
    }
    this.pos.addScaledVector(this.vel, dt);

    // disparos
    this.cdLaser -= dt;
    this.cdIon -= dt;
    if (this.contramedidas > 0) this.contramedidas -= dt;

    if (!sinControl) {
      const arma = this.naveDef.armas.find(a => a !== 'canon_iones') ?? 'laser_ligero';
      const cfg = ARMAS[arma]!;
      if (this.disparando && this.cdLaser <= 0 && this.energia >= (cfg.energia ?? 0) && this.motoresOff <= 0) {
        this.dispararLaser(cfg.vel_proyectil ?? 260, cfg.alcance, cfg.dano ?? 8);
        this.cdLaser = cfg.cadencia_s;
        this.energia -= cfg.energia ?? 0;
      }
      if (this.tieneIones && this.disparandoIon && this.cdIon <= 0 && this.energia >= 10 && this.motoresOff <= 0) {
        this.dispararIon();
        this.cdIon = ARMAS['canon_iones'].cadencia_s;
        this.energia -= 10;
      }
    }

    // estelas
    const potencia = clamp(this.vel.length() / this.velMaxEfectiva, 0, 1.4);
    actualizarGlows(this.modelo, potencia, boost);
    for (const m of this.modelo.motores) {
      this._pEstela.copy(m);
      const atras = this.grupo.localToWorld(this._pEstela);
      vfx.estelaMotor(atras, 0x8ffbe0, potencia * 0.8 + (boost ? 0.6 : 0), dt);
    }    // humo si casco bajo
    if (this.casco < this.cascoMax * 0.3) {
      vfx.humoDano(this.pos.clone(), dt);
    }

    // regen de escudo tras 3 s
    if (this.cdRepos > 3 && this.escudo < this.escudoMaxEfectivo) {
      this.escudo = Math.min(this.escudoMaxEfectivo, this.escudo + this.naveDef.escudo_regen_por_s * dt * 1.6);
    }
    this.cdRepos += dt;
  }

  cdRepos = 0;
  // temporales reutilizados (sin asignaciones por fotograma)
  private _pDirA = new THREE.Vector3();
  private _pDirD = new THREE.Vector3();
  private _pDirU = new THREE.Vector3();
  private _pInp = new THREE.Vector3();
  private _pQInv = new THREE.Quaternion();
  private _pUpLocal = new THREE.Vector3();
  private _pEstela = new THREE.Vector3();

  dispararLaser(velProy: number, alcance: number, dano: number) {
    const origen = this.pos.clone()
      .addScaledVector(new THREE.Vector3(0, 0, -1).applyQuaternion(this.grupo.quaternion), this.radio + 3)
      .addScaledVector(new THREE.Vector3(0, 1, 0).applyQuaternion(this.grupo.quaternion), -0.8);
    const dir = this.dirConvergencia(origen);
    this.onDisparo?.('laser');
    this.dispararCallback?.(origen, dir, velProy, alcance, dano, false);
    audio.laserJugador();
    this.shake = Math.max(this.shake, 0.055);  // retroceso sutil al disparar
  }

  dispararIon() {
    const origen = this.pos.clone()
      .addScaledVector(new THREE.Vector3(0, 0, -1).applyQuaternion(this.grupo.quaternion), this.radio + 3);
    const dir = this.dirConvergencia(origen);
    this.onDisparo?.('ion');
    this.dispararCallback?.(origen, dir, ARMAS['canon_iones'].vel_proyectil ?? 220, ARMAS['canon_iones'].alcance, 0, true);
    audio.iones();
  }

  /** Convergencia: apunta al punto que mira la mirilla (centro de pantalla).
   *  Raycast desde la cámara; si no golpea nada, 600 u por delante.
   *  Así el tiro cae EN la mirilla a cualquier distancia. */
  private _raycaster = new THREE.Raycaster();
  private _centro = new THREE.Vector2(0, 0);
  private dirConvergencia(origen: THREE.Vector3): THREE.Vector3 {
    // convergencia: el proyectil debe pasar por el punto que mira la cámara.
    // Proyectamos el ORIGEN del disparo sobre el rayo central de la cámara:
    // así el tiro siempre cae en la mirilla sea cual sea la distancia de la nave.
    const dirNave = new THREE.Vector3(0, 0, -1).applyQuaternion(this.grupo.quaternion);
    if (!this.camParaApuntar) return dirNave;
    this._raycaster.setFromCamera(this._centro, this.camParaApuntar);
    const rayo = this._raycaster.ray;
    // punto lejano del rayo central de cámara (a distancia de combate real)
    const t = origen.clone().sub(rayo.origin).dot(rayo.direction);
    const puntoMira = rayo.origin.clone().addScaledVector(rayo.direction, Math.max(350, t + 250));
    const dir = puntoMira.sub(origen);
    if (dir.lengthSq() < 1e-6 || !isFinite(dir.x)) return dirNave;
    return dir.normalize();
  }

  /** la cámara del juego, asignada al crear el jugador (para la convergencia) */
  camParaApuntar: THREE.PerspectiveCamera | null = null;

  /** lo asigna el juego para inyectar en el sistema de proyectiles */
  dispararCallback: ((origen: THREE.Vector3, dir: THREE.Vector3, vel: number, alcance: number, dano: number, esIon: boolean) => void) | null = null;

  recibirDano(dano: number, esIon: boolean, vfx: SistemaVFX): 'escudo' | 'casco' {
    this.cdRepos = 0;
    if (esIon) {
      this.hitsIon++;
      const ion = ARMAS['canon_iones'];
      if (this.escudo > 0) this.escudo = Math.max(0, this.escudo - (ion.dano_escudo ?? 0));
      else this.casco = Math.max(0, this.casco - (ion.dano_casco ?? 0));
      if (this.hitsIon >= 3) { this.motoresOff = 10; this.hitsIon = 0; }
      if (this.casco <= 0) this.morir(vfx);
      return this.escudo > 0 ? 'escudo' : 'casco';
    }
    if (this.escudo > 0) {
      this.escudo = Math.max(0, this.escudo - dano);
      return 'escudo';
    }
    this.casco = Math.max(0, this.casco - dano);
    if (this.casco <= 0) this.morir(vfx);
    return 'casco';
  }

  morir(vfx: SistemaVFX) {
    if (this.muerto) return;
    this.muerto = true;
    vfx.explosión(this.pos.clone(), 2.4, 0xffc040);
    audio.explosionGrande();
    this.onMuerte?.();
  }

  /* ---------- CÁMARA ---------- */
  /** obstáculos (asteroides + núcleo de estación) para que la cámara no los atraviese.
   *  Los asigna el juego al cargar cada sector (son estáticos). */
  obstaculosCamara: { pos: THREE.Vector3; radio: number }[] | null = null;

  actualizarCamara(cam: THREE.PerspectiveCamera, dt: number) {
    // distancia base + retroceso suave con la velocidad (sensación de acelerar)
    const relVel = this.vel.length() / Math.max(1, this.velMaxEfectiva);
    const distCam = 11 + this.modelo.radio * 0.4 + relVel * 3.2;
    this._camAtras.set(0, 0.34, 1).applyQuaternion(this.grupo.quaternion).multiplyScalar(distCam);
    this._camDeseada.copy(this.pos).add(this._camAtras);

    // ANTI-CLIP: si el segmento nave→cámara atraviesa un asteroide o la estación,
    // la cámara se queda justo antes del obstáculo (t·0,94)
    if (this.obstaculosCamara) {
      this._camSeg.copy(this._camDeseada).sub(this.pos);
      const lenSeg = this._camSeg.length() || 1;
      this._camSeg.multiplyScalar(1 / lenSeg);
      let paramSeguro = 1;
      for (const ob of this.obstaculosCamara) {
        const r = ob.radio + 1.5;
        this._camOc.copy(this.pos).sub(ob.pos);
        const b = this._camOc.dot(this._camSeg);
        const c = this._camOc.dot(this._camOc) - r * r;
        if (c <= 0) continue; // la nave está dentro: la colisión del juego la saca
        const disc = b * b - c;
        if (disc <= 0) continue; // no atraviesa
        const t = -b - Math.sqrt(disc); // primera intersección
        if (t >= 0 && t < lenSeg) paramSeguro = Math.min(paramSeguro, (t / lenSeg) * 0.94);
      }
      if (paramSeguro < 1) {
        this._camDeseada.copy(this.pos).addScaledVector(this._camSeg, paramSeguro * lenSeg);
      }
    }

    // suavizado exponencial INDEPENDIENTE DEL FRAMERATE: 1 − exp(−k·dt)
    const k = 9;
    const a = 1 - Math.exp(-k * dt);
    this.camObjetivo.lerp(this._camDeseada, a);

    // mirar un poco por delante de la nave
    this._camMira.set(0, 0, -1).applyQuaternion(this.grupo.quaternion).multiplyScalar(40).add(this.pos);
    cam.position.copy(this.camObjetivo);
    if (this.shake > 0) {
      this._camShake.set(rand(-1, 1), rand(-1, 1), rand(-1, 1)).multiplyScalar(this.shake);
      cam.position.add(this._camShake);
      this.shake = Math.max(0, this.shake - dt * 2.4);
    }
    cam.up.copy(this._camUp.set(0, 1, 0).applyQuaternion(this.grupo.quaternion));
    cam.lookAt(this._camMira);
    const fovObj = this.boostSostenido ? this.fovBase + 9 : this.fovBase;
    cam.fov += (fovObj - cam.fov) * (1 - Math.exp(-8 * dt));
    cam.updateProjectionMatrix();
  }
  // temporales de cámara (sin asignaciones por fotograma)
  private _camAtras = new THREE.Vector3();
  private _camDeseada = new THREE.Vector3();
  private _camSeg = new THREE.Vector3();
  private _camOc = new THREE.Vector3();
  private _camMira = new THREE.Vector3();
  private _camUp = new THREE.Vector3();
  private _camShake = new THREE.Vector3();

  /* ---------- GAMEPAD (Gamepad API) ----------
     Stick izq. apunta · stick der. alabea · RT acelera · LT frena · LB/RB lateral ·
     A boost · X láser · B iones · Y interactuar · Start pausa · Back carta estelar */
  private padAnterior: boolean[] = [];
  private pollGamepad() {
    const pads = navigator.getGamepads?.() ?? [];
    const pad = pads.find(p => p && p.connected) || null;
    if (!pad) { this.gamepadActivo = false; return; }
    this.gamepadActivo = true;
    const zona = (v: number) => (Math.abs(v) < 0.12 ? 0 : v); // zona muerta
    // apuntado proporcional (el stick ES la posición del «ratón»)
    const ejeX = zona(pad.axes[0] ?? 0);
    const ejeY = zona(pad.axes[1] ?? 0);
    if (ejeX) this.ratonX = clamp(ejeX, -1, 1);
    if (ejeY) this.ratonY = clamp(ejeY, -1, 1);
    if (!ejeX && !ejeY) {
      // sin stick: el centro vuelve solo como con el ratón
      this.ratonX *= 0.94; this.ratonY *= 0.94;
    }
    // alabeo con stick derecho (X)
    this.ejeAlabeo = zona(pad.axes[2] ?? 0);
    // botones como teclas
    const bot = (i: number) => !!pad.buttons[i]?.pressed;
    const ten = (b: boolean, code: string) => {
      if (this.teclas.has(code) !== b) {
        if (b) this.teclas.add(code);
        else this.teclas.delete(code);
      }
    };
    ten(bot(7), 'KeyW');            // RT acelerar
    ten(bot(6), 'KeyS');            // LT frenar
    ten(bot(5) && !bot(4), 'KeyD'); // RB derecha
    ten(bot(4) && !bot(5), 'KeyA'); // LB izquierda
    ten(bot(0), 'ShiftLeft');       // A boost
    // disparo directo
    this.disparando = this.disparando || bot(2);   // X láser
    this.disparandoIon = this.disparandoIon || bot(1); // B iones
    // botones de borde (una pulsación = un evento)
    const edge = (i: number, code: string) => {
      const ahora = bot(i);
      if (ahora && !this.padAnterior[i]) {
        window.dispatchEvent(new KeyboardEvent('keydown', { code }));
      }
      this.padAnterior[i] = ahora;
    };
    edge(3, 'KeyF');    // Y = interactuar (atracar/saltar)
    edge(9, 'Escape'); // Start = pausa
    edge(8, 'KeyM');    // Back = carta estelar
    // vertical: cruceta
    ten(bot(12), 'Space');          // d-pad arriba
    ten(bot(13), 'ControlLeft');   // d-pad abajo
  }
  /** true si hay un mando conecto (el juego es jugable sin bloquear el puntero) */
  gamepadActivo = false;
  private ejeAlabeo = 0;
}

interface ImpactableLike {
  pos: THREE.Vector3;
  radio: number;
  escudo: number;
  casco: number;
  esJugador: boolean;
  faccion: 'jugador';
  motoresOff: number;
  hitsIon: number;
  contramedidas: number;
  muerto: boolean;
}

function rand(min: number, max: number) { return min + Math.random() * (max - min); }
