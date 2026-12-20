/* ============================================================
   StarSmuggler Web — Orquestador del juego
   Bucles: comerciante · pirata · cazarrecompensas.
   Reputación, calor, strikes, inspecciones, contratos,
   patrullas de respuesta, tractor, escáner, contramedidas.
   ============================================================ */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import {
  Estado, crearEstado, guardar, cargarSlot, hayAlgunSlot, infoSlot, borrarSlot, exportarSlot, importarSlot,
  comprobarLocalStorage,
  defNaveActiva, bodegaMax, cargaTotal, naveActiva, suspendido, recompensaJugador, refrescarContratos,
} from './state';
import {
  BALANCE, sectorDef, mercancia, formatear, COLORES_FACCION, LOGROS,
} from './data';
import { audio } from './audio';
import { SistemaVFX, PolvoEspacial, LineasVelocidad } from './vfx';
import { crearNave } from './ships';
import { SistemaProyectiles, Impactable } from './combat';
import { Npc, GestorNpcs, BotinContenedor } from './npc';
import { Player } from './player';
import { construirSector, cargarCielo, Sector3D, Puerta } from './world';
import { Hud, Radar, Marcadores, mostrarHud, formatearDist, ContratoHud } from './hud';
import { Menus, AccionesEstacion } from './menus';
import { Tutorial } from './tutorial';
import { rand, elegir, clamp } from './util';
import { ARMAS, NOTICIA_EVENTO } from './data';
import { NivelCalidad, PARAMS_CALIDAD, cargarCalidad, guardarCalidad, pixelRatioEfectivo, fijarSombrasActivas } from './calidad';

export class Game {
  private renderer!: THREE.WebGLRenderer;
  private composer!: EffectComposer;
  private bloomPass!: UnrealBloomPass;
  private usarComposer = false;
  calidad: NivelCalidad = 'alto';
  private scene = new THREE.Scene();
  private cam!: THREE.PerspectiveCamera;
  private canvas!: HTMLCanvasElement;

  estado: Estado | null = null;
  /** hueco de guardado activo (0–3) */
  slotActivo = 0;
  /** arranque elegido a la espera de hueco (flujo nueva partida) */
  private arranquePendiente: 'carguero' | 'armada' | 'cazador' = 'carguero';
  private player: Player | null = null;
  private sector: Sector3D | null = null;
  private proyectiles!: SistemaProyectiles;
  private vfx!: SistemaVFX;
  private polvo!: PolvoEspacial;
  private lineasVel!: LineasVelocidad;
  private gestor!: GestorNpcs;
  private hud = new Hud();
  private radar!: Radar;
  private marcadores = new Marcadores();
  private menus = new Menus();

  private reloj = new THREE.Clock();
  private tGlobal = 0;
  private corriendo = false;
  private volando = false;       // control activo
  private enEstacion = false;
  private pausado = false;
  private cineSalto = false;     // FOV cinematográfico durante el salto

  // timers de mundo
  private acumMin = 0;           // acumulador de minutos de juego
  private timerPatrulla = -1;    // respuesta de patrulla
  private scanCd = 0;
  private torretaCd = 0;
  private objetivoIdx = -1;
  private objetivosVisibles: Npc[] = [];
  private texGlow!: THREE.Texture;
  private texturasVfx!: Record<string, THREE.Texture>;
  private resumenRuta = { ganado: 0, rep: 0, calor: 0 };
  /** instantánea al despegar para calcular el resumen de ruta al atracar */
  private rutaBase = { rep: 50, calor: 0 };
  private hintsPaso = 0;
  private limiteAviso = 0;
  private cazadoresActivos = false;
  private vendidoContrabando = 0;
  // panel F1
  private debugOn = false;
  private fpsFrames = 0;
  private fpsTiempo = 0;
  private fps = 0;
  private debugTick = 0;
  // temporales reutilizados (sin asignaciones por fotograma)
  private _dirVel = new THREE.Vector3();
  private _impactables: Impactable[] = [];
  // tutorial + eventos de sector
  private tutorial = new Tutorial();
  private disparosTutorial = 0;
  private comercioHecho = false;
  private despegoUnaVez = false;
  private saltoHecho = false;
  private timerMeteorito = 0;
  private _tutHtml: string | null = null;

  private esSectorNegro(): boolean {
    return ESTACIONES_DEF.find(x => x.sector === this.estado?.sector)?.tipo === 'mercado_negro';
  }

  private esSectorNegroActual(): boolean {
    return this.esSectorNegro();
  }

  private configurarCaza(n2: Npc, base: THREE.Vector3) {
    n2.estado = 'atacar';
    n2.objetivoJugador = true;
    n2.pos.copy(base).add(new THREE.Vector3(rand(-400, 400), rand(-100, 100), rand(-400, 400)));
  }

