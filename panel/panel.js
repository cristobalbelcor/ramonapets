'use strict';
/* Panel de Ramona Pets: edita datos/datos.json (lo mismo que antes vivía en data.js). */
const $ = (s, r = document) => r.querySelector(s);
const el = (tag, props = {}, ...hijos) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'class') n.className = v;
    else if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v !== undefined && v !== null && v !== false) n.setAttribute(k, v === true ? '' : v);
  }
  for (const h of hijos.flat()) if (h !== null && h !== undefined && h !== false) n.append(h.nodeType ? h : String(h));
  return n;
};

let versionDatos = '';   // ETag de lo que se cargó: el servidor rechaza guardar encima de algo más nuevo
async function pedir(metodo, url, cuerpo, tipo = 'application/json', extra = {}) {
  const r = await fetch(url, {
    method: metodo, credentials: 'same-origin',
    headers: { 'X-Panel': '1', ...(cuerpo !== undefined ? { 'Content-Type': tipo } : {}), ...extra },
    body: cuerpo === undefined ? undefined : tipo === 'application/json' ? JSON.stringify(cuerpo) : cuerpo,
  });
  const j = await r.json().catch(() => ({}));
  if (url === '/api/contenido' && r.headers.get('ETag')) versionDatos = r.headers.get('ETag');
  if (r.status === 401 && url !== '/api/entrar') { mostrarEntrar(); throw new Error(j.error || 'Tienes que entrar de nuevo.'); }
  if (!r.ok) throw Object.assign(new Error(j.error || 'No se pudo completar.'), { status: r.status });
  return j;
}

let avisoT;
function aviso(texto) {
  const a = $('#aviso');
  a.textContent = texto; a.hidden = false;
  clearTimeout(avisoT); avisoT = setTimeout(() => (a.hidden = true), 3500);
}

// ── Qué se edita y cómo ──
const ETIQUETAS = {
  nombre: 'Nombre', especie: 'Especie', tipo: 'Cómo se muestra (Perro, Gata…)', foto: 'Foto', img: 'Imagen', estado: 'Estado',
  edad: 'Edad', texto: 'Su historia', cat: 'Categoría', detalle: 'Descripción', precio: 'Precio (pesos)', destacado: 'Destacado en el inicio',
  id: 'Código interno', ref: 'Referencia', agotado: 'Agotado', nota_agotado: 'Mensaje cuando está agotado', titulo: 'Título', premio: 'Premio', valor: 'Valor del número (pesos)', fecha: 'Cuándo juega',
  vendidos: 'Números vendidos', total: 'Cantidad de números', monto: 'Monto al mes (pesos)', que: 'Qué cubre',
  pre: 'Texto pequeño', t: 'Título', d: 'Descripción', ir: 'Lleva a (enlace)', color: 'Color', tag: 'Etiqueta',
  resumen: 'Resumen', cuerpo: 'Texto completo (admite HTML)', banco: 'Banco', numero: 'Número que se muestra', copiar: 'Número para copiar (sin espacios)',
  whatsapp: 'WhatsApp (con 57, sin espacios)', telefono: 'Teléfono que se muestra', correo: 'Correo', instagram: 'Instagram',
  facebook: 'Facebook', threads: 'Threads', tiktok: 'TikTok', adopcion: 'Formulario de adopción', donacion: 'Formulario de donación',
  hogar: 'Formulario de hogar de paso', voluntarios: 'Formulario de voluntarios', pendiente: 'Lo que falta por pagar (pesos)',
};
const AYUDA_CAMPO = {
  precio: 'Déjalo vacío para que diga «Pregunta el precio».',
  monto: 'Vacío = «aporta lo que puedas».',
  vendidos: 'Separados por coma: 3, 15, 42',
  cat: 'Escríbela igual que en «Categorías» (Medias, Camisetas…).',
  pendiente: 'Al bajarlo, la barra muestra cuánto se ha reunido.',
  nota_agotado: 'Opcional, por ejemplo «Vuelve en enero». Solo se ve si está marcado como agotado.',
  ref: 'Se pone sola. Es el código que le llega a la fundación en el pedido de WhatsApp; cada estilo debe tener la suya.',
  id: 'Se llena solo. No lo cambies si ya hay pedidos con este producto.',
};
const NUMEROS = new Set(['precio', 'monto', 'valor', 'total', 'pendiente']);
const TEXTOS_LARGOS = new Set(['texto', 'detalle', 'resumen', 'que']);
const OPCIONES = {
  estado: [['hogar', 'Busca hogar'], ['ayuda', 'Necesita ayuda']],
  especie: [['perro', 'Perro'], ['gato', 'Gato']],
};

