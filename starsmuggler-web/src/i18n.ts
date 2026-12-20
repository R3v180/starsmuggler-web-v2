/* ============================================================
   StarSmuggler Web — i18n (ES/EN)
   Diccionario de claves para HUD, menús y avisos. Idioma
   persistido en localStorage y conmutable en OPCIONES.
   Faltan archivos de música → silencio (sistema por nombre).
   ============================================================ */

export type Idioma = 'es' | 'en' | 'de' | 'it' | 'pt' | 'ko' | 'zh' | 'fr';

/** Idiomas ofrecidos en el selector. Los marcados como pendiente aún
 *  usan los textos de EN hasta que se traduzcan (basta rellenar la
 *  columna correspondiente en DICCIONARIO y quitarlo de esta lista). */
export const IDIOMAS: { id: Idioma; etiqueta: string; pendiente?: boolean }[] = [
  { id: 'es', etiqueta: 'ESPAÑOL' },
  { id: 'en', etiqueta: 'ENGLISH' },
  { id: 'de', etiqueta: 'DEUTSCH', pendiente: true },
  { id: 'it', etiqueta: 'ITALIANO', pendiente: true },
  { id: 'fr', etiqueta: 'FRANÇAIS', pendiente: true },
  { id: 'pt', etiqueta: 'PORTUGUÊS', pendiente: true },
  { id: 'ko', etiqueta: '한국어', pendiente: true },
  { id: 'zh', etiqueta: '简体中文', pendiente: true },
];

const CLAVE_IDIOMA = 'starsmuggler_idioma';
let idioma: Idioma = 'es';

export function idiomaActual(): Idioma { return idioma; }

export function cargarIdioma(): Idioma {
  try {
    const v = localStorage.getItem(CLAVE_IDIOMA) as Idioma | null;
    if (v && IDIOMAS.some(i => i.id === v)) idioma = v;
  } catch { /* sin localStorage */ }
  return idioma;
}

export function fijarIdioma(l: Idioma) {
  idioma = l;
  aplicarIdiomaHud();
  try { localStorage.setItem(CLAVE_IDIOMA, l); } catch { /* sin localStorage */ }
}

type Par = { es: string; en: string };