  /* ================== INIT ================== */
  async init() {
    this.canvas = document.getElementById('game-canvas') as HTMLCanvasElement;
    this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.info.autoReset = false;

    this.cam = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.5, 60000);
    // post-proceso: EffectComposer + bloom suave (se activa según calidad)
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.cam));
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(window.innerWidth, window.innerHeight),
      0.55,  // fuerza: suave, nada de quemar a blanco
      0.55,  // radio
      0.82,  // umbral: solo lo más brillante
    );
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(new OutputPass());
    window.addEventListener('resize', () => {
      this.cam.aspect = window.innerWidth / window.innerHeight;
      this.cam.updateProjectionMatrix();
      this.renderer.setSize(window.innerWidth, window.innerHeight);
      this.composer.setSize(window.innerWidth, window.innerHeight);
      this.marcadores.medirZonas();
    });
    this.marcadores.medirZonas();

    // texturas VFX
    const cargaTex = (n: string) => new THREE.TextureLoader().load(`/assets/vfx/${n}`);
    this.texturasVfx = {
      glow: cargaTex('particula_glow_01.png'),
      humo: cargaTex('particula_humo_02.png'),
      destello: cargaTex('particula_destello_01.png'),
      chispa: cargaTex('particula_chispa_01.png'),
      fuego: cargaTex('particula_fuego_01.png'),
      anillo: cargaTex('particula_anillo_onda_01.png'),
    };
    for (const k in this.texturasVfx) this.texturasVfx[k].colorSpace = THREE.SRGBColorSpace;
    this.texGlow = this.texturasVfx['glow'];

    this.vfx = new SistemaVFX(this.scene, this.texturasVfx);
    this.proyectiles = new SistemaProyectiles(this.scene, this.vfx);
    this.gestor = new GestorNpcs(this.scene, this.vfx, this.proyectiles, this.texGlow);
    this.polvo = new PolvoEspacial(this.scene, this.texturasVfx['chispa']);
    this.lineasVel = new LineasVelocidad(this.scene);
    this.radar = new Radar(document.getElementById('radar') as HTMLCanvasElement);

    this.configurarEntradaGlobal();
    // calidad inicial (guardada en localStorage) — tras crear vfx y gestor
    this.aplicarCalidad(cargarCalidad());
    // comprobar localStorage una vez (aviso si el navegador lo bloquea)
    if (!comprobarLocalStorage()) {
      console.warn('[guardado] localStorage no disponible: no se podrá guardar');
    }
    this.bucle();
  }

  /* ================== CALIDAD ================== */
  /** Aplica un nivel de calidad (bajo/medio/alto): resolución, bloom,
   *  partículas, luces y sombras. Persistido en localStorage. */
  aplicarCalidad(q: NivelCalidad) {
    this.calidad = q;
    guardarCalidad(q);
    const p = PARAMS_CALIDAD[q];
    fijarSombrasActivas(p.sombras);
    const pr = pixelRatioEfectivo(q);
    this.renderer.setPixelRatio(pr);
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.composer.setPixelRatio(pr);
    this.composer.setSize(window.innerWidth, window.innerHeight);
    const cambioSombras = this.renderer.shadowMap.enabled !== p.sombras;
    this.usarComposer = p.bloom;
    this.bloomPass.enabled = p.bloom;
    this.renderer.shadowMap.enabled = p.sombras;
    this.vfx.escalaParticulas = p.escalaParticulas;
    this.vfx.setLimiteLuces(p.lucesVfx);
    // al alternar sombras, los materiales deben recompilarse
    if (cambioSombras) {
      this.scene.traverse((o) => {
        const m = o as THREE.Mesh;
        if (!m.material) return;
        const mats = Array.isArray(m.material) ? m.material : [m.material];
        for (const mm of mats) (mm as THREE.Material).needsUpdate = true;
      });
    }
  }

  /* ================== FLUJO DE PARTIDA ================== */
  menuPrincipal() {
    this.corriendo = false;
    this.volando = false;
    mostrarHud(false);
    this.menus.mostrar();
    this.menus.menuPrincipal(
      () => this.menus.seleccionArranque(
        (a) => {
          // elegir hueco donde guardar la nueva partida
          this.arranquePendiente = a;
          this.menuSlots('nuevo');
        },
        () => this.menuPrincipal(),
      ),
      () => this.menuSlots('cargar'),
      hayAlgunSlot(),
      () => this.menuOpciones(() => this.menuPrincipal()),
      () => this.menuControles(() => this.menuPrincipal()),
    );
    audio.musica('menu');
  }

  /** Pantalla de huecos de guardado (cargar una partida o elegir dónde empezar). */
  private menuSlots(modo: 'cargar' | 'nuevo') {
    this.menus.mostrar();
    this.menus.seleccionSlot({
      modo,
      info: (i) => infoSlot(i),
      onElegir: (slot) => {
        if (modo === 'cargar') {
          const e = cargarSlot(slot);
          if (!e) { this.hud.toast('Ese hueco está vacío o ilegible.', 'error'); return; }
          this.slotActivo = slot;
          this.estado = e;
          void this.prepararVuelo(false);
        } else {
          this.iniciarPartida(this.arranquePendiente, slot);
        }
      },
      onVolver: () => this.menuPrincipal(),
      onBorrar: (slot) => { borrarSlot(slot); this.hud.toast(`Hueco ${slot + 1} borrado.`); },
      onExportar: (slot) => {
        const json = exportarSlot(slot);
        if (!json) { this.hud.toast('Nada que exportar en ese hueco.', 'error'); return; }
        const blob = new Blob([json], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `starsmuggler_hueco${slot + 1}.json`;
        a.click();
        URL.revokeObjectURL(url);
        this.hud.toast('Partida exportada como archivo JSON.');
      },
      onImportar: (slot, texto) => {
        const e = importarSlot(slot, texto);
        if (e) { this.hud.toast(`Partida importada al hueco ${slot + 1}.`); return true; }
        return false;
      },
    });
  }

  iniciarPartida(arranque: 'carguero' | 'armada' | 'cazador', slot = this.slotActivo) {
    this.slotActivo = slot;
    this.estado = crearEstado(arranque);
    // tutorial solo en partidas nuevas
    this.disparosTutorial = 0;
    this.comercioHecho = false;
    this.despegoUnaVez = false;
    this.saltoHecho = false;
    this._tutHtml = null;
    this.tutorial.empezar();
    this.tutorial.onPasoCompletado = () => { audio.confirmar(); };
    this.tutorial.onTerminado = () => {
      const e = this.estado!;
      e.creditos += 300;
      this.hud.toast('TUTORIAL COMPLETADO — beca de vuelo: +300 cr', 'dinero');
      audio.notificacion();
      this.guardarJuego();
    };
    void this.prepararVuelo(true);
  }

  /** Guarda la partida en el hueco activo sincronizando antes el casco
   *  persistido (NaveEstado.casco = daño acumulado). */
  private guardarJuego() {
    const e = this.estado;
    if (!e) return;
    if (this.player && !this.player.muerto) {
      const def = defNaveActiva(e);
      naveActiva(e).casco = Math.max(0, Math.round(def.casco - this.player.casco));
    }
    guardar(e, this.slotActivo);
  }

  private async prepararVuelo(nuevo: boolean) {
    this.menus.ocultar();
    mostrarHud(true);
    const e = this.estado!;
    // cielo del sector
    const cielo = await cargarCielo(sectorDef(e.sector).cielo);
    this.scene.background = cielo;
    this.scene.environment = cielo;
    // construir sector
    await this.cargarSector(e.sector, null);
    // crear jugador
    await this.crearJugador();
    // arranque: posicionado cerca de la estación
    this.corriendo = true;
    this.volando = true;
    this.enEstacion = false;
    this.resumenRuta = { ganado: 0, rep: 0, calor: 0 };
    this.rutaBase = { rep: e.reputacion, calor: e.calor };
    this.marcadores.medirZonas();
    audio.reanudar();
    audio.musica(sectorDef(e.sector).sin_ley ? 'peligroso' : 'seguro');
    this.hintsPaso = nuevo ? 1 : 0;
    this.hud.prompt(false);
    if (nuevo) {
      this.hud.toast('Bienvenido al cinturón. Vuela hasta la puerta marcada o atraca en la estación con F.');
    }
  }

  private async crearJugador() {
    const e = this.estado!;
    const def = defNaveActiva(e);
    const nave = naveActiva(e);
    const modelo = await crearNave(def.modelo, 'jugador', this.texGlow);
    if (this.player) this.scene.remove(this.player.grupo);
    const sens = this.player?.sensibilidad ?? 1;
    this.player = new Player(def, modelo, nave.mejoras);
    this.player.sensibilidad = sens;
    this.scene.add(this.player.grupo);
    // posición: cerca de la estación
    if (this.sector) {
      const angSalida = rand(0, Math.PI * 2);
      this.player.pos.copy(this.sector.estacion.pos).add(new THREE.Vector3(Math.cos(angSalida) * 110, rand(-15, 25), Math.sin(angSalida) * 110));
      this.player.grupo.lookAt(this.player.pos.clone().multiplyScalar(2).sub(this.sector.estacion.pos));
      this.player.camObjetivo.copy(this.player.pos);
    }
    this.player.onDisparo = () => { this.disparosTutorial++; };
    this.player.onMuerte = () => this.manejarMuerte();
    this.player.obstaculosCamara = this.sector
      ? [...this.sector.asteroides, { pos: this.sector.estacion.pos, radio: 85 }]
      : null;
    // casco persistido: NaveEstado.casco = DAÑO acumulado (0 = intacto)
    {
      const dano = Math.max(0, Math.min(def.casco - 1, nave.casco));
      this.player.casco = def.casco - dano;
      this.player.escudo = this.player.escudoMaxEfectivo;
    }
    this.player.dispararCallback = (origen, dir, vel, alcance, dano, esIon) => {
      this.proyectiles.disparar(origen, dir, 'jugador', dano, vel, alcance, 'jugador', esIon);
    };
    this.player.instalarEntrada(this.canvas);
    this.player.camParaApuntar = this.cam;
    audio.motorOn();
  }

  /* ================== SECTORES ================== */
  private async cargarSector(id: string, posPuertaDestino: string | null) {
    // limpiar
    this.gestor.limpiar();
    this.proyectiles.limpiar();
    this.marcadores.limpiar();
    if (this.sector) {
      this.scene.remove(this.sector.grupo);
      this.sector.grupo.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.isMesh) {
          m.geometry?.dispose();
          const mats = Array.isArray(m.material) ? m.material : [m.material];
          mats.forEach(mm => mm.dispose());
        }
      });
    }
    const cielo = await cargarCielo(sectorDef(id).cielo);
    this.scene.background = cielo;
    this.scene.environment = cielo;
    this.sector = await construirSector(id);
    this.scene.add(this.sector.grupo);
    // obstáculos de proyectiles (asteroides + núcleo de estación) — UNA vez por sector
    this.proyectiles.obstaculos = [...this.sector.asteroides, { pos: this.sector.estacion.pos, radio: 85 }];

    const e = this.estado!;
    // logro explorador: registrar sectores visitados
    if (!e.visitados) e.visitados = [];
    if (!e.visitados.includes(id)) {
      e.visitados.push(id);
      if (e.visitados.length >= 5) this.revisarLogro('explorador');
    }
    const piratasExtra = e.eventos.filter(ev => ev.tipo === 'redada' && ev.sector === id && e.tiempoJuegoMin < ev.hastaMin).length;
    await this.gestor.spawnInicial(id, this.sector.estacion, this.sector.puertas, piratasExtra * 2);

    // objetivos de contrato en este sector
    for (const c of e.contratos) {
      if (c.estado === 'activo' && c.sectorVisto === id) {
        await this.gestor.spawnObjetivoContrato(id, c.nivel, c.nombre, c.id, this.sector.estacion, this.sector.puertas);
      }
    }

    // cazadores si calor ≥ 70
    if (e.calor >= BALANCE.calor.umbrales.veto_y_cazadores) {
      for (let i = 0; i < 2; i++) {
        const p = this.player ? this.player.pos.clone() : this.sector.estacion.pos.clone();
        await this.gestor.spawnCazador(p.add(new THREE.Vector3(rand(-500, 500), rand(-200, 200), rand(-500, 500))));
      }
    }

    // reposicionar jugador
    if (this.player) {
      // obstáculos para la cámara (estáticos por sector)
      this.player.obstaculosCamara = [...this.sector.asteroides, { pos: this.sector.estacion.pos, radio: 85 }];
      if (posPuertaDestino) {
        const puerta = this.sector.puertas.find(p => p.destino === posPuertaDestino);
        if (puerta) {
          this.player.pos.copy(puerta.pos).add(new THREE.Vector3(rand(60, 100), rand(-20, 20), rand(60, 100)));
          this.player.grupo.lookAt(this.player.pos.clone().multiplyScalar(2).sub(this.sector.estacion.pos));
        }
      }
      this.player.camObjetivo.copy(this.player.pos);
    }

    // marcadores del sector
    this.marcadores.agregar('estacion', sectorEstacion(id), () => this.sector!.estacion.pos);
    for (const p of this.sector.puertas) {
      this.marcadores.agregar('puerta', `→ ${nombreSector(p.destino)}`, () => puertaViva(p));
    }
    this.timerPatrulla = -1;
    this.hud.patrullaTimer(false);
    this.refrescarTickerVuelo();

    // inspección de contrabando al entrar
    this.programarInspeccion(id);
  }

  private programarInspeccion(sectorId: string) {
    const e = this.estado!;
    const def = sectorDef(sectorId);
    if (def.patrullas === 0) return;
    const llevaIlegal = Object.keys(e.carga).some(k => (e.carga[k] ?? 0) > 0 && mercancia(k).contrabando);
    if (!llevaIlegal) return;
    let prob = def.prob_inspeccion;
    if (naveActiva(e).mejoras.includes('compartimento_oculto')) prob *= 0.4;
    if (Math.random() < prob) {
      setTimeout(() => this.iniciarInspeccion(), rand(6000, 16000));
    }
  }

  private iniciarInspeccion() {
    if (!this.volando || !this.sector || this.enEstacion) return;
    const patrulla = this.gestor.npcs.find(n => !n.muerto && n.faccion === 'policia' && n.estado !== 'atacar');
    if (!patrulla) return;
    patrulla.estado = 'interceptar';
    patrulla.escaneoProgreso = 0;
    this.hud.alerta('PATRULLA SOLICITA INSPECCIÓN', 'cian', 3);
    this.hud.escaneo(true, 0);
    audio.alarma();
  }

  private resolverInspeccion() {
    const e = this.estado!;
    this.hud.escaneo(false);
    const ilegal = Object.keys(e.carga).filter(k => (e.carga[k] ?? 0) > 0 && mercancia(k).contrabando);
    if (ilegal.length > 0) {
      // confiscación
      let valor = 0, unidades = 0;
      for (const k of ilegal) {
        valor += mercancia(k).base * e.carga[k];
        unidades += e.carga[k];
        delete e.carga[k];
      }
      const multa = Math.max(50, Math.round(valor * 0.25));
      e.creditos = Math.max(0, e.creditos - multa);
      this.resumenRuta.ganado -= multa;
      e.calor = Math.min(100, e.calor + BALANCE.calor.contrabando_escaneado);
      e.reputacion = Math.max(0, e.reputacion + BALANCE.reputacion.contrabando_confiscado);
      this.aplicarStrike();
      this.hud.alerta('¡CONTRABANDO CONFISCADO!', 'rojo', 4);
      this.hud.toast(`Confiscadas ${unidades} u ilegales. Multa −${formatear(multa)} cr · Calor +20 · Strike`, 'error');
      audio.error();
    } else {
      this.hud.toast('Inspección superada. Papeles en regla.');
      audio.confirmar();
    }
    this.guardarJuego();
  }

  /* ================== SALTO ================== */
  private async saltar(puerta: Puerta) {
    if (!this.estado || !this.volando) return;
    const e = this.estado;
    const destino = puerta.destino;
    const origen = e.sector;
    this.volando = false;
    this.cineSalto = true;
    this.menus.salto(nombreSector(destino));
    audio.salto();
    e.sector = destino;
    await new Promise(r => setTimeout(r, 2400));
    await this.cargarSector(destino, origen);
    await new Promise(r => setTimeout(r, 2600));
    this.cineSalto = false;
    this.volando = true;
    this.saltoHecho = true;
    this.refrescarTickerVuelo();
    audio.musica(sectorDef(destino).sin_ley ? 'peligroso' : 'seguro');
    this.hud.toast(`Bienvenido a ${nombreSector(destino)}.`);
  }

  /* ================== EVENTOS DE SECTOR ==================
     Cada minuto de juego hay una probabilidad de evento en el sector actual
     (si no hay ninguno activo): convoy de lujo, redada policial o tormenta
     de asteroides. Se anuncian con alerta + ticker y salen en el tablón de
     noticias de las estaciones. */
  private quizasEventoSector(e: Estado) {
    // limpiar caducados
    e.eventos = e.eventos.filter(ev => e.tiempoJuegoMin < ev.hastaMin);
    if (e.eventos.some(ev => ev.sector === e.sector)) return;
    if (Math.random() > 0.10) return;
    const tipo = elegir(['flota_lujo', 'redada', 'tormenta_asteroides']);
    const duracion = 4 + Math.floor(Math.random() * 5); // 4–8 min
    e.eventos.push({ tipo, sector: e.sector, hastaMin: e.tiempoJuegoMin + duracion });
    switch (tipo) {
      case 'flota_lujo': void this.eventoFlotaLujo(); break;
      case 'redada': void this.eventoRedada(); break;
      case 'tormenta_asteroides': this.eventoTormenta(); break;
    }
    this.hud.toast('NOTICIA · ' + NOTICIA_EVENTO[tipo]);
    audio.notificacion();
    this.guardarJuego();
  }

  /** Convoy de lujo: 3 cargueros pesados repletos de electrónica cruzando el sector. */
  private async eventoFlotaLujo() {
    this.hud.alerta('CONVOY DE LUJO DETECTADO', 'cian', 4);
    if (!this.sector) return;
    for (let i = 0; i < 3; i++) {
      await this.gestor.spawnCarguero(this.sector.estacion, this.sector.puertas);
    }
    const recientes = this.gestor.npcs.slice(-3);
    for (const n of recientes) {
      if (n.faccion === 'comerciantes') {
        n.carga = [{ mercanciaId: 'electronica', cantidad: 12 + Math.floor(Math.random() * 7) }];
      }
    }
  }

  /** Redada policial: patrullas extra que ESCANEAN al jugador a la fuerza. */
  private async eventoRedada() {
    this.hud.alerta('REDADA POLICIAL EN EL SECTOR', 'cian', 4);
    audio.alarma();
    if (!this.sector) return;
    for (let i = 0; i < 2; i++) {
      const npc = await this.gestor.spawnPatrulla(this.sector.estacion, false);
      npc.estado = 'interceptar';
      npc.escaneoProgreso = 0;
    }
  }

  /** Tormenta de asteroides: meteoritos ocasionales (efecto por fotograma en actualizarVuelo). */
  private eventoTormenta() {
    this.hud.alerta('TORMENTA DE ASTEROIDES', 'rojo', 4);
    audio.alarma();
    this.timerMeteorito = rand(2, 4);
  }

  /** Ticker de noticias de vuelo (barra superior mientras hay evento activo). */
  private refrescarTickerVuelo() {
    const e = this.estado;
    const el = document.getElementById('hud-ticker');
    if (!el) return;
    const activo = e && this.sector
      ? e.eventos.find(ev => ev.sector === this.sector!.id && e.tiempoJuegoMin < ev.hastaMin)
      : undefined;
    if (!activo) { el.classList.add('hidden'); return; }
    el.classList.remove('hidden');
    el.textContent = '► ' + NOTICIA_EVENTO[activo.tipo];
  }

  /* ================== ATRAQUE ================== */
  private async atracar() {
    if (!this.sector || !this.estado) return;
    const e = this.estado;
    this.volando = false;
    this.enEstacion = true;
    mostrarHud(false);
    document.exitPointerLock?.();
    audio.atraque();
    audio.motorOff();
    audio.musica(this.esSectorNegro() ? 'negro' : 'seguro');
    const sectorId = this.sector.id;
    // estación según sector
    const estId = ESTACIONES_POR_SECTOR[sectorId];
    e.ultimaEstacion = estId;
    e.contramedidas = 2;
    // resumen de ruta: rep y calor desde la última salida de estación
    this.resumenRuta.rep = e.reputacion - this.rutaBase.rep;
    this.resumenRuta.calor = e.calor - this.rutaBase.calor;
    this.guardarJuego();
    this.mostrarMenuEstacion(estId);
  }

  private mostrarMenuEstacion(estId: string) {
    this.menus.mostrar();
    const e = this.estado!;
    const acc: AccionesEstacion = {
      comprar: (estId, mercId, cant) => this.accionComprar(estId, mercId, cant),
      vender: (estId, mercId, cant, robado) => this.accionVender(estId, mercId, cant, robado),
      comprarNave: (naveId) => this.accionComprarNave(naveId),
      cambiarNave: (i) => this.accionCambiarNave(i),
      comprarMejora: (m) => this.accionComprarMejora(m),
      reparar: () => this.accionReparar(),
      aceptarContrato: (id) => this.accionCobrarContrato(id),
      abandonarContrato: (id) => { e.contratos = e.contratos.filter(c => c.id !== id); this.guardarJuego(); this.mostrarMenuEstacion(estId); },
      sobornar: () => this.accionSobornar(estId),
      comprarLicencia: () => {
        if (e.creditos >= BALANCE.licencia_caza_precio) {
          e.creditos -= BALANCE.licencia_caza_precio;
          e.licenciaCaza = true;
          this.hud.toast('Licencia de caza tramitada.');
          audio.confirmar();
          this.guardarJuego();
          this.mostrarMenuEstacion(estId);
        }
      },
      despegar: () => this.despegar(),
    };
    this.menus.estacion(estId, e, acc, this.resumenRuta);
  }

  private async despegar() {
    const e = this.estado!;
    this.menus.ocultar();
    mostrarHud(true);
    this.enEstacion = false;
    this.volando = true;
    this.despegoUnaVez = true;
    audio.despegue();
    audio.motorOn();
    audio.musica(sectorDef(e.sector).sin_ley ? 'peligroso' : 'seguro');
    // nueva instantánea para el resumen de la próxima ruta
    this.resumenRuta = { ganado: 0, rep: 0, calor: 0 };
    this.rutaBase = { rep: e.reputacion, calor: e.calor };
    // reposicionar cerca de la estación mirando afuera
    if (this.player && this.sector) {
      const angSalida = rand(0, Math.PI * 2);
      this.player.pos.copy(this.sector.estacion.pos).add(new THREE.Vector3(Math.cos(angSalida) * 120, rand(-10, 30), Math.sin(angSalida) * 120));
      this.player.vel.set(0, 0, 0);
      this.player.grupo.lookAt(this.sector.estacion.pos.clone().add(new THREE.Vector3(600, 0, 600)));
      this.player.camObjetivo.copy(this.player.pos);
    }
    this.resumenRuta = { ganado: 0, rep: 0, calor: 0 };
  }

  /* ================== ACCIONES DE ESTACIÓN ================== */
  private accionComprar(estId: string, mercId: string, cant: number) {
    const e = this.estado!;
    const est = ESTACIONES_DEF.find(x => x.id === estId)!;
    const m = mercancia(mercId);
    const mercado = e.mercados[estId];
    const precio = est.tipo === 'mercado_negro'
      ? precioContrabandoFn(m, est, mercado, 'sigma').compra
      : precioLegalFn(m, est, mercado).compra;
    const maxEspacio = bodegaMax(e) - cargaTotal(e);
    const maxContras = m.contrabando
      ? Math.max(0, Math.round(bodegaMax(e) * MUNDO_CONTRABANDO_FRACCION) - totalContrabando(e))
      : cant;
    if (m.contrabando && !naveActiva(e).mejoras.includes('compartimento_oculto')) {
      this.hud.toast('Necesitas un COMPARTIMENTO OCULTO para llevar contrabando.', 'error');
      audio.error();
      return;
    }
    const comprar = Math.min(cant, maxEspacio, Math.floor(e.creditos / precio), m.contrabando ? maxContras : cant);
    if (comprar <= 0) {
      audio.error();
      this.hud.toast(maxEspacio <= 0 ? 'Bodega llena.' : e.creditos < precio ? 'Créditos insuficientes.' : 'Límite de contrabando (50 % de bodega).', 'error');
      return;
    }
    e.creditos -= comprar * precio;
    this.resumenRuta.ganado -= comprar * precio;
    this.comercioHecho = true;
    e.carga[mercId] = (e.carga[mercId] ?? 0) + comprar;
    mercado.stocks[mercId] = Math.max(1, mercado.stocks[mercId] - comprar * (m.contrabando ? 0.5 : 1));
    audio.comercio();
    this.guardarJuego();
    this.mostrarMenuEstacion(estId);
  }

  private accionVender(estId: string, mercId: string, cant: number, robado: boolean) {
    const e = this.estado!;
    const est = ESTACIONES_DEF.find(x => x.id === estId)!;
    const m = mercancia(mercId);
    const mercado = e.mercados[estId];
    if (robado) {
      const tengo = e.cargaRobada[mercId] ?? 0;
      const pago = Math.round(m.base * (est.compra_robado_fraccion ?? 0.55) * tengo);
      delete e.cargaRobada[mercId];
      e.creditos += pago;
      e.stats.creditosGanados += pago;
      this.resumenRuta.ganado += pago;
      this.comercioHecho = true;
      this.revisarLogro('millonario', e.creditos);
      audio.comercio();
      this.hud.toast(`Botín vendido: +${formatear(pago)} cr (55 % del valor)`, 'dinero');
      this.guardarJuego();
      this.mostrarMenuEstacion(estId);
      return;
    }
    const precio = est.tipo === 'mercado_negro'
      ? precioContrabandoFn(m, est, mercado, m.contrabando ? (est.tipo === 'mercado_negro' ? 'sigma' : 'gris') : 'sigma').venta
      : precioLegalFn(m, est, mercado).venta;
    const vender = Math.min(cant, e.carga[mercId] ?? 0);
    if (vender <= 0) return;
    const total = vender * precio;
    e.carga[mercId] -= vender;
    if (e.carga[mercId] <= 0) delete e.carga[mercId];
    e.creditos += total;
    e.stats.creditosGanados += total;
    this.resumenRuta.ganado += total;
    this.comercioHecho = true;
    mercado.stocks[mercId] += vender * (m.contrabando ? 0.6 : 1);
    // logro: contrabandista (vender 50 u de contrabando acumuladas)
    if (m.contrabando) {
      this.vendidoContrabando = (this.vendidoContrabando ?? 0) + vender;
      if (this.vendidoContrabando >= 50) this.revisarLogro('contrabandista');
    }
    this.revisarLogro('millonario', e.creditos);
    // venta honrada → +rep con tope
    if (m.legal) {
      const ahora = e.tiempoJuegoMin;
      void ahora;
      e.reputacion = Math.min(100, e.reputacion + BALANCE.reputacion.venta_honrada);
    }
    audio.comercio();
    this.hud.toast(`Vendidas ${vender} u de ${m.nombre}: +${formatear(total)} cr`, 'dinero');
    this.guardarJuego();
    this.mostrarMenuEstacion(estId);
  }

  private accionComprarNave(naveId: string) {
    const e = this.estado!;
    const def = NAVES_DEF.find(n => n.id === naveId)!;
    if (e.creditos < def.precio) return;
    e.creditos -= def.precio;
    e.flota.push({ id: naveId, casco: 0, mejoras: [] });
    if (e.flota.length >= 3) this.revisarLogro('flota');
    audio.confirmar();
    this.hud.toast(`${def.nombre} añadida a tu flota. Cámbiate desde el astillero cuando quieras.`, 'dinero');
    this.guardarJuego();
    this.mostrarMenuEstacion(e.ultimaEstacion);
  }

  private async accionCambiarNave(i: number) {
    const e = this.estado!;
    if (i < 0 || i >= e.flota.length || i === e.naveActiva) return;
    const nuevaDef = NAVES_DEF.find(n => n.id === e.flota[i].id)!;
    const espacio = nuevaDef.bodega * (e.flota[i].mejoras.includes('bodega_extra') ? 1.25 : 1);
    const actual = cargaTotal(e);
    if (actual > espacio) {
      this.hud.toast('Vacía la bodega antes de cambiar de nave (no cabe todo).', 'error');
      audio.error();
      return;
    }
    e.naveActiva = i;
    this.guardarJuego();
    audio.confirmar();
    this.hud.toast(`Ahora pilotas el ${nuevaDef.nombre}.`);
    // regenerar modelo de jugador (atracado: sin riesgo)
    if (this.player) {
      this.scene.remove(this.player.grupo);
      this.player = null;
    }
    await this.crearJugador();
    this.mostrarMenuEstacion(e.ultimaEstacion);
  }

  private accionComprarMejora(mejoraId: string) {
    const e = this.estado!;
    const mj = MEJORAS_DEF.find(m => m.id === mejoraId)!;
    const nave = naveActiva(e);
    if (nave.mejoras.includes(mj.id) || e.creditos < mj.precio) return;
    e.creditos -= mj.precio;
    nave.mejoras.push(mj.id);
    audio.confirmar();
    this.hud.toast(`${mj.nombre} instalado.`, 'dinero');
    this.guardarJuego();
    this.mostrarMenuEstacion(e.ultimaEstacion);
  }

  private accionReparar() {
    const e = this.estado!;
    const nave = naveActiva(e);
    const def = defNaveActiva(e);
    const dano = Math.max(0, nave.casco);
    const coste = Math.ceil(dano * BALANCE.reparacion_cr_por_punto);
    if (dano <= 0 || e.creditos < coste) return;
    e.creditos -= coste;
    nave.casco = 0;
    if (this.player) { this.player.casco = this.player.cascoMax; }
    audio.confirmar();
    this.hud.toast('Casco reparado al 100 %.', 'dinero');
    this.guardarJuego();
    this.mostrarMenuEstacion(e.ultimaEstacion);
  }

  private accionSobornar(estId: string) {
    const e = this.estado!;
    const puntos = Math.ceil(e.calor);
    const coste = puntos * BALANCE.calor.soborno_cr_por_punto;
    if (e.calor <= 0 || e.creditos < coste) return;
    e.creditos -= coste;
    e.calor = 0;
    audio.comercio();
    this.hud.toast('Ficha limpia. Los cargos «se cayeron» del sistema.', 'dinero');
    this.guardarJuego();
    this.mostrarMenuEstacion(estId);
  }

  private accionCobrarContrato(contratoId: number) {
    const e = this.estado!;
    const c = e.contratos.find(x => x.id === contratoId);
    if (!c || c.estado !== 'activo') return;
    const vivo = e.remolcando === c.id;
    const prueba = e.pruebaContrato === c.id;
    if (!vivo && !prueba) return;
    const pago = vivo ? c.recompensaViva : c.recompensaMuerto;
    e.creditos += pago;
    e.stats.creditosGanados += pago;
    this.resumenRuta.ganado += pago;
    e.reputacion = Math.min(100, e.reputacion + BALANCE.reputacion.contrato_cumplido);
    e.contratosCompletados++;
    if (vivo) { e.stats.contratosVivos++; this.revisarLogro('cazador_vivo'); }
    this.revisarLogro('millonario', e.creditos);
    c.estado = 'completado';
    e.remolcando = null;
    e.pruebaContrato = null;
    audio.comercio();
    this.hud.toast(`Contrato cobrado: +${formatear(pago)} cr${vivo ? ' (VIVO ×1,6)' : ''} · Rep +4`, 'dinero');
    this.guardarJuego();
    this.mostrarMenuEstacion(e.ultimaEstacion);
  }

  /* ================== MUERTE ================== */
  private manejarMuerte() {
    const e = this.estado!;
    this.volando = false;
    const carga = cargaTotal(e);
    const valorCarga = Object.keys(e.carga).reduce((s, k) => s + mercancia(k).base * e.carga[k], 0)
      + Object.keys(e.cargaRobada).reduce((s, k) => s + mercancia(k).base * e.cargaRobada[k], 0);
    const multa = Math.max(BALANCE.muerte.multa_min, Math.round(e.creditos * BALANCE.muerte.multa_fraccion));
    const seguro = naveActiva(e).mejoras.includes('seguro_basico');
    const recuperado = seguro ? Math.round(valorCarga * BALANCE.muerte.seguro_recuperacion) : 0;
    e.creditos = Math.max(0, e.creditos - multa + recuperado);
    e.carga = {};
    e.cargaRobada = {};
    e.pruebaContrato = null;
    e.remolcando = null;
    // la nave destruida se sustituye por otra de la flotilla: daño a cero
    naveActiva(e).casco = 0;
    this.guardarJuego();
    audio.motorOff();
    setTimeout(() => {
      this.menus.mostrar();
      this.menus.muerte(
        { multa, cargaPerdida: carga, seguro, recuperado },
        e.stats, e.contratosCompletados, e.logros ?? {},
        () => this.reaparecer(),
      );
    }, 1400);
  }

  private async reaparecer() {
    const e = this.estado!;
    // reparación completa (nueva nave de la flotilla)
    naveActiva(e).casco = 0;
    this.menus.ocultar();
    await this.cargarSector(e.sector, null);
    await this.crearJugador();
    this.player!.pos.copy(this.sector!.estacion.pos).add(new THREE.Vector3(105, 20, 105));
    this.player!.camObjetivo.copy(this.player!.pos);
    this.volando = true;
    this.corriendo = true;
    audio.motorOn();
  }

  /* ================== PAUSA ================== */
  private menuPausa() {
    this.pausado = true;
    this.volando = false;
    document.exitPointerLock?.();
    this.menus.mostrar();
    this.menus.pausa(
      () => { this.menus.ocultar(); this.pausado = false; this.volando = true; },
      () => { this.guardarJuego(); this.hud.toast('Partida guardada.'); },
      () => this.menuOpciones(() => this.menuPausa()),
      () => { this.guardarJuego(); this.menuPrincipal(); },
      () => this.menuControles(() => this.menuPausa()),
    );
  }

  private menuOpciones(volver: () => void) {
    this.menus.mostrar();
    this.menus.opciones(
      audio.vol, this.menus.sensibilidad, this.calidad,
      (bus, v) => { audio.setVol(bus, v); },
      (v) => { this.menus.sensibilidad = v; },
      (q) => { this.aplicarCalidad(q); this.hud.toast(`Calidad: ${q.toUpperCase()}. Las sombras se aplican del todo al cambiar de sector.`); },
      volver,
    );
  }

  private menuControles(volver: () => void) {
    this.menus.mostrar();
    this.menus.controles(volver);
  }

  /* ================== ENTRADA GLOBAL ================== */
  private configurarEntradaGlobal() {
    window.addEventListener('keydown', (ev) => {
      // F1: panel de depuración (siempre disponible, incluso en menús)
      if (ev.code === 'F1') {
        ev.preventDefault();
        this.debugOn = !this.debugOn;
        document.getElementById('debug-panel')!.classList.toggle('hidden', !this.debugOn);
        return;
      }
      if (!this.corriendo || !this.estado) return;
      const e = this.estado;
      if (ev.code === 'Escape') {
        if (this.volando) { this.menuPausa(); }
        return;
      }
      if (ev.code === 'KeyM') {
        if (this.volando) {
          this.volando = false;
          document.exitPointerLock?.();
          this.menus.mostrar();
          this.menus.mapa(e, () => { this.menus.ocultar(); this.volando = true; });
        }
        return;
      }
      if (ev.code === 'KeyN') {
        // N silencia/activa la música (M ya es el mapa)
        audio.muteMusica(!audio.musicaMuteada);
        this.hud.toast(audio.musicaMuteada ? 'Música silenciada (N para activar)' : 'Música activada');
        return;
      }
      if (ev.code === 'KeyH' && this.tutorial.activo) {
        this.tutorial.saltar();
        this.hud.toast('Tutorial saltado. ¡Buena suerte ahí fuera!');
        return;
      }
      if (!this.volando || !this.player) return;
      switch (ev.code) {
        case 'KeyF': this.interactuar(); break;
        case 'KeyC': this.usarContramedidas(); break;
        case 'KeyX': this.soltarCarga(); break;
        case 'KeyV': this.escanear(); break;
        case 'KeyR': this.fijarObjetivo(true); break;
        case 'Tab': ev.preventDefault(); this.fijarObjetivo(false); break;
        case 'KeyT':
          this.player.tractorActivo = true;
          break;
      }
    });
    window.addEventListener('keyup', (ev) => {
      if (ev.code === 'KeyT' && this.player) this.player.tractorActivo = false;
    });
    // click en canvas → pointer lock
    this.canvas.addEventListener('click', () => {
      if (this.volando && !document.pointerLockElement) {
        this.canvas.requestPointerLock();
        audio.reanudar();
      }
    });
    // ESC con puntero bloqueado no llega a la página: salir del bloqueo → pausa
    document.addEventListener('pointerlockchange', () => {
      if (!document.pointerLockElement && this.volando && !this.enEstacion && !this.pausado) {
        this.menuPausa();
      }
    });
    // pausa automática al perder el foco o cambiar de pestaña
    window.addEventListener('blur', () => {
      if (this.volando && !this.pausado && !this.enEstacion) this.menuPausa();
    });
  }

  /* ================== HABILIDADES ================== */
  private usarContramedidas() {
    const e = this.estado!;
    const p = this.player!;
    if (e.contramedidas <= 0 || p.contramedidas > 0) {
      audio.error();
      return;
    }
    e.contramedidas--;
    p.contramedidas = 4;
    this.hud.alerta('CONTRAMEDIDAS DESPLEGADAS', 'cian', 1.6);
    // bengalas visibles: varios destellos calientes que se alejan de la nave
    const dirAtras = new THREE.Vector3(0, 0, 1).applyQuaternion(p.grupo.quaternion);
    for (let i = 0; i < 3; i++) {
      const off = new THREE.Vector3(rand(-9, 9), rand(-6, 6), rand(-4, 8));
      const pos = p.pos.clone().add(dirAtras.clone().multiplyScalar(p.radio + 4)).add(off);
      this.vfx.destello(pos, 5 + i, i === 0 ? 0xfff2c0 : 0xffb060, 0.9 + i * 0.4);
      this.vfx.luz(pos, 0xffc070, 3, 1.2);
      for (let j = 0; j < 6; j++) {
        this.vfx.onda(pos.clone().add(new THREE.Vector3(rand(-2, 2), rand(-2, 2), rand(-2, 2))), 0.6);
      }
    }
    audio.avisoCalor();
  }

  private async soltarCarga() {
    const e = this.estado!;
    const p = this.player!;
    const total = cargaTotal(e);
    if (total <= 0) { audio.error(); return; }
    const aSoltar = Math.max(1, Math.floor(total * 0.2));
    const contenido: { mercanciaId: string; cantidad: number }[] = [];
    let pendiente = aSoltar;
    for (const k of Object.keys(e.carga)) {
      if (pendiente <= 0) break;
      const c = Math.min(pendiente, e.carga[k]);
      contenido.push({ mercanciaId: k, cantidad: c });
      e.carga[k] -= c;
      pendiente -= c;
      if (e.carga[k] <= 0) delete e.carga[k];
    }
    if (!contenido.length) return;
    await this.gestor.soltarCargaJugador(p.pos.clone(), contenido);
    this.hud.alerta('CARGA SOLTADA', '', 1.6);
    // los piratas que te atacan van a por ella
    let desviados = 0;
    for (const n of this.gestor.npcs) {
      if (!n.muerto && n.faccion === 'piratas' && n.estado === 'atacar' && n.pos.distanceTo(p.pos) < 900) {
        n.estado = 'recoger';
        n.objetivoJugador = false;
        n.objetivoNpc = null;
        desviados++;
      }
    }
    if (desviados > 0) this.hud.toast(`${desviados} pirata(s) van a por el cebo (6 s de ventaja).`);
    audio.comercio();
  }

  private escanear() {
    const p = this.player!;
    const e = this.estado!;
    if (this.scanCd > 0) return;
    this.scanCd = 6;
    audio.ping();
    this.vfx.onda(p.pos.clone(), 3);
    const conEscanner = p.tieneEscanner;
    // pistas de contratos
    const objetivoCercano = this.gestor.npcs.find(n => !n.muerto && n.contratoId > 0 && n.pos.distanceTo(p.pos) < 3200);
    if (objetivoCercano && conEscanner) {
      this.hud.alerta('FIRMA DETECTADA: OBJETIVO EN SECTOR', 'cian', 2.5);
      this.marcadorTemporal(objetivoCercano);
    } else if (objetivoCercano) {
      this.hud.alerta('RASTRO TÉRMICO DÉBIL…', 'cian', 2);
    } else if (conEscanner) {
      this.hud.alerta('SIN FIRMAS DE CONTRATO AQUÍ', 'cian', 2);
    } else {
      this.hud.alerta('ESCÁNER BÁSICO: SIN DATOS', '', 1.6);
    }
    // carga de naves cercanas (útil para piratas)
    const cercanas = this.gestor.npcs.filter(n => !n.muerto && n.pos.distanceTo(p.pos) < 1500).slice(0, 3);
    for (const n of cercanas) {
      if (n.carga.length && n.faccion === 'comerciantes') {
        const c = n.carga.map(c2 => `${c2.cantidad}× ${mercancia(c2.mercanciaId).nombre}`).join(', ');
        this.hud.toast(`${n.nombreEmpresa}: carga ${c}`);
      }
    }
    void e;
  }

  private marcadorTemporal(npc: Npc) {
    const ref = this.marcadores.agregar('objetivo', 'OBJETIVO', () => npc.muerto ? null : npc.pos);
    setTimeout(() => ref.remover(), 6000);
  }

  private fijarObjetivo(cercano: boolean) {
    const p = this.player!;
    this.objetivosVisibles = this.gestor.npcs.filter(n => !n.muerto && n.pos.distanceTo(p.pos) < 1800);
    if (!this.objetivosVisibles.length) { this.objetivoIdx = -1; return; }
    if (cercano) {
      // el más cercano
      this.objetivosVisibles.sort((a, b) => a.pos.distanceTo(p.pos) - b.pos.distanceTo(p.pos));
      this.objetivoIdx = 0;
    } else {
      this.objetivoIdx = (this.objetivoIdx + 1) % this.objetivosVisibles.length;
    }
    const obj = this.objetivosVisibles[this.objetivoIdx];
    if (obj) this.hud.toast(`Objetivo fijado: ${obj.contratoId ? obj.nombrePropio : obj.def.nombre}`);
  }

  /* ================== INTERACCIÓN (F) ================== */
  private interactuar() {
    if (!this.sector || !this.player) return;
    const p = this.player;
    const est = this.sector.estacion;
    if (p.pos.distanceTo(est.pos) < est.radio) { this.atracar(); return; }
    for (const puerta of this.sector.puertas) {
      if (p.pos.distanceTo(puerta.pos) < puerta.radio) { this.saltar(puerta); return; }
    }
  }

  /* ================== STRIKES / CALOR ================== */
  private aplicarStrike() {
    const e = this.estado!;
    e.strikes.push({ t: e.tiempoJuegoMin });
    // ventana de 30 min
    e.strikes = e.strikes.filter(s => e.tiempoJuegoMin - s.t < BALANCE.strikes.ventana_min);
    const multa = Math.max(BALANCE.strikes.multa_min, Math.round(e.creditos * BALANCE.strikes.multa_fraccion));
    e.creditos = Math.max(0, e.creditos - multa);
    this.resumenRuta.ganado -= multa;
    this.hud.toast(`Strike ${e.strikes.length}/3. Multa −${formatear(multa)} cr`, 'error');
    if (e.strikes.length >= BALANCE.strikes.max) {
      e.suspensionLicenciaHasta = e.tiempoJuegoMin + BALANCE.strikes.suspension_min;
      e.strikes = [];
      this.hud.alerta('LICENCIA SUSPENDIDA 10 MIN', 'rojo', 4);
    }
  }

  private ataqueDeJugador(npc: Npc) {
    // rep/heat según a quién atacas
    const e = this.estado!;
    if (npc.faccion === 'comerciantes') {
      if (!npc.atacadoUnaVez) {
        npc.atacadoUnaVez = true;
        e.reputacion = Math.max(0, e.reputacion + BALANCE.reputacion.atacar_civil);
        e.calor = Math.min(100, e.calor + BALANCE.calor.atacar_civil);
      }
      // REACCIÓN EN CADENA: los demás cargueros cercanos huyen
      for (const otro of this.gestor.npcs) {
        if (otro !== npc && !otro.muerto && otro.faccion === 'comerciantes' && otro.estado === 'ruta'
          && otro.pos.distanceTo(npc.pos) < 700) {
          otro.estado = 'huir';
        }
      }
    } else if (npc.faccion === 'policia') {
      e.reputacion = Math.max(0, e.reputacion + BALANCE.reputacion.disparar_patrulla);
      e.calor = Math.min(100, e.calor + BALANCE.calor.disparar_patrulla);
    }
    // respuesta de patrulla en sectores patrullados
    // (si atacas a un civil cerca de la estación, la patrulla llega ANTES)
    const def = sectorDef(e.sector);
    if (def.patrullas > 0 && this.timerPatrulla < 0 && npc.faccion !== 'policia') {
      this.timerPatrulla = npc.faccion === 'comerciantes'
        ? Math.max(12, def.tiempo_respuesta_patrulla_s * 0.5)  // civil atacado: la mitad del tiempo
        : def.tiempo_respuesta_patrulla_s;
      this.hud.alerta('PATRULLA ALERTADA', 'rojo', 3);
      audio.alarma();
    }
  }

  private destruirNpc(npc: Npc, porJugador: boolean) {
    const e = this.estado!;
    npc.muerto = true;
    this.vfx.explosión(npc.pos.clone(), npc.def.casco > 150 ? 2.2 : 1.4, 0xffc040);
    audio.explosionGrande(npc.pos);
    // botín
    if (npc.faccion === 'comerciantes') {
      this.gestor.soltarBotin(npc, rand(0.3, 0.6));
    } else if (npc.faccion === 'piratas' && npc.carga.length === 0 && Math.random() < 0.5) {
      // piratas llevan algo de chatarra valiosa
      npc.carga = [{ mercanciaId: elegir(['electronica', 'combustible', 'minerales']), cantidad: 1 + Math.floor(Math.random() * 3) }];
      this.gestor.soltarBotin(npc, 0.5);
    }
    if (!porJugador) return;
    // consecuencias
    if (npc.faccion === 'comerciantes') {
      e.reputacion = Math.max(0, e.reputacion + BALANCE.reputacion.destruir_civil);
      e.calor = Math.min(100, e.calor + BALANCE.calor.destruir_civil);
      this.hud.toast('¡Has destruido un carguero civil! Rep −15 · Calor +25', 'error');
    } else if (npc.faccion === 'piratas') {
      e.stats.piratasCazados++;
      this.revisarLogro('primer_blood');
      if (npc.contratoId > 0) {
        // prueba para cobrar muerto
        const c = e.contratos.find(x => x.id === npc.contratoId);
        if (c && c.estado === 'activo') {
          e.pruebaContrato = c.id;
          this.gestor.soltarPrueba(npc.pos.clone(), c.id);
          this.hud.toast('¡Objetivo de contrato destruido! Recoge la PRUEBA (contenedor marcado) y cobra en una estación legal.', '');
          audio.notificacion();
        }
      }
    } else if (npc.faccion === 'policia') {
      e.reputacion = Math.max(0, e.reputacion + BALANCE.reputacion.disparar_patrulla);
      e.calor = Math.min(100, e.calor + BALANCE.calor.disparar_patrulla);
    }
  }

  /* ================== BUCLE PRINCIPAL ================== */
  private bucle() {
    requestAnimationFrame(() => this.bucle());
    const dt = Math.min(this.reloj.getDelta(), 0.05);
    if (!this.corriendo) return;
    this.tGlobal += dt;
    const e = this.estado;
    if (!e || !this.player || !this.sector) return;

    if (this.volando) {
      this.actualizarVuelo(dt, e);
    }
    // cámara: sigue la nave en vuelo, orbita la estación al atracar y
    // hace zoom FOV en el salto
    if (this.player && !this.pausado) {
      if (this.enEstacion && this.sector) {
        this.camaraEstacion(this.tGlobal, dt);
      } else {
        this.player.actualizarCamara(this.cam, dt);
        if (this.cineSalto) {
          // estiramiento del FOV durante el salto hiperespacial
          this.cam.fov += (this.player.fovBase + 26 - this.cam.fov) * (1 - Math.exp(-6 * dt));
          this.cam.updateProjectionMatrix();
        }
      }
    }

    // aviso «clic para controlar la nave» si el puntero no está bloqueado
    // (y no hay mando conecto, que no necesita ratón)
    {
      const mostrar = this.volando && !this.enEstacion && !this.pausado
        && !document.pointerLockElement && !this.player?.gamepadActivo;
      if (mostrar !== this._lockAviso) {
        this._lockAviso = mostrar;
        document.getElementById('prompt-lock')!.classList.toggle('hidden', !mostrar);
      }
    }

    // tutorial interactivo (visible también mientras se está atracado)
    this.actualizarTutorial();
    this.vfx.actualizar(dt);
    this.polvo.actualizar(this.cam.position);
    // líneas de velocidad (boost / velocidad alta)
    if (this.player) {
      const dirAdelante = this._dirVel.set(0, 0, -1).applyQuaternion(this.player.grupo.quaternion);
      const relVel = this.player.vel.length() / Math.max(1, this.player.velMaxEfectiva);
      const intensidad = this.player.boostSostenido ? 1 : clamp((relVel - 0.85) * 2, 0, 1);
      this.lineasVel.actualizar(this.player.pos, dirAdelante, intensidad, dt, this.cam.position);
    }

    // animaciones del sector
    for (const a of this.sector.animables) a.tick(this.tGlobal, dt);
    for (const p of this.sector.planetas) p.rotation.y += dt * 0.004;

    // FPS (media móvil)
    this.fpsFrames++;
    this.fpsTiempo += dt;
    if (this.fpsTiempo >= 0.5) {
      this.fps = Math.round(this.fpsFrames / this.fpsTiempo);
      this.fpsFrames = 0;
      this.fpsTiempo = 0;
    }
    // panel F1
    if (this.debugOn) {
      this.debugTick -= dt;
      if (this.debugTick <= 0) {
        this.debugTick = 0.25;
        const npcsVivos = this.gestor ? this.gestor.npcs.filter(n => !n.muerto).length : 0;
        const info = this.renderer.info.render;
        const panel = document.getElementById('debug-panel')!;
        panel.textContent = `FPS ${this.fps} · DRAWS ${info.calls} · TRIS ${(info.triangles / 1000).toFixed(0)}k · NPC ${npcsVivos} · PART ${this.vfx ? this.vfx.activas() : 0} · ${this.calidad.toUpperCase()}${this.usarComposer ? ' · BLOOM' : ''}`;
      }
    }

    // render
    this.renderer.info.reset();
    if (this.usarComposer) this.composer.render();
    else this.renderer.render(this.scene, this.cam);
  }

  /** Panel del tutorial: se actualiza solo cuando cambia el HTML. */
  private actualizarTutorial() {
    const p = this.player;
    if (!p) return;
    const tu = this.tutorial.actualizar({
      vel: p.vel.length(), boost: p.boostSostenido, disparos: this.disparosTutorial,
      objetivoFijado: this.objetivoIdx >= 0, enEstacion: this.enEstacion,
      comercio: this.comercioHecho, despego: this.despegoUnaVez, saltoHecho: this.saltoHecho,
    });
    if (tu.html !== this._tutHtml) {
      this._tutHtml = tu.html;
      const panel = document.getElementById('tutorial-panel')!;
      if (tu.html) { panel.innerHTML = tu.html; panel.classList.remove('hidden'); }
      else panel.classList.add('hidden');
    }
    if (tu.pasoSuperado >= 0) this.hud.toast(`Tutorial: paso ${tu.pasoSuperado + 1}/7 superado.`);
  }

  /** Cámara cinematográfica: orbita despacio la estación mientras se está atracado. */
  private _cinePos = new THREE.Vector3();
  private _lockAviso = false;
  private camaraEstacion(t: number, dt: number) {
    const est = this.sector!.estacion;
    const a = t * 0.11;
    this._cinePos.set(est.pos.x + Math.cos(a) * 235, est.pos.y + 70, est.pos.z + Math.sin(a) * 235);
    const k = 1 - Math.exp(-2.2 * dt);
    this.cam.position.lerp(this._cinePos, k);
    this.cam.up.set(0, 1, 0);
    this.cam.lookAt(est.pos);
    this.cam.fov += (60 - this.cam.fov) * (1 - Math.exp(-3 * dt));
    this.cam.updateProjectionMatrix();
  }

  private actualizarVuelo(dt: number, e: Estado) {
    const p = this.player!;
    const sector = this.sector!;

    // reloj de juego (minutos)
    this.acumMin += dt;
    if (this.acumMin >= 60) {
      this.acumMin -= 60;
      e.tiempoJuegoMin += 1;
      e.stats.minutosJugados += 1;
      // decaimiento de calor
      const def = sectorDef(e.sector);
      e.calor = Math.max(0, e.calor - BALANCE.calor.decaimiento_por_min[def.seguridad === 'peligroso' ? 'peligroso' : def.seguridad === 'medio' ? 'medio' : 'seguro']);
      // mercados
      for (const estId in e.mercados) {
        tickMercadoFn(e.mercados[estId]);
      }
      // refresco de contratos
      e.refrescoContratosMin -= 1;
      if (e.refrescoContratosMin <= 0) {
        refrescarContratos(e);
        this.hud.toast('Tablón de contratos actualizado.');
        this.hud.alerta('CONTRATOS ACTUALIZADOS', 'cian', 2);
        audio.notificacion();
      }
      // reponer tráfico
      this.reponerTrafico(e, sector.id);
      // eventos de sector aleatorios + refresco del ticker de vuelo
      this.quizasEventoSector(e);
      this.refrescarTickerVuelo();
      this.guardarJuego();
    }

    // sensibilidad aplicada al vuelo
    p.actualizar(dt, this.vfx, false);

    // escáner cooldown
    if (this.scanCd > 0) this.scanCd -= dt;

    // límite del sector
    const dist = p.pos.length();
    if (dist > 5600) {
      const hacia = p.pos.clone().negate().normalize();
      p.vel.addScaledVector(hacia, dt * 60);
      this.limiteAviso -= dt;
      if (this.limiteAviso <= 0) {
        this.limiteAviso = 4;
        this.hud.alerta('LÍMITE DEL SECTOR — VUELVE', 'rojo', 2.5);
      }
    }

    // colisiones con asteroides
    for (const a of sector.asteroides) {
      const d = p.pos.distanceTo(a.pos);
      if (d < a.radio + p.radio) {
        const normal = p.pos.clone().sub(a.pos).normalize();
        p.pos.copy(a.pos).addScaledVector(normal, a.radio + p.radio + 0.5);
        const vel = p.vel.length();
        if (vel > 18) {
          p.recibirDano(vel * 0.55, false, this.vfx);
          this.vfx.impactoCasco(p.pos.clone(), normal);
          p.shake = 1.2;
          audio.impactoCasco();
        }
        p.vel.reflect(normal).multiplyScalar(0.35);
        break;
      }
    }
    // colisión con estación (núcleo)
    {
      const dEst = p.pos.distanceTo(sector.estacion.pos);
      if (dEst < 85) {
        const normal = p.pos.clone().sub(sector.estacion.pos).normalize();
        p.pos.copy(sector.estacion.pos).addScaledVector(normal, 86);
        p.vel.reflect(normal).multiplyScalar(0.25);
      }
    }

    // torreta automática (Mercante pesado)
    this.actualizarTorreta(dt, p);

    // NPCs
    const infoJugador = {
      pos: p.pos, muerto: p.muerto, hostilALaPolicia: e.calor >= 50, atracado: false,
    };
    for (const n of this.gestor.npcs) {
      if (n.muerto) continue;
      // NPC muerto por daño — comprobar ANTES de actualizar: el casco 0
      // llega desde los proyectiles del frame anterior y destruirNpc es la
      // única vía que marca `muerto` (suelta botín + consecuencias).
      if (n.casco <= 0) {
        this.destruirNpc(n, n.ultimoGolpeador === 'jugador');
        continue;
      }
      n.actualizar(dt, this.tGlobal, infoJugador, p, this.gestor.npcs, this.gestor.botin, sector.puertas, sector.estacion, this.proyectiles, this.vfx, sector.asteroides);
      // NPC recogió carga soltada
      if (n.recogerSoltada) {
        this.gestor.recogerBotin(n.recogerSoltada);
        n.recogerSoltada = null;
        n.timerEstado = 6; // 6 s entretenido
        n.estado = 'acecho';
      }
      // escaneo completado por patrulla
      if (n.escaneoProgreso >= 0) {
        this.hud.escaneo(true, n.escaneoProgreso);
        if (n.escaneoProgreso >= 1) this.resolverInspeccion();
      } else if (!this.gestor.npcs.some(x => x.escaneoProgreso >= 0)) {
        this.hud.escaneo(false);
      }
    }
    // limpiar muertos
    this.gestor.npcs = this.gestor.npcs.filter(n => {
      if (n.muerto) { this.scene.remove(n.grupo); return false; }
      return true;
    });

    // proyectiles
    const impactables = this._impactables;
    impactables.length = 0;
    impactables.push(p);
    for (const n of this.gestor.npcs) if (!n.muerto) impactables.push(n);
    this.proyectiles.actualizar(dt, impactables, (objetivo, proyectil, pos) => {
      if (objetivo.esJugador) {
        const tipo = p.recibirDano(proyectil.dano, proyectil.esIon, this.vfx);
        this.proyectiles.fxImpacto(pos, p.pos, tipo, proyectil.esIon, true);
        p.shake = 0.8;
        this.hudFxImpacto();
        if (tipo === 'escudo') this.escudoT = 1; // destello de la burbuja
      } else {
        const n = objetivo as Npc;
        n.cdRepos = 0;
        let capa: 'escudo' | 'casco' = 'casco';
        if (proyectil.esIon) {
          this.proyectiles.impactoIon(n, ARMAS.canon_iones.dano_escudo!, ARMAS.canon_iones.dano_casco!);
          this.proyectiles.fxImpacto(pos, n.pos, 'casco', true, n.pos.distanceTo(p.pos) < 400);
          if (n.motoresOff > 0) this.hud.toast('¡Motores del objetivo incapacitados!');
        } else {
          capa = this.proyectiles.aplicarDano(n, proyectil.dano, false);
          this.proyectiles.fxImpacto(pos, n.pos, capa, false, n.pos.distanceTo(p.pos) < 400);
        }
        if (proyectil.dueño === 'jugador') {
          // flash de la burbuja de escudo del NPC
          n.flashEscudo = 1;
          // marcador de acierto en la mirilla
          const destruido = n.casco <= 0;
          this.hud.hitmarker(destruido ? 'destrozado' : proyectil.esIon ? 'casco' : capa);
          n.ultimoGolpeador = 'jugador';
          this.ataqueDeJugador(n);
          // aviso de escudo caído del objetivo (una vez)
          if (!proyectil.esIon && capa === 'escudo' && n.escudo <= 0 && !n.escudoBajadoAvisado) {
            n.escudoBajadoAvisado = true;
            this.hud.alerta('ESCUDO OBJETIVO CAÍDO', 'cian', 1.6);
          }
          // pirata que recibe daño huye o ataca
          if (n.faccion === 'piratas' && n.estado === 'patrulla') { n.estado = 'atacar'; n.objetivoJugador = true; }
          if (n.faccion === 'comerciantes' && n.estado === 'ruta') { n.estado = 'huir'; }
        }
      }
    });

    // tractor
    this.actualizarTractor(dt, p, e);

    // botín (vida, recogida)
    this.gestor.actualizarBotin(dt);

    // timer de patrulla
    if (this.timerPatrulla >= 0) {
      this.timerPatrulla -= dt;
      this.hud.patrullaTimer(true, this.timerPatrulla);
      if (this.timerPatrulla <= 0) {
        this.timerPatrulla = -1;
        this.hud.patrullaTimer(false);
        this.hud.alerta('¡PATRULLA EN EL SECTOR!', 'rojo', 3);
        audio.alarma();
        const base = p.pos.clone();
        const estacion = sector.estacion;
        this.gestor.spawnPatrulla(estacion, true).then(n2 => this.configurarCaza(n2, base));
        this.gestor.spawnPatrulla(estacion, false).then(n2 => this.configurarCaza(n2, base));
      }
    }

    // cazadores NPC cuando calor ≥ 70
    if (e.calor >= BALANCE.calor.umbrales.veto_y_cazadores && !this.cazadoresActivos) {
      this.cazadoresActivos = true;
      this.hud.alerta('¡CAZADORES DE RECOMPENSAS!', 'rojo', 4);
      audio.alarma();
      for (let i = 0; i < 2; i++) {
        const pp = p.pos.clone().add(new THREE.Vector3(rand(-600, 600), rand(-200, 200), rand(-600, 600)));
        this.gestor.spawnCazador(pp);
      }
    } else if (e.calor < 55) {
      this.cazadoresActivos = false;
    }

    // tormenta de asteroides activa: meteoritos ocasionales con chispas y daño
    if (e.eventos.some(ev => ev.tipo === 'tormenta_asteroides' && ev.sector === sector.id && e.tiempoJuegoMin < ev.hastaMin)) {
      this.timerMeteorito -= dt;
      if (this.timerMeteorito <= 0) {
        this.timerMeteorito = rand(2.5, 6);
        const pos = p.pos.clone().add(new THREE.Vector3(rand(-140, 140), rand(-70, 70), rand(-140, 140)));
        this.vfx.impactoCasco(pos, new THREE.Vector3().randomDirection());
        this.vfx.destello(pos, 3.2, 0xffa050, 0.3);
        if (Math.random() < 0.35) {
          p.recibirDano(rand(2, 7), false, this.vfx);
          p.shake = 0.7;
          this.hud.alerta('IMPACTO DE METEORITO', 'rojo', 1.5);
          audio.impactoCasco();
        }
      }
    }

    // música de combate
    const enCombate = this.gestor.npcs.some(n => !n.muerto && n.estado === 'atacar' && n.objetivoJugador);
    const musDeseada = enCombate ? 'combate'
      : this.enEstacion ? (this.esSectorNegro() ? 'negro' : 'seguro')
      : sectorDef(e.sector).sin_ley ? 'peligroso' : 'seguro';
    audio.musica(musDeseada);

    // prompts F
    const cercaEst = p.pos.distanceTo(sector.estacion.pos) < sector.estacion.radio;
    let puertaCerca: Puerta | null = null;
    for (const puerta of sector.puertas) {
      if (p.pos.distanceTo(puerta.pos) < puerta.radio) { puertaCerca = puerta; break; }
    }
    if (cercaEst && !cercaPuertaNegada(p, sector, e)) this.hud.prompt(true, 'ATRACAR');
    else if (puertaCerca) this.hud.prompt(true, `SALTAR A ${nombreSector(puertaCerca.destino).toUpperCase()}`);
    else this.hud.prompt(false);

    // HUD: viñeta roja con pulso si el casco < 30 %
    const v = document.getElementById('vignette')!;
    v.classList.toggle('critico', p.casco < p.cascoMax * 0.3);
    this.hud.actualizar({
      nave: defNaveActiva(e).nombre,
      sector: sectorDef(e.sector).nombre,
      escudo: p.escudo, escudoMax: p.escudoMaxEfectivo,
      casco: p.casco, cascoMax: p.cascoMax,
      energia: p.energia,
      reputacion: e.reputacion,
      calor: e.calor,
      creditos: e.creditos,
      strikes: e.strikes.length, strikesMax: 3,
      recompensa: recompensaJugador(e),
      carga: cargaTotal(e), cargaMax: bodegaMax(e),
      ilegal: Object.keys(e.carga).some(k => mercancia(k).contrabando && e.carga[k] > 0),
      vel: p.vel.length(),
      armaIon: p.tieneIones,
      motoresOff: p.motoresOff > 0,
      suspensionRestanteMin: suspendido(e) ? e.suspensionLicenciaHasta - e.tiempoJuegoMin : 0,
      contrato: this.contratoHud(e),
    });

    // radar + marcadores
    this.radar.dibujar(p.pos, p.grupo.quaternion, this.gestor.npcs, this.gestor.botin, sector.estacion, sector.puertas);
    this.marcadores.actualizar(this.cam, window.innerWidth, window.innerHeight);
    this.actualizarPanelObjetivo(p);
    this.actualizarLead(p);
    this.actualizarEscudoVisual(p, dt);

    // hints contextuales (tutorial)
    this.actualizarHints(e, p, cercaEst, !!puertaCerca);
  }

  private actualizarTorreta(dt: number, p: Player) {
    const e = this.estado!;
    if (!defNaveActiva(e).armas.includes('torreta_defensa')) return;
    this.torretaCd -= dt;
    if (this.torretaCd > 0) return;
    // objetivo hostil cercano
    const hostil = this.gestor.npcs.find(n => !n.muerto && (n.faccion === 'piratas' || (n.faccion === 'cazarrecompensas' && n.objetivoJugador)) && n.pos.distanceTo(p.pos) < ARMAS.torreta_defensa.alcance);
    if (!hostil) return;
    this.torretaCd = ARMAS.torreta_defensa.cadencia_s;
    const dir = hostil.pos.clone().sub(p.pos).normalize();
    const origen = p.pos.clone().addScaledVector(new THREE.Vector3(0, 1, 0).applyQuaternion(p.grupo.quaternion), 3);
    this.proyectiles.disparar(origen, dir, 'jugador', ARMAS.torreta_defensa.dano!, 280, ARMAS.torreta_defensa.alcance, 'jugador');
    audio.torreta();
  }

  private actualizarTractor(dt: number, p: Player, e: Estado) {
    if (!p.tractorActivo || !p.tieneTractor) return;
    audio.tractorOn();
    const ALCANCE = 60;
    let activo = false;
    // botín cercano
    for (const b of [...this.gestor.botin]) {
      const d = b.mesh.position.distanceTo(p.pos);
      if (d < ALCANCE + 30) {
        activo = true;
        const dir = p.pos.clone().sub(b.mesh.position).normalize();
        b.vel.addScaledVector(dir, dt * 80);
        b.vel.clampLength(0, 28);
        if (d < p.radio + 6) {
          this.recogerContenedor(b, e);
        }
      }
    }
    // remolque de objetivo vivo (contrato)
    const obj = this.gestor.npcs.find(n => !n.muerto && n.contratoId > 0 && n.motoresOff > 0 && n.pos.distanceTo(p.pos) < 70);
    if (obj) {
      activo = true;
      obj.pos.addScaledVector(p.pos.clone().sub(obj.pos).normalize(), dt * 14);
      if (obj.pos.distanceTo(p.pos) < 26 && !obj.capturado) {
        // captura tras 3 s de remolque
        obj.capturado = true;
        const c = e.contratos.find(x => x.id === obj.contratoId);
        if (c) {
          e.remolcando = c.id;
          obj.muerto = true;
          this.scene.remove(obj.grupo);
          this.hud.toast(`¡${obj.nombrePropio} capturado VIVO! Remolcado en el tractor. Cobra en una estación legal.`, 'dinero');
          this.hud.alerta('OBJETIVO CAPTURADO', 'cian', 3);
          audio.notificacion();
          this.guardarJuego();
        }
      }
    }
    if (!activo) audio.tractorOff();
    this.tractorVisual = activo;
    void dt;
  }

  private tractorVisual = false;

  private recogerContenedor(b: BotinContenedor, e: Estado) {
    const espacio = bodegaMax(e) - cargaTotal(e);
    let recogido = 0;
    for (const c of b.contenido) {
      const cabe = Math.min(c.cantidad, espacio - recogido);
      if (cabe <= 0) break;
      if (b.robado) e.cargaRobada[c.mercanciaId] = (e.cargaRobada[c.mercanciaId] ?? 0) + cabe;
      else e.carga[c.mercanciaId] = (e.carga[c.mercanciaId] ?? 0) + cabe;
      recogido += cabe;
    }
    if (b.tipo === 'prueba' && b.contratoId) {
      e.pruebaContrato = b.contratoId;
      this.hud.toast('PRUEBA del objetivo recogida. Cobra en una estación legal.');
      audio.notificacion();
    } else {
      this.hud.toast(recogido > 0 ? `Botín recogido: ${recogido} u${b.robado ? ' (robado — solo mercado negro)' : ''}` : 'Bodega llena.', recogido > 0 ? 'dinero' : 'error');
      audio.recoger();
    }
    this.gestor.recogerBotin(b);
    audio.tractorOff();
  }

  /** Lead marker: punto de adelanto del objetivo fijado (a donde hay que disparar). */
  private _leadV = new THREE.Vector3();
  private _leadProy = new THREE.Vector3();
  private actualizarLead(p: Player) {
    const obj = this.objetivoIdx >= 0 ? this.objetivosVisibles[this.objetivoIdx] : null;
    if (!obj || obj.muerto || !obj.vel) { this.hud.lead(null); return; }
    // tiempo de vuelo del proyectil del jugador hasta el objetivo
    const dist = obj.pos.distanceTo(p.pos);
    const arma = p.naveDef.armas.find(a => a !== 'canon_iones') ?? 'laser_ligero';
    const velProy = ARMAS[arma]?.vel_proyectil ?? 260;
    const t = dist / velProy;
    // punto de adelanto = pos + vel·t (vel de mundo del NPC)
    this._leadV.copy(obj.vel).multiplyScalar(t).add(obj.pos);
    this._leadProy.copy(this._leadV).project(this.cam);
    if (this._leadProy.z > 1) { this.hud.lead(null); return; } // detrás
    const x = (this._leadProy.x * 0.5 + 0.5) * window.innerWidth;
    const y = (-this._leadProy.y * 0.5 + 0.5) * window.innerHeight;
    // solo si está razonablemente cerca de la mirilla
    const dx = x - window.innerWidth / 2, dy = y - window.innerHeight / 2;
    if (Math.hypot(dx, dy) > Math.min(window.innerWidth, window.innerHeight) * 0.42) { this.hud.lead(null); return; }
    this.hud.lead(x, y);
  }

  /** Burbuja de escudo del jugador: fresnel visible al recibir impacto. */
  private escudoMesh: THREE.Mesh | null = null;
  private escudoT = 0;
  private actualizarEscudoVisual(p: Player, dt: number) {
    if (!this.escudoMesh && p.escudo > 0) {
      const geo = new THREE.SphereGeometry(p.radio * 1.6, 24, 16);
      const mat = new THREE.ShaderMaterial({
        transparent: true, depthWrite: false, side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        uniforms: { uIntensidad: { value: 0 } },
        vertexShader: `
          varying vec3 vNormal; varying vec3 vVista;
          void main(){
            vNormal = normalize(normalMatrix * normal);
            vec4 mv = modelViewMatrix * vec4(position,1.0);
            vVista = normalize(-mv.xyz);
            gl_Position = projectionMatrix * mv;
          }`,
        fragmentShader: `
          uniform float uIntensidad; varying vec3 vNormal; varying vec3 vVista;
          void main(){
            float fresnel = pow(1.0 - abs(dot(vNormal, vVista)), 2.2);
            vec3 col = mix(vec3(0.16,0.5,0.9), vec3(0.5,0.9,1.0), fresnel);
            gl_FragColor = vec4(col, fresnel * uIntensidad * 0.85);
          }`,
      });
      this.escudoMesh = new THREE.Mesh(geo, mat);
      this.escudoMesh.frustumCulled = false;
      this.scene.add(this.escudoMesh);
    }
    if (!this.escudoMesh) return;
    this.escudoMesh.position.copy(p.pos);
    const mat = this.escudoMesh.material as THREE.ShaderMaterial;
    // pulso base si el escudo está activo + destello de impacto reciente
    const activo = p.escudo > 0 ? 1 : 0;
    const pulso = 0.16 + 0.08 * Math.sin(this.tGlobal * 3.2);
    mat.uniforms.uIntensidad.value = activo * Math.max(pulso, this.escudoT);
    this.escudoT = Math.max(0, this.escudoT - dt * 2.2);
    this.escudoMesh.visible = activo > 0;
    // la burbuja sigue el tamaño del casco de la nave activa
    const s = p.radio * 1.6 / (this.escudoMesh.geometry as THREE.SphereGeometry).parameters.radius;
    this.escudoMesh.scale.setScalar(s);
  }

  private actualizarPanelObjetivo(p: Player) {    const panel = document.getElementById('target-panel')!;
    let obj: Npc | null = null;
    if (this.objetivoIdx >= 0 && this.objetivosVisibles[this.objetivoIdx] && !this.objetivosVisibles[this.objetivoIdx].muerto) {
      obj = this.objetivosVisibles[this.objetivoIdx];
    }
    if (!obj) {
      // si hay uno fijado antes (por R) usar el más cercano visible en pantalla? mantener simple
      panel.classList.add('hidden');
      return;
    }
    panel.classList.remove('hidden');
    const n = obj;
    document.getElementById('target-nombre')!.textContent = n.contratoId > 0 ? n.nombrePropio : (n.faccion === 'comerciantes' ? n.nombreEmpresa : n.def.nombre);
    const facEl = document.getElementById('target-fac')!;
    facEl.textContent = COLORES_FACCION[n.faccion].etiqueta + (n.motoresOff > 0 ? ' · MOTORES OFF' : '');
    facEl.className = `target-fac ${n.faccion}`;
    (document.getElementById('target-escudo') as HTMLElement)!.style.width = `${(n.escudo / n.escudoMax) * 100}%`;
    (document.getElementById('target-casco') as HTMLElement)!.style.width = `${(n.casco / n.def.casco) * 100}%`;
    document.getElementById('target-dist')!.textContent = formatearDist(n.pos.distanceTo(p.pos));
  }

  private actualizarHints(e: Estado, p: Player, cercaEst: boolean, cercaPuerta: boolean) {
    // tutorial contextual los primeros minutos
    let html = '';
    if (this.hintsPaso === 1) {
      html = `<span class="tecla">RATÓN</span> apuntar · <span class="tecla">W</span> acelerar · <span class="tecla">SHIFT</span> boost`;
      this.hintsPaso = 2;
    } else if (this.hintsPaso === 2 && (cercaEst || cercaPuerta)) {
      html = `<span class="tecla">F</span> atracar en la estación o saltar por la puerta`;
    } else if (p.tieneTractor && this.gestor.botin.length) {
      html = `<span class="tecla">T</span> mantener tractor para recoger botín`;
    } else if (e.calor >= 50) {
      html = `<span style="color:var(--rojo)">CALOR ALTO: patrullas te atacarán</span>`;
    } else if (p.tieneIones && this.objetivoIdx >= 0) {
      html = `<span class="tecla">CLIC DER.</span> iones: 3 impactos apagan motores`;
    }
    this.hud.hints(html);
  }

  private hudFxImpacto() {
    const v = document.getElementById('vignette')!;
    v.style.opacity = '1';
    setTimeout(() => { v.style.opacity = '0'; }, 180);
  }

  /** Contrato destacado para el widget permanente del HUD. */
  private contratoHud(e: Estado): ContratoHud | null {
    // prioridad: contrato entregable (prueba recogida o objetivo remolcado)
    const pendiente = e.contratos.find(c => c.estado === 'activo' && (e.remolcando === c.id || e.pruebaContrato === c.id));
    if (pendiente) {
      return { nombre: pendiente.nombre, detalle: `Nivel ${pendiente.nivel}`, accion: 'entregar', enSector: true };
    }
    const activo = e.contratos.find(c => c.estado === 'activo');
    if (!activo) return null;
    return {
      nombre: activo.nombre,
      detalle: `Nivel ${activo.nivel} · visto en ${sectorDef(activo.sectorVisto).nombre}`,
      accion: 'buscar',
      enSector: activo.sectorVisto === e.sector,
    };
  }

  /** Logros: comprueba y notifica (una sola vez). Persisten en estado.logros. */
  private revisarLogro(id: string, creditos?: number) {
    const e = this.estado;
    if (!e) return;
    if (id === 'millonario' && (creditos ?? 0) < 100000) return;
    if (!e.logros) e.logros = {};
    if (e.logros[id]) return;
    e.logros[id] = true;
    const def = LOGROS.find(l => l.id === id);
    this.hud.toast(`LOGRO DESBLOQUEADO — ${def?.nombre ?? id}`, 'reputacion');
    audio.notificacion();
    this.guardarJuego();
  }

  private reponerTrafico(e: Estado, sectorId: string) {
    if (!this.sector) return;
    const def = sectorDef(sectorId);
    const cargueros = this.gestor.npcs.filter(n => n.faccion === 'comerciantes').length;
    if (cargueros < def.cargueros_max * 0.7) {
      this.gestor.spawnCarguero(this.sector.estacion, this.sector.puertas);
    }
    const piratas = this.gestor.npcs.filter(n => n.faccion === 'piratas').length;
    if (def.piratas_max > 0 && piratas < def.piratas_max * 0.6) {
      this.gestor.spawnPirata(sectorId, this.sector.estacion, this.sector.puertas);
    }
    void e;
  }
}

