/* ============================================================
   StarSmuggler Web — Menús (DOM)
   Principal · Arranque · Estación (mercado, astillero,
   contratos, reparación, gris/negro, sobornos) · Mapa ·
   Opciones · Pausa · Muerte.
   ============================================================ */
import {
  Estado, bodegaMax, defNaveActiva, cargaTotal, naveActiva, suspendido, NUM_SLOTS,
  InfoSlot, localStorageOk,
} from './state';
import {
  MERCANCIAS, mercancia, ESTACIONES, SECTORES, sectorDef, NAVES, MEJORAS, ARMAS,
  BALANCE, formatear, NOTICIAS_BASE, NOTICIA_EVENTO, LOGROS,
} from './data';
import { precioLegal, precioContrabando } from './economy';
import { audio } from './audio';

export interface AccionesEstacion {
  comprar(estId: string, mercId: string, cantidad: number): void;
  vender(estId: string, mercId: string, cantidad: number, robado: boolean): void;
  comprarNave(naveId: string): void;
  cambiarNave(indice: number): void;
  comprarMejora(mejoraId: string): void;
  reparar(): void;
  aceptarContrato(id: number): void;
  abandonarContrato(id: number): void;
  sobornar(): void;
  comprarLicencia(): void;
  despegar(): void;
}

export class Menus {
  private raiz = document.getElementById('menu-root')!;
  sensibilidad = 1;

  ocultar() { this.raiz.classList.add('hidden'); this.raiz.innerHTML = ''; }
  mostrar() { this.raiz.classList.remove('hidden'); }

  private pantalla(clase = '') {
    const p = document.createElement('div');
    p.className = `pantalla ${clase}`;
    this.raiz.innerHTML = '';
    this.raiz.appendChild(p);
    return p;
  }

  private boton(texto: string, onClick: () => void, clase = ''): HTMLButtonElement {
    const b = document.createElement('button');
    b.className = `btn ${clase}`;
    b.textContent = texto;
    b.addEventListener('click', () => { audio.clic(); onClick(); });
    b.addEventListener('mouseenter', () => audio.hover());
    return b;
  }

  /* ================= MENÚ PRINCIPAL ================= */
  menuPrincipal(onNueva: () => void, onContinuar: () => void, hayPartida: boolean, onOpciones: () => void, onControles: () => void) {
    const p = this.pantalla();
    const titulo = document.createElement('div');
    titulo.className = 'menu-titulo';
    titulo.innerHTML = 'STAR<span style="color:var(--cian)">SMUGGLER</span>';
    const sub = document.createElement('div');
    sub.className = 'menu-sub';
    sub.textContent = 'COMERCIA · SAQUEA · CAZA';
    p.append(titulo, sub);
    const fila = document.createElement('div');
    fila.className = 'menu-botones';
    const bNueva = this.boton('NUEVA PARTIDA', onNueva, 'primario');
    const bCont = this.boton('CONTINUAR', onContinuar);
    if (!hayPartida) bCont.disabled = true;
    const bOpc = this.boton('OPCIONES', onOpciones);
    const bCtrl = this.boton('CONTROLES', onControles);
    fila.append(bNueva, bCont, bOpc, bCtrl);
    p.appendChild(fila);
    const verso = document.createElement('div');
    verso.className = 'menu-verso';
    verso.textContent = 'EDICIÓN WEB · THREE.JS · ASSETS CC0';
    p.appendChild(verso);
  }

  /* ================= SELECCIÓN DE ARRANQUE ================= */
  seleccionArranque(onElegir: (a: 'carguero' | 'armada' | 'cazador') => void, onVolver: () => void) {
    const p = this.pantalla();
    const t = document.createElement('div');
    t.className = 'menu-titulo'; t.style.fontSize = '34px'; t.textContent = 'ELIGE TU ARRANQUE';
    const s = document.createElement('div');
    s.className = 'menu-sub'; s.textContent = 'TU NAVE MARCA TU VIDA (LUEGO PODRÁS COMPRAR OTRAS)';
    p.append(t, s);
    const cont = document.createElement('div');
    cont.className = 'arranques';

    const opciones: { id: 'carguero' | 'armada' | 'cazador'; titulo: string; rol: string; clase: string; nave: string; desc: string; stats: [string, string][] }[] = [
      {
        id: 'carguero', titulo: 'CARGUERO', rol: 'COMERCIANTE', clase: 'comerciante', nave: 'Mulo',
        desc: 'Empiezas con 1.500 cr y una bodega de 20. Compra barato, vende caro, huye de los piratas. El camino honrado (casi siempre).',
        stats: [['Nave', 'Mulo'], ['Créditos', '1.500'], ['Reputación', '50'], ['Calor', '0'], ['Bodega', '20'], ['Armas', 'Láser ligero']],
      },
      {
        id: 'armada', titulo: 'NAVE ARMADA', rol: 'PIRATA', clase: 'pirata', nave: 'Cuervo',
        desc: 'Empiezas con 800 cr, calor 15 y un Cuervo con iones, tractor e inhibidor. El negocio es el botín: incapacita, saquea, blanquea.',
        stats: [['Nave', 'Cuervo'], ['Créditos', '800'], ['Reputación', '40'], ['Calor', '15'], ['Bodega', '8'], ['Armas', 'Láser + Iones + Tractor + Inhibidor']],
      },
      {
        id: 'cazador', titulo: 'CAZADOR CON LICENCIA', rol: 'CAZARRECOMPENSAS', clase: 'cazarrecompensas', nave: 'Sabueso',
        desc: 'Empiezas con 1.000 cr, licencia vigente y reputación 60. Acepta contratos del tablón, rastrea y cobra. Vivos pagan más.',
        stats: [['Nave', 'Sabueso'], ['Créditos', '1.000'], ['Reputación', '60'], ['Calor', '0'], ['Bodega', '6'], ['Armas', 'Láser + Iones + Tractor + Escáner']],
      },
    ];

    for (const o of opciones) {
      const card = document.createElement('div');
      card.className = 'arranque';
      card.innerHTML = `
        <h3>${o.titulo}</h3>
        <div class="rol ${o.clase}">${o.rol}</div>
        <p>${o.desc}</p>
        <div class="stats">${o.stats.map(([k, v]) => `<div>${k}</div><b>${v}</b>`).join('')}</div>`;
      card.addEventListener('click', () => { audio.confirmar(); onElegir(o.id); });
      card.addEventListener('mouseenter', () => audio.hover());
      cont.appendChild(card);
    }
    p.appendChild(cont);
    const volver = this.boton('← VOLVER', onVolver, 'mini menu-volver');
    p.appendChild(volver);
  }

