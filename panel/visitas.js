'use strict';
/* Pestaña «Visitas» del panel: lee /api/estadisticas y lo muestra en tarjetas, una gráfica por día y listas.
   Usa $, el, pedir y aviso de panel.js. Una sola serie por gráfica, en coral (validado contra el fondo blanco). */
(function () {
  let dias = 30;
  const NUM = (n) => Number(n || 0).toLocaleString('es-CO');
  const paisNombre = (() => { try { const d = new Intl.DisplayNames(['es'], { type: 'region' }); return (c) => (c === '??' ? 'Sin dato' : d.of(c) || c); } catch { return (c) => c; } })();
  const idiomaNombre = (() => { try { const d = new Intl.DisplayNames(['es'], { type: 'language' }); return (c) => (c === '??' ? 'Sin dato' : d.of(c) || c); } catch { return (c) => c; } })();
  const bandera = (c) => (/^[A-Z]{2}$/.test(c) ? String.fromCodePoint(...[...c].map((x) => 0x1f1a5 + x.charCodeAt(0))) + ' ' : '');
  const tiempo = (s) => (s >= 60 ? `${Math.floor(s / 60)} min ${s % 60} s` : `${s} s`);
  const ACCIONES = {
    whatsapp: 'Le escribieron por WhatsApp', formulario: 'Abrieron un formulario', copiar_cuenta: 'Copiaron una cuenta para donar', apadrinar: 'Eligieron un plan de padrino',
    compartir: 'Compartieron el sitio', carrito: 'Agregaron al carrito', pedido: 'Enviaron un pedido', rifa: 'Reservaron números de rifa', articulo: 'Leyeron un artículo',
    buscar: 'Usaron el buscador', red: 'Fueron a una red social', animal: 'Tocaron a un animalito', correo: 'Abrieron el correo',
  };
  const FORMS = { adopcion: 'Adopción', donacion: 'Donación en especie', hogar: 'Hogar de paso', voluntarios: 'Voluntariado' };
  const SEMANA = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];

  function nombrePagina(p) {
    const fijas = { '/': 'Inicio', '/adopta': 'Adopta', '/ayudar': 'Cómo ayudar', '/tienda': 'Tienda', '/rifas': 'Rifas', '/nosotros': 'Nosotros' };
    if (fijas[p]) return fijas[p];
    const c = ((typeof datos !== 'undefined' && datos && datos.consejos) || []).find((x) => '/' + String(x.titulo).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') === p);
    return c ? 'Artículo: ' + c.titulo : p;
  }

  // Lista con barras: el número siempre escrito al lado (el color no es la única pista).
  function lista(titulo, filas, opc = {}) {
    const caja = el('article', { class: 'tarjeta est-lista' + (opc.ancho ? ' ancho' : '') }, el('h3', {}, titulo));
    if (opc.ayuda) caja.append(el('p', { class: 'est-ayuda' }, opc.ayuda));
    if (!filas || !filas.length) { caja.append(el('p', { class: 'est-vacio' }, opc.vacio || 'Todavía no hay datos.')); return caja; }
    const max = Math.max(...filas.map((f) => f[1]));
    const total = filas.reduce((a, f) => a + f[1], 0);
    for (const [k, n] of filas) {
      const barra = el('i');
      barra.style.width = Math.max(2, (n / max) * 100) + '%';
      caja.append(el('div', { class: 'est-fila', title: `${n} (${Math.round((n / total) * 100)} %)` },
        el('span', { class: 'est-nombre' }, opc.nombre ? opc.nombre(k) : k), el('span', { class: 'est-barra' }, barra), el('b', {}, NUM(n))));
    }
    return caja;
  }

  // Columnas (una serie). Tooltip al pasar el mouse o tocar.
  function columnas(titulo, puntos, opc = {}) {
    const caja = el('article', { class: 'tarjeta est-graf ancho' }, el('h3', {}, titulo));
    if (opc.ayuda) caja.append(el('p', { class: 'est-ayuda' }, opc.ayuda));
    const W = Math.round(Math.min(900, Math.max(320, window.innerWidth - 70))), H = W < 600 ? 170 : 200, M = { l: 34, r: 8, t: 10, b: 24 };
    const max = Math.max(1, ...puntos.map((p) => p.valor));
    const paso = Math.pow(10, Math.floor(Math.log10(max)));
    const tope = Math.ceil(max / paso) * paso || 1;
    const ns = 'http://www.w3.org/2000/svg';
    const S = (tag, a) => { const n = document.createElementNS(ns, tag); for (const [k, v] of Object.entries(a)) n.setAttribute(k, v); return n; };
    const svg = S('svg', { viewBox: `0 0 ${W} ${H}`, class: 'est-svg', role: 'img', 'aria-label': titulo });
    const ancho = (W - M.l - M.r) / puntos.length;
    const alto = H - M.t - M.b;
    for (const f of [0, 0.5, 1]) {
      const y = M.t + alto * (1 - f);
      svg.append(S('line', { x1: M.l, x2: W - M.r, y1: y, y2: y, class: 'est-grid' }));
      const t = S('text', { x: M.l - 6, y: y + 4, 'text-anchor': 'end', class: 'est-eje' }); t.textContent = NUM(Math.round(tope * f)); svg.append(t);
    }
    const tip = el('div', { class: 'est-tip', hidden: true });
    const cada = Math.ceil(puntos.length / (W < 600 ? 5 : 10));
    puntos.forEach((p, i) => {
      const bw = Math.min(24, Math.max(2, ancho - 2));
      const h = (p.valor / tope) * alto;
      const x = M.l + i * ancho + (ancho - bw) / 2;
      const r = Math.min(4, bw / 2, h);
      const y0 = M.t + alto, y1 = y0 - h;
      if (h > 0) svg.append(S('path', { class: 'est-col', d: `M${x},${y0}V${y1 + r}Q${x},${y1} ${x + r},${y1}H${x + bw - r}Q${x + bw},${y1} ${x + bw},${y1 + r}V${y0}Z` }));
      if (p.corto && (i % cada === 0 || puntos.length <= 24)) { const t = S('text', { x: x + bw / 2, y: H - 6, 'text-anchor': 'middle', class: 'est-eje' }); t.textContent = p.corto; svg.append(t); }
      const zona = S('rect', { x: M.l + i * ancho, y: M.t, width: ancho, height: alto, class: 'est-hit', tabindex: 0 });
      const ver = () => { tip.replaceChildren(el('b', {}, p.etiqueta), ...p.detalle.map((d) => el('span', {}, d))); tip.hidden = false;
        const pct = ((M.l + i * ancho + ancho / 2) / W) * 100;
        if (pct > 50) { tip.style.left = 'auto'; tip.style.right = (100 - pct) + '%'; } else { tip.style.right = 'auto'; tip.style.left = pct + '%'; } };
      zona.addEventListener('mouseenter', ver); zona.addEventListener('focus', ver); zona.addEventListener('click', ver);
      zona.addEventListener('mouseleave', () => (tip.hidden = true)); zona.addEventListener('blur', () => (tip.hidden = true));
      svg.append(zona);
    });
    const marco = el('div', { class: 'est-marco' }, svg, tip);
    const tabla = el('table', {}, el('thead', {}, el('tr', {}, el('th', {}, opc.colNombre || 'Fecha'), ...(opc.columnas || ['Valor']).map((c) => el('th', {}, c)))),
      el('tbody', {}, puntos.map((p) => el('tr', {}, el('td', {}, p.etiqueta), ...p.tabla.map((v) => el('td', {}, NUM(v)))))));
    caja.append(marco, el('details', { class: 'est-tabla' }, el('summary', {}, 'Ver como tabla'), tabla));
    return caja;
  }

  function tarjeta(valor, nombre, ayuda) {
    return el('div', { class: 'est-dato' }, el('b', {}, valor), el('span', {}, nombre), ayuda ? el('small', {}, ayuda) : null);
  }

  function enlaces() {
    const base = 'https://fundacionramonapets.org/';
    const items = [['Bio de Instagram', 'instagram', 'bio'], ['Publicaciones de Facebook', 'facebook', 'publicacion'], ['Bio de TikTok', 'tiktok', 'bio'],
      ['Estados y grupos de WhatsApp', 'whatsapp', 'mensaje'], ['Código QR (afiches, eventos)', 'qr', 'impreso']];
    return el('article', { class: 'tarjeta ancho' }, el('h3', {}, 'Enlaces para tus redes'),
      el('p', { class: 'est-ayuda' }, 'Usa estos enlaces en vez del normal y aquí sabrás exactamente de qué red llegó cada persona. Instagram y WhatsApp casi nunca lo dicen solos.'),
      ...items.map(([n, src, med]) => {
        const url = `${base}?utm_source=${src}&utm_medium=${med}`;
        return el('div', { class: 'est-enlace' }, el('span', {}, n), el('code', {}, url),
          el('button', { type: 'button', class: 'btn sec peq', onclick: async () => { try { await navigator.clipboard.writeText(url); aviso('Enlace copiado'); } catch { prompt('Copia el enlace:', url); } } }, 'Copiar'));
      }));
  }

  async function pintar() {
    const zona = el('div', { class: 'est' });
    const periodos = [[1, 'Hoy'], [7, '7 días'], [30, '30 días'], [90, '3 meses'], [365, '1 año']];
    const barra = el('div', { class: 'est-periodo', role: 'group', 'aria-label': 'Periodo' }, periodos.map(([d, n]) =>
      el('button', { type: 'button', class: 'btn sec peq', 'aria-pressed': String(d === dias), onclick: async () => { dias = d; const nuevo = await pintar(); zona.replaceWith(nuevo); } }, n)));
    zona.append(barra, el('p', { class: 'est-cargando' }, 'Cargando…'));
    let r;
    try { r = await pedir('GET', '/api/estadisticas?dias=' + dias); }
    catch (e) { zona.lastChild.textContent = e.message; return zona; }
    zona.lastChild.remove();
    const t = r.totales;
    zona.append(el('p', { class: 'est-ayuda' }, `Del ${new Date(r.desde + 'T12:00').toLocaleDateString('es-CO', { dateStyle: 'long' })} al ${new Date(r.hasta + 'T12:00').toLocaleDateString('es-CO', { dateStyle: 'long' })}. Tus propias visitas con el panel abierto no se cuentan.`));
    zona.append(el('div', { class: 'est-datos' },
      tarjeta(NUM(t.visitantes), 'Visitantes', 'Personas distintas cada día'),
      tarjeta(NUM(t.vistas), 'Páginas vistas'),
      tarjeta(NUM(t.contactos), 'Contactos', 'WhatsApp, formularios, padrinos, pedidos y rifas'),
      tarjeta(t.visitantes ? Math.round((t.contactaron / t.visitantes) * 100) + ' %' : '—', 'Visitantes que te contactaron', 'Por WhatsApp, formulario, pedido o rifa'),
      tarjeta(tiempo(t.tiempoMedio), 'Tiempo promedio por página'),
      tarjeta(String(t.paginasPorVisitante).replace('.', ','), 'Páginas por visitante'),
      tarjeta(t.rebote + ' %', 'Se fueron sin hacer nada', 'Vieron una sola página'),
      tarjeta(NUM(t.nuevos), 'Llegaron por primera vez'),
    ));

    if (dias > 1) {
      zona.append(columnas('Visitantes por día', r.porDia.map((d) => {
        const f = new Date(d.fecha + 'T12:00');
        return { valor: d.visitantes, corto: f.toLocaleDateString('es-CO', { day: 'numeric', month: 'short' }).replace('.', ''),
          etiqueta: f.toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' }),
          detalle: [`${NUM(d.visitantes)} visitantes`, `${NUM(d.vistas)} páginas vistas`, `${NUM(d.contactos)} contactos`], tabla: [d.visitantes, d.vistas, d.contactos] };
      }), { columnas: ['Visitantes', 'Páginas vistas', 'Contactos'] }));
    }
    zona.append(columnas('A qué hora entran', r.horas.map((n, h) => ({ valor: n, corto: h % 3 === 0 ? h + 'h' : '', etiqueta: `De ${h}:00 a ${h}:59`, detalle: [`${NUM(n)} visitantes`], tabla: [n] })),
      { ayuda: 'Hora de Colombia. Publica en redes un poco antes de las horas más altas.', colNombre: 'Hora', columnas: ['Visitantes'] }));

    const g = el('div', { class: 'est-rejilla' });
    g.append(
      lista('¿De dónde llegan?', r.tipos, { ayuda: 'Buscadores, redes sociales, agentes de IA o directo (enlace escrito o compartido por WhatsApp).' }),
      lista('Sitios, redes y apps', r.fuentes),
      lista('Qué hacen en el sitio', r.acciones, { nombre: (k) => ACCIONES[k] || k }),
      lista('Formularios que abren', r.formularios, { nombre: (k) => FORMS[k] || k }),
      lista('Desde dónde escriben por WhatsApp', r.whatsapp, { nombre: (k) => ({ dona: 'Dona', apadrina: 'Apadrina', especie: 'Donar alimento', tienda: 'Tienda', contacto: 'Pie de página', inicio: 'Inicio', adopta: 'Adopta' }[k] || k || 'Otro') }),
      lista('Páginas más vistas', r.paginas, { nombre: nombrePagina }),
      lista('Por dónde entran', r.entradas, { nombre: nombrePagina, ayuda: 'La primera página que ven.' }),
      lista('Animalitos que más tocan', r.animales),
      lista('Productos que agregan al carrito', r.carrito),
      lista('Cuentas que copian para donar', r.cuentas),
      lista('Artículos que leen', r.articulos),
      lista('Qué buscan en el buscador', r.busquedas, { vacio: 'Nadie ha usado el buscador todavía.' }),
      lista('Redes que visitan desde el sitio', r.redes),
      lista('Campañas', r.campanas, { vacio: 'Aparecen cuando usas los «Enlaces para tus redes» de abajo.' }),
      lista('Países', r.paises, { nombre: (c) => bandera(c) + paisNombre(c) }),
      lista('Ciudades', r.ciudades, { vacio: 'La ciudad aparecerá cuando se active en Cloudflare la opción de ubicación del visitante.' }),
      lista('Dispositivos', r.dispositivos),
      lista('Sistemas', r.sistemas),
      lista('Navegadores y apps', r.navegadores, { ayuda: '«App de Instagram» o «App de Facebook» son personas que abrieron el enlace desde esa app.' }),
      lista('Idiomas del teléfono', r.idiomas, { nombre: idiomaNombre }),
      lista('Tamaño de pantalla', r.pantallas),
      lista('Días de la semana', r.semana.map((n, i) => [SEMANA[i], n]).filter((x) => x[1])),
      lista('Agentes de IA que leyeron el sitio', r.ia, { ayuda: 'ChatGPT, Claude, Perplexity, Gemini… Cuando leen el sitio, pueden recomendar la fundación.', vacio: 'Todavía ninguno. Es normal las primeras semanas.' }),
      lista('Buscadores y robots', r.robots),
      lista('Enlace compartido en chats', r.compartido, { ayuda: 'Cada vez que alguien pega el enlace en WhatsApp, Facebook o Telegram, la app pide la vista previa.' }),
      lista('Páginas que leen Google y la IA', r.robotsPaginas, { nombre: nombrePagina }),
    );
    zona.append(g, enlaces());
    return zona;
  }

  window.__pintarVisitas = pintar;
})();
