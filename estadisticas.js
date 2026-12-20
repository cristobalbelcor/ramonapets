'use strict';
/* Contador de visitas de Ramona Pets, propio y respetuoso con la privacidad.
   - No usa cookies ni guarda la IP: cada visitante se reconoce solo durante el día con una huella
     (sha256 de sal del día + IP + navegador) que no se puede revertir; la sal se borra al día siguiente.
   - El sitio manda eventos a POST /api/v (páginas vistas, tiempo en la página, clics en WhatsApp,
     formularios, cuentas copiadas, carrito, compartir…). El servidor anota además los robots
     (Google, ChatGPT, Claude, Perplexity…) y las vistas previas cuando alguien comparte el enlace.
   - Se guarda un archivo por día en datos/visitas/AAAA-MM-DD.jsonl y se conservan 400 días.
   - País: cabecera CF-IPCountry de Cloudflare. Ciudad y región: cf-ipcity / cf-region, si en Cloudflare
     está activa la transformación «Add visitor location headers». */
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const ZONA = 'America/Bogota';
const DIAS_GUARDAR = 400;
let DIR = '';

const hoy = (d = new Date()) => d.toLocaleDateString('sv-SE', { timeZone: ZONA });
const corto = (v, n = 60) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n) : '');

function iniciar(dirDatos) {
  DIR = path.join(dirDatos, 'visitas');
  fs.mkdirSync(DIR, { recursive: true });
  limpiar();
  setInterval(limpiar, 6 * 3600e3).unref();
}

// ── Sal del día (persistida para que un reinicio no duplique visitantes) ──
let sal = { dia: '', valor: '' };
function salDeHoy() {
  const d = hoy();
  if (sal.dia === d) return sal.valor;
  const arch = path.join(DIR, `.sal-${d}`);
  let v;
  try { v = fs.readFileSync(arch, 'utf8').trim(); } catch { v = crypto.randomBytes(16).toString('hex'); fs.writeFileSync(arch, v, { mode: 0o600 }); }
  sal = { dia: d, valor: v };
  for (const f of fs.readdirSync(DIR)) if (f.startsWith('.sal-') && f !== `.sal-${d}`) fs.rmSync(path.join(DIR, f), { force: true });
  return v;
}

function limpiar() {
  try {
    const limite = hoy(new Date(Date.now() - DIAS_GUARDAR * 864e5));
    for (const f of fs.readdirSync(DIR)) if (/^\d{4}-\d{2}-\d{2}\.jsonl$/.test(f) && f.slice(0, 10) < limite) fs.rmSync(path.join(DIR, f), { force: true });
  } catch (e) { console.error('visitas: limpiar', e.message); }
}

function anotar(ev) {
  try { fs.appendFileSync(path.join(DIR, hoy() + '.jsonl'), JSON.stringify(ev) + '\n'); }
  catch (e) { console.error('visitas: anotar', e.message); }
}

