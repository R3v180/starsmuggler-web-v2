/* ============================================================
   StarSmuggler Web — Gestor de audio (Web Audio API)
   - Buses: master, sfx, ui, música (volúmenes en opciones)
   - Variantes aleatorias con tono ±5 % + capas (chasquido+cuerpo)
   - Bucles (motor, tractor) modulados por velocidad
   - Música con "huecos": si falta la pista → silencio (sin colchón)
   - Ducking de música bajo alarmas · audio posicional
   - Límite de voces simultáneas (evita saturación)
   - Estado del audio consultable (HUD/consola) y registro de fallos
   ============================================================ */

type Bus = 'sfx' | 'ui' | 'music';

interface PistaLoop {
  source: AudioBufferSourceNode;
  gain: GainNode;
}

const RUTA_BASE = '/assets/audio/';

function extensionSoportada(): 'ogg' | 'mp3' {
  const a = document.createElement('audio');
  if (a.canPlayType('audio/ogg; codecs="vorbis"') === 'probably') return 'ogg';
  if (a.canPlayType('audio/mpeg') === 'probably' || a.canPlayType('audio/mpeg') === 'maybe') return 'mp3';
  return 'ogg';
}

/** Estado del audio visible para depuración y HUD. */
export interface EstadoAudio {
  ctxState: string;          // 'running' | 'suspended' | 'closed' | 'sin-init'
  ext: string;
  buffers: number;           // archivos cargados
  fallos: string[];          // archivos que fallaron al cargar
  voces: number;             // fuentes sonando ahora
  ultimaMusica: string;
}
let fallosCarga: string[] = [];

const MAX_VOCES = 24;        // límite de voces simultáneas
let vocesActivas = 0;

/** Cola de decodificación serializada: en navegadores sin GPU (headless y móviles
 *  justos) los decodeAudioData concurrentes compiten con la carga de GLB/imagen
 *  y fallan con EncodingError; uno a la vez + reintento es robusto. */
class ColaDecode {
  private cola: (() => Promise<void>)[] = [];
  private corriendo = false;
  encolar<T>(tarea: () => Promise<T>): Promise<T> {
    return new Promise<T>((res, rej) => {
      this.cola.push(async () => {
        try { res(await tarea()); } catch (e) { rej(e); }
      });
      void this.pasar();
    });
  }
  private async pasar(): Promise<void> {
    if (this.corriendo) return;
    this.corriendo = true;
    while (this.cola.length) {
      const tarea = this.cola.shift()!;
      try { await tarea(); } catch { /* el rechazo ya se propagó */ }
    }
    this.corriendo = false;
  }
}
const colaDecode = new ColaDecode();

export class AudioManager {
  ctx: AudioContext | null = null;
  master: GainNode | null = null;
  buses: Record<Bus, GainNode> | null = null;
  private buffers = new Map<string, AudioBuffer>();
  private ext: 'ogg' | 'mp3' = 'ogg';
  vol: { master: number; sfx: number; ui: number; music: number } = { master: 0.8, sfx: 0.9, ui: 0.7, music: 0.55 };

  // música
  private musActual: PistaLoop | null = null;
  private musNombre = '';
  private musDeseada = '';

  // loops de efecto (motor, tractor)
  private motor: PistaLoop | null = null;
  private tractor: PistaLoop | null = null;

  // ducking de música bajo alarmas
  private duckUntil = 0;
  /** promesa del calentamiento del decodificador (se resuelve cuando está listo) */
  private listoPromise: Promise<void> | null = null;