  /* ================= SELECCIÓN DE HUECO DE GUARDADO ================= */
  seleccionSlot(opts: {
    modo: 'cargar' | 'nuevo';
    info: (i: number) => InfoSlot | null;
    onElegir: (slot: number) => void;
    onVolver: () => void;
    onBorrar: (slot: number) => void;
    onExportar: (slot: number) => void;
    onImportar: (slot: number, texto: string) => boolean;
  }) {
    const p = this.pantalla();
    const t = document.createElement('div');
    t.className = 'menu-titulo'; t.style.fontSize = '30px';
    t.textContent = opts.modo === 'cargar' ? 'CONTINUAR PARTIDA' : 'ELIGE UN HUECO';
    const s = document.createElement('div');
    s.className = 'menu-sub';
    s.textContent = opts.modo === 'cargar'
      ? 'CUATRO HUECOS · COPIA DE SEGURIDAD AUTOMÁTICA POR HUECO'
      : 'TU NUEVA PARTIDA SE GUARDA EN ESTE HUECO';
    p.append(t, s);

    if (!localStorageOk()) {
      const aviso = document.createElement('div');
      aviso.style.cssText = 'color:var(--rojo);font-family:var(--fuente-tit);letter-spacing:2px;font-size:14px;margin-bottom:14px';
      aviso.textContent = '⚠ ESTE NAVEGADOR BLOQUEA EL GUARDADO (SIN localStorage): JUEGA SIN PARTIDAS';
      p.appendChild(aviso);
    }

    const grid = document.createElement('div');
    grid.className = 'slots-grid';
    for (let i = 0; i < NUM_SLOTS; i++) {
      const datos = opts.info(i);
      const card = document.createElement('div');
      card.className = 'slot-card';
      if (!datos) {
        card.innerHTML = `
          <div class="slot-num">HUECO ${i + 1}</div>
          <div class="slot-vacio">— VACÍO —</div>`;
        if (opts.modo === 'nuevo') {
          const b = this.boton('EMPEZAR AQUÍ', () => opts.onElegir(i), 'mini primario');
          card.appendChild(b);
        }
      } else {
        card.innerHTML = `
          <div class="slot-num">HUECO ${i + 1}</div>
          <div class="slot-nave">${datos.nave}</div>
          <div class="slot-datos">${datos.sector} · ${formatear(datos.creditos)} cr · ${datos.tiempoMin} min</div>
          <div class="slot-fecha">guardado ${datos.fecha} · ${datos.nivel} contratos</div>`;
        const fila = document.createElement('div');
        fila.className = 'slot-acciones';
        if (opts.modo === 'cargar') {
          fila.appendChild(this.boton('CARGAR', () => opts.onElegir(i), 'mini primario'));
        } else {
          fila.appendChild(this.boton('SOBRESCRIBIR', () => opts.onElegir(i), 'mini peligro'));
        }
        fila.appendChild(this.boton('EXPORTAR', () => opts.onExportar(i), 'mini'));
        const bImp = this.boton('IMPORTAR', () => {
          const input = document.createElement('input');
          input.type = 'file';
          input.accept = '.json,application/json';
          input.addEventListener('change', () => {
            const f = input.files?.[0];
            if (!f) return;
            const fr = new FileReader();
            fr.addEventListener('load', () => {
              const ok = opts.onImportar(i, String(fr.result));
              audio.clic();
              // recargar la pantalla para mostrar el hueco actualizado
              if (ok) this.seleccionSlot(opts);
              else {
                const av = document.createElement('div');
                av.style.cssText = 'color:var(--rojo);font-size:13px;margin-top:10px;text-align:center';
                av.textContent = 'Archivo no válido: no es una partida de StarSmuggler.';
                card.appendChild(av);
                setTimeout(() => av.remove(), 3500);
              }
            });
            fr.readAsText(f);
          });
          input.click();
        }, 'mini');
        fila.appendChild(bImp);
        fila.appendChild(this.boton('BORRAR', () => { opts.onBorrar(i); this.seleccionSlot(opts); }, 'mini peligro'));
        card.appendChild(fila);
      }
      grid.appendChild(card);
    }
    p.appendChild(grid);
    p.appendChild(this.boton('← VOLVER', opts.onVolver, 'mini menu-volver'));
  }