const SECCIONES = [
  { id: 'visitas', nombre: 'Visitas', ayuda: 'Cuánta gente visita el sitio, de dónde llega y qué hace. Sin cookies: no se guarda quién es cada persona.' },
  { id: 'animales', nombre: 'Animalitos', ayuda: 'Los rescatados que salen en «Adopta». El orden de aquí es el orden del sitio.',
    titulo: (x) => x.nombre || 'Sin nombre', plantilla: () => ({ nombre: '', especie: 'perro', tipo: 'Perro', foto: '', estado: 'hogar', edad: '', texto: '' }) },
  { id: 'productos', nombre: 'Tienda', ayuda: 'Productos de la tienda con causa: fotos, precios y descripción.',
    titulo: (x) => x.nombre || 'Sin nombre', plantilla: () => ({ id: '', ref: '', nombre: '', cat: '', foto: '', detalle: '', precio: null, destacado: false, agotado: false, nota_agotado: '' }) },
  { id: 'categorias', nombre: 'Categorías', ayuda: 'Los círculos de la tienda. El nombre debe ser igual a la «Categoría» de los productos.',
    titulo: (x) => x.cat || 'Sin nombre', plantilla: () => ({ cat: '', img: '' }) },
  { id: 'rifas', nombre: 'Rifas', ayuda: 'Si no hay ninguna, el sitio dice que están preparando la próxima.',
    titulo: (x) => x.titulo || 'Rifa nueva', plantilla: () => ({ titulo: '', premio: '', valor: 10000, fecha: '', foto: '', vendidos: [], total: 100 }) },
  { id: 'deuda', nombre: 'Deuda veterinaria', ayuda: 'La barra de la meta en «Dona».' },
  { id: 'padrinos', nombre: 'Apadrinar', ayuda: 'Los planes de apadrinamiento.',
    titulo: (x) => (x.monto ? '$' + Number(x.monto).toLocaleString('es-CO') : 'Monto libre'), plantilla: () => ({ monto: null, que: '' }) },
  { id: 'consejos', nombre: 'Consejos', ayuda: 'Los artículos cortos.',
    titulo: (x) => x.titulo || 'Sin título', plantilla: () => ({ tag: '', titulo: '', foto: '', resumen: '', cuerpo: '' }) },
  { id: 'historias', nombre: 'Finales felices', ayuda: 'Fotos de familias con su peludo adoptado.' },
  { id: 'formas', nombre: 'Formas de ayudar', ayuda: 'Las tarjetas «Quiero…» del inicio.',
    titulo: (x) => `${x.pre || ''} ${x.t || ''}`.trim() || 'Sin título', plantilla: () => ({ pre: 'Quiero', t: '', d: '', img: '', ir: '#ayudar', color: '#F8C48C' }) },
  { id: 'cuentas', nombre: 'Cuentas', ayuda: 'Las cuentas para donar.',
    titulo: (x) => x.banco || 'Cuenta', plantilla: () => ({ banco: '', detalle: '', numero: '', copiar: '' }) },
  { id: 'contacto', nombre: 'Contacto y redes', ayuda: 'WhatsApp, correo, redes sociales y formularios de Google.' },
  { id: 'historial', nombre: 'Historial', ayuda: 'Cada vez que guardas queda una copia de cómo estaba antes. Si algo se dañó, restaura una.' },
];