/* ================== helpers estáticos ================== */
import {
  ESTACIONES as ESTACIONES_DEF, NAVES as NAVES_DEF, MEJORAS as MEJORAS_DEF, SECTORES as SECTORES_DEF,
} from './data';
import { precioLegal as precioLegalFn, precioContrabando as precioContrabandoFn, tickMercado as tickMercadoFn } from './economy';

const ESTACIONES_POR_SECTOR: Record<string, string> = {
  s1: 'alfa', s2: 'beta', s3: 'gamma', s4: 'delta', s5: 'sigma',
};
const MUNDO_CONTRABANDO_FRACCION = 0.5;

function nombreSector(id: string): string {
  return SECTORES_DEF.find(s => s.id === id)?.nombre ?? id;
}
function totalContrabando(e: Estado): number {
  let t = 0;
  for (const k in e.carga) if (mercancia(k).contrabando) t += e.carga[k];
  return t;
}
function puertaViva(p: Puerta): THREE.Vector3 {
  return p.pos;
}
function sectorEstacion(id: string): string {
  const est = ESTACIONES_DEF.find(x => x.sector === id);
  return est ? est.nombre.toUpperCase() : 'ESTACIÓN';
}
function cercaPuertaNegada(p: Player, sector: Sector3D, e: Estado): boolean {
  // veto en estaciones legales con rep < 10
  void p; void sector; void e;
  return false;
}