  /* ================= ESTACIÓN ================= */
  estacion(estId: string, e: Estado, acc: AccionesEstacion, resumen: { ganado: number; rep: number; calor: number }) {
    const est = ESTACIONES.find(x => x.id === estId)!;
    const mercado = e.mercados[estId];
    const def = defNaveActiva(e);
    const p = this.pantalla();
    const recargo = e.reputacion < BALANCE.reputacion.umbral_recargo ? ` · RECARGO +15 %` : '';
    p.innerHTML = `
      <div class="estacion-header">
        <div><div class="estacion-nombre">${est.nombre.toUpperCase()}</div>
        <div style="font-size:12px;color:var(--texto-dim);letter-spacing:2px">${sectorDef(est.sector).nombre.toUpperCase()} · ${est.tipo === 'legal' ? 'ESTACIÓN LEGAL' : 'MERCADO NEGRO'}${recargo}</div></div>
        <div class="estacion-info"><div class="cr">${formatear(e.creditos)} CR</div>
        <div>REP ${Math.round(e.reputacion)} · CALOR ${Math.round(e.calor)}</div></div>
      </div>
      ${est.tipo === 'legal' && e.reputacion < BALANCE.reputacion.umbral_veto ? `<div style="color:var(--rojo);font-family:var(--fuente-tit);font-size:14px;letter-spacing:2px">⚠ VETADO EN ESTACIONES LEGALES — SOLO PUEDES REPARAR</div>` : ''}
    `;

    // ticker de noticias (eventos del sector primero)
    const eventosAqui = e.eventos
      .filter(ev => ev.sector === est.sector && e.tiempoJuegoMin < ev.hastaMin)
      .map(ev => NOTICIA_EVENTO[ev.tipo] ?? '')
      .filter(Boolean);
    const noticias = [...eventosAqui, ...NOTICIAS_BASE];
    const ticker = document.createElement('div');
    ticker.className = 'ticker';
    ticker.innerHTML = `<div class="ticker-inner">◆ ${noticias.join(' ◆ ')}</div>`;
    p.appendChild(ticker);

    // pestañas
    const tabs = document.createElement('div');
    tabs.className = 'tabs';
    const servicios = [...est.servicios];
    if (est.tipo === 'legal' && e.reputacion >= BALANCE.reputacion.umbral_veto) {
      if (!e.licenciaCaza && !suspendido(e)) servicios.push('licencia');
    }
    const nombres: Record<string, string> = {
      mercado: 'MERCADO', astillero: 'ASTILLERO', contratos: 'CONTRATOS', reparacion: 'REPARACIÓN',
      mercado_gris: 'MERCADO GRIS', mercado_negro: 'MERCADO NEGRO', sobornos: 'SOBORNOS', mejoras_ilegales: 'MEJORAS', licencia: 'LICENCIA',
    };
    const panel = document.createElement('div');
    panel.className = 'panel-estacion';
    const tabDefs: { id: string; ilegal?: boolean; render: () => void }[] = [];

    const veto = est.tipo === 'legal' && e.reputacion < BALANCE.reputacion.umbral_veto;

    if (servicios.includes('mercado') && !veto) tabDefs.push({ id: 'mercado', render: () => this.panelMercado(est, e, panel, acc, 'legal') });
    if (servicios.includes('mercado_gris') && !veto) tabDefs.push({ id: 'mercado_gris', ilegal: true, render: () => this.panelMercado(est, e, panel, acc, 'gris') });
    if (servicios.includes('mercado_negro')) tabDefs.push({ id: 'mercado_negro', ilegal: true, render: () => this.panelMercado(est, e, panel, acc, 'negro') });
    if (servicios.includes('astillero') && !veto) tabDefs.push({ id: 'astillero', render: () => this.panelAstillero(e, panel, acc) });
    if (servicios.includes('mejoras_ilegales')) tabDefs.push({ id: 'mejoras_ilegales', render: () => this.panelAstillero(e, panel, acc, true) });
    if (servicios.includes('contratos') && !veto) tabDefs.push({ id: 'contratos', render: () => this.panelContratos(e, panel, acc) });
    if (servicios.includes('reparacion')) tabDefs.push({ id: 'reparacion', render: () => this.panelReparacion(e, panel, acc) });
    if (servicios.includes('sobornos')) tabDefs.push({ id: 'sobornos', render: () => this.panelSobornos(e, panel, acc) });
    if (servicios.includes('licencia')) tabDefs.push({ id: 'licencia', render: () => this.panelLicencia(e, panel, acc) });

    let activa = 0;
    const activar = (i: number) => {
      activa = i;
      [...tabs.children].forEach((c, j) => (c as HTMLElement).classList.toggle('activa', j === i));
      tabDefs[i].render();
    };
    tabDefs.forEach((td, i) => {
      const t = document.createElement('div');
      t.className = `tab ${td.ilegal ? 'ilegal' : ''}`;
      t.textContent = nombres[td.id];
      t.addEventListener('click', () => { audio.clic(); activar(i); });
      t.addEventListener('mouseenter', () => audio.hover());
      tabs.appendChild(t);
    });
    p.appendChild(tabs);
    p.appendChild(panel);
    if (tabDefs.length === 0) {
      panel.innerHTML = '<div style="color:var(--texto-dim);padding:30px;text-align:center">Sin servicios disponibles para ti… la ley no olvida.</div>';
    }

    // resumen de viaje + despegar
    if (resumen.ganado !== 0 || resumen.rep !== 0 || resumen.calor !== 0) {
      const r = document.createElement('div');
      r.className = 'resumen';
      r.innerHTML = `
        <div>ÚLTIMA RUTA</div>
        <div>CRÉDITOS <b style="color:${resumen.ganado >= 0 ? 'var(--verde)' : 'var(--rojo)'}">${resumen.ganado >= 0 ? '+' : ''}${formatear(resumen.ganado)}</b></div>
        <div>REP <b>${resumen.rep >= 0 ? '+' : ''}${resumen.rep.toFixed(1)}</b></div>
        <div>CALOR <b>${resumen.calor >= 0 ? '+' : ''}${resumen.calor.toFixed(0)}</b></div>`;
      p.appendChild(r);
    }
    const filaBtn = document.createElement('div');
    filaBtn.style.cssText = 'display:flex;gap:14px;margin-top:18px';
    const bDespegar = this.boton('DESPEGAR ▲', () => acc.despegar(), 'primario');
    filaBtn.appendChild(bDespegar);
    p.appendChild(filaBtn);

    if (tabDefs.length) activar(0);
  }