// ── Estado ──
let datos = null;      // lo que se está editando
let original = '';     // como está guardado
let actual = 'visitas';

function sucio() { return JSON.stringify(datos) !== original; }
function marcar() {
  const s = sucio();
  $('#barraGuardar').classList.toggle('sucio', s);
  $('#estado').textContent = s ? 'Tienes cambios sin guardar' : 'Sin cambios';
  $('#guardar').disabled = !s;
  $('#descartar').disabled = !s;
}
window.addEventListener('beforeunload', (e) => { if (datos && sucio()) e.preventDefault(); });

// ── Fotos ──
// Cada sección muestra las fotos con una forma fija en el sitio (ancho / alto). Al subir, la foto se recorta
// a esa forma (la persona elige el encuadre) y se guarda a un tamaño fijo: así nunca se ve gigante ni deformada.
const ASPECTO = { productos: 1, categorias: 1, formas: 1, rifas: 1, historias: 1, animales: 4 / 3, consejos: 16 / 9 };
const ANCHO_SALIDA = 1200;

async function aBlob(canvas) {
  const w = await new Promise((ok) => canvas.toBlob(ok, 'image/webp', 0.85));
  if (w && w.type === 'image/webp') return w;
  return new Promise((ok) => canvas.toBlob(ok, 'image/jpeg', 0.85));
}

// Recuadro para acomodar la foto: arrastrar para mover, barra para acercar. Devuelve un Blob o null.
function encuadrar(bmp, aspecto) {
  return new Promise((listo) => {
    const anchoVista = Math.min(460, window.innerWidth - 64);
    const altoVista = Math.round(anchoVista / aspecto);
    const lienzo = el('canvas', { width: anchoVista, height: altoVista, class: 'lienzo' });
    const ctx = lienzo.getContext('2d');
    const cubre = Math.max(anchoVista / bmp.width, altoVista / bmp.height); // escala mínima que llena el recuadro
    let zoom = 1, x = 0, y = 0;                                              // x, y = esquina de la foto en el recuadro
    const escala = () => cubre * zoom;
    const limitar = () => {
      const w = bmp.width * escala(), h = bmp.height * escala();
      x = Math.min(0, Math.max(anchoVista - w, x));
      y = Math.min(0, Math.max(altoVista - h, y));
    };
    const dibujar = () => { limitar(); ctx.clearRect(0, 0, anchoVista, altoVista); ctx.drawImage(bmp, x, y, bmp.width * escala(), bmp.height * escala()); };
    // empieza centrada
    x = (anchoVista - bmp.width * cubre) / 2; y = (altoVista - bmp.height * cubre) / 2;

    let arrastre = null;
    lienzo.addEventListener('pointerdown', (e) => { arrastre = { px: e.clientX, py: e.clientY, x, y }; lienzo.setPointerCapture(e.pointerId); });
    lienzo.addEventListener('pointermove', (e) => { if (!arrastre) return; x = arrastre.x + e.clientX - arrastre.px; y = arrastre.y + e.clientY - arrastre.py; dibujar(); });
    lienzo.addEventListener('pointerup', () => { arrastre = null; });
    lienzo.addEventListener('pointercancel', () => { arrastre = null; });

    const barra = el('input', { type: 'range', min: '1', max: '3', step: '0.01', value: '1', 'aria-label': 'Acercar' });
    barra.addEventListener('input', () => {
      // acerca hacia el centro del recuadro
      const cx = anchoVista / 2, cy = altoVista / 2, antes = escala();
      zoom = Number(barra.value);
      x = cx - (cx - x) * escala() / antes; y = cy - (cy - y) * escala() / antes;
      dibujar();
    });

    const cerrar = (resultado) => { dlg.close(); dlg.remove(); listo(resultado); };
    const dlg = el('dialog', { class: 'encuadre' },
      el('h2', {}, 'Acomoda la foto'),
      el('p', { class: 'ayuda' }, 'Así se va a ver en el sitio. Arrastra la foto para moverla y usa la barra para acercarla.'),
      lienzo,
      el('label', { class: 'zoom' }, el('span', {}, '−'), barra, el('span', {}, '+')),
      el('div', { class: 'encuadre-botones' },
        el('button', { type: 'button', class: 'btn sec', onclick: () => cerrar(null) }, 'Cancelar'),
        el('button', { type: 'button', class: 'btn', onclick: async () => {
          const salida = el('canvas', { width: ANCHO_SALIDA, height: Math.round(ANCHO_SALIDA / aspecto) });
          const f = ANCHO_SALIDA / anchoVista;
          const c2 = salida.getContext('2d');
          c2.imageSmoothingQuality = 'high';
          c2.drawImage(bmp, x * f, y * f, bmp.width * escala() * f, bmp.height * escala() * f);
          cerrar(await aBlob(salida));
        } }, 'Usar esta foto')));
    dlg.addEventListener('cancel', (e) => { e.preventDefault(); cerrar(null); });
    document.body.append(dlg);
    dlg.showModal();
    dibujar();
  });
}

