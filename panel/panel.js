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

async function pedir(metodo, url, cuerpo, tipo = 'application/json') {
  const r = await fetch(url, {
    method: metodo, credentials: 'same-origin',
    headers: cuerpo !== undefined ? { 'X-Panel': '1', 'Content-Type': tipo } : { 'X-Panel': '1' },
    body: cuerpo === undefined ? undefined : tipo === 'application/json' ? JSON.stringify(cuerpo) : cuerpo,
  });
  const j = await r.json().catch(() => ({}));
  if (r.status === 401 && url !== '/api/entrar') { mostrarEntrar(); throw new Error(j.error || 'Tienes que entrar de nuevo.'); }
  if (!r.ok) throw new Error(j.error || 'No se pudo completar.');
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
let actual = 'animales';

function sucio() { return JSON.stringify(datos) !== original; }
function marcar() {
  const s = sucio();
  $('#barraGuardar').classList.toggle('sucio', s);
  $('#estado').textContent = s ? 'Tienes cambios sin guardar' : 'Sin cambios';
  $('#guardar').disabled = !s;
  $('#descartar').disabled = !s;
}
window.addEventListener('beforeunload', (e) => { if (datos && sucio()) e.preventDefault(); });

// ── Fotos: se achican en el navegador antes de subir (máx. 1600 px, WEBP) ──
async function subirFoto(archivo) {
  let cuerpo = archivo, tipo = archivo.type;
  try {
    const bmp = await createImageBitmap(archivo);
    const escala = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * escala); c.height = Math.round(bmp.height * escala);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise((ok) => c.toBlob(ok, 'image/webp', 0.85));
    if (blob && blob.type === 'image/webp') { cuerpo = blob; tipo = 'image/webp'; }
    else { const j = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.85)); if (j) { cuerpo = j; tipo = 'image/jpeg'; } }
  } catch { /* se sube tal cual */ }
  const r = await pedir('POST', '/api/foto', cuerpo, tipo);
  return r.ruta;
}
function elegirFoto(alListo) {
  const inp = el('input', { type: 'file', accept: 'image/*' });
  inp.addEventListener('change', async () => {
    const f = inp.files[0];
    if (!f) return;
    aviso('Subiendo la foto…');
    try { alListo(await subirFoto(f)); aviso('Foto lista. Recuerda guardar.'); }
    catch (e) { aviso(e.message); }
  });
  inp.click();
}
const src = (ruta) => (!ruta ? '' : /^https?:/.test(ruta) ? ruta : '/' + ruta.replace(/^\/+/, ''));

// ── Campos ──
function campo(obj, clave, alCambiar) {
  const v = obj[clave];
  const etiqueta = ETIQUETAS[clave] || clave;
  const ayuda = AYUDA_CAMPO[clave] ? el('small', {}, AYUDA_CAMPO[clave]) : null;
  const cambio = (nv) => { obj[clave] = nv; marcar(); if (alCambiar) alCambiar(); };

  if (clave === 'foto' || clave === 'img') {
    const vista = () => (obj[clave] ? el('img', { src: src(obj[clave]), alt: '' }) : el('div', { class: 'vacia' }, 'Sin foto'));
    const caja = el('div', { class: 'foto' });
    const pintar = () => {
      caja.replaceChildren(vista(), el('button', { type: 'button', class: 'btn sec peq', onclick: () => elegirFoto((r) => { cambio(r); pintar(); }) }, obj[clave] ? 'Cambiar foto' : 'Subir foto'));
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
      const campos = Object.keys(item).filter((k) => !k.startsWith('_') && !(sec.id === 'productos' && k === 'id')).map((k) => campo(item, k, refrescarTitulo));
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
    el('button', { type: 'button', class: 'btn agregar', onclick: () => elegirFoto((r) => { lista.push(r); marcar(); pintar(); }) }, '+ Agregar foto'));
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
  if (id === 'historial') cuerpo = await pintarHistorial();
  else if (id === 'contacto') cuerpo = pintarContacto();
  else if (id === 'historias') cuerpo = pintarHistorias();
  else if (id === 'deuda') {
    if (!datos.deuda) datos.deuda = { total: 0, pendiente: null };
    cuerpo = el('article', { class: 'tarjeta' }, el('div', { class: 'campos' }, ['total', 'pendiente'].map((k) => campo(datos.deuda, k))));
  } else if (Array.isArray(datos[id])) cuerpo = pintarLista(sec);
  else cuerpo = el('p', {}, 'Esta sección no existe en los datos.');
  zona.append(cuerpo);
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
    await pedir('PUT', '/api/contenido', limpio);
    original = JSON.stringify(datos);
    marcar();
    aviso('Guardado. Ya se ve en el sitio.');
  } catch (e) { aviso(e.message); marcar(); }
});
$('#descartar').addEventListener('click', async () => {
  if (!confirm('¿Descartar los cambios que no has guardado?')) return;
  datos = JSON.parse(original); marcar(); await mostrar(actual);
});

pedir('GET', '/api/sesion').then((r) => (r.ok ? mostrarPanel() : mostrarEntrar())).catch(mostrarEntrar);