const DICCIONARIO: Record<string, Par> = {
  // ---- HUD ----
  escudo: { es: 'ESCUDO', en: 'SHIELD' },
  casco: { es: 'CASCO', en: 'HULL' },
  energia: { es: 'ENERGÍA', en: 'ENERGY' },
  rep: { es: 'REP', en: 'REP' },
  calor: { es: 'CALOR', en: 'HEAT' },
  creditos: { es: 'CRÉDITOS', en: 'CREDITS' },
  strikes: { es: 'STRIKES', en: 'STRIKES' },
  recompensa: { es: 'RECOMPENSA:', en: 'BOUNTY:' },
  bodega: { es: 'BODEGA', en: 'CARGO' },
  ilegal: { es: '⚠ ILEGAL', en: '⚠ ILLEGAL' },
  laser: { es: 'LÁSER', en: 'LASER' },
  iones: { es: 'IONES', en: 'IONS' },
  contrato: { es: 'CONTRATO', en: 'CONTRACT' },
  calor_critico: { es: '⚠ CALOR CRÍTICO', en: '⚠ CRITICAL HEAT' },
  entregar: { es: 'ENTREGAR EN ESTACIÓN LEGAL ▸', en: 'DELIVER AT LEGAL STATION ▸' },
  buscar: { es: 'BUSCAR ▸', en: 'HUNT ▸' },
  objetivo_aqui: { es: '¡OBJETIVO EN ESTE SECTOR! ▸', en: 'TARGET IN THIS SECTOR! ▸' },
  clic_controlar: { es: 'PARA CONTROLAR LA NAVE', en: 'TO CONTROL YOUR SHIP' },
  inspeccion_policial: { es: 'INSPECCIÓN POLICIAL', en: 'POLICE INSPECTION' },
  // prompts e interacción
  atracar: { es: 'ATRACAR', en: 'DOCK' },
  saltar_a: { es: 'SALTAR A', en: 'JUMP TO' },
  // alertas frecuentes
  al_patrulla: { es: 'PATRULLA SOLICITA INSPECCIÓN', en: 'PATROL REQUESTS INSPECTION' },
  al_patrulla_alertada: { es: 'PATRULLA ALERTADA', en: 'PATROL ALERTED' },
  al_patrulla_camino: { es: '¡PATRULLA EN EL SECTOR!', en: 'PATROL IN THE SECTOR!' },
  al_patrulla_timer: { es: 'PATRULLA EN CAMINO', en: 'PATROL INBOUND' },
  al_confiscado: { es: '¡CONTRABANDO CONFISCADO!', en: 'CONTRABAND CONFISCATED!' },
  al_escudo_caido: { es: 'ESCUDO OBJETIVO CAÍDO', en: 'TARGET SHIELD DOWN' },
  al_cazadores: { es: '¡CAZADORES DE RECOMPENSAS!', en: 'BOUNTY HUNTERS!' },
  al_motores: { es: 'MOTORES INCAPACITADOS', en: 'ENGINES DISABLED' },
  al_limite: { es: 'LÍMITE DEL SECTOR — VUELVE', en: 'SECTOR LIMIT — TURN BACK' },
  al_contramedidas: { es: 'CONTRAMEDIDAS DESPLEGADAS', en: 'COUNTERMEASURES DEPLOYED' },
  al_carga_soltada: { es: 'CARGA SOLTADA', en: 'CARGO DROPPED' },
  al_licencia: { es: 'LICENCIA SUSPENDIDA 10 MIN', en: 'LICENSE SUSPENDED 10 MIN' },
  al_meteorito: { es: 'IMPACTO DE METEORITO', en: 'METEOR IMPACT' },
  // menú principal
  nueva: { es: 'NUEVA PARTIDA', en: 'NEW GAME' },
  continuar: { es: 'CONTINUAR', en: 'CONTINUE' },
  opciones: { es: 'OPCIONES', en: 'OPTIONS' },
  controles: { es: 'CONTROLES', en: 'CONTROLS' },
  sub_comercia: { es: 'COMERCIA · SAQUEA · CAZA', en: 'TRADE · PLUNDER · HUNT' },
  // arranque
  elige_arranque: { es: 'ELIGE TU ARRANQUE', en: 'CHOOSE YOUR START' },
  arranque_sub: { es: 'TU NAVE MARCA TU VIDA (LUEGO PODRÁS COMPRAR OTRAS)', en: 'YOUR SHIP SHAPES YOUR LIFE (YOU CAN BUY MORE LATER)' },
  rol_comerciante: { es: 'COMERCIANTE', en: 'TRADER' },
  rol_pirata: { es: 'PIRATA', en: 'PIRATE' },
  rol_cazador: { es: 'CAZARRECOMPENSAS', en: 'BOUNTY HUNTER' },
  volver: { es: '← VOLVER', en: '← BACK' },
  cerrar: { es: 'CERRAR', en: 'CLOSE' },
  // huecos
  huecos_titulo_c: { es: 'CONTINUAR PARTIDA', en: 'CONTINUE GAME' },
  huecos_titulo_n: { es: 'ELIGE UN HUECO', en: 'PICK A SLOT' },
  huecos_sub_c: { es: 'CUATRO HUECOS · COPIA DE SEGURIDAD AUTOMÁTICA POR HUECO', en: 'FOUR SLOTS · AUTOMATIC BACKUP PER SLOT' },
  huecos_sub_n: { es: 'TU NUEVA PARTIDA SE GUARDA EN ESTE HUECO', en: 'YOUR NEW GAME IS SAVED IN THIS SLOT' },
  hueco: { es: 'HUECO', en: 'SLOT' },
  vacio: { es: '— VACÍO —', en: '— EMPTY —' },
  empezar_aqui: { es: 'EMPEZAR AQUÍ', en: 'START HERE' },
  cargar_b: { es: 'CARGAR', en: 'LOAD' },
  sobrescribir: { es: 'SOBRESCRIBIR', en: 'OVERWRITE' },
  exportar: { es: 'EXPORTAR', en: 'EXPORT' },
  importar: { es: 'IMPORTAR', en: 'IMPORT' },
  borrar: { es: 'BORRAR', en: 'DELETE' },
  guardado_el: { es: 'guardado', en: 'saved' },
  contratos_word: { es: 'contratos', en: 'contracts' },
  // opciones
  vol_general: { es: 'VOLUMEN GENERAL', en: 'MASTER VOLUME' },
  vol_efectos: { es: 'EFECTOS', en: 'EFFECTS' },
  vol_interfaz: { es: 'INTERFAZ', en: 'INTERFACE' },
  vol_musica: { es: 'MÚSICA', en: 'MUSIC' },
  sensibilidad: { es: 'SENSIBILIDAD DE RATÓN', en: 'MOUSE SENSITIVITY' },
  calidad: { es: 'CALIDAD', en: 'QUALITY' },
  idioma: { es: 'IDIOMA', en: 'LANGUAGE' },
  nota_calidad: { es: 'BAJO: 1× resolución, sin bloom · MEDIO: 1,5×, bloom suave · ALTO: 2×, bloom + sombras', en: 'LOW: 1× resolution, no bloom · MEDIUM: 1.5×, soft bloom · HIGH: 2×, bloom + shadows' },
  nota_idioma: { es: 'ES/EN COMPLETOS · EL RESTO HEREDA INGLÉS HASTA TRADUCIRSE', en: 'ES/EN COMPLETE · OTHERS FALL BACK TO ENGLISH UNTIL TRANSLATED' },
  toast_calidad: { es: 'Calidad: %Q. Las sombras se aplican del todo al cambiar de sector.', en: 'Quality: %Q. Shadows fully apply when changing sector.' },
  toast_idioma: { es: 'Idioma cambiado.', en: 'Language changed.' },
  bajo: { es: 'BAJO', en: 'LOW' },
  medio: { es: 'MEDIO', en: 'MEDIUM' },
  alto: { es: 'ALTO', en: 'HIGH' },
  // pausa
  pausa: { es: 'PAUSA', en: 'PAUSED' },
  continuar_b: { es: 'CONTINUAR', en: 'RESUME' },
  guardar_b: { es: 'GUARDAR PARTIDA', en: 'SAVE GAME' },
  abandonar: { es: 'ABANDONAR AL MENÚ', en: 'QUIT TO MENU' },
  partida_guardada: { es: 'Partida guardada.', en: 'Game saved.' },
  sin_servicios: { es: 'Sin servicios disponibles para ti… la ley no olvida.', en: 'No services available to you… the law does not forget.' },
  // estación
  estacion_legal: { es: 'ESTACIÓN LEGAL', en: 'LEGAL STATION' },
  mercado_negro_lbl: { es: 'MERCADO NEGRO', en: 'BLACK MARKET' },
  recargo: { es: '· RECARGO +15 %', en: '· SURCHARGE +15%' },
  vetado: { es: '⚠ VETADO EN ESTACIONES LEGALES — SOLO PUEDES REPARAR', en: '⚠ BANNED FROM LEGAL STATIONS — REPAIR ONLY' },
  tab_mercado: { es: 'MERCADO', en: 'MARKET' },
  tab_astillero: { es: 'ASTILLERO', en: 'SHIPYARD' },
  tab_contratos: { es: 'CONTRATOS', en: 'CONTRACTS' },
  tab_reparacion: { es: 'REPARACIÓN', en: 'REPAIR' },
  tab_gris: { es: 'MERCADO GRIS', en: 'GRAY MARKET' },
  tab_negro: { es: 'MERCADO NEGRO', en: 'BLACK MARKET' },
  tab_sobornos: { es: 'SOBORNOS', en: 'BRIBES' },
  tab_mejoras: { es: 'MEJORAS', en: 'UPGRADES' },
  tab_licencia: { es: 'LICENCIA', en: 'LICENSE' },
  despegar: { es: 'DESPEGAR ▲', en: 'LAUNCH ▲' },
  ultima_ruta: { es: 'ÚLTIMA RUTA', en: 'LAST RUN' },
  th_mercancia: { es: 'MERCANCÍA', en: 'COMMODITY' },
  th_compra: { es: 'COMPRA', en: 'BUY' },
  th_venta: { es: 'VENTA', en: 'SELL' },
  th_stock: { es: 'STOCK', en: 'STOCK' },
  th_llevas: { es: 'LLEVAS', en: 'HELD' },
  th_tend: { es: 'TEND.', en: 'TREND' },
  th_mejor: { es: 'MEJOR VENTA', en: 'BEST SALE' },
  bodega_lbl: { es: 'BODEGA:', en: 'CARGO:' },
  instalar: { es: 'INSTALAR', en: 'INSTALL' },
  mejoras_especiales: { es: 'MEJORAS «ESPECIALES» — SIN PREGUNTAS', en: '"SPECIAL" UPGRADES — NO QUESTIONS ASKED' },
  th_unidades: { es: 'UNIDADES', en: 'UNITS' },
  th_pago: { es: 'PAGO', en: 'PAYOUT' },
  botin_robado: { es: 'BOTÍN ROBADO — se compra al 55 % del valor', en: 'STOLEN LOOT — bought at 55% of value' },
  vender_todo: { es: 'VENDER TODO', en: 'SELL ALL' },
  max: { es: 'MÁX', en: 'MAX' },
  nota_precios: { es: 'Los precios suben al comprar y bajan al vender (se recuperan con el tiempo).', en: 'Prices rise as you buy and fall as you sell (they recover over time).' },
  giro: { es: 'GIRO', en: 'TURN' },
  mejoras_de: { es: 'MEJORAS DE LA NAVE ACTIVA', en: 'UPGRADES FOR YOUR ACTIVE SHIP' },
  creditos_insuficientes: { es: 'Créditos insuficientes', en: 'Not enough credits' },
  requiere_licencia: { es: 'Requiere licencia de caza', en: 'Requires a hunting license' },
  instalar_mejora: { es: 'Instalar mejora', en: 'Install upgrade' },
  instalada: { es: 'INSTALADA', en: 'INSTALLED' },
  comprar_b: { es: 'COMPRAR', en: 'BUY' },
  embarcar: { es: 'EMBARCAR', en: 'BOARD' },
  cobrar: { es: 'COBRAR', en: 'CLAIM' },
  aceptar: { es: 'ACEPTAR', en: 'ACCEPT' },
  activa_lbl: { es: '— ACTIVA', en: '— ACTIVE' },
  nivel: { es: 'Nivel', en: 'Level' },
  ultima_vez: { es: 'Última vez visto:', en: 'Last seen:' },
  // tarjeta de contrato activo en vuelo (HUD)
  contrato_visto_en: { es: 'Nivel %N · visto en %S', en: 'Level %N · last seen in %S' },
  estado: { es: 'Estado', en: 'Status' },
  entregable: { es: '¡ENTREGABLE AQUÍ!', en: 'DELIVERABLE HERE!' },
  profugo: { es: 'prófugo', en: 'at large' },
  vivo: { es: 'vivo', en: 'alive' },
  muerto: { es: 'muerto', en: 'dead' },
  abandonar_c: { es: 'ABANDONAR', en: 'ABANDON' },
  contratos_intro: { es: 'Tablón de recompensas. Los objetivos', en: 'Bounty board. Targets' },
  contratos_vivos: { es: 'VIVOS pagan ×1,6', en: 'ALIVE pay ×1.6' },
  contratos_como: { es: 'incapacítalo con iones y remólcalo con el tractor (T) hasta una estación legal.', en: 'disable them with ions and tow them with the tractor (T) to a legal station.' },
  contratos_refresco: { es: 'Se refresca cada %N min.', en: 'Refreshes every %N min.' },
  contratos_lic: { es: 'Necesitas licencia de caza para cobrar.', en: 'You need a hunting license to claim.' },
  sin_contratos: { es: 'Sin contratos activos. Vuelve más tarde.', en: 'No active contracts. Come back later.' },
  casco_de: { es: 'CASCO DE', en: 'HULL OF' },
  integridad: { es: 'Integridad:', en: 'Integrity:' },
  nota_escudo: { es: 'El escudo se recarga solo. El casco, no.', en: 'The shield recharges on its own. The hull does not.' },
  sin_danos: { es: 'SIN DAÑOS', en: 'NO DAMAGE' },
  reparar_todo: { es: 'REPARAR TODO', en: 'REPAIR ALL' },
  limpieza: { es: '«LIMPIEZA DE FICHA»', en: '"RECORD SCRUBBING"' },
  soborno_intro: { es: 'El Refugio Sigma conoce a gente que conoce a gente.', en: 'The Sigma Refuge knows people who know people.' },
  calor_actual: { es: 'Calor actual:', en: 'Current heat:' },
  coste: { es: 'Coste:', en: 'Cost:' },
  soborno_por_punto: { es: '50 cr por punto', en: '50 cr per point' },
  ficha_limpia: { es: 'TU FICHA ESTÁ LIMPIA', en: 'YOUR RECORD IS CLEAN' },
  no_suficiente: { es: 'NO LLEVAS SUFICIENTE', en: 'NOT ENOUGH CREDITS' },
  pagar: { es: 'PAGAR', en: 'PAY' },
  soborno_ojo: { es: 'Ojo: con reputación tan baja las estaciones legales te vetan de todos modos.', en: 'Careful: with such low reputation legal stations ban you anyway.' },
  licencia_titulo: { es: 'LICENCIA DE CAZA', en: 'HUNTING LICENSE' },
  licencia_desc: { es: 'Habilita para cobrar contratos del tablón y pilotar el Sabueso.', en: 'Lets you claim bounty board contracts and fly the Hound.' },
  licencia_strikes: { es: 'Se suspende con 3 strikes en 30 min.', en: 'Suspended after 3 strikes in 30 min.' },
  ya_licencia: { es: 'YA TIENES LICENCIA', en: 'LICENSE ALREADY HELD' },
  tramitar: { es: 'TRAMITAR', en: 'FILE FOR IT' },
  // muerte
  nave_destruida: { es: 'NAVE DESTRUIDA', en: 'SHIP DESTROYED' },
  hoja_servicios: { es: 'TU HOJA DE SERVICIOS', en: 'YOUR SERVICE RECORD' },
  reaparecer: { es: 'REAPARECER', en: 'RESPAWN' },
  t_vuelo: { es: 'Tiempo de vuelo', en: 'Flight time' },
  t_ganados: { es: 'Créditos ganados', en: 'Credits earned' },
  t_cazados: { es: 'Piratas cazados', en: 'Pirates hunted' },
  t_contratos: { es: 'Contratos cobrados', en: 'Contracts claimed' },
  t_vivos: { es: 'Capturados vivos', en: 'Captured alive' },
  t_logros: { es: 'Logros', en: 'Achievements' },
  // muerte (detalles)
  muerte_l1: { es: 'La cápsula de emergencia te ha salvado. La ley no.', en: 'The escape pod saved you. The law did not.' },
  muerte_multa: { es: 'Multa:', en: 'Fine:' },
  muerte_carga: { es: 'Carga perdida:', en: 'Cargo lost:' },
  muerte_seguro: { es: 'El seguro básico recupera', en: 'Basic insurance recovers' },
  muerte_l2: { es: 'Reapareces atracado en la última estación.', en: 'You respawn docked at the last station.' },
  s_nave: { es: 'Nave', en: 'Ship' },
  s_creditos: { es: 'Créditos', en: 'Credits' },
  s_rep: { es: 'Reputación', en: 'Reputation' },
  s_calor: { es: 'Calor', en: 'Heat' },
  s_bodega: { es: 'Bodega', en: 'Cargo' },
  s_armas: { es: 'Armas', en: 'Weapons' },
  s_laser_ligero: { es: 'Láser ligero', en: 'Light laser' },
  s_armas_cuervo: { es: 'Láser + Iones + Tractor + Inhibidor', en: 'Laser + Ions + Tractor + Inhibitor' },
  s_armas_sabueso: { es: 'Láser + Iones + Tractor + Escáner', en: 'Laser + Ions + Tractor + Scanner' },
  desc_carguero: { es: 'Empiezas con 1.500 cr y una bodega de 20. Compra barato, vende caro, huye de los piratas. El camino honrado (casi siempre).', en: 'Start with 1,500 cr and a 20-slot hold. Buy low, sell high, run from pirates. The honest path (most of the time).' },
  desc_armada: { es: 'Empiezas con 800 cr, calor 15 y un Cuervo con iones, tractor e inhibidor. El negocio es el botín: incapacita, saquea, blanquea.', en: 'Start with 800 cr, heat 15 and a Raven with ions, tractor and inhibitor. The business is loot: disable, plunder, launder.' },
  desc_cazador: { es: 'Empiezas con 1.000 cr, licencia vigente y reputación 60. Acepta contratos del tablón, rastrea y cobra. Vivos pagan más.', en: 'Start with 1,000 cr, a valid license and reputation 60. Take board contracts, track and claim. Alive pays more.' },
  msj_archivo_no_valido: { es: 'Archivo no válido: no es una partida de StarSmuggler.', en: 'Invalid file: not a StarSmuggler game.' },
  loading_sub: { es: 'EDICIÓN WEB · 3D', en: 'WEB EDITION · 3D' },
  salto_txt: { es: 'SALTANDO A HIPERESPACIO', en: 'JUMPING TO HYPERSPACE' },
  saltando_a: { es: 'SALTANDO A', en: 'JUMPING TO' },
  estacion_default: { es: 'ESTACIÓN', en: 'STATION' },
  aviso_localstorage: { es: '⚠ ESTE NAVEGADOR BLOQUEA EL GUARDADO (SIN localStorage): JUEGA SIN PARTIDAS', en: '⚠ THIS BROWSER BLOCKS SAVING (NO localStorage): PLAY WITHOUT SAVES' },
  titulo_armada: { es: 'NAVE ARMADA', en: 'ARMED SHIP' },
  titulo_cazador: { es: 'CAZADOR CON LICENCIA', en: 'LICENSED HUNTER' },
  // ---- TUTORIAL ----
  tu1: { es: 'Vuela: mantén <span class="tecla">W</span> y apunta con el <span class="tecla">RATÓN</span> (clic para capturar)', en: 'Fly: hold <span class="tecla">W</span> and steer with the <span class="tecla">MOUSE</span> (click to capture)' },
  tu2: { es: 'Pulsa <span class="tecla">SHIFT</span> para el BOOST (consume energía)', en: 'Press <span class="tecla">SHIFT</span> for BOOST (drains energy)' },
  tu3: { es: 'Dispara el láser con <span class="tecla">CLIC IZQ.</span> (3 disparos)', en: 'Fire the laser with <span class="tecla">LEFT CLICK</span> (3 shots)' },
  tu4: { es: 'Fija un objetivo con <span class="tecla">R</span> (Tab para el siguiente)', en: 'Lock a target with <span class="tecla">R</span> (Tab cycles)' },
  tu5: { es: 'Vuela hasta la ESTACIÓN (marcador cian) y pulsa <span class="tecla">F</span> para atracar', en: 'Fly to the STATION (cyan marker) and press <span class="tecla">F</span> to dock' },
  tu6: { es: 'En la estación: compra o vende algo y pulsa <span class="tecla">DESPEGAR ▲</span>', en: 'At the station: buy or sell something, then press <span class="tecla">LAUNCH ▲</span>' },
  tu7: { es: 'Salta a otro sector: vuela a una PUERTA (marcador púrpura) y pulsa <span class="tecla">F</span>', en: 'Jump to another sector: fly to a GATE (purple marker) and press <span class="tecla">F</span>' },
  paso_de: { es: 'PASO', en: 'STEP' },
  tut_saltar: { es: 'H — SALTAR TUTORIAL', en: 'H — SKIP TUTORIAL' },
  tut_completado: { es: 'TUTORIAL COMPLETADO — beca de vuelo: +300 cr', en: 'TUTORIAL COMPLETE — flight grant: +300 cr' },
  tut_paso_ok: { es: 'Tutorial: paso %N/7 superado.', en: 'Tutorial: step %N/7 done.' },
  tut_saltado: { es: 'Tutorial saltado.', en: 'Tutorial skipped.' },
  buena_suerte: { es: '¡Buena suerte ahí fuera!', en: 'Good luck out there!' },
  // ---- mensajes del juego ----
  noticia: { es: 'NOTICIA', en: 'NEWS' },
  noticia_flota_lujo: { es: 'Un convoy de lujo sin escolta cruza el sector cargado de electrónica.', en: 'An unescorted luxury convoy crosses the sector loaded with electronics.' },
  noticia_redada: { es: 'Redada policial en marcha: inspecciones garantizadas en todo el sector.', en: 'Police raid underway: inspections guaranteed across the sector.' },
  noticia_tormenta_asteroides: { es: 'Alerta de tormenta de asteroides: los cascos ligeros corren peligro.', en: 'Asteroid storm warning: light hulls are in danger.' },
  // noticias base del ticker de estación (antes NOTICIAS_BASE en data.ts)
  noticia_base_strikes: { es: 'La Patrulla de Alfa recuerda: el contrabando de estimulantes sigue penalizado con 3 strikes.', en: 'The Alfa Patrol reminds you: stimulant smuggling still carries 3 strikes.' },
  noticia_base_combustible: { es: 'Ceres Logistics sube el precio del combustible tras el último ataque pirata.', en: 'Ceres Logistics raises fuel prices after the latest pirate attack.' },
  noticia_base_sebusca: { es: 'Se busca vivo o muerto: consultad el tablón de contratos de vuestra estación más cercana.', en: 'Wanted alive or dead: check the bounty board at your nearest station.' },
  noticia_base_refugio: { es: 'El Refugio Sigma niega ser un mercado negro. También niega existir.', en: 'The Sigma Refuge denies being a black market. It also denies existing.' },
  noticia_base_convoy: { es: 'Rumores de un convoy de lujo cruzando Gamma sin escolta.', en: 'Rumors of a luxury convoy crossing Gamma unescorted.' },
  noticia_base_cosecha: { es: 'Delta Agro celebra su cosecha récord de comida sintética.', en: 'Delta Agro celebrates its record synthetic food harvest.' },
  noticia_base_asteroides: { es: 'Aviso a cargueros: asteroides desplazados cerca de las puertas de Beta.', en: 'Hauler notice: displaced asteroids near the Beta gates.' },
  noticia_base_licencia: { es: 'La licencia de caza se tramita en estaciones legales por 500 cr.', en: 'Hunting licenses are filed at legal stations for 500 cr.' },
  noticia_base_vivos: { es: 'Los cazadores informan: los objetivos vivos pagan un 60 % más.', en: 'Hunters report: live targets pay 60% more.' },
  noticia_base_calor: { es: 'Se desaconseja volar con calor superior a 50. No preguntéis por qué.', en: 'Flying with heat above 50 is discouraged. Do not ask why.' },
  al_convoy: { es: 'CONVOY DE LUJO DETECTADO', en: 'LUXURY CONVOY DETECTED' },
  al_redada: { es: 'REDADA POLICIAL EN EL SECTOR', en: 'POLICE RAID IN THE SECTOR' },
  al_tormenta: { es: 'TORMENTA DE ASTEROIDES', en: 'ASTEROID STORM' },
  al_firma: { es: 'FIRMA DETECTADA: OBJETIVO EN SECTOR', en: 'SIGNATURE DETECTED: TARGET IN SECTOR' },
  al_rastro: { es: 'RASTRO TÉRMICO DÉBIL…', en: 'FAINT THERMAL TRAIL…' },
  al_sin_firmas: { es: 'SIN FIRMAS DE CONTRATO AQUÍ', en: 'NO CONTRACT SIGNATURES HERE' },
  al_escaner_basico: { es: 'ESCÁNER BÁSICO: SIN DATOS', en: 'BASIC SCANNER: NO DATA' },
  al_contratos: { es: 'CONTRATOS ACTUALIZADOS', en: 'CONTRACTS UPDATED' },
  al_capturado: { es: 'OBJETIVO CAPTURADO', en: 'TARGET CAPTURED' },
  msj_hueco_vacio: { es: 'Ese hueco está vacío o ilegible.', en: 'That slot is empty or unreadable.' },
  msj_nada_exportar: { es: 'Nada que exportar en ese hueco.', en: 'Nothing to export from that slot.' },
  msj_exportada: { es: 'Partida exportada como archivo JSON.', en: 'Game exported as a JSON file.' },
  msj_inspeccion_ok: { es: 'Inspección superada. Papeles en regla.', en: 'Inspection passed. Papers in order.' },
  msj_licencia_ok: { es: 'Licencia de caza tramitada.', en: 'Hunting license filed.' },
  msj_compartimento: { es: 'Necesitas un COMPARTIMENTO OCULTO para llevar contrabando.', en: 'You need a HIDDEN COMPARTMENT to carry contraband.' },
  msj_bodega_cambio: { es: 'Vacía la bodega antes de cambiar de nave (no cabe todo).', en: 'Empty your cargo before switching ships (it will not all fit).' },
  msj_reparado: { es: 'Casco reparado al 100 %.', en: 'Hull repaired to 100%.' },
  msj_ficha: { es: 'Ficha limpia. Los cargos «se cayeron» del sistema.', en: 'Record clean. The charges "fell off" the system.' },
  msj_carguero: { es: '¡Has destruido un carguero civil! Rep −15 · Calor +25', en: 'You destroyed a civilian hauler! REP −15 · HEAT +25' },
  msj_objetivo_prueba: { es: '¡Objetivo de contrato destruido! Recoge la PRUEBA (contenedor marcado) y cobra en una estación legal.', en: 'Contract target destroyed! Collect the PROOF (marked container) and claim at a legal station.' },
  msj_tablon: { es: 'Tablón de contratos actualizado.', en: 'Bounty board refreshed.' },
  msj_motores: { es: '¡Motores del objetivo incapacitados!', en: 'Target engines disabled!' },
  msj_prueba: { es: 'PRUEBA del objetivo recogida. Cobra en una estación legal.', en: 'Target PROOF collected. Claim at a legal station.' },
  msj_hueco_borrado: { es: 'Hueco %N borrado.', en: 'Slot %N deleted.' },
  msj_importada: { es: 'Partida importada al hueco %N.', en: 'Game imported into slot %N.' },
  msj_confiscado: { es: 'Confiscadas %U u ilegales. Multa −%M cr · Calor +20 · Strike', en: '%U u of illegal goods confiscated. Fine −%M cr · Heat +20 · Strike' },
  msj_bienvenido_sector: { es: 'Bienvenido a %S.', en: 'Welcome to %S.' },
  msj_bodega_llena: { es: 'Bodega llena.', en: 'Cargo hold full.' },
  msj_limite_contrabando: { es: 'Límite de contrabando (50 % de bodega).', en: 'Contraband limit (50% of hold).' },
  msj_botin_vendido: { es: 'Botín vendido: +%C cr (55 % del valor)', en: 'Loot sold: +%C cr (55% of value)' },
  msj_vendidas: { es: 'Vendidas %U u de %M: +%C cr', en: 'Sold %U u of %M: +%C cr' },
  msj_nueva_nave: { es: '%N añadida a tu flota. Cámbiate desde el astillero cuando quieras.', en: '%N added to your fleet. Switch at the shipyard anytime.' },
  msj_pilotas: { es: 'Ahora pilotas el %N.', en: 'You now fly the %N.' },
  msj_mejora_ok: { es: '%N instalado.', en: '%N installed.' },
  msj_cobrado: { es: 'Contrato cobrado: +%C cr', en: 'Contract claimed: +%C cr' },
  vivo_x16: { es: '(VIVO ×1,6)', en: '(ALIVE ×1.6)' },
  msj_musica_off: { es: 'Música silenciada (N para activar)', en: 'Music muted (press N to unmute)' },
  msj_musica_on: { es: 'Música activada', en: 'Music on' },
  msj_cebo: { es: '%N pirata(s) van a por el cebo (6 s de ventaja).', en: '%N pirate(s) went for the decoy (6 s head start).' },
  msj_carga: { es: 'carga', en: 'cargo' },
  msj_objetivo_fijado: { es: 'Objetivo fijado: %N', en: 'Target locked: %N' },
  msj_strike: { es: 'Strike %N/3.', en: 'Strike %N/3.' },
  msj_capturado_vivo: { es: '¡%N capturado VIVO! Remolcado en el tractor. Cobra en una estación legal.', en: '%N captured ALIVE! Towed on the tractor. Claim at a legal station.' },
  msj_botin_recogido: { es: 'Botín recogido: %U u', en: 'Loot collected: %U u' },
  msj_robado: { es: '(robado — solo mercado negro)', en: '(stolen — black market only)' },
  msj_logro: { es: 'LOGRO DESBLOQUEADO — %N', en: 'ACHIEVEMENT UNLOCKED — %N' },
  hint_apuntar: { es: 'apuntar', en: 'aim' },
  hint_acelerar: { es: 'acelerar', en: 'throttle up' },
  hint_f: { es: 'atracar en la estación o saltar por la puerta', en: 'dock at the station or jump through the gate' },
  hint_t: { es: 'mantener tractor para recoger botín', en: 'hold tractor to collect loot' },
  hint_calor: { es: 'CALOR ALTO: patrullas te atacarán', en: 'HIGH HEAT: patrols will attack you' },
  hint_iones: { es: 'iones: 3 impactos apagan motores', en: 'ions: 3 hits disable engines' },
  // ---- CONTROLES ----
  c_w: { es: 'Acelerar / frenar', en: 'Throttle up / brake' },
  c_ad: { es: 'Desplazamiento lateral', en: 'Sideways strafe' },
  c_espacio: { es: 'ESPACIO / CTRL', en: 'SPACE / CTRL' },
  c_subir: { es: 'Subir / bajar', en: 'Ascend / descend' },
  c_raton: { es: 'RATÓN', en: 'MOUSE' },
  c_apuntar: { es: 'Guiñada y cabeceo (clic en pantalla para capturar)', en: 'Yaw and pitch (click the screen to capture)' },
  c_alabeo: { es: 'Alabeo', en: 'Roll' },
  c_boost: { es: 'Boost (consume energía)', en: 'Boost (drains energy)' },
  c_clic_izq: { es: 'CLIC IZQ.', en: 'LEFT CLICK' },
  c_laser: { es: 'Láser', en: 'Laser' },
  c_clic_der: { es: 'CLIC DER.', en: 'RIGHT CLICK' },
  c_iones: { es: 'Cañón de iones (si lo llevas)', en: 'Ion cannon (if fitted)' },
  c_t: { es: 'T (mantener)', en: 'T (hold)' },
  c_tractor: { es: 'Rayo tractor (recoge / remolca)', en: 'Tractor beam (collect / tow)' },
  c_fijar: { es: 'Fijar objetivo / siguiente', en: 'Lock target / cycle' },
  c_escaner: { es: 'Escáner / ping de rastreo', en: 'Scanner / tracking ping' },
  c_tutorial: { es: 'Saltar tutorial (durante el tutorial)', en: 'Skip tutorial (during tutorial)' },
  c_contra: { es: 'Contramedidas', en: 'Countermeasures' },
  c_soltar: { es: 'Soltar 20 % de la carga', en: 'Jettison 20% of cargo' },
  c_interactuar: { es: 'Interactuar (atracar / saltar)', en: 'Interact (dock / jump)' },
  c_carta: { es: 'Carta estelar', en: 'Star chart' },
  c_musica: { es: 'Silenciar / activar música', en: 'Mute / unmute music' },
  c_pausa: { es: 'Pausa (volúmenes también en pausa → OPCIONES)', en: 'Pause (volumes also in pause → OPTIONS)' },
  c_debug: { es: 'Panel de depuración (FPS, NPCs, partículas)', en: 'Debug panel (FPS, NPCs, particles)' },
  c_mando: { es: 'MANDO (GAMEPAD OPCIONAL)', en: 'GAMEPAD (OPTIONAL)' },
  c_stick_izq: { es: 'STICK IZQ.', en: 'LEFT STICK' },
  c_stick_apuntar: { es: 'Apuntar (como el ratón)', en: 'Aim (like the mouse)' },
  c_stick_der: { es: 'STICK DER.', en: 'RIGHT STICK' },
  c_cruceta: { es: 'CRUCETA ↑↓', en: 'DPAD ↑↓' },
  c_boost_corto: { es: 'Boost', en: 'Boost' },
  // mapa
  carta: { es: 'CARTA ESTELAR', en: 'STAR CHART' },
  aqui: { es: 'AQUÍ', en: 'HERE' },
  mapa_nota: { es: 'Salta volando hasta una puerta de salto (marcador púrpura) y pulsando F. Un salto cuesta tiempo de travesía… y puede haber inspecciones.', en: 'Jump by flying to a jump gate (purple marker) and pressing F. A jump costs travel time… and there may be inspections.' },
  // misc juego
  bienvenida_cinturon: { es: 'Bienvenido al cinturón. Vuela hasta la puerta marcada o atraca en la estación con F.', en: 'Welcome to the belt. Fly to the marked gate or dock at the station with F.' },
};