function elegirFoto(alListo, aspecto = 1) {
  const inp = el('input', { type: 'file', accept: 'image/*' });
  inp.addEventListener('change', async () => {
    const f = inp.files[0];
    if (!f) return;
    let bmp;
    try { bmp = await createImageBitmap(f); }
    catch { aviso('No se pudo abrir esa foto. Prueba con una JPG o PNG.'); return; }
    const blob = await encuadrar(bmp, aspecto);
    if (!blob) return;
    aviso('Subiendo la foto…');
    try { const r = await pedir('POST', '/api/foto', blob, blob.type); alListo(r.ruta); aviso('Foto lista. Recuerda guardar.'); }
    catch (e) { aviso(e.message); }
  });
  inp.click();
}
const src = (ruta) => (!ruta ? '' : /^https?:/.test(ruta) ? ruta : '/' + ruta.replace(/^\/+/, ''));

// ── Campos ──
function campo(obj, clave, alCambiar, aspecto = 1) {
  const v = obj[clave];
  const etiqueta = ETIQUETAS[clave] || clave;
  const ayuda = AYUDA_CAMPO[clave] ? el('small', {}, AYUDA_CAMPO[clave]) : null;
  const cambio = (nv) => { obj[clave] = nv; marcar(); if (alCambiar) alCambiar(); };

  if (clave === 'foto' || clave === 'img') {
    // la miniatura tiene la misma forma que en el sitio
    const vista = () => { const v = obj[clave] ? el('img', { src: src(obj[clave]), alt: '' }) : el('div', { class: 'vacia' }, 'Sin foto'); v.style.aspectRatio = String(aspecto); return v; };
    const caja = el('div', { class: 'foto' });
    const pintar = () => {
      caja.replaceChildren(vista(), el('button', { type: 'button', class: 'btn sec peq', onclick: () => elegirFoto((r) => { cambio(r); pintar(); }, aspecto) }, obj[clave] ? 'Cambiar foto' : 'Subir foto'));
    };
    pintar();
    return el('div', { class: 'campo' }, el('span', {}, etiqueta), caja);
  }
  if (typeof v === 'boolean' || clave === 'destacado') {
    return el('label', { class: 'campo check' }, el('input', { type: 'checkbox', checked: Boolean(v), onchange: (e) => cambio(e.target.checked) }), el('span', {}, etiqueta));
  }
  if (OPCIONES[clave]) {
    const s = el('select', { onchange: (e) => cambio(e.target.value) },
      OPCIONES[clave].map(([val, txt]) => el('option', { value: val, selected: val === v }, txt)));
    return el('label', { class: 'campo' }, el('span', {}, etiqueta), s);
  }
  if (NUMEROS.has(clave) || typeof v === 'number') {
    const i = el('input', { type: 'text', inputmode: 'numeric', value: v === null || v === undefined ? '' : Number(v).toLocaleString('es-CO'),
      onchange: (e) => {
        const limpio = e.target.value.replace(/[^\d]/g, '');
        const n = limpio === '' ? null : Number(limpio);
        e.target.value = n === null ? '' : n.toLocaleString('es-CO');
        cambio(n);
      } });
    return el('label', { class: 'campo' }, el('span', {}, etiqueta), i, ayuda);
  }
  if (clave === 'vendidos') {
    const i = el('input', { type: 'text', value: (v || []).join(', '),
      onchange: (e) => cambio(e.target.value.split(/[^\d]+/).filter(Boolean).map(Number)) });
    return el('label', { class: 'campo ancho' }, el('span', {}, etiqueta), i, ayuda);
  }
  if (clave === 'color') {
    return el('label', { class: 'campo' }, el('span', {}, etiqueta), el('input', { type: 'color', value: v || '#F8C48C', oninput: (e) => cambio(e.target.value) }));
  }
  if (clave === 'cuerpo' || TEXTOS_LARGOS.has(clave)) {
    const t = el('textarea', { oninput: (e) => cambio(e.target.value), rows: clave === 'cuerpo' ? 10 : 4 });
    t.value = v || '';
    return el('label', { class: 'campo ancho' }, el('span', {}, etiqueta), t, ayuda);
  }
  if (v !== null && typeof v === 'object') return null; // objetos raros: no se tocan aquí
  return el('label', { class: 'campo' }, el('span', {}, etiqueta),
    el('input', { type: 'text', value: v ?? '', oninput: (e) => cambio(e.target.value) }), ayuda);
}