  /* ---------- panel mercado ---------- */
  private panelMercado(est: (typeof ESTACIONES)[number], e: Estado, panel: HTMLDivElement, acc: AccionesEstacion, modo: 'legal' | 'gris' | 'negro') {
    const mercado = e.mercados[est.id];
    const bMax = bodegaMax(e);
    const usado = cargaTotal(e);
    let html = `<table class="mercado-tabla"><tr>
      <th>MERCANCÍA</th><th>COMPRA</th><th>VENTA</th><th>STOCK</th><th>LLEVAS</th><th>TEND.</th><th>MEJOR VENTA</th><th></th>
    </tr>`;
    for (const m of MERCANCIAS) {
      let info: { compra: number; venta: number; stock: number; tendencia: number };
      let mostrar = true;
      if (modo === 'legal') {
        mostrar = m.legal;
        info = precioLegal(m, est, mercado);
      } else if (modo === 'negro') {
        mostrar = m.contrabando;
        info = precioContrabando(m, est, mercado, 'sigma');
      } else { // gris: solo contrabando (venta)
        mostrar = m.contrabando;
        info = precioContrabando(m, est, mercado, 'gris');
      }
      if (!mostrar) continue;
      const lleva = e.carga[m.id] ?? 0;
      const llevaRob = e.cargaRobada[m.id] ?? 0;
      // mejor destino para esta mercancía (aprox)
      let mejorDest = '—', mejorPrecio = info.venta;
      for (const est2 of ESTACIONES) {
        if (est2.id === est.id) continue;
        if (est2.tipo === 'mercado_negro') {
          if (m.contrabando) { const p = m.base * 0.55; if (p > mejorPrecio) { mejorPrecio = p; mejorDest = est2.nombre; } }
        } else if (m.contrabando && est2.servicios.includes('mercado_gris')) {
          const p = m.base * BALANCE.cazarrecompensas.vivo_multiplicador * 0 + m.base * 1.9 * 0.95;
          if (p > mejorPrecio) { mejorPrecio = p; mejorDest = est2.nombre; }
        } else if (!m.contrabando) {
          const p = m.base * (est2.mult[m.id] ?? 1) * 0.95;
          if (p > mejorPrecio) { mejorPrecio = p; mejorDest = est2.nombre; }
        }
      }
      const tend = info.tendencia > 0 ? '<span style="color:var(--verde)">▲</span>' : info.tendencia < 0 ? '<span style="color:var(--rojo)">▼</span>' : '—';
      html += `<tr>
        <td>${m.nombre}${m.contrabando ? ' <span class="ilegal-badge">ILEGAL</span>' : ''}</td>
        <td class="m-precio ${info.compra && info.compra < m.base ? 'barato' : ''}">${modo === 'gris' ? '—' : formatear(info.compra)}</td>
        <td class="m-precio">${formatear(info.venta)}</td>
        <td class="m-stock">${Math.round(info.stock)}</td>
        <td class="m-tienes">${lleva > 0 ? lleva : ''}${llevaRob > 0 ? ` <span style="color:var(--rojo)">(+${llevaRob} robado)</span>` : ''}</td>
        <td class="m-tend">${tend}</td>
        <td class="m-stock">${mejorDest === '—' ? '—' : `${mejorDest} · ${formatear(mejorPrecio)}`}</td>
        <td><div class="m-btns">
          ${modo !== 'gris' ? `<button class="btn mini compra" data-c="1" data-m="${m.id}">×1</button><button class="btn mini compra" data-c="5" data-m="${m.id}">×5</button><button class="btn mini compra" data-m="${m.id}" data-c="max">MÁX</button>` : ''}
          ${lleva > 0 ? `<button class="btn mini venta" data-v="1" data-m="${m.id}">V×1</button><button class="btn mini venta" data-v="max" data-m="${m.id}">V MÁX</button>` : ''}
        </div></td>
      </tr>`;
    }
    html += `</table>
      <div style="margin-top:12px;font-size:13px;color:var(--texto-dim)">BODEGA: ${usado}/${bMax} · Los precios suben al comprar y bajan al vender (se recuperan con el tiempo).</div>`;
    if (modo === 'negro') {
      // venta de botín robado
      const robadas = Object.entries(e.cargaRobada).filter(([, c]) => c > 0);
      if (robadas.length) {
        html += `<div style="margin-top:18px;font-family:var(--fuente-tit);letter-spacing:2px;color:#ff8d80">BOTÍN ROBADO — se compra al 55 % del valor</div>
        <table class="mercado-tabla"><tr><th>MERCANCÍA</th><th>UNIDADES</th><th>PAGO</th><th></th></tr>`;
        for (const [id, cant] of robadas) {
          const m = mercancia(id);
          const pago = Math.round(m.base * (est.compra_robado_fraccion ?? 0.55) * cant);
          html += `<tr><td>${m.nombre}</td><td class="m-tienes">${cant}</td><td class="m-precio" style="color:var(--ambar)">${formatear(pago)} cr</td>
          <td><button class="btn mini venta" data-robado="${m.id}">VENDER TODO</button></td></tr>`;
        }
        html += `</table>`;
      }
    }
    panel.innerHTML = html;
    panel.querySelectorAll('button[data-c]').forEach(b => {
      (b as HTMLButtonElement).addEventListener('click', () => {
        const mId = (b as HTMLElement).dataset.m!;
        const m = mercancia(mId);
        const precio = modo === 'legal'
          ? precioLegal(m, est, mercado).compra
          : precioContrabando(m, est, mercado, 'sigma').compra;
        let cant = (b as HTMLElement).dataset.c === 'max'
          ? Math.floor(Math.min(bMax - usado, e.creditos / (precio || 1)))
          : parseInt((b as HTMLElement).dataset.c!);
        if (mId && cant > 0) acc.comprar(est.id, mId, cant);
      });
    });
    panel.querySelectorAll('button[data-v]').forEach(b => {
      (b as HTMLButtonElement).addEventListener('click', () => {
        const m = (b as HTMLElement).dataset.m!;
        const cant = (b as HTMLElement).dataset.v === 'max' ? (e.carga[m] ?? 0) : 1;
        if (cant > 0) acc.vender(est.id, m, cant, false);
      });
    });
    panel.querySelectorAll('button[data-robado]').forEach(b => {
      (b as HTMLButtonElement).addEventListener('click', () => {
        const m = (b as HTMLElement).dataset.robado!;
        if ((e.cargaRobada[m] ?? 0) > 0) acc.vender(est.id, m, e.cargaRobada[m], true);
      });
    });
  }

