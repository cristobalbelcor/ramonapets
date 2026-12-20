'use strict';
/* Servidor de Ramona Pets: entrega el sitio y el panel escondido de Alejandra.
   Node 22, sin dependencias. El contenido editable vive en datos/datos.json (si no existe, se siembra con data.js).
   Variables: PORT (8156), RP_CLAVE_HASH (scrypt$sal$hash, en /etc/ramonapet.env). */
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const vm = require('node:vm');
const seo = require('./seo.js');
const stats = require('./estadisticas.js');

const RAIZ = __dirname;
const DATOS = path.join(RAIZ, 'datos');
const ARCH_DATOS = path.join(DATOS, 'datos.json');
const HISTORIAL = path.join(DATOS, 'historial');
const SUBIDAS = path.join(DATOS, 'subidas');
const ARCH_SESIONES = path.join(DATOS, 'sesiones.json');
const PUERTO = Number(process.env.PORT || 8156);
const CLAVE_HASH = process.env.RP_CLAVE_HASH || '';
const DIAS_SESION = 30;
const GUARDAR_VERSIONES = 80;

for (const d of [DATOS, HISTORIAL, SUBIDAS]) fs.mkdirSync(d, { recursive: true });
stats.iniciar(DATOS);
seo.iniciarIndexNow(DATOS);

// ── Contenido ──
function sembrar() {
  const ctx = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(RAIZ, 'data.js'), 'utf8'), ctx);
  return ctx.window.RP;
}
let contenido;
try { contenido = JSON.parse(fs.readFileSync(ARCH_DATOS, 'utf8')); }
catch { contenido = sembrar(); escribirAtomico(ARCH_DATOS, JSON.stringify(contenido, null, 2)); }

function escribirAtomico(arch, texto) {
  const tmp = arch + '.tmp-' + process.pid;
  fs.writeFileSync(tmp, texto);
  fs.renameSync(tmp, arch);
}
function marcaTiempo() {
  return new Date().toLocaleString('sv-SE', { timeZone: 'America/Bogota' }).replace(' ', '_').replace(/:/g, '-');
}
function guardarContenido(nuevo) {
  // la versión anterior va al historial antes de pisarla
  fs.copyFileSync(ARCH_DATOS, path.join(HISTORIAL, marcaTiempo() + '.json'));
  escribirAtomico(ARCH_DATOS, JSON.stringify(nuevo, null, 2));
  contenido = nuevo;
  const viejas = fs.readdirSync(HISTORIAL).filter((f) => f.endsWith('.json')).sort();
  for (const f of viejas.slice(0, Math.max(0, viejas.length - GUARDAR_VERSIONES))) fs.unlinkSync(path.join(HISTORIAL, f));
  seo.avisarBuscadores(contenido);
}

const version = () => '"' + crypto.createHash('sha256').update(JSON.stringify(contenido)).digest('hex').slice(0, 20) + '"';

// ── Sesiones ──
let sesiones = {};
try { sesiones = JSON.parse(fs.readFileSync(ARCH_SESIONES, 'utf8')); } catch { /* sin sesiones */ }
const sha = (t) => crypto.createHash('sha256').update(t).digest('hex');
function guardarSesiones() {
  const ahora = Date.now();
  for (const [k, v] of Object.entries(sesiones)) if (v < ahora) delete sesiones[k];
  escribirAtomico(ARCH_SESIONES, JSON.stringify(sesiones));
}
function galletas(req) {
  const out = {};
  for (const p of (req.headers.cookie || '').split(';')) {
    const i = p.indexOf('=');
    if (i > 0) out[p.slice(0, i).trim()] = decodeURIComponent(p.slice(i + 1).trim());
  }
  return out;
}
function conSesion(req) {
  const t = galletas(req).rp_panel;
  if (!t) return false;
  const vence = sesiones[sha(t)];
  return Boolean(vence && vence > Date.now());
}
function claveCorrecta(clave) {
  const [tipo, sal, hash] = CLAVE_HASH.split('$');
  if (tipo !== 'scrypt' || !sal || !hash) return false;
  const calc = crypto.scryptSync(String(clave), Buffer.from(sal, 'hex'), 32);
  const esperado = Buffer.from(hash, 'hex');
  return esperado.length === calc.length && crypto.timingSafeEqual(calc, esperado);
}