// Referencia corta y única para cada producto: RP-001, RP-002…
function siguienteRef(lista) {
  const max = lista.reduce((m, p) => Math.max(m, Number(/^RP-(\d+)$/.exec(p.ref || '')?.[1] || 0)), 0);
  return 'RP-' + String(max + 1).padStart(3, '0');
}
const slug = (t) => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// ── Secciones ──
function pintarLista(sec) {
  const lista = datos[sec.id];
  const zona = el('div');
  const pintar = () => {
    zona.replaceChildren();
    lista.forEach((item, i) => {
      const h3 = el('h3', {}, sec.titulo(item));
      const refrescarTitulo = () => {
        h3.textContent = sec.titulo(item);
        if (sec.id === 'productos' && item.nombre) {
          // el código del producto se arma solo con el nombre, sin repetirse
          const usados = new Set(lista.filter((o) => o !== item).map((o) => o.id));
          if (!item.id || item._idAuto) {
            let base = slug(item.nombre) || 'producto', id = base, n = 2;
            while (usados.has(id)) id = `${base}-${n++}`;
            item.id = id; item._idAuto = true;
          }
        }
      };
      const mover = (d) => { const j = i + d; [lista[i], lista[j]] = [lista[j], lista[i]]; marcar(); pintar(); };
      const campos = Object.keys(item).filter((k) => !k.startsWith('_') && !(sec.id === 'productos' && k === 'id')).map((k) => campo(item, k, refrescarTitulo, ASPECTO[sec.id] || 1));
      zona.append(el('article', { class: 'tarjeta' },
        el('div', { class: 'tarjeta-cab' }, h3,
          el('div', { class: 'acciones' },
            el('button', { type: 'button', class: 'icono', title: 'Subir', 'aria-label': 'Subir', disabled: i === 0, onclick: () => mover(-1) }, '↑'),
            el('button', { type: 'button', class: 'icono', title: 'Bajar', 'aria-label': 'Bajar', disabled: i === lista.length - 1, onclick: () => mover(1) }, '↓'),
            el('button', { type: 'button', class: 'icono borrar', title: 'Quitar', 'aria-label': 'Quitar', onclick: () => {
              if (!confirm(`¿Quitar «${sec.titulo(item)}»? Se va del sitio cuando guardes.`)) return;
              lista.splice(i, 1); marcar(); pintar();
            } }, '✕'))),
        el('div', { class: 'campos' }, campos)));
    });
    zona.append(el('button', { type: 'button', class: 'btn agregar', onclick: () => {
      const nuevo = lista.length && sec.id !== 'rifas' ? vaciar(lista[0], sec.plantilla()) : sec.plantilla();
      if (sec.id === 'productos') { nuevo._idAuto = true; nuevo.ref = siguienteRef(lista); }
      lista.push(nuevo); marcar(); pintar();
      zona.lastElementChild.previousElementSibling?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } }, '+ Agregar'));
  };
  pintar();
  return zona;
}
// Copia vacía con las mismas claves que los demás (por si hay campos que la plantilla no tiene).
function vaciar(modelo, plantilla) {
  const o = {};
  for (const [k, v] of Object.entries(modelo)) {
    if (k.startsWith('_')) continue;
    o[k] = k in plantilla ? plantilla[k] : typeof v === 'number' ? null : typeof v === 'boolean' ? false : Array.isArray(v) ? [] : '';
  }
  return o;
}