  /* ---------- panel astillero ---------- */
  private panelAstillero(e: Estado, panel: HTMLDivElement, acc: AccionesEstacion, ilegal = false) {
    let html = ilegal
      ? '<div style="color:#ff8d80;font-family:var(--fuente-tit);letter-spacing:2px;margin-bottom:14px">MEJORAS «ESPECIALES» — SIN PREGUNTAS</div>'
      : '';
    for (const n of NAVES) {
      const poseida = e.flota.some(f => f.id === n.id);
      const activa = defNaveActiva(e).id === n.id;
      if (n.precio === 0 && !poseida) continue;
      const equipoDesc = [
        ...n.armas.map(a => ARMAS[a].nombre),
        ...(n.equipo_fijo ?? []).map(eq => eq.replace(/_/g, ' ')),
      ].join(' · ');
      html += `<div class="nave-card ${activa ? 'propia' : ''}">
        <div style="flex:1">
          <h4>${n.nombre.toUpperCase()} ${activa ? '<span style="color:var(--cian);font-size:12px">— ACTIVA</span>' : ''}</h4>
          <div class="nave-rol ${n.rol}">${n.rol.toUpperCase()}${n.requiere_licencia_caza ? ' · REQUIERE LICENCIA' : ''}</div>
          <div class="nave-stats">
            <div>CASCO <b>${n.casco}</b></div><div>ESCUDO <b>${n.escudo}</b></div>
            <div>VEL <b>${n.vel_max}</b></div><div>BOOST <b>${n.vel_boost}</b></div>
            <div>GIRO <b>${n.giro_deg_s}°/s</b></div><div>BODEGA <b>${n.bodega}</b></div>
          </div>
          <div class="nave-equipa">${equipoDesc}</div>
          <div style="font-size:12.5px;color:var(--texto-dim);margin-top:6px">${n.desc}</div>
        </div>
        <div class="nave-acciones">
          ${!poseida ? `<div class="nave-precio">${formatear(n.precio)} cr</div>
            <button class="btn mini ${e.creditos >= n.precio && (!n.requiere_licencia_caza || e.licenciaCaza) ? 'compra' : ''}" data-nave="${n.id}" ${(e.creditos < n.precio || (n.requiere_licencia_caza && !e.licenciaCaza)) ? 'disabled' : ''} title="${e.creditos < n.precio ? 'Créditos insuficientes (' + formatear(n.precio) + ' cr)' : 'Requiere licencia de caza'}">COMPRAR</button>`
          : poseida && !activa ? `<button class="btn mini" data-cambiar="${n.id}">EMBARCAR</button>` : ''}
        </div>
      </div>`;
    }
    html += `<div style="font-family:var(--fuente-tit);letter-spacing:2px;margin:20px 0 10px;color:var(--cian)">MEJORAS DE LA NAVE ACTIVA (${defNaveActiva(e).nombre.toUpperCase()})</div>`;
    const nave = naveActiva(e);
    for (const mj of MEJORAS) {
      const tiene = nave.mejoras.includes(mj.id);
      html += `<div class="nave-card" style="padding:10px 18px">
        <div style="flex:1"><b style="font-family:var(--fuente-tit);letter-spacing:1px">${mj.nombre.toUpperCase()}</b>
        <div style="font-size:12.5px;color:var(--texto-dim)">${mj.desc}</div></div>
        <div class="nave-acciones">${tiene
          ? '<span style="color:var(--verde);font-family:var(--fuente-tit);font-size:13px">INSTALADA</span>'
          : `<div class="nave-precio" style="font-size:17px">${formatear(mj.precio)} cr</div>
             <button class="btn mini ${e.creditos >= mj.precio ? 'compra' : ''}" data-mejora="${mj.id}" ${e.creditos < mj.precio ? 'disabled' : ''} title="${e.creditos < mj.precio ? 'Créditos insuficientes (' + formatear(mj.precio) + ' cr)' : 'Instalar mejora'}">INSTALAR</button>`}</div>
      </div>`;
    }
    panel.innerHTML = html;
    panel.querySelectorAll('button[data-nave]').forEach(b => {
      (b as HTMLButtonElement).addEventListener('click', () => acc.comprarNave((b as HTMLElement).dataset.nave!));
    });
    panel.querySelectorAll('button[data-cambiar]').forEach(b => {
      (b as HTMLButtonElement).addEventListener('click', () => acc.cambiarNave(e.flota.findIndex(f => f.id === (b as HTMLElement).dataset.cambiar)));
    });
    panel.querySelectorAll('button[data-mejora]').forEach(b => {
      (b as HTMLButtonElement).addEventListener('click', () => acc.comprarMejora((b as HTMLElement).dataset.mejora!));
    });
  }

  /* ---------- panel contratos ---------- */
  private panelContratos(e: Estado, panel: HTMLDivElement, acc: AccionesEstacion) {
    const hayActivo = e.contratos.some(c => c.estado === 'activo');
    let html = `<div style="font-size:13px;color:var(--texto-dim);margin-bottom:14px">
      Tablón de recompensas. Los objetivos <b style="color:var(--ambar)">VIVOS pagan ×1,6</b>: incapacítalo con iones y remólcalo con el tractor (T) hasta una estación legal.
      <br>Se refresca cada ${BALANCE.cazarrecompensas.refresco_min} min. ${e.licenciaCaza ? '' : '<b style="color:var(--rojo)">Necesitas licencia de caza para cobrar.</b>'}</div>`;
    if (!hayActivo) html += '<div style="color:var(--texto-dim);padding:20px;text-align:center">Sin contratos activos. Vuelve más tarde.</div>';
    for (const c of e.contratos) {
      if (c.estado !== 'activo') continue;
      const pendienteCobro = c.estado === 'activo' && (e.remolcando === c.id || e.pruebaContrato === c.id);
      html += `<div class="contrato">
        <div>
          <div class="c-nombre">${c.nombre}</div>
          <div class="c-info">Nivel <b class="peligro-${c.nivel}">${c.nivel}</b> · Última vez visto: <b style="color:var(--cian)">${sectorDef(c.sectorVisto).nombre}</b> · Estado: ${pendienteCobro ? '<b style="color:var(--verde)">¡ENTREGABLE AQUÍ!</b>' : 'prófugo'}</div>
        </div>
        <div style="text-align:right">
          <div class="c-recompensa">${formatear(c.recompensaViva)} cr</div>
          <div style="font-size:11px;color:var(--texto-dim)">vivo · ${formatear(c.recompensaMuerto)} muerto</div>
          ${pendienteCobro
            ? `<button class="btn mini compra" data-cobrar="${c.id}" style="margin-top:6px">COBRAR</button>`
            : `<button class="btn mini" data-aceptar="${c.id}" style="margin-top:6px">ACEPTAR</button>
               <button class="btn mini peligro" data-abandonar="${c.id}" style="margin-top:6px">ABANDONAR</button>`}
        </div>
      </div>`;
    }
    panel.innerHTML = html;
    panel.querySelectorAll('button[data-aceptar]').forEach(b => {
      (b as HTMLButtonElement).addEventListener('click', () => acc.aceptarContrato(parseInt((b as HTMLElement).dataset.aceptar!)));
    });
    panel.querySelectorAll('button[data-abandonar]').forEach(b => {
      (b as HTMLButtonElement).addEventListener('click', () => acc.abandonarContrato(parseInt((b as HTMLElement).dataset.abandonar!)));
    });
    panel.querySelectorAll('button[data-cobrar]').forEach(b => {
      (b as HTMLButtonElement).addEventListener('click', () => acc.aceptarContrato(parseInt((b as HTMLElement).dataset.cobrar!)));
    });
  }

