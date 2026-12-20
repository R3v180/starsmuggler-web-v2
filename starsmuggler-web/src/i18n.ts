/* ============================================================
   StarSmuggler Web — i18n (ES/EN)
   Diccionario de claves para HUD, menús y avisos. Idioma
   persistido en localStorage y conmutable en OPCIONES.
   Faltan archivos de música → silencio (sistema por nombre).
   ============================================================ */

export type Idioma = 'es' | 'en';

const CLAVE_IDIOMA = 'starsmuggler_idioma';
let idioma: Idioma = 'es';

export function idiomaActual(): Idioma { return idioma; }

export function cargarIdioma(): Idioma {
  try {
    const v = localStorage.getItem(CLAVE_IDIOMA);
    if (v === 'es' || v === 'en') idioma = v;
  } catch { /* sin localStorage */ }
  return idioma;
}

export function fijarIdioma(l: Idioma) {
  idioma = l;
  try { localStorage.setItem(CLAVE_IDIOMA, l); } catch { /* sin localStorage */ }
}

type Par = { es: string; en: string };

const T: Record<string, Par> = {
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
  bajo: { es: 'BAJO', en: 'LOW' },
  medio: { es: 'MEDIO', en: 'MEDIUM' },
  alto: { es: 'ALTO', en: 'HIGH' },
  // pausa
  pausa: { es: 'PAUSA', en: 'PAUSED' },
  continuar_b: { es: 'CONTINUAR', en: 'RESUME' },
  guardar_b: { es: 'GUARDAR PARTIDA', en: 'SAVE GAME' },
  abandonar: { es: 'ABANDONAR AL MENÚ', en: 'QUIT TO MENU' },
  partida_guardada: { es: 'Partida guardada.', en: 'Game saved.' },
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
  instalada: { es: 'INSTALADA', en: 'INSTALLED' },
  comprar_b: { es: 'COMPRAR', en: 'BUY' },
  embarcar: { es: 'EMBARCAR', en: 'BOARD' },
  cobrar: { es: 'COBRAR', en: 'CLAIM' },
  aceptar: { es: 'ACEPTAR', en: 'ACCEPT' },
  activa_lbl: { es: '— ACTIVA', en: '— ACTIVE' },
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
  // mapa
  carta: { es: 'CARTA ESTELAR', en: 'STAR CHART' },
  // misc juego
  bienvenida_cinturon: { es: 'Bienvenido al cinturón. Vuela hasta la puerta marcada o atraca en la estación con F.', en: 'Welcome to the belt. Fly to the marked gate or dock at the station with F.' },
};

/** Traduce una clave al idioma activo. */
export function t(clave: string): string {
  const par = T[clave];
  if (!par) return clave;
  return par[idioma];
}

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
  const pl = document.querySelector('#prompt-lock .tecla');
  void pl;
  const plTxt = document.getElementById('prompt-lock');
  if (plTxt) {
    plTxt.innerHTML = `<span class="tecla">${idioma === 'es' ? 'CLIC' : 'CLICK'}</span> ${t('clic_controlar')}`;
  }
}