function pintarHistorias() {
  const lista = datos.historias;
  const zona = el('div');
  const pintar = () => {
    zona.replaceChildren(el('div', { class: 'galeria' }, lista.map((ruta, i) => el('div', { class: 'item' },
      el('img', { src: src(ruta), alt: '' }),
      el('div', { class: 'acciones' },
        el('button', { type: 'button', class: 'icono', 'aria-label': 'Antes', disabled: i === 0, onclick: () => { [lista[i - 1], lista[i]] = [lista[i], lista[i - 1]]; marcar(); pintar(); } }, '←'),
        el('button', { type: 'button', class: 'icono', 'aria-label': 'Después', disabled: i === lista.length - 1, onclick: () => { [lista[i + 1], lista[i]] = [lista[i], lista[i + 1]]; marcar(); pintar(); } }, '→'),
        el('button', { type: 'button', class: 'icono borrar', 'aria-label': 'Quitar', onclick: () => { if (confirm('¿Quitar esta foto?')) { lista.splice(i, 1); marcar(); pintar(); } } }, '✕'))))),
    el('button', { type: 'button', class: 'btn agregar', onclick: () => elegirFoto((r) => { lista.push(r); marcar(); pintar(); }, ASPECTO.historias) }, '+ Agregar foto'));
  };
  pintar();
  return zona;
}

function pintarContacto() {
  const claves = Object.keys(datos).filter((k) => typeof datos[k] === 'string');
  const forms = datos.forms && typeof datos.forms === 'object'
    ? el('article', { class: 'tarjeta' }, el('h3', {}, 'Formularios de Google'), el('div', { class: 'campos' }, Object.keys(datos.forms).map((k) => campo(datos.forms, k))))
    : null;
  return el('div', {}, el('article', { class: 'tarjeta' }, el('h3', {}, 'Contacto y redes'), el('div', { class: 'campos' }, claves.map((k) => campo(datos, k)))), forms);
}

async function pintarHistorial() {
  const zona = el('div', { class: 'tarjeta' }, 'Cargando…');
  try {
    const lista = await pedir('GET', '/api/historial');
    if (!lista.length) { zona.textContent = 'Todavía no hay copias: se crean cuando guardas.'; return zona; }
    zona.replaceChildren(...lista.map((n) => {
      const [f, h] = n.split('_');
      const cuando = new Date(`${f}T${(h || '00-00-00').replace(/-/g, ':')}`).toLocaleString('es-CO', { dateStyle: 'long', timeStyle: 'short' });
      return el('div', { class: 'version' }, el('span', {}, `Como estaba el ${cuando}`),
        el('button', { type: 'button', class: 'btn sec peq', onclick: async () => {
          if (!confirm(`¿Dejar el sitio como estaba el ${cuando}? Lo de ahora también queda guardado en el historial.`)) return;
          try { await pedir('POST', '/api/historial/restaurar', { nombre: n }); await cargar(); aviso('Listo, se restauró.'); }
          catch (e) { aviso(e.message); }
        } }, 'Restaurar'));
    }));
  } catch (e) { zona.textContent = e.message; }
  return zona;
}