  /* ---------- panel reparación ---------- */
  private panelReparacion(e: Estado, panel: HTMLDivElement, acc: AccionesEstacion) {
    const nave = naveActiva(e);
    const def = defNaveActiva(e);
    // NaveEstado.casco = DAÑO acumulado (0 = intacto)
    const dano = Math.max(0, nave.casco);
    const integridad = Math.max(0, def.casco - dano);
    const coste = Math.ceil(dano * BALANCE.reparacion_cr_por_punto);
    panel.innerHTML = `
      <div style="display:flex;gap:40px;align-items:center;padding:14px 4px">
        <div style="flex:1">
          <div style="font-family:var(--fuente-tit);font-size:19px;letter-spacing:2px">CASCO DE ${def.nombre.toUpperCase()}</div>
          <div style="color:var(--texto-dim);font-size:14px;margin-top:8px">Integridad: <b style="color:${dano > def.casco * 0.6 ? 'var(--rojo)' : dano > 0 ? 'var(--ambar)' : 'var(--verde)'}">${integridad}/${def.casco}</b></div>
          <div style="color:var(--texto-dim);font-size:14px;margin-top:6px">El escudo se recarga solo. El casco, no.</div>
        </div>
        <div style="text-align:right">
          <div class="nave-precio" style="font-size:20px">${formatear(coste)} cr</div>
          <button class="btn mini compra" id="btn-reparar" ${dano <= 0 || e.creditos < coste ? 'disabled' : ''}>${dano <= 0 ? 'SIN DAÑOS' : 'REPARAR TODO'}</button>
        </div>
      </div>`;
    const br = panel.querySelector('#btn-reparar') as HTMLButtonElement;
    br?.addEventListener('click', () => acc.reparar());
  }

  /* ---------- panel sobornos ---------- */
  private panelSobornos(e: Estado, panel: HTMLDivElement, acc: AccionesEstacion) {
    const puntos = Math.ceil(e.calor);
    const coste = puntos * BALANCE.calor.soborno_cr_por_punto;
    panel.innerHTML = `
      <div style="padding:14px 4px">
        <div style="font-family:var(--fuente-tit);font-size:19px;letter-spacing:2px;color:#ff8d80">«LIMPIEZA DE FICHA»</div>
        <p style="color:var(--texto-dim);font-size:14px;line-height:1.7;margin:12px 0">
          El Refugio Sigma conoce a gente que conoce a gente.<br>
          Calor actual: <b style="color:var(--ambar)">${Math.round(e.calor)}</b> · Coste: <b style="color:var(--ambar)">${formatear(coste)} cr</b> (50 cr por punto).
        </p>
        <button class="btn mini peligro" id="btn-soborno" ${e.calor <= 0 || e.creditos < coste ? 'disabled' : ''}>
          ${e.calor <= 0 ? 'TU FICHA ESTÁ LIMPIA' : e.creditos < coste ? 'NO LLEVAS SUFICIENTE' : `PAGAR ${formatear(coste)} CR`}
        </button>
        ${e.reputacion >= 10 ? '' : '<div style="color:var(--texto-dim);font-size:12px;margin-top:10px">Ojo: con reputación tan baja las estaciones legales te vetan de todos modos.</div>'}
      </div>`;
    panel.querySelector('#btn-soborno')?.addEventListener('click', () => acc.sobornar());
  }

  /* ---------- panel licencia ---------- */
  private panelLicencia(e: Estado, panel: HTMLDivElement, acc: AccionesEstacion) {
    panel.innerHTML = `
      <div style="padding:14px 4px">
        <div style="font-family:var(--fuente-tit);font-size:19px;letter-spacing:2px">LICENCIA DE CAZA</div>
        <p style="color:var(--texto-dim);font-size:14px;line-height:1.7;margin:12px 0">
          Habilita para cobrar contratos del tablón y pilotar el Sabueso.<br>
          Se suspende con 3 strikes en 30 min.
        </p>
        <button class="btn mini compra" id="btn-lic" ${e.creditos < BALANCE.licencia_caza_precio ? 'disabled' : ''}>
          ${e.licenciaCaza ? 'YA TIENES LICENCIA' : `TRAMITAR · ${formatear(BALANCE.licencia_caza_precio)} CR`}
        </button>
      </div>`;
    panel.querySelector('#btn-lic')?.addEventListener('click', () => acc.comprarLicencia());
  }