// Intentos fallidos por IP: 8 cada 15 minutos.
const fallos = new Map();
const ipDe = (req) => String(req.headers['cf-connecting-ip'] || req.socket.remoteAddress || '');
function bloqueado(ip) {
  const f = fallos.get(ip);
  if (!f) return false;
  if (Date.now() - f.desde > 15 * 60e3) { fallos.delete(ip); return false; }
  return f.n >= 8;
}
function anotarFallo(ip) {
  const f = fallos.get(ip);
  if (!f || Date.now() - f.desde > 15 * 60e3) fallos.set(ip, { n: 1, desde: Date.now() });
  else f.n++;
}

// ── Utilidades HTTP ──
const TIPOS = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon', '.gif': 'image/gif', '.txt': 'text/plain; charset=utf-8', '.json': 'application/json',
  '.woff2': 'font/woff2', '.xml': 'application/xml', '.webmanifest': 'application/manifest+json',
};
const BASE_CABECERAS = { 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin' };
const CSP_PANEL = "default-src 'self'; img-src 'self' data: blob:; style-src 'self'; script-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'";

function json(res, codigo, obj, extra = {}) {
  res.writeHead(codigo, { ...BASE_CABECERAS, 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extra });
  res.end(JSON.stringify(obj));
}
function leerCuerpo(req, limite) {
  return new Promise((ok, mal) => {
    const partes = [];
    let total = 0;
    req.on('data', (c) => {
      total += c.length;
      if (total > limite) { mal(Object.assign(new Error('Es demasiado grande.'), { codigo: 413 })); req.destroy(); return; }
      partes.push(c);
    });
    req.on('end', () => ok(Buffer.concat(partes)));
    req.on('error', mal);
  });
}
function archivo(res, ruta, cache) {
  fs.stat(ruta, (err, st) => {
    if (err || !st.isFile()) return noHay(res);
    const ext = path.extname(ruta).toLowerCase();
    const cab = { ...BASE_CABECERAS, 'Content-Type': TIPOS[ext] || 'application/octet-stream', 'Content-Length': st.size, 'Cache-Control': cache };
    if (ruta.startsWith(path.join(RAIZ, 'panel') + path.sep)) Object.assign(cab, { 'Content-Security-Policy': CSP_PANEL, 'X-Robots-Tag': 'noindex', 'X-Frame-Options': 'DENY' });
    res.writeHead(200, cab);
    fs.createReadStream(ruta).pipe(res);
  });
}
function noHay(res) {
  res.writeHead(404, { ...BASE_CABECERAS, 'Content-Type': 'text/plain; charset=utf-8' });
  res.end('No existe.');
}

// Firma de las imágenes que se aceptan.
function tipoImagen(b) {
  if (b.length > 12 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpg';
  if (b.length > 12 && b.slice(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return 'png';
  if (b.length > 12 && b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') return 'webp';
  return null;
}

// ── Rutas ──
async function api(req, res, url) {
  const metodo = req.method;
  const ruta = url.pathname;
  // Contador de visitas: lo manda el sitio con sendBeacon (no puede poner cabeceras). Solo anota, nunca lee.
  if (ruta === '/api/v' && metodo === 'POST') {
    let cuerpo = Buffer.alloc(0);
    try { cuerpo = await leerCuerpo(req, 2048); } catch { /* demasiado grande */ }
    stats.recibir(req, cuerpo, conSesion(req));
    res.writeHead(204, { ...BASE_CABECERAS, 'Cache-Control': 'no-store' });
    return res.end();
  }
  // Todo lo que escribe exige la cabecera propia (frena envíos desde otros sitios).
  if (metodo !== 'GET' && req.headers['x-panel'] !== '1') return json(res, 403, { error: 'Petición no permitida.' });

  if (ruta === '/api/entrar' && metodo === 'POST') {
    const ip = ipDe(req);
    if (bloqueado(ip)) return json(res, 429, { error: 'Demasiados intentos. Espera 15 minutos.' });
    let clave = '';
    try { clave = JSON.parse((await leerCuerpo(req, 2000)).toString()).clave || ''; } catch { /* vacío */ }
    if (!claveCorrecta(clave)) { anotarFallo(ip); return json(res, 401, { error: 'Clave incorrecta.' }); }
    fallos.delete(ip);
    const token = crypto.randomBytes(32).toString('base64url');
    sesiones[sha(token)] = Date.now() + DIAS_SESION * 864e5;
    guardarSesiones();
    return json(res, 200, { ok: true }, {
      'Set-Cookie': `rp_panel=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${DIAS_SESION * 86400}`,
    });
  }
  if (ruta === '/api/sesion' && metodo === 'GET') return json(res, 200, { ok: conSesion(req) });

  if (!conSesion(req)) return json(res, 401, { error: 'Tienes que entrar de nuevo.' });

  if (ruta === '/api/salir' && metodo === 'POST') {
    delete sesiones[sha(galletas(req).rp_panel || '')];
    guardarSesiones();
    return json(res, 200, { ok: true }, { 'Set-Cookie': 'rp_panel=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0' });
  }
  if (ruta === '/api/estadisticas' && metodo === 'GET') return json(res, 200, stats.resumen(Number(url.searchParams.get('dias')) || 30));
  // La versión (ETag) evita que un panel abierto hace rato pise lo que otro guardó después.
  if (ruta === '/api/contenido' && metodo === 'GET') return json(res, 200, contenido, { ETag: version() });
  if (ruta === '/api/contenido' && metodo === 'PUT') {
    let nuevo;
    try { nuevo = JSON.parse((await leerCuerpo(req, 2e6)).toString()); } catch { return json(res, 400, { error: 'No se pudo leer lo que se envió.' }); }
    if (!nuevo || typeof nuevo !== 'object' || Array.isArray(nuevo)) return json(res, 400, { error: 'Formato inválido.' });
    if (req.headers['if-match'] !== version()) {
      return json(res, 409, { error: 'Alguien guardó cambios mientras tenías el panel abierto. Recarga la página para ver lo último y vuelve a hacer tu cambio.' });
    }
    // Cada sección conserva su tipo (lista sigue siendo lista, etc.) para no romper el sitio.
    for (const [k, v] of Object.entries(contenido)) {
      if (!(k in nuevo)) return json(res, 400, { error: `Falta la sección «${k}».` });
      const t = (x) => (Array.isArray(x) ? 'lista' : x === null ? 'nulo' : typeof x);
      if (t(v) !== t(nuevo[k]) && !(t(v) === 'nulo' || t(nuevo[k]) === 'nulo')) return json(res, 400, { error: `La sección «${k}» cambió de tipo.` });
    }
    guardarContenido(nuevo);
    return json(res, 200, { ok: true }, { ETag: version() });
  }
  if (ruta === '/api/historial' && metodo === 'GET') {
    const lista = fs.readdirSync(HISTORIAL).filter((f) => f.endsWith('.json')).sort().reverse();
    return json(res, 200, lista.map((f) => f.replace(/\.json$/, '')));
  }
  if (ruta === '/api/historial/restaurar' && metodo === 'POST') {
    let nombre = '';
    try { nombre = String(JSON.parse((await leerCuerpo(req, 500)).toString()).nombre || ''); } catch { /* vacío */ }
    if (!/^[\d_-]+$/.test(nombre)) return json(res, 400, { error: 'Versión inválida.' });
    const arch = path.join(HISTORIAL, nombre + '.json');
    if (!fs.existsSync(arch)) return json(res, 404, { error: 'Esa versión ya no existe.' });
    guardarContenido(JSON.parse(fs.readFileSync(arch, 'utf8')));
    return json(res, 200, { ok: true });
  }
  if (ruta === '/api/foto' && metodo === 'POST') {
    let cuerpo;
    try { cuerpo = await leerCuerpo(req, 8e6); } catch (e) { return json(res, e.codigo || 400, { error: 'La foto pesa más de 8 MB.' }); }
    const ext = tipoImagen(cuerpo);
    if (!ext) return json(res, 400, { error: 'Solo se aceptan fotos JPG, PNG o WEBP.' });
    const nombre = `${marcaTiempo()}-${crypto.randomBytes(4).toString('hex')}.${ext}`;
    fs.writeFileSync(path.join(SUBIDAS, nombre), cuerpo);
    return json(res, 200, { ruta: 'subidas/' + nombre });
  }
  return json(res, 404, { error: 'No existe.' });
}

const servidor = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://x');
    const ruta = decodeURIComponent(url.pathname);
    if (ruta.startsWith('/api/')) return await api(req, res, url);
    if (req.method !== 'GET' && req.method !== 'HEAD') return noHay(res);

    // El contenido como script (sin extensión: Cloudflare no lo guarda en caché).
    if (ruta === '/datos') {
      res.writeHead(200, { ...BASE_CABECERAS, 'Content-Type': 'text/javascript; charset=utf-8', 'Cache-Control': 'no-store' });
      return res.end('window.RP = ' + JSON.stringify(contenido).replace(/</g, '\\u003c') + ';\n');
    }
    if (ruta === '/panel') { res.writeHead(301, { Location: '/panel/' }); return res.end(); }
    // Páginas con URL propia, robots.txt, sitemap.xml y llms.txt (ver seo.js).
    const fechaDatos = () => { try { return fs.statSync(ARCH_DATOS).mtimeMs; } catch { return 0; } };
    // Robots y vistas previas de enlaces compartidos: se anotan en las páginas y archivos para robots.
    if (!/\.(css|js|png|jpe?g|webp|svg|ico|gif|woff2|webmanifest)$/i.test(ruta) && !ruta.startsWith('/panel')) stats.robotVisita(req, ruta);
    if (seo.manejar(ruta, res, contenido, RAIZ, fechaDatos, BASE_CABECERAS)) return;
    if (ruta.startsWith('/subidas/')) {
      const nombre = path.basename(ruta);
      if (!/^[\w.-]+\.(jpg|png|webp)$/.test(nombre)) return noHay(res);
      return archivo(res, path.join(SUBIDAS, nombre), 'public, max-age=31536000, immutable');
    }

    // Archivos del sitio; nunca datos/, el servidor ni archivos ocultos.
    let rel = ruta.endsWith('/') ? ruta + 'index.html' : ruta;
    rel = path.normalize(rel).replace(/^(\.\.[/\\])+/, '');
    const completo = path.join(RAIZ, rel);
    const partes = rel.split('/').filter(Boolean);
    if (!completo.startsWith(RAIZ + path.sep) || partes.some((p) => p.startsWith('.')) ||
        partes[0] === 'datos' || partes[0] === 'node_modules' || rel === '/servidor.js' || rel === '/seo.js' || rel === '/estadisticas.js' || rel === '/data.js' ||
        !TIPOS[path.extname(completo).toLowerCase()]) return noHay(res);
    const esPanel = partes[0] === 'panel';
    const cache = esPanel || completo.endsWith('.html') ? 'no-store' : 'public, max-age=3600';
    return archivo(res, completo, cache);
  } catch (e) {
    console.error(e);
    if (!res.headersSent) json(res, 500, { error: 'Algo falló en el servidor.' });
  }
});
servidor.listen(PUERTO, '127.0.0.1', () => console.log(`Ramona Pets escuchando en 127.0.0.1:${PUERTO}`));