async function mostrar(id) {
  actual = id;
  const sec = SECCIONES.find((s) => s.id === id);
  for (const b of $('#menu').children) b.setAttribute('aria-current', String(b.dataset.id === id));
  const zona = $('#zona');
  zona.replaceChildren(el('h1', {}, sec.nombre), el('p', { class: 'ayuda' }, sec.ayuda));
  let cuerpo;
  if (id === 'visitas') cuerpo = await window.__pintarVisitas();
  else if (id === 'historial') cuerpo = await pintarHistorial();
  else if (id === 'contacto') cuerpo = pintarContacto();
  else if (id === 'historias') cuerpo = pintarHistorias();
  else if (id === 'deuda') {
    if (!datos.deuda) datos.deuda = { total: 0, pendiente: null };
    cuerpo = el('article', { class: 'tarjeta' }, el('div', { class: 'campos' }, ['total', 'pendiente'].map((k) => campo(datos.deuda, k))));
  } else if (Array.isArray(datos[id])) cuerpo = pintarLista(sec);
  else cuerpo = el('p', {}, 'Esta sección no existe en los datos.');
  zona.append(cuerpo);
  $('#barraGuardar').hidden = id === 'visitas' && !sucio();
  window.scrollTo(0, 0);
}

function limpiarInternos(o) {
  return JSON.parse(JSON.stringify(o, (k, v) => (k.startsWith('_') ? undefined : v)));
}

async function cargar() {
  const d = await pedir('GET', '/api/contenido');
  // Los productos viejos no traen estos campos: se completan para que se puedan editar.
  for (const p of d.productos || []) { if (!('agotado' in p)) p.agotado = false; if (!('nota_agotado' in p)) p.nota_agotado = ''; }
  for (const p of d.productos || []) if (!p.ref) p.ref = siguienteRef(d.productos);
  original = JSON.stringify(d);
  datos = JSON.parse(original);
  marcar();
  await mostrar(actual);
}

// ── Entrar / salir ──
function mostrarEntrar() { $('#panel').hidden = true; $('#entrar').hidden = false; $('#clave').focus(); }
async function mostrarPanel() {
  $('#entrar').hidden = true; $('#panel').hidden = false;
  $('#menu').replaceChildren(...SECCIONES.map((s) => el('button', { type: 'button', 'data-id': s.id, onclick: () => mostrar(s.id) }, s.nombre)));
  await cargar();
}

$('#formEntrar').addEventListener('submit', async (e) => {
  e.preventDefault();
  $('#errEntrar').textContent = '';
  try { await pedir('POST', '/api/entrar', { clave: $('#clave').value }); $('#clave').value = ''; await mostrarPanel(); }
  catch (err) { $('#errEntrar').textContent = err.message; }
});
$('#salir').addEventListener('click', async () => {
  if (sucio() && !confirm('Tienes cambios sin guardar. ¿Salir igual?')) return;
  await pedir('POST', '/api/salir', {}).catch(() => {});
  datos = null; mostrarEntrar();
});
$('#guardar').addEventListener('click', async () => {
  $('#guardar').disabled = true;
  try {
    const limpio = limpiarInternos(datos);
    await pedir('PUT', '/api/contenido', limpio, 'application/json', { 'If-Match': versionDatos });
    original = JSON.stringify(datos);
    marcar();
    aviso('Guardado. Ya se ve en el sitio.');
  } catch (e) {
    marcar();
    if (e.status === 409) {
      if (confirm(e.message + '\n\n¿Cargar lo último ahora? Lo que no guardaste se pierde.')) { await cargar(); aviso('Listo: ya ves lo último. Vuelve a hacer tu cambio.'); }
    } else aviso(e.message);
  }
});
$('#descartar').addEventListener('click', async () => {
  if (!confirm('¿Descartar los cambios que no has guardado?')) return;
  datos = JSON.parse(original); marcar(); await mostrar(actual);
});

pedir('GET', '/api/sesion').then((r) => (r.ok ? mostrarPanel() : mostrarEntrar())).catch(mostrarEntrar);