  /* ================= MAPA ================= */
      mapa(e: Estado, onCerrar: () => void) {
    const p = this.pantalla();
    const posiciones: Record<string, [number, number]> = {
      s1: [260, 130], s2: [560, 130], s3: [260, 320], s4: [560, 320], s5: [410, 500],
    };
    const t = document.createElement('div');
    t.className = 'menu-titulo'; t.style.fontSize = '30px'; t.textContent = 'CARTA ESTELAR';
    p.appendChild(t);
    const div = document.createElement('div');
    div.style.cssText = 'margin-top:24px;background:rgba(4,12,18,.8);border:1px solid var(--panel-borde);padding:30px 40px 40px';
    const lineas = [['s1', 's2'], ['s1', 's3'], ['s2', 's4'], ['s3', 's4'], ['s3', 's5'], ['s4', 's5']]
      .map(([a, b]) => {
        const [x1, y1] = posiciones[a]; const [x2, y2] = posiciones[b];
        return `<line class="mapa-linea" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
      }).join('');
    const nodos = SECTORES.map(s => {
      const [x, y] = posiciones[s.id];
      const actual = s.id === e.sector;
      const esSigma = s.id === 's5';
      return `<g>
        <circle cx="${x}" cy="${y}" r="42" class="mapa-sector ${actual ? 'actual' : ''}" data-sector="${s.id}" style="${esSigma ? 'stroke:#ff5a48;fill:rgba(255,90,72,.08)' : ''}"/>
        <text x="${x}" y="${y - 2}" class="mapa-label" style="font-size:13px">${s.nombre.split(' ')[0].toUpperCase()}</text>
        <text x="${x}" y="${y + 16}" class="mapa-sub">${s.seguridad.toUpperCase()}${s.id === e.sector ? ' · AQUÍ' : ''}</text>
      </g>`;
    }).join('');
    div.innerHTML = `<svg width="820" height="600" viewBox="0 0 820 600">
      ${lineas}${nodos}
    </svg>
    <div style="text-align:center;font-size:13px;color:var(--texto-dim);margin-top:10px">Salta volando hasta una puerta de salto (marcador púrpura) y pulsando F. Un salto cuesta tiempo de travesía… y puede haber inspecciones.</div>`;
    p.appendChild(div);
    p.appendChild(this.boton('CERRAR', onCerrar, 'mini'));
  }

  /* ================= OPCIONES ================= */
  opciones(vols: { master: number; sfx: number; ui: number; music: number }, sens: number, calidad: string,
    onVol: (bus: 'master' | 'sfx' | 'ui' | 'music', v: number) => void,
    onSens: (v: number) => void, onCalidad: (q: 'bajo' | 'medio' | 'alto') => void, onCerrar: () => void) {
    const p = this.pantalla();
    const t = document.createElement('div');
    t.className = 'menu-titulo'; t.style.fontSize = '30px'; t.textContent = 'OPCIONES';
    p.appendChild(t);
    const cont = document.createElement('div');
    cont.style.marginTop = '30px';
    const filas: [string, string, number][] = [
      ['VOLUMEN GENERAL', 'master', vols.master],
      ['EFECTOS', 'sfx', vols.sfx],
      ['INTERFAZ', 'ui', vols.ui],
      ['MÚSICA', 'music', vols.music],
    ];
    for (const [label, bus, val] of filas) {
      const fila = document.createElement('div');
      fila.className = 'opcion-fila';
      fila.innerHTML = `<label>${label}</label>`;
      const input = document.createElement('input');
      input.type = 'range'; input.min = '0'; input.max = '100'; input.value = String(Math.round(val * 100));
      input.addEventListener('input', () => onVol(bus as 'master', parseInt(input.value) / 100));
      fila.appendChild(input);
      cont.appendChild(fila);
    }
    const filaSens = document.createElement('div');
    filaSens.className = 'opcion-fila';
    filaSens.innerHTML = `<label>SENSIBILIDAD DE RATÓN</label>`;
    const inputSens = document.createElement('input');
    inputSens.type = 'range'; inputSens.min = '40'; inputSens.max = '200'; inputSens.value = String(Math.round(sens * 100));
    inputSens.addEventListener('input', () => onSens(parseInt(inputSens.value) / 100));
    filaSens.appendChild(inputSens);
    cont.appendChild(filaSens);
    // calidad de render: bajo / medio / alto
    const filaCal = document.createElement('div');
    filaCal.className = 'opcion-fila';
    filaCal.innerHTML = `<label>CALIDAD</label>`;
    const btnsCal = document.createElement('div');
    btnsCal.style.cssText = 'display:flex;gap:6px';
    for (const q of ['bajo', 'medio', 'alto'] as const) {
      const b = document.createElement('button');
      b.className = `btn mini ${q === calidad ? 'primario' : ''}`;
      b.textContent = q.toUpperCase();
      b.addEventListener('click', () => {
        audio.clic();
        onCalidad(q);
        [...btnsCal.children].forEach(c => (c as HTMLElement).classList.toggle('primario', c === b));
      });
      btnsCal.appendChild(b);
    }
    filaCal.appendChild(btnsCal);
    cont.appendChild(filaCal);
    const nota = document.createElement('div');
    nota.style.cssText = 'font-size:12px;color:var(--texto-dim);margin-top:8px;letter-spacing:1px';
    nota.textContent = 'BAJO: 1× resolución, sin bloom · MEDIO: 1,5×, bloom suave · ALTO: 2×, bloom + sombras';
    cont.appendChild(nota);
    p.appendChild(cont);
    p.appendChild(this.boton('VOLVER', onCerrar, 'mini'));
  }

  /* ================= CONTROLES ================= */
  controles(onCerrar: () => void) {
    const p = this.pantalla();
    const t = document.createElement('div');
    t.className = 'menu-titulo'; t.style.fontSize = '30px'; t.textContent = 'CONTROLES';
    p.appendChild(t);
    const tabla = document.createElement('table');
    tabla.className = 'controles-tabla';
    tabla.style.marginTop = '26px';
    tabla.innerHTML = `
      <tr><td>W / S</td><td>Acelerar / frenar</td></tr>
      <tr><td>A / D</td><td>Desplazamiento lateral</td></tr>
      <tr><td>ESPACIO / CTRL</td><td>Subir / bajar</td></tr>
      <tr><td>RATÓN</td><td>Guiñada y cabeceo (clic en pantalla para capturar)</td></tr>
      <tr><td>Q / E</td><td>Alabeo</td></tr>
      <tr><td>SHIFT</td><td>Boost (consume energía)</td></tr>
      <tr><td>CLIC IZQ.</td><td>Láser</td></tr>
      <tr><td>CLIC DER.</td><td>Cañón de iones (si lo llevas)</td></tr>
      <tr><td>T (mantener)</td><td>Rayo tractor (recoge / remolca)</td></tr>
      <tr><td>R / TAB</td><td>Fijar objetivo / siguiente</td></tr>
      <tr><td>V</td><td>Escáner / ping de rastreo</td></tr>
      <tr><td>H</td><td>Saltar tutorial (durante el tutorial)</td></tr>
      <tr><td>C</td><td>Contramedidas</td></tr>
      <tr><td>X</td><td>Soltar 20 % de la carga</td></tr>
      <tr><td>F</td><td>Interactuar (atracar / saltar)</td></tr>
      <tr><td>M</td><td>Carta estelar</td></tr>
      <tr><td>N</td><td>Silenciar / activar música</td></tr>
      <tr><td>ESC</td><td>Pausa (volúmenes también en pausa → OPCIONES)</tr>
      <tr><td>F1</td><td>Panel de depuración (FPS, NPCs, partículas)</td></tr>
      <tr><td colspan="2" style="padding-top:14px;color:var(--cian);font-family:var(--fuente-tit);letter-spacing:2px">MANDO (GAMEPAD OPCIONAL)</td></tr>
      <tr><td>STICK IZQ.</td><td>Apuntar (como el ratón)</td></tr>
      <tr><td>STICK DER.</td><td>Alabeo</td></tr>
      <tr><td>RT / LT</td><td>Acelerar / frenar</td></tr>
      <tr><td>LB / RB</td><td>Desplazamiento lateral</td></tr>
      <tr><td>CRUCETA ↑↓</td><td>Subir / bajar</td></tr>
      <tr><td>A</td><td>Boost</td></tr>
      <tr><td>X / B</td><td>Láser / cañón de iones</td></tr>
      <tr><td>Y</td><td>Interactuar (atracar / saltar)</td></tr>
      <tr><td>START / BACK</td><td>Pausa / carta estelar</td></tr>`;
    p.appendChild(tabla);
    p.appendChild(this.boton('VOLVER', onCerrar, 'mini'));
  }

  /* ================= PAUSA ================= */
  pausa(onContinuar: () => void, onGuardar: () => void, onOpciones: () => void, onSalir: () => void, onControles: () => void) {
    const p = this.pantalla();
    const t = document.createElement('div');
    t.className = 'pausa-titulo'; t.textContent = 'PAUSA';
    p.appendChild(t);
    const fila = document.createElement('div');
    fila.className = 'menu-botones';
    fila.append(
      this.boton('CONTINUAR', onContinuar, 'primario'),
      this.boton('GUARDAR PARTIDA', onGuardar),
      this.boton('OPCIONES', onOpciones),
      this.boton('CONTROLES', onControles),
      this.boton('ABANDONAR AL MENÚ', onSalir, 'peligro'),
    );
    p.appendChild(fila);
  }

  /* ================= MUERTE ================= */
  muerte(
    detalles: { multa: number; cargaPerdida: number; seguro: boolean; recuperado: number },
    stats: Estado['stats'], contratosCompletados: number, logros: Record<string, boolean>,
    onReaparecer: () => void,
  ) {
    const p = this.pantalla();
    const t = document.createElement('div');
    t.className = 'muerte-mensaje'; t.textContent = 'NAVE DESTRUIDA';
    const s = document.createElement('div');
    s.className = 'muerte-sub';
    s.innerHTML = `
      La cápsula de emergencia te ha salvado. La ley no.<br>
      Multa: <b style="color:var(--rojo)">−${formatear(detalles.multa)} cr</b> · Carga perdida: <b style="color:var(--rojo)">${detalles.cargaPerdida} u</b>
      ${detalles.seguro ? `<br><span style="color:var(--verde)">El seguro básico recupera ${formatear(detalles.recuperado)} cr de la carga.</span>` : ''}
      <br><span style="color:var(--texto-dim)">Reapareces atracado en la última estación.</span>`;
    p.append(t, s);

    // estadísticas de la partida + logros
    const caja = document.createElement('div');
    caja.className = 'muerte-stats';
    caja.innerHTML = `
      <div class="ms-titulo">TU HOJA DE SERVICIOS</div>
      <div class="ms-grid">
        <div>Tiempo de vuelo</div><b>${stats.minutosJugados} min</b>
        <div>Créditos ganados</div><b>${formatear(stats.creditosGanados)} cr</b>
        <div>Piratas cazados</div><b>${stats.piratasCazados}</b>
        <div>Contratos cobrados</div><b>${contratosCompletados}</b>
        <div>Capturados vivos</div><b>${stats.contratosVivos}</b>
        <div>Logros</div><b>${Object.keys(logros).length}/${LOGROS.length}</b>
      </div>
      <div class="ms-logros">${LOGROS.map(l =>
        `<span class="${logros[l.id] ? 'desbloqueado' : 'pendiente'}">${logros[l.id] ? '★' : '☆'} ${l.nombre}</span>`).join('')}
      </div>`;
    p.appendChild(caja);
    p.appendChild(this.boton('REAPARECER', onReaparecer, 'primario'));
  }

  /* ================= TRANSICIÓN DE SALTO ================= */
  salto(destino: string) {
    const el = document.getElementById('salto')!;
    el.classList.remove('hidden');
    const tunel = document.getElementById('salto-tunel')!;
    tunel.style.animation = 'none';
    void tunel.offsetWidth;
    tunel.style.animation = '';
    const txt = document.getElementById('salto-txt')!;
    txt.style.animation = 'none';
    void txt.offsetWidth;
    txt.style.animation = '';
    txt.textContent = `SALTANDO A ${destino.toUpperCase()}`;
    setTimeout(() => el.classList.add('hidden'), 5000);
  }
}

export type { Estado };