/** Traduce una clave al idioma activo. Los idiomas pendientes caen a EN. */
export function t(clave: string): string {
  const par = DICCIONARIO[clave];
  if (!par) return clave;
  if (idioma === 'es') return par.es;
  if (par[idioma as 'en'] !== undefined) return par[idioma as 'en'];
  return par.en;
}

/** Claves ES/EN de las noticias base del ticker de estación
 *  (antes NOTICIAS_BASE en data.ts). Resolver con t(...)/tt(...). */
export const CLAVES_NOTICIAS_BASE: string[] = [
  'noticia_base_strikes',
  'noticia_base_combustible',
  'noticia_base_sebusca',
  'noticia_base_refugio',
  'noticia_base_convoy',
  'noticia_base_cosecha',
  'noticia_base_asteroides',
  'noticia_base_licencia',
  'noticia_base_vivos',
  'noticia_base_calor',
];

/** Aplica el idioma a las etiquetas estáticas del HUD (index.html). */
export function aplicarIdiomaHud() {
  const mapa: [string, string][] = [
    ['hud-escudo-lbl', 'escudo'], ['hud-casco-lbl', 'casco'], ['hud-energia-lbl', 'energia'],
    ['hud-rep-lbl', 'rep'], ['hud-calor-lbl', 'calor'], ['credits-lbl', 'creditos'],
    ['strikes-lbl', 'strikes'], ['hud-bodega-lbl', 'bodega'], ['arma-laser', 'laser'],
    ['arma-iones', 'iones'], ['hc-label', 'contrato'],
  ];
  for (const [id, clave] of mapa) {
    const el = document.getElementById(id);
    if (el) el.textContent = t(clave);
  }
  const il = document.getElementById('carga-ilegal');
  if (il) il.textContent = t('ilegal');
  // etiquetas marcadas con data-label (viven junto a valores dinámicos)
  document.querySelectorAll<HTMLElement>('[data-label]').forEach(el => {
    el.textContent = t(el.dataset.label!);
  });
  const plTxt = document.getElementById('prompt-lock');
  if (plTxt) {
    plTxt.innerHTML = `<span class="tecla">${idioma === 'es' ? 'CLIC' : 'CLICK'}</span> ${t('clic_controlar')}`;
  }
}