  async init() {
    if (this.ctx) return;
    this.ctx = new AudioContext();
    this.ext = extensionSoportada();
    const master = this.ctx.createGain();
    const comp = this.ctx.createDynamicsCompressor();
    // compresor suave: solo protege picos, no aplasta el conjunto
    comp.threshold.value = -10; comp.knee.value = 12; comp.ratio.value = 3;
    comp.attack.value = 0.004; comp.release.value = 0.18;
    master.connect(comp).connect(this.ctx.destination);
    this.master = master;
    const mk = () => { const g = this.ctx!.createGain(); g.connect(master); return g; };
    this.buses = { sfx: mk(), ui: mk(), music: mk() };
    this.aplicarVolumenes();
    // el calentamiento corre en segundo plano; todo sonido lo espera
    this.listoPromise = this.calentarDecodificador();
    console.info(`[audio] contexto iniciado (${this.ctx.state}), formato preferido: ${this.ext}`);
  }

  /** Espera a que el decodificador responda (calentamiento). */
  private async esperaListo() {
    if (this.listoPromise) await this.listoPromise;
  }

  /** En algunos Chromium (headless, móviles justos) los primeros decodeAudioData
   *  tras crear el contexto fallan con EncodingError o SE QUEDAN COLGADOS (la
   *  promesa nunca se resuelve). Puanta de seguridad: cada decodificación tiene
   *  LÍMITE DE TIEMPO y se reintenta. La puerta para el resto de sonidos es
   *  decodificar un OGG real pequeño. */
  private async calentarDecodificador(): Promise<void> {
    const intentos = 12;
    for (let i = 0; i < intentos; i++) {
      try {
        const res = await fetch(`${RUTA_BASE}ui/ui_clic_01.${this.ext}`);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        await this.decodificarConLimite(await res.arrayBuffer(), 2500);
        if (i > 0) console.info(`[audio] decodificador listo (calentado tras ${i + 1} pasadas)`);
        return;
      } catch {
        await new Promise(r => setTimeout(r, 450));
      }
    }
    console.warn('[audio] el decodificador no responde; cada sonido reintentará por su cuenta');
  }

  /** decodeAudioData con límite de tiempo: en Chromium sin dispositivo de audio
   *  la promesa puede quedarse colgada; la carrera la convierte en error y reintento. */
  private decodificarConLimite(ab: ArrayBuffer, ms: number): Promise<AudioBuffer> {
    let temporizador: ReturnType<typeof setTimeout> | undefined;
    const limite = new Promise<never>((_, rej) => {
      temporizador = setTimeout(() => rej(new Error(`timeout ${ms} ms`)), ms);
    });
    return Promise.race([this.ctx!.decodeAudioData(ab), limite]).finally(() => clearTimeout(temporizador));
  }


