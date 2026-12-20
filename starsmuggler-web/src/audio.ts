/* ============================================================
   StarSmuggler Web — Gestor de audio (Web Audio API)
   - Buses: master, sfx, ui, música (volúmenes en opciones)
   - Variantes aleatorias con tono ±5 %
   - Bucles (motor, tractor) modulados por velocidad
   - Música con "huecos": si falta la pista → silencio o colchón
     procedural sutil (mejora)
   ============================================================ */

type Bus = 'sfx' | 'ui' | 'music';

interface PistaLoop {
  source: AudioBufferSourceNode;
  gain: GainNode;
}

const RUTA_BASE = '/assets/audio';

function extensionSoportada(): 'ogg' | 'mp3' {
  const a = document.createElement('audio');
  if (a.canPlayType('audio/ogg; codecs="vorbis"') === 'probably') return 'ogg';
  if (a.canPlayType('audio/mpeg') === 'probably' || a.canPlayType('audio/mpeg') === 'maybe') return 'mp3';
  return 'ogg';
}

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
  private colchon: { osc: OscillatorNode[]; gain: GainNode } | null = null;

  // loops de efecto (motor, tractor)
  private motor: PistaLoop | null = null;
  private tractor: PistaLoop | null = null;

  async init() {
    if (this.ctx) return;
    this.ctx = new AudioContext();
    this.ext = extensionSoportada();
    const master = this.ctx.createGain();
    const comp = this.ctx.createDynamicsCompressor();
    comp.threshold.value = -18; comp.knee.value = 20; comp.ratio.value = 6;
    master.connect(comp).connect(this.ctx.destination);
    this.master = master;
    const mk = () => { const g = this.ctx!.createGain(); g.connect(master); return g; };
    this.buses = { sfx: mk(), ui: mk(), music: mk() };
    this.aplicarVolumenes();
  }

  reanudar() { if (this.ctx?.state === 'suspended') this.ctx.resume(); }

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
    this.buses.music.gain.value = this.vol.music * 0.7; // música bajo SFX
  }

  private async cargar(ruta: string): Promise<AudioBuffer | null> {
    if (this.buffers.has(ruta)) return this.buffers.get(ruta)!;
    try {
      const res = await fetch(`${RUTA_BASE}${ruta}.${this.ext}`);
      if (!res.ok) throw new Error(String(res.status));
      const buf = await res.arrayBuffer();
      const audio = await this.ctx!.decodeAudioData(buf);
      this.buffers.set(ruta, audio);
      return audio;
    } catch {
      // reintento con la otra extensión
      try {
        const otra = this.ext === 'ogg' ? 'mp3' : 'ogg';
        const res = await fetch(`${RUTA_BASE}${ruta}.${otra}`);
        if (!res.ok) throw new Error(String(res.status));
        const audio = await this.ctx!.decodeAudioData(await res.arrayBuffer());
        this.buffers.set(ruta, audio);
        return audio;
      } catch {
        return null; // hueco sin archivo → silencio discreto
      }
    }
  }

  /** Reproduce un SFX/UI. variantes: ['sfx/laser_jugador_01', ...] */
  async play(base: string, variantes: string[], bus: Bus = 'sfx', vol = 1) {
    if (!this.ctx) return;
    const v = variantes[Math.floor(Math.random() * variantes.length)];
    const buf = await this.cargar(v);
    if (!buf) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = 0.95 + Math.random() * 0.1; // ±5 %
    const g = this.ctx.createGain();
    g.gain.value = vol;
    src.connect(g).connect(this.buses![bus]);
    src.start();
    src.onended = () => { src.disconnect(); g.disconnect(); };
  }

  // ---------- SFX concretos ----------
  laserJugador() { this.play('laser_jugador', ['sfx/laser_jugador_01', 'sfx/laser_jugador_02', 'sfx/laser_jugador_03'], 'sfx', 0.5); }
  laserEnemigo() { this.play('laser_enemigo', ['sfx/laser_enemigo_01', 'sfx/laser_enemigo_02'], 'sfx', 0.4); }
  iones() { this.play('canon_iones', ['sfx/canon_iones_01', 'sfx/canon_iones_02'], 'sfx', 0.75); }
  impactoEscudo() { this.play('impacto_escudo', ['sfx/impacto_escudo_01', 'sfx/impacto_escudo_02', 'sfx/impacto_escudo_03'], 'sfx', 0.45); }
  impactoCasco() { this.play('impacto_casco', ['sfx/impacto_casco_01', 'sfx/impacto_casco_02', 'sfx/impacto_casco_03'], 'sfx', 0.5); }
  explosionPeq() { this.play('explosion_pequena', ['sfx/explosion_pequena_01', 'sfx/explosion_pequena_02'], 'sfx', 0.8); }
  explosionGrande() { this.play('explosion_grande', ['sfx/explosion_grande_01', 'sfx/explosion_grande_02'], 'sfx', 1); }
  boost() { this.play('boost', ['sfx/boost_propulsion_01', 'sfx/boost_propulsion_02'], 'sfx', 0.5); }
  salto() { this.play('salto', ['sfx/salto_hiperespacial_01', 'sfx/salto_hiperespacial_02'], 'sfx', 0.9); }
  ping() { this.play('escaner_ping', ['sfx/escaner_ping_01', 'sfx/escaner_ping_02'], 'sfx', 0.55); }
  atraque() { this.play('atraque', ['sfx/atraque_estacion_01', 'sfx/atraque_estacion_02'], 'sfx', 0.8); }
  despegue() { this.play('despegue', ['sfx/despegue_estacion_01', 'sfx/despegue_estacion_02'], 'sfx', 0.8); }
  recoger() { this.play('recoger', ['ui/ui_recoger_contenedor_01', 'ui/ui_recoger_contenedor_02'], 'ui', 0.7); }
  alarma() { this.play('alarma', ['ui/ui_alarma_patrulla_01'], 'ui', 0.65); }
  avisoCalor() { this.play('aviso', ['ui/ui_aviso_calor_01'], 'ui', 0.6); }
  notificacion() { this.play('notificacion', ['ui/ui_notificacion_contrato_01'], 'ui', 0.65); }
  // UI
  clic() { this.play('clic', ['ui/ui_clic_01', 'ui/ui_clic_02'], 'ui', 0.5); }
  hover() { this.play('hover', ['ui/ui_hover_01', 'ui/ui_hover_02'], 'ui', 0.25); }
  confirmar() { this.play('confirmar', ['ui/ui_confirmar_01', 'ui/ui_confirmar_02'], 'ui', 0.55); }
  error() { this.play('error', ['ui/ui_error_01', 'ui/ui_error_02'], 'ui', 0.55); }
  comercio() { this.play('comercio', ['ui/ui_comercio_01', 'ui/ui_comercio_02'], 'ui', 0.6); }

  // ---------- MOTOR (loop con tono variable) ----------
  async motorOn() {
    if (!this.ctx || this.motor) return;
    const buf = await this.cargar('sfx/motor_loop_01');
    if (!buf) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buf; src.loop = true;
    const g = this.ctx.createGain(); g.gain.value = 0;
    src.connect(g).connect(this.buses!.sfx);
    src.start();
    this.motor = { source: src, gain: g };
  }
  motorActualizar(relVel: number, boost: boolean) {
    if (!this.motor || !this.ctx) return;
    const t = this.ctx.currentTime;
    const vol = 0.12 + Math.min(1, relVel) * 0.3 + (boost ? 0.18 : 0);
    this.motor.gain.gain.setTargetAtTime(vol, t, 0.1);
    this.motor.source.playbackRate.setTargetAtTime(0.85 + relVel * 0.4 + (boost ? 0.25 : 0), t, 0.15);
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
    const g = this.ctx.createGain(); g.gain.value = 0.35;
    src.connect(g).connect(this.buses!.sfx);
    src.start();
    this.tractor = { source: src, gain: g };
  }
  tractorOff() {
    if (this.tractor) { try { this.tractor.source.stop(); } catch {} this.tractor = null; }
  }

  // ---------- MÚSICA ----------
  /** Cambia la pista de música con fundido. nombres: menu | peligroso | combate | seguro | negro */
  async musica(nombre: string) {
    this.musDeseada = nombre;
    if (nombre === this.musNombre) return;
    if (!this.ctx) return;
    const rutas: Record<string, string[]> = {
      menu: ['music/musica_menu_principal'],
      peligroso: ['music/musica_sector_peligroso'],
      combate: ['music/musica_combate_01', 'music/musica_combate_02'],
      seguro: [],   // pendiente en el catálogo → colchón procedural
      negro: [],    // pendiente → colchón procedural oscuro
      silencio: [],
    };
    const opciones = rutas[nombre] ?? [];
    const ruta = opciones.length ? opciones[Math.floor(Math.random() * opciones.length)] : '';
    let buf: AudioBuffer | null = null;
    if (ruta) buf = await this.cargar(ruta);
    if (!buf) {
      // Hueco sin archivo: colchón procedural sutil o silencio
      this.pararMusica(1.2);
      if (nombre === 'seguro' || nombre === 'negro') this.iniciarColchon(nombre === 'negro');
      this.musNombre = nombre;
      return;
    }
    this.pararMusica(1.5);
    this.detenerColchon();
    const src = this.ctx.createBufferSource();
    src.buffer = buf; src.loop = true;
    const g = this.ctx.createGain();
    g.gain.value = 0;
    src.connect(g).connect(this.buses!.music);
    src.start();
    g.gain.setTargetAtTime(1, this.ctx.currentTime, 0.8);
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

  /** Colchón generativo sutil para huecos de música sin archivo. */
  private iniciarColchon(oscuro: boolean) {
    if (!this.ctx || this.colchon) return;
    const g = this.ctx.createGain();
    g.gain.value = 0;
    const filtro = this.ctx.createBiquadFilter();
    filtro.type = 'lowpass'; filtro.frequency.value = oscuro ? 300 : 600;
    g.connect(filtro).connect(this.buses!.music);
    const freqs = oscuro ? [55, 55.6, 110.3] : [82.4, 82.9, 164.8, 246.9];
    const oscs: OscillatorNode[] = [];
    for (const f of freqs) {
      const o = this.ctx.createOscillator();
      o.type = 'sine'; o.frequency.value = f;
      const og = this.ctx.createGain(); og.gain.value = 0.5 / freqs.length;
      o.connect(og).connect(g);
      o.start();
      oscs.push(o);
    }
    // LFO de movimiento
    const lfo = this.ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoG = this.ctx.createGain(); lfoG.gain.value = 120;
    lfo.connect(lfoG).connect(filtro.frequency);
    lfo.start();
    oscs.push(lfo);
    g.gain.setTargetAtTime(oscuro ? 0.35 : 0.3, this.ctx.currentTime, 2);
    this.colchon = { osc: oscs, gain: g };
  }
  private detenerColchon() {
    if (!this.colchon) return;
    const { osc, gain } = this.colchon;
    gain.gain.setTargetAtTime(0, this.ctx!.currentTime, 0.6);
    setTimeout(() => { osc.forEach(o => { try { o.stop(); } catch {} }); }, 1800);
    this.colchon = null;
  }
}

export const audio = new AudioManager();