// ── Lectura del navegador ──
function dispositivo(ua) {
  if (/iPad|Tablet|PlayBook|Silk|Android(?!.*Mobile)/i.test(ua)) return 'Tableta';
  if (/Mobi|iPhone|iPod|Android|IEMobile|Opera Mini/i.test(ua)) return 'Celular';
  return 'Computador';
}
function sistema(ua) {
  if (/iPhone|iPad|iPod/i.test(ua)) return 'iPhone / iPad';
  if (/Android/i.test(ua)) return 'Android';
  if (/Windows/i.test(ua)) return 'Windows';
  if (/CrOS/i.test(ua)) return 'ChromeOS';
  if (/Mac OS X|Macintosh/i.test(ua)) return 'Mac';
  if (/Linux/i.test(ua)) return 'Linux';
  return 'Otro';
}
function navegador(ua) {
  if (/Instagram/i.test(ua)) return 'App de Instagram';
  if (/FBAN|FBAV|FB_IAB/i.test(ua)) return 'App de Facebook';
  if (/musical_ly|TikTok|BytedanceWebview/i.test(ua)) return 'App de TikTok';
  if (/Threads|Barcelona/i.test(ua)) return 'App de Threads';
  if (/WhatsApp/i.test(ua)) return 'WhatsApp';
  if (/Edg\//i.test(ua)) return 'Edge';
  if (/SamsungBrowser/i.test(ua)) return 'Samsung Internet';
  if (/OPR\/|Opera/i.test(ua)) return 'Opera';
  if (/Firefox|FxiOS/i.test(ua)) return 'Firefox';
  if (/Chrome|CriOS/i.test(ua)) return 'Chrome';
  if (/Safari/i.test(ua)) return 'Safari';
  return 'Otro';
}

// Robots y vistas previas de enlaces compartidos.
const ROBOTS = [
  [/Googlebot|Google-InspectionTool|Storebot-Google/i, 'Google', 'buscador'],
  [/bingbot/i, 'Bing (también alimenta a ChatGPT y Copilot)', 'buscador'],
  [/DuckDuckBot|DuckAssistBot/i, 'DuckDuckGo', 'buscador'],
  [/YandexBot/i, 'Yandex', 'buscador'],
  [/Applebot/i, 'Apple (Siri y Spotlight)', 'buscador'],
  [/OAI-SearchBot|ChatGPT-User/i, 'ChatGPT', 'ia'],
  [/GPTBot/i, 'OpenAI (entrenamiento)', 'ia'],
  [/Claude-SearchBot|Claude-User/i, 'Claude', 'ia'],
  [/ClaudeBot|anthropic-ai/i, 'Anthropic (Claude)', 'ia'],
  [/PerplexityBot|Perplexity-User/i, 'Perplexity', 'ia'],
  [/Google-Extended|GoogleOther/i, 'Google Gemini', 'ia'],
  [/meta-externalagent|meta-externalfetcher/i, 'Meta AI', 'ia'],
  [/Amazonbot/i, 'Amazon (Alexa)', 'ia'],
  [/Bytespider/i, 'TikTok / ByteDance', 'ia'],
  [/CCBot/i, 'Common Crawl', 'ia'],
  [/WhatsApp/i, 'WhatsApp', 'compartido'],
  [/facebookexternalhit|Facebot/i, 'Facebook / Instagram', 'compartido'],
  [/Twitterbot/i, 'X (Twitter)', 'compartido'],
  [/TelegramBot/i, 'Telegram', 'compartido'],
  [/LinkedInBot/i, 'LinkedIn', 'compartido'],
  [/Slackbot|Discordbot|Pinterest/i, 'Otras apps', 'compartido'],
  [/bot|crawler|spider|crawl|slurp|headless|python-requests|curl\/|wget|Go-http-client|node-fetch|axios/i, 'Otros robots', 'otro'],
];
function robot(ua) {
  for (const [re, nombre, tipo] of ROBOTS) if (re.test(ua)) return { nombre, tipo };
  return null;
}

// De dónde llega: utm_source manda; luego el referente; luego el navegador interno de la app.
const FUENTES = [
  [/(^|\.)google\./, 'Google'], [/(^|\.)bing\.com$/, 'Bing'], [/duckduckgo\.com$/, 'DuckDuckGo'], [/(^|\.)yahoo\./, 'Yahoo'], [/ecosia\.org$/, 'Ecosia'],
  [/chatgpt\.com$|chat\.openai\.com$/, 'ChatGPT'], [/perplexity\.ai$/, 'Perplexity'], [/claude\.ai$/, 'Claude'], [/gemini\.google\.com$/, 'Gemini'],
  [/copilot\.microsoft\.com$/, 'Copilot'], [/meta\.ai$/, 'Meta AI'],
  [/instagram\.com$/, 'Instagram'], [/facebook\.com$|fb\.com$|fb\.me$/, 'Facebook'], [/threads\.(net|com)$/, 'Threads'], [/tiktok\.com$/, 'TikTok'],
  [/(^|\.)t\.co$|(^|\.)x\.com$|twitter\.com$/, 'X (Twitter)'], [/whatsapp\.com$|wa\.me$/, 'WhatsApp'], [/linkedin\.com$|lnkd\.in$/, 'LinkedIn'],
  [/youtube\.com$|youtu\.be$/, 'YouTube'], [/linktr\.ee$/, 'Linktree'], [/mail\.google\.com$|outlook\./, 'Correo'],
];
const UTM = { ig: 'Instagram', instagram: 'Instagram', fb: 'Facebook', facebook: 'Facebook', tiktok: 'TikTok', tt: 'TikTok', wa: 'WhatsApp', whatsapp: 'WhatsApp', threads: 'Threads', google: 'Google', qr: 'Código QR', correo: 'Correo', email: 'Correo' };
const ES_IA = new Set(['ChatGPT', 'Perplexity', 'Claude', 'Gemini', 'Copilot', 'Meta AI']);
const ES_BUSCADOR = new Set(['Google', 'Bing', 'DuckDuckGo', 'Yahoo', 'Ecosia']);
const ES_RED = new Set(['Instagram', 'Facebook', 'Threads', 'TikTok', 'X (Twitter)', 'WhatsApp', 'LinkedIn', 'YouTube', 'Linktree']);

function fuente(ref, utm, ua) {
  if (utm) { const k = utm.toLowerCase(); return UTM[k] || utm.slice(0, 30); }
  if (ref) {
    let host = '';
    try { host = new URL(ref).hostname.replace(/^www\.|^m\.|^l\.|^lm\.|^web\./, ''); } catch { /* nada */ }
    if (host && !/fundacionramonapets\.org$|ramonapets\.classify\.in\.net$/.test(host)) {
      for (const [re, n] of FUENTES) if (re.test(host)) return n;
      return host.slice(0, 40);
    }
  }
  const nav = navegador(ua);
  if (nav.startsWith('App de ')) return nav.slice(7);
  return 'Directo o WhatsApp';
}
function tipoFuente(f) {
  if (ES_IA.has(f)) return 'Agentes de IA';
  if (ES_BUSCADOR.has(f)) return 'Buscadores';
  if (ES_RED.has(f)) return 'Redes sociales';
  if (f === 'Directo o WhatsApp') return 'Directo o WhatsApp';
  if (f === 'Código QR' || f === 'Correo') return 'Campañas';
  return 'Otros sitios';
}

function ipDe(req) { return String(req.headers['cf-connecting-ip'] || req.socket.remoteAddress || ''); }
function huella(req) {
  return crypto.createHash('sha256').update(salDeHoy() + '|' + ipDe(req) + '|' + (req.headers['user-agent'] || '')).digest('hex').slice(0, 16);
}
function lugar(req) {
  const h = req.headers;
  const dec = (v) => { try { return decodeURIComponent(String(v || '')); } catch { return String(v || ''); } };
  const pais = String(h['cf-ipcountry'] || '').toUpperCase();
  return { pa: /^[A-Z]{2}$/.test(pais) && pais !== 'XX' && pais !== 'T1' ? pais : '', ci: corto(dec(h['cf-ipcity']), 40), re: corto(dec(h['cf-region']).replace(/\s+(Department|Province|State|Region)$/i, ''), 40) };
}

// ── Freno simple contra abusos ──
const cuota = new Map();
function dentroDeCuota(ip) {
  const ahora = Date.now(); const c = cuota.get(ip);
  if (!c || ahora - c.desde > 3600e3) { cuota.set(ip, { n: 1, desde: ahora }); return true; }
  return ++c.n <= 400;
}
setInterval(() => { const a = Date.now(); for (const [k, v] of cuota) if (a - v.desde > 3600e3) cuota.delete(k); }, 600e3).unref();

const EVENTOS = new Set(['whatsapp', 'formulario', 'copiar_cuenta', 'compartir', 'carrito', 'pedido', 'rifa', 'articulo', 'buscar', 'red', 'apadrinar', 'animal', 'correo']);

// POST /api/v desde el sitio. 'esAdmin': no se cuentan las visitas de quien tiene el panel abierto.
function recibir(req, cuerpo, esAdmin) {
  if (esAdmin) return;
  const ua = String(req.headers['user-agent'] || '');
  if (!ua || robot(ua)) return;
  if (!dentroDeCuota(ipDe(req))) return;
  let e; try { e = JSON.parse(cuerpo.toString('utf8')); } catch { return; }
  if (!e || typeof e !== 'object') return;
  const p = corto(e.p, 80).replace(/[^\w\-/]/g, '') || '/';
  const base = { t: Math.round(Date.now() / 1000), v: huella(req), p };
  if (e.k === 'v') {
    const ref = corto(e.r, 300); const utm = corto(e.us, 40);
    anotar({ ...base, k: 'v', f: fuente(ref, utm, ua), c: corto(e.uc, 50), m: corto(e.um, 30), d: dispositivo(ua), o: sistema(ua), b: navegador(ua),
      ...lugar(req), l: corto(e.l, 12), w: Number.isFinite(+e.w) ? Math.min(9999, Math.max(0, Math.round(+e.w))) : 0, n: e.n ? 1 : 0 });
  } else if (e.k === 't') {
    const s = Math.round(+e.s);
    if (s > 0 && s < 4 * 3600) anotar({ ...base, k: 't', s });
  } else if (e.k === 'e' && EVENTOS.has(e.n)) {
    anotar({ ...base, k: 'e', n: e.n, x: corto(e.x, 60) });
  }
}

// Desde el servidor, en cada página o archivo para robots.
function robotVisita(req, ruta) {
  const ua = String(req.headers['user-agent'] || '');
  const r = robot(ua);
  if (r) anotar({ t: Math.round(Date.now() / 1000), k: 'b', n: r.nombre, y: r.tipo, p: ruta.slice(0, 80), ...lugar(req) });
}

// ── Resumen para el panel ──
const cacheRes = new Map();
function resumen(dias) {
  dias = Math.min(DIAS_GUARDAR, Math.max(1, Math.round(dias) || 30));
  const clave = dias + '|' + hoy();
  const c = cacheRes.get(clave);
  if (c && Date.now() - c.en < 60e3) return c.datos;

  const fechas = [];
  for (let i = dias - 1; i >= 0; i--) fechas.push(hoy(new Date(Date.now() - i * 864e5)));
  const sumar = (obj, k, n = 1) => { if (k === undefined || k === null || k === '') return; obj[k] = (obj[k] || 0) + n; };
  const porDia = {}; for (const f of fechas) porDia[f] = { visitantes: 0, vistas: 0, contactos: 0 };
  const T = { fuentes: {}, tipos: {}, campanas: {}, paginas: {}, entradas: {}, paises: {}, ciudades: {}, regiones: {}, dispositivos: {}, sistemas: {}, navegadores: {}, idiomas: {}, pantallas: {},
    horas: Array(24).fill(0), semana: Array(7).fill(0), acciones: {}, formularios: {}, whatsapp: {}, articulos: {}, carrito: {}, busquedas: {}, redes: {}, animales: {}, cuentas: {},
    robots: {}, ia: {}, compartido: {}, robotsPaginas: {} };
  let vistas = 0, visitantes = 0, nuevos = 0, segundos = 0, conTiempo = 0, contactos = 0, rebote = 0, contactaron = 0;

  for (const f of fechas) {
    let texto = '';
    try { texto = fs.readFileSync(path.join(DIR, f + '.jsonl'), 'utf8'); } catch { continue; }
    const vis = new Map(); // huella -> { vistas, acciones }
    for (const linea of texto.split('\n')) {
      if (!linea) continue;
      let e; try { e = JSON.parse(linea); } catch { continue; }
      const fecha = new Date(e.t * 1000);
      if (e.k === 'b') {
        sumar(T.robots, e.n);
        if (e.y === 'ia') sumar(T.ia, e.n);
        if (e.y === 'compartido') sumar(T.compartido, e.n);
        if (e.y === 'ia' || e.y === 'buscador') sumar(T.robotsPaginas, e.p);
        continue;
      }
      let v = vis.get(e.v);
      if (!v) { v = { vistas: 0, acciones: 0 }; vis.set(e.v, v); }
      if (e.k === 'v') {
        vistas++; v.vistas++; porDia[f].vistas++;
        sumar(T.paginas, e.p);
        if (v.vistas === 1) {
          // Datos del visitante: se toman de su primera página del día.
          sumar(T.fuentes, e.f); sumar(T.tipos, tipoFuente(e.f)); sumar(T.entradas, e.p);
          if (e.c) sumar(T.campanas, e.c + (e.m ? ' · ' + e.m : '') + ' (' + e.f + ')');
          sumar(T.paises, e.pa || '??'); if (e.ci) sumar(T.ciudades, e.ci + (e.re ? ', ' + e.re : '')); if (e.re) sumar(T.regiones, e.re);
          sumar(T.dispositivos, e.d); sumar(T.sistemas, e.o); sumar(T.navegadores, e.b);
          sumar(T.idiomas, (e.l || '').slice(0, 2).toLowerCase() || '??');
          sumar(T.pantallas, e.w ? (e.w < 400 ? 'Menos de 400 px' : e.w < 768 ? '400 a 767 px' : e.w < 1280 ? '768 a 1279 px' : '1280 px o más') : '');
          if (e.n) nuevos++;
          const hb = new Date(fecha.toLocaleString('en-US', { timeZone: ZONA }));
          T.horas[hb.getHours()]++; T.semana[(hb.getDay() + 6) % 7]++;
        }
      } else if (e.k === 't') { segundos += e.s; conTiempo++; }
      else if (e.k === 'e') {
        v.acciones++;
        sumar(T.acciones, e.n);
        if (['whatsapp', 'formulario', 'pedido', 'rifa', 'apadrinar', 'correo'].includes(e.n)) { contactos++; porDia[f].contactos++; v.contacto = true; }
        if (e.n === 'formulario') sumar(T.formularios, e.x);
        if (e.n === 'whatsapp') sumar(T.whatsapp, e.x);
        if (e.n === 'articulo') sumar(T.articulos, e.x);
        if (e.n === 'carrito') sumar(T.carrito, e.x);
        if (e.n === 'buscar') sumar(T.busquedas, e.x.toLowerCase());
        if (e.n === 'red') sumar(T.redes, e.x);
        if (e.n === 'animal') sumar(T.animales, e.x);
        if (e.n === 'copiar_cuenta') sumar(T.cuentas, e.x);
      }
    }
    for (const v of vis.values()) {
      if (!v.vistas) continue;
      visitantes++; porDia[f].visitantes++;
      if (v.vistas === 1 && !v.acciones) rebote++;
      if (v.contacto) contactaron++;
    }
  }

  const orden = (o, n = 12) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n);
  const datos = {
    dias, desde: fechas[0], hasta: fechas[fechas.length - 1],
    totales: { visitantes, vistas, nuevos, contactos, contactaron, paginasPorVisitante: visitantes ? +(vistas / visitantes).toFixed(1) : 0,
      tiempoMedio: conTiempo ? Math.round(segundos / conTiempo) : 0, rebote: visitantes ? Math.round((rebote / visitantes) * 100) : 0,
      robots: Object.values(T.robots).reduce((a, b) => a + b, 0) },
    porDia: fechas.map((f) => ({ fecha: f, ...porDia[f] })),
    horas: T.horas, semana: T.semana,
  };
  for (const k of Object.keys(T)) if (!Array.isArray(T[k])) datos[k] = orden(T[k], k === 'paises' || k === 'ciudades' ? 20 : 12);
  cacheRes.set(clave, { en: Date.now(), datos });
  if (cacheRes.size > 20) cacheRes.delete(cacheRes.keys().next().value);
  return datos;
}

module.exports = { iniciar, recibir, robotVisita, resumen };