  reanudar() {
    if (!this.ctx) return;
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().then(() => {
        console.info('[audio] contexto reanudado');
      }).catch((e) => console.warn('[audio] fallo al reanudar', e));
    }
  }

  /** Estado consultable (HUD de pausa + depuración). */
  estado(): EstadoAudio {
    return {
      ctxState: this.ctx ? this.ctx.state : 'sin-init',
      ext: this.ext,
      buffers: this.buffers.size,
      fallos: [...fallosCarga],
      voces: vocesActivas,
      ultimaMusica: this.musNombre,
    };
  }

  setVol(bus: Bus | 'master', v: number) {
    if (bus === 'master') this.vol.master = v;
    else this.vol[bus] = v;
    this.aplicarVolumenes();
  }
  private aplicarVolumenes() {
    if (!this.buses) return;
    this.master!.gain.value = this.vol.master;
    this.buses.sfx.gain.value = this.vol.sfx;
    this.buses.ui.gain.value = this.vol.ui;
    // música ~12 dB por debajo de efectos (0.25 en lineal)
    this.buses.music.gain.value = this.vol.music * 0.25 * this.duck();
  }
  private duck(): number {
    if (!this.ctx) return 1;
    return this.ctx.currentTime < this.duckUntil ? 0.4 : 1; // −8 dB con alarma
  }

  private async cargar(ruta: string): Promise<AudioBuffer | null> {
    if (this.buffers.has(ruta)) return this.buffers.get(ruta)!;
    if (!this.ctx) { console.warn(`[audio] cargar sin contexto: ${ruta}`); return null; }
    // reintentos con ESPERA EXPONENCIAL: bajo carga (WebGL + audio por software)
    // el decodificador rechaza transitoriamente archivos grandes; con paciencia
    // acaba entrando. Alternar formato preferido/alterno.
    const alt = this.ext === 'ogg' ? 'mp3' : 'ogg';
    const pasadas: { ext: string; espera: number }[] = [
      { ext: this.ext, espera: 0 },
      { ext: this.ext, espera: 300 },
      { ext: alt, espera: 700 },
      { ext: this.ext, espera: 1500 },
      { ext: alt, espera: 3000 },
      { ext: this.ext, espera: 5000 },
      { ext: alt, espera: 8000 },
    ];
    let ultimoError: unknown = null;
    for (const p of pasadas) {
      if (p.espera > 0) await new Promise(r => setTimeout(r, p.espera));
      try {
        const audio = await colaDecode.encolar(() => this.intentoFetch(ruta, p.ext));
        this.buffers.set(ruta, audio);
        return audio;
      } catch (err) {
        ultimoError = err; // siguiente pasada
      }
    }
    const msg = `${ruta}.${this.ext}`;
    if (!fallosCarga.includes(msg)) {
      fallosCarga.push(msg);
      const detalle = ultimoError instanceof Error ? `${ultimoError.name}: ${ultimoError.message}` : String(ultimoError);
      console.warn(`[audio] no se pudo cargar ni reproducir: ${msg} (${detalle})`);
    }
    return null;
  }

  private async intentoFetch(ruta: string, ext: string): Promise<AudioBuffer> {
    const res = await fetch(`${RUTA_BASE}${ruta}.${ext}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await this.decodificarConLimite(await res.arrayBuffer(), 6000);
  }

  /** Reproduce un SFX/UI con capas (chasquido + cuerpo) y tono ±5 %. */
  async play(base: string, variantes: string[], bus: Bus = 'sfx', vol = 1, pos?: THREEPos) {
    if (!this.ctx || !this.buses) return;
    await this.esperaListo();
    if (vocesActivas >= MAX_VOCES) return; // límite de voces: protege la mezcla
    const v = variantes[Math.floor(Math.random() * variantes.length)];
    const buf = await this.cargar(v);
    if (!buf) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = 0.95 + Math.random() * 0.1; // ±5 %
    const g = this.ctx.createGain();
    g.gain.value = vol;
    let salida: AudioNode = g;
    if (pos) {
      // audio posicional: PannerNode HRTF-lite para disparos/explosiones de NPC
      const panner = this.ctx.createPanner();
      panner.panningModel = 'equalpower';
      panner.distanceModel = 'inverse';
      panner.refDistance = 40;
      panner.maxDistance = 2600;
      panner.positionX.value = pos.x; panner.positionY.value = pos.y; panner.positionZ.value = pos.z;
      g.connect(panner);
      salida = panner;
    }
    src.connect(g);
    salida.connect(this.buses[bus]);
    src.start();
    vocesActivas++;
    src.onended = () => { vocesActivas--; src.disconnect(); g.disconnect(); };
  }

  // ---------- SFX concretos (variantes nuevas CC0 + antiguas de respaldo) ----------
  laserJugador() {
    this.play('laser_jugador', [
      'sfx/laser_jugador_n1', 'sfx/laser_jugador_n2', 'sfx/laser_jugador_n3', 'sfx/laser_jugador_n4',
      'sfx/laser_jugador_n5', 'sfx/laser_jugador_n6', 'sfx/laser_jugador_n7', 'sfx/laser_jugador_n8',
    ], 'sfx', 0.62);
  }
  laserEnemigo(pos?: THREEPos) {
    this.play('laser_enemigo', ['sfx/laser_enemigo_n1', 'sfx/laser_enemigo_n2', 'sfx/laser_enemigo_n3'], 'sfx', 0.5, pos);
  }
  laserPatrulla(pos?: THREEPos) {
    this.play('laser_patrulla', ['sfx/laser_patrulla_n1', 'sfx/laser_patrulla_n2', 'sfx/laser_patrulla_n3'], 'sfx', 0.5, pos);
  }
  torreta() {
    this.play('torreta', ['sfx/torreta_n1', 'sfx/torreta_n2'], 'sfx', 0.42);
  }
  iones() { this.play('canon_iones', ['sfx/ion_n1', 'sfx/ion_n2', 'sfx/ion_n3'], 'sfx', 0.7); }
  impactoEscudo() { this.play('impacto_escudo', ['sfx/escudo_n1', 'sfx/escudo_n2', 'sfx/escudo_n3'], 'sfx', 0.5); }
  impactoCasco() { this.play('impacto_casco', ['sfx/casco_n1', 'sfx/casco_n2', 'sfx/casco_n3'], 'sfx', 0.55); }
  explosionPeq(pos?: THREEPos) { this.play('explosion_pequena', ['sfx/explosion_pequena_01', 'sfx/explosion_pequena_02'], 'sfx', 0.8, pos); }
  explosionGrande(pos?: THREEPos) { this.play('explosion_grande', ['sfx/explosion_grande_01', 'sfx/explosion_grande_02'], 'sfx', 1, pos); }
  boost() { this.play('boost', ['sfx/boost_propulsion_01', 'sfx/boost_propulsion_02'], 'sfx', 0.5); }
  salto() { this.play('salto', ['sfx/salto_hiperespacial_01', 'sfx/salto_hiperespacial_02'], 'sfx', 0.9); }
  ping() { this.play('escaner_ping', ['sfx/escaner_ping_01', 'sfx/escaner_ping_02'], 'sfx', 0.55); }
  atraque() { this.play('atraque', ['sfx/atraque_estacion_01', 'sfx/atraque_estacion_02'], 'sfx', 0.8); }
  despegue() { this.play('despegue', ['sfx/despegue_estacion_01', 'sfx/despegue_estacion_02'], 'sfx', 0.8); }
  recoger() { this.play('recoger', ['ui/ui_recoger_contenedor_01', 'ui/ui_recoger_contenedor_02'], 'ui', 0.7); }
  alarma() {
    this.duckUntil = (this.ctx?.currentTime ?? 0) + 2.5; // ducking de música
    this.play('alarma', ['ui/ui_alarma_patrulla_01'], 'ui', 0.7);
  }
  avisoCalor() { this.play('aviso', ['ui/ui_aviso_calor_01'], 'ui', 0.6); }
  notificacion() { this.play('notificacion', ['ui/ui_notificacion_contrato_01'], 'ui', 0.65); }
  // UI
  clic() { this.play('clic', ['ui/ui_clic_01', 'ui/ui_clic_02'], 'ui', 0.5); }
  hover() { this.play('hover', ['ui/ui_hover_01', 'ui/ui_hover_02'], 'ui', 0.25); }
  confirmar() { this.play('confirmar', ['ui/ui_confirmar_01', 'ui/ui_confirmar_02'], 'ui', 0.55); }
  error() { this.play('error', ['ui/ui_error_01', 'ui/ui_error_02'], 'ui', 0.55); }
  comercio() { this.play('comercio', ['ui/ui_comercio_01', 'ui/ui_comercio_02'], 'ui', 0.6); }

  // ---------- MOTOR (loop con tono variable, más suave) ----------
  async motorOn() {
    if (!this.ctx || this.motor) return;
    await this.esperaListo();
    const buf = await this.cargar('sfx/motor_nuevo_01') ?? await this.cargar('sfx/motor_loop_01');
    if (!buf) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buf; src.loop = true;
    const g = this.ctx.createGain(); g.gain.value = 0;
    // filtro suave para redondear el zumbido del loop
    const filtro = this.ctx.createBiquadFilter();
    filtro.type = 'lowpass'; filtro.frequency.value = 1400;
    src.connect(filtro).connect(g).connect(this.buses!.sfx);
    src.start();
    this.motor = { source: src, gain: g };
  }
  motorActualizar(relVel: number, boost: boolean) {
    if (!this.motor || !this.ctx) return;
    const t = this.ctx.currentTime;
    const vol = 0.06 + Math.min(1, relVel) * 0.16 + (boost ? 0.1 : 0);
    this.motor.gain.gain.setTargetAtTime(vol, t, 0.12);
    this.motor.source.playbackRate.setTargetAtTime(0.8 + relVel * 0.35 + (boost ? 0.2 : 0), t, 0.15);
  }
  motorOff() {
    if (this.motor) { try { this.motor.source.stop(); } catch {} this.motor = null; }
  }

  // ---------- TRACTOR (loop) ----------
  async tractorOn() {
    if (!this.ctx || this.tractor) return;
    const buf = await this.cargar('sfx/rayo_tractor_loop_01');
    if (!buf) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buf; src.loop = true;
    const g = this.ctx.createGain(); g.gain.value = 0.3;
    src.connect(g).connect(this.buses!.sfx);
    src.start();
    this.tractor = { source: src, gain: g };
  }
  tractorOff() {
    if (this.tractor) { try { this.tractor.source.stop(); } catch {} this.tractor = null; }
  }

  /** Silencia/activa la música (tecla N). */
  muteMusica(m: boolean) {
    if (!this.buses || !this.ctx) return;
    this.buses.music.gain.setTargetAtTime(m ? 0 : this.vol.music * 0.25, this.ctx.currentTime, 0.2);
    this.musicaMuteada = m;
  }
  musicaMuteada = false;

  // ---------- MÚSICA ----------
  /** Cambia la pista de música con fundido. nombres: menu | peligroso | combate | seguro | negro.
   *  Si falta el archivo: silencio (nada de zumbidos procedurales). */
  async musica(nombre: string) {
    this.musDeseada = nombre;
    if (nombre === this.musNombre) return;
    if (!this.ctx) return;
    await this.esperaListo();
    const rutas: Record<string, string[]> = {
      menu: ['music/musica_menu_principal'],
      peligroso: ['music/musica_sector_peligroso'],
      combate: ['music/musica_combate_01', 'music/musica_combate_02'],
      // huecos listos para soltar archivos por nombre:
      seguro: ['music/musica_sector_seguro'],
      negro: ['music/musica_sector_negro'],
      silencio: [],
    };
    const opciones = rutas[nombre] ?? [];
    const ruta = opciones.length ? opciones[Math.floor(Math.random() * opciones.length)] : '';
    let buf: AudioBuffer | null = null;
    if (ruta) buf = await this.cargar(ruta);
    this.pararMusica(1.5);
    if (!buf) {
      // Hueco sin archivo → silencio (el sistema ya está listo por nombre)
      this.musNombre = nombre;
      return;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buf; src.loop = true;
    const g = this.ctx.createGain();
    g.gain.value = 0;
    src.connect(g).connect(this.buses!.music);
    src.start();
    g.gain.setTargetAtTime(this.musicaMuteada ? 0 : 1, this.ctx.currentTime, 0.8);
    this.musActual = { source: src, gain: g };
    this.musNombre = nombre;
  }

  private pararMusica(fade: number) {
    if (this.musActual && this.ctx) {
      const { source, gain } = this.musActual;
      gain.gain.setTargetAtTime(0, this.ctx.currentTime, fade / 3);
      setTimeout(() => { try { source.stop(); } catch {} source.disconnect(); gain.disconnect(); }, fade * 1000 + 100);
      this.musActual = null;
    }
  }
}

/** posición para el PannerNode (compatible con THREE.Vector3) */
export interface THREEPos { x: number; y: number; z: number }

export const audio = new AudioManager();
