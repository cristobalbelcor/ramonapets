(function(){
const D = window.RP;
const $ = (s, r=document) => r.querySelector(s);
const $$ = (s, r=document) => [...r.querySelectorAll(s)];
const pesos = n => "$" + n.toLocaleString("es-CO");
const wa = t => `https://wa.me/${D.whatsapp}` + (t ? `?text=${encodeURIComponent(t)}` : "");
function toast(m){ const t=$("#toast"); t.textContent=m; t.classList.add("on"); clearTimeout(toast.h); toast.h=setTimeout(()=>t.classList.remove("on"),2200); }
const ext = 'target="_blank" rel="noopener"';

/* ---------- contador de visitas (propio, sin cookies; ver estadisticas.js) ---------- */
const NO_CONTAR = navigator.globalPrivacyControl === true;  // quien pide no ser rastreado no se cuenta
function enviar(o){ if(NO_CONTAR) return; const b=JSON.stringify(o);
  if(navigator.sendBeacon && navigator.sendBeacon("/api/v",b)) return; fetch("/api/v",{method:"POST",body:b,keepalive:true}).catch(()=>{}); }
let pgRuta=null, pgIni=0, pgPrimera=true;
function finTiempo(){ if(pgRuta&&pgIni){ const s=Math.round((Date.now()-pgIni)/1000); if(s>0) enviar({k:"t",p:pgRuta,s}); } pgIni=0; }
function contar(ruta){ if(ruta===pgRuta) return; finTiempo(); pgRuta=ruta; pgIni=Date.now();
  const o={k:"v",p:ruta};
  if(pgPrimera){ pgPrimera=false; const q=new URLSearchParams(location.search);
    Object.assign(o,{r:document.referrer,us:q.get("utm_source")||"",uc:q.get("utm_campaign")||"",um:q.get("utm_medium")||"",l:navigator.language||"",w:screen.width||0});
    try{ if(!localStorage.getItem("rp-vino")){ o.n=1; localStorage.setItem("rp-vino","1"); } }catch(_){} }
  enviar(o); }
const evento=(n,x)=>enviar({k:"e",n,x:String(x||"").slice(0,60),p:pgRuta||location.pathname});
document.addEventListener("visibilitychange",()=>{ if(document.hidden) finTiempo(); else if(pgRuta) pgIni=Date.now(); });
addEventListener("pagehide",finTiempo);
document.addEventListener("click",e=>{
  const t=e.target, zona=()=>{ const z=t.closest("[id]:not(main):not(body)"); return z?z.id:""; };
  const ani=t.closest("article.ani"); const nomAni=ani?(($("img",ani)||{}).alt||"").split(",")[0]:"";
  const a=t.closest("a,button"); if(!a) return;
  if(a.matches("[data-wa]")) evento("whatsapp", nomAni?"animal: "+nomAni:(a.classList.contains("wa-flot")?"botón flotante":zona()));
  else if(a.matches("a.plan")) evento("apadrinar", ($("b",a)||{}).textContent||"");
  else if(a.matches("[data-form]")) evento("formulario", a.dataset.form);
  else if(a.matches("[data-copiar]")) evento("copiar_cuenta", ($("b",a)||{}).textContent||"");
  else if(a.matches("[data-compartir]")) evento("compartir", zona());
  else if(a.matches("[data-add]")){ const pr=D.productos.find(x=>x.id===a.dataset.add); evento("carrito", pr?pr.nombre:a.dataset.add); }
  else if(a.id==="pedir") evento("pedido", carro.reduce((s,i)=>s+i.n,0)+" artículos");
  else if(a.matches("[data-reservar]")) evento("rifa", (D.rifas[+a.dataset.reservar]||{}).titulo||"");
  else if(a.matches('a[href^="mailto:"]')) evento("correo", zona());
  else { const h=a.getAttribute("href")||""; const red=/instagram\.com/.test(h)?"Instagram":/facebook\.com/.test(h)?"Facebook":/tiktok\.com/.test(h)?"TikTok":/threads\./.test(h)?"Threads":"";
    if(red) evento("red", red); else if(a.matches("[data-art]")) {} else if(ani && !a.matches("[data-wa]")) evento("animal", nomAni); }
},true);

/* ---------- enlaces con data-wa / data-form ---------- */
function enlazar(r=document){
  $$("[data-wa]",r).forEach(a=>{ a.href=wa(a.dataset.wa||"Hola Ramona Pets, quisiera más información"); a.target="_blank"; a.rel="noopener"; });
  $$("[data-form]",r).forEach(a=>{ a.href=D.forms[a.dataset.form]; a.target="_blank"; a.rel="noopener"; });
}

/* ---------- carrito ---------- */
let carro=[];
try{ carro=JSON.parse(localStorage.getItem("rp-carro")||"[]").filter(i=>D.productos.some(p=>p.id===i.id&&!p.agotado)); }catch(e){}
const guardar=()=>{ try{ localStorage.setItem("rp-carro",JSON.stringify(carro)); }catch(e){} };
const prod = id => D.productos.find(p=>p.id===id);
const refDe = p => p.ref || p.id;
const urlFoto = f => !f ? "" : /^https?:/.test(f) ? f : location.origin + "/" + encodeURI(f.replace(/^\/+/, ""));
function pintarCarro(){
  const total=carro.reduce((s,i)=>s+i.n,0); $("#cuenta").textContent=total; $("#pedir").disabled=!total;
  $("#items").innerHTML = total ? carro.map(i=>{ const p=prod(i.id);
    return `<div class="item"><img src="${p.foto}" alt=""><div><b>${p.nombre}</b><small>Ref. ${refDe(p)} · ${p.precio?pesos(p.precio):"Precio por confirmar"}</small></div>
    <div class="cant"><button data-m="${p.id}" aria-label="Quitar uno">−</button><b>${i.n}</b><button data-s="${p.id}" aria-label="Agregar uno">+</button></div></div>`; }).join("")
    : `<div class="vacio"><img src="img/foto/mascota.webp" alt="" width="120" height="120"><p>Tu carrito está vacío.</p><a class="btn" href="#tienda" data-cerrar-c>Ver la tienda</a></div>`;
}
function agregar(id,d=1){ const it=carro.find(i=>i.id===id); if(it){ it.n+=d; if(it.n<=0) carro=carro.filter(x=>x!==it); } else if(d>0) carro.push({id,n:d}); guardar(); pintarCarro(); }
$("#items").addEventListener("click",e=>{ const b=e.target.closest("button,[data-cerrar-c]"); if(!b) return; if(b.dataset.s) agregar(b.dataset.s,1); if(b.dataset.m) agregar(b.dataset.m,-1); if(b.hasAttribute("data-cerrar-c")) panel(cajon,false); });
const cajon=$("#cajon"), hoja=$("#hoja");
function panel(el,v){ el.classList.toggle("abierto",v); el.setAttribute("aria-hidden",!v); document.body.classList.toggle("bloq",v); }
$("#abrirCarrito").onclick=()=>panel(cajon,true);
$("#cerrarCarrito").onclick=()=>panel(cajon,false);
$("#masBtn").onclick=()=>panel(hoja,true);
$$("[data-cerrar]").forEach(v=>v.onclick=()=>{ panel(cajon,false); panel(hoja,false); });
hoja.addEventListener("click",e=>{ if(e.target.closest("a")) panel(hoja,false); });
document.addEventListener("keydown",e=>{ if(e.key==="Escape"){ panel(cajon,false); panel(hoja,false); } });
/* El pedido lleva la referencia, la categoría, la descripción y el enlace a la foto de cada artículo,
   para que la fundación sepa exactamente cuál es aunque haya varios estilos parecidos. */
$("#pedir").onclick=()=>{
  const l=carro.map((i,k)=>{ const p=prod(i.id);
    return [`*${k+1}. ${p.nombre}* (Ref. ${refDe(p)})`,
      `Categoría: ${p.cat}`,
      `Cantidad: ${i.n}${p.precio?` · ${pesos(p.precio)} c/u · Subtotal ${pesos(p.precio*i.n)}`:" · Precio por confirmar"}`,
      p.detalle?`Descripción: ${p.detalle}`:"",
      p.foto?`Foto: ${urlFoto(p.foto)}`:""].filter(Boolean).join("\n"); });
  const unidades=carro.reduce((s,i)=>s+i.n,0);
  const conPrecio=carro.every(i=>prod(i.id).precio);
  const total=carro.reduce((s,i)=>s+(prod(i.id).precio||0)*i.n,0);
  const pie=`Total: ${unidades} ${unidades===1?"artículo":"artículos"}${conPrecio?` · ${pesos(total)}`:total?` · ${pesos(total)} + lo que falta por confirmar`:""}`;
  window.open(wa(`Hola Ramona Pets 🧡 Quisiera hacer este pedido:\n\n${l.join("\n\n")}\n\n${pie}\n\n¿Me confirman disponibilidad, valor y forma de pago?`),"_blank","noopener"); };

/* ---------- tarjetas ---------- */
const tarjetaProd = p => `<article class="prod${p.agotado?" agotado":""}"><div class="foto"><img src="${p.foto}" alt="${p.nombre}" loading="lazy">${p.agotado?'<span class="etq agot">Agotado</span>':p.destacado?'<span class="etq">Con causa</span>':""}</div>
  <div class="cuerpo"><small>${p.cat} · Ref. ${refDe(p)}</small><h3>${p.nombre}</h3><p>${p.detalle}</p>${p.agotado?`<p class="nota-agot">${p.nota_agotado||"Agotado por ahora. Escríbenos y te avisamos cuando vuelva."}</p>`:""}
  <div class="fila-precio"><span class="${p.precio?"precio":"precio nop"}">${p.precio?pesos(p.precio):"Pregunta el precio"}</span>
  ${p.agotado?`<button class="mas" disabled aria-label="${p.nombre} está agotado">+</button>`:`<button class="mas" data-add="${p.id}" aria-label="Agregar ${p.nombre} al carrito">+</button>`}</div></div></article>`;
const nombreCorto = a => a.nombre.split(" ")[0];
const tarjetaAni = (a, mini) => `<article class="ani${mini?" mini":""}"><div class="foto"><img src="${a.foto}" alt="${a.nombre}, ${a.tipo.toLowerCase()} rescatado" loading="lazy"><span class="tag ${a.estado==="ayuda"?"ayuda":""}">${a.estado==="ayuda"?"Necesita apoyo":"Busca hogar"}</span></div>
  <div class="cuerpo"><h3>${a.nombre}</h3><small>${a.tipo}${a.edad?" · "+a.edad:""}</small>${mini?"":`<p>${a.texto}</p>`}
  <div class="fila">${a.estado==="ayuda"
    ? `<a class="btn" href="${wa(`Hola Ramona Pets, quiero apadrinar el tratamiento de ${a.nombre}`)}" ${ext}>Apadrinar</a>${mini?"":`<a class="btn ghost" href="#dona">Donar</a>`}`
    : `<a class="btn" href="${D.forms.adopcion}" ${ext}>Conocer a ${nombreCorto(a)}</a>${mini?"":`<a class="btn ghost" href="${wa(`Hola Ramona Pets, quiero apadrinar a ${a.nombre}`)}" ${ext}>Apadrinar</a>`}`}</div></div></article>`;

/* ---------- inicio ---------- */
$("#formasInicio").innerHTML = D.formas.map(f=>`<a class="banner" href="${f.ir}" style="--c:${f.color}"><img src="${f.img}" alt="" loading="lazy"><span class="b-tx"><small>${f.pre}</small><b>${f.t}</b><em>${f.d}</em></span></a>`).join("");
$$("[data-circulos]").forEach(c=>c.innerHTML = D.categorias.map(k=>`<a class="circ" href="#tienda" data-cat="${k.cat}"><span><img src="${k.img}" alt="" loading="lazy"></span><b>${k.cat}</b></a>`).join(""));
$("#consejosLista").innerHTML = D.consejos.map((c,i)=>`<article class="consejo"><img src="${c.foto}" alt="" loading="lazy"><div><span class="pill">${c.tag}</span><h3>${c.titulo}</h3><p>${c.resumen}</p><button class="leer" data-art="${i}">Leer artículo →</button></div></article>`).join("");
const dlg=$("#articulo");
/* Cada artículo tiene su URL (/por-que-esterilizar…), igual que en el servidor (seo.js). */
const slugArt=t=>String(t).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"");
const RUTAS_ART=D.consejos.map(c=>slugArt(c.titulo));
function abrirArt(i){ const c=D.consejos[i]; if(!c) return;
  $("#articuloCuerpo").innerHTML=`<img src="${c.foto}" alt=""><span class="pill">${c.tag}</span><h2>${c.titulo}</h2>${c.cuerpo}<div class="botones"><a class="btn" href="#ayudar">Quiero ayudar</a></div>`;
  history.replaceState(null,"","/"+RUTAS_ART[i]); document.title=c.titulo+" | Aprende con Ramona"; contar("/"+RUTAS_ART[i]); evento("articulo", c.titulo);
  if(dlg.showModal) dlg.showModal(); else dlg.setAttribute("open",""); }
document.addEventListener("click",e=>{ const b=e.target.closest("[data-art]"); if(b) abrirArt(+b.dataset.art); });
dlg.addEventListener("close",()=>{ if(RUTAS_ART.includes(location.pathname.slice(1))){ history.replaceState(null,"","/"+location.hash); actual=null; ir(); } });
dlg.addEventListener("click",e=>{ if(e.target===dlg || e.target.closest('a[href^="#"]')) dlg.close(); });
$("#aniInicio").innerHTML = D.animales.map(a=>tarjetaAni(a,true)).join("");
$("#prodInicio").innerHTML = D.productos.filter(p=>p.destacado).map(tarjetaProd).join("");
$("#felicesLista").innerHTML = D.historias.map(s=>`<img class="feliz" src="${s}" alt="Familia con su peludo adoptado" loading="lazy">`).join("");

/* ---------- tienda ---------- */
let cat="Todo", busca="";
const cats=["Todo",...new Set(D.productos.map(p=>p.cat))];
function pintarFiltros(){ $("#filtros").innerHTML=cats.map(c=>`<button class="${c===cat?"on":""}" data-c="${c}">${c}</button>`).join(""); }
function pintarProductos(){ const q=busca.trim().toLowerCase();
  const l=D.productos.filter(p=>(cat==="Todo"||p.cat===cat)&&(!q||(p.nombre+" "+p.cat+" "+p.detalle).toLowerCase().includes(q)));
  $("#productos").innerHTML = l.length ? l.map(tarjetaProd).join("") : '<p class="nota">No encontramos productos con esa búsqueda.</p>'; }
$("#filtros").addEventListener("click",e=>{ const b=e.target.closest("button"); if(!b) return; cat=b.dataset.c; busca=""; pintarFiltros(); pintarProductos(); });
document.addEventListener("click",e=>{ const b=e.target.closest("[data-add]"); if(!b) return; agregar(b.dataset.add); toast("Agregado al carrito"); b.classList.add("ok"); setTimeout(()=>b.classList.remove("ok"),600); });

/* ---------- adopta ---------- */
let esp="todos";
const ESPS=[["todos","Todos"],["perro","Perros"],["gato","Gatos"],["ayuda","Necesitan apoyo"]];
function pintarFiltrosAni(){ $("#filtrosAni").innerHTML=ESPS.map(([k,t])=>`<button class="${k===esp?"on":""}" data-e="${k}">${t}</button>`).join(""); }
function pintarAnimales(){ const l=D.animales.filter(a=>esp==="todos"||(esp==="ayuda"?a.estado==="ayuda":a.especie===esp));
  $("#animales").innerHTML = l.map(a=>tarjetaAni(a,false)).join("") || '<p class="nota">Por ahora no hay rescatados en esta categoría.</p>'; }
$("#filtrosAni").addEventListener("click",e=>{ const b=e.target.closest("button"); if(!b) return; esp=b.dataset.e; pintarFiltrosAni(); pintarAnimales(); });

/* ---------- donar ---------- */
$("#cuentas").innerHTML = D.cuentas.map(c=>`<button class="cuenta" data-copiar="${c.copiar}"><span><b>${c.banco}</b><small>${c.detalle}</small></span><span class="num">${c.numero}</span><span class="cp">Copiar</span></button>`).join("");
$("#cuentas").addEventListener("click",async e=>{ const b=e.target.closest("[data-copiar]"); if(!b) return;
  try{ await navigator.clipboard.writeText(b.dataset.copiar); toast("Número copiado"); }catch(_){ toast("Número: "+b.dataset.copiar); } });
if(D.deuda){ const t=D.deuda.total,p=D.deuda.pendiente;
  $$(".deudaTxt").forEach(el=>el.textContent = p>=1e6 ? "$"+(p/1e6).toLocaleString("es-CO",{maximumFractionDigits:1})+" millones" : pesos(p));
  if(p!=null&&p<t){ $("#meta").hidden=false; $("#barraRell").style.width=Math.round((t-p)/t*100)+"%"; $("#metaTxt").textContent=`Ya reunimos ${pesos(t-p)} de ${pesos(t)}`; } }
$("#planes").innerHTML = D.padrinos.map(p=>`<a class="plan" ${ext} href="${wa(`Hola Ramona Pets 🧡 Quiero ser padrino/madrina con ${p.monto?pesos(p.monto)+" al mes":"el monto que yo elija"}.`)}"><b>${p.monto?pesos(p.monto):"Tú eliges"}</b><span>${p.monto?"al mes":"el monto"}</span><small>${p.que}</small></a>`).join("");
$$("[data-compartir]").forEach(b=>b.onclick=async()=>{ const d={title:"Fundación Ramona Pets",text:"Ayuda a perros y gatos rescatados: adopta, apadrina o dona 🧡",url:location.origin+location.pathname};
  try{ if(navigator.share) await navigator.share(d); else { await navigator.clipboard.writeText(d.url); toast("Enlace copiado, ¡compártelo!"); } }catch(_){} });

/* ---------- rifas ---------- */
const rifas=$("#rifasLista");
if(!D.rifas.length){
  rifas.innerHTML=`<div class="vacio grande"><img src="img/foto/mascota.webp" alt="" width="160" height="160"><h2>Estamos preparando la próxima rifa</h2>
  <p>Anunciamos cada rifa primero en nuestras redes. Escríbenos y te avisamos cuando abramos números.</p>
  <div class="botones centro"><a class="btn" href="${wa("Hola Ramona Pets, quiero que me avisen de la próxima rifa")}" ${ext}>Avísame de la próxima</a><a class="btn ghost" href="${D.instagram}" ${ext}>Ver Instagram</a></div></div>`;
} else {
  rifas.innerHTML=D.rifas.map((r,i)=>{ const total=r.total||100, vend=new Set(r.vendidos||[]); let nums="";
    for(let n=0;n<total;n++) nums+=`<button data-n="${n}" class="${vend.has(n)?"vend":""}" ${vend.has(n)?"disabled":""}>${String(n).padStart(2,"0")}</button>`;
    return `<article class="rifa"><img src="${r.foto}" alt="${r.premio}" loading="lazy"><div><h2>${r.titulo}</h2><p><b>Premio:</b> ${r.premio}<br><b>Valor:</b> ${pesos(r.valor)}${r.fecha?`<br><b>Juega:</b> ${r.fecha}`:""}</p>
    <div class="numeros" data-grid="${i}">${nums}</div><button class="btn" data-reservar="${i}" disabled>Reservar por WhatsApp</button></div></article>`; }).join("");
  rifas.addEventListener("click",e=>{ const n=e.target.closest("[data-n]"); if(n&&!n.disabled){ n.classList.toggle("sel"); const g=n.closest("[data-grid]"); $(`[data-reservar="${g.dataset.grid}"]`).disabled=!$$(".sel",g).length; return; }
    const b=e.target.closest("[data-reservar]"); if(!b) return; const i=+b.dataset.reservar, sel=$$(`[data-grid="${i}"] .sel`).map(x=>x.textContent);
    window.open(wa(`Hola Ramona Pets 🧡 Quiero reservar los números ${sel.join(", ")} de la rifa "${D.rifas[i].titulo}".`),"_blank","noopener"); });
}

/* ---------- rutas por pantalla ---------- */
const VISTAS=$$("[data-vista]").map(v=>v.dataset.vista);
const TITULOS={inicio:"Fundación Ramona Pets: adopción de perros y gatos en Bogotá",adopta:"Adopta un perro o gato rescatado en Bogotá | Ramona Pets",ayudar:"Dona a una fundación de animales en Bogotá | Ramona Pets",tienda:"Tienda con causa: productos de perritos y gatos | Ramona Pets",rifas:"Rifas solidarias por perros y gatos rescatados | Ramona Pets",nosotros:"Quiénes somos: rescate animal en Bogotá desde 2015 | Ramona Pets"};
let actual=null;
function ir(){
  let id=decodeURIComponent(location.hash.replace(/^#\/?/,""))||vistaDeRuta()||"inicio";
  let el=document.getElementById(id); let v=el&&el.closest("[data-vista]"); v=v?v.dataset.vista:"inicio"; if(!el||!el.closest("[data-vista]")) id=VISTAS.includes(id)?id:(el?id:"inicio");
  if(v!==actual){ $$("[data-vista]").forEach(s=>s.hidden=s.dataset.vista!==v); actual=v; document.title=TITULOS[v]||TITULOS.inicio; if(!RUTAS_ART.includes(location.pathname.slice(1))) contar(v==="inicio"?"/":"/"+v); }
  $$("[data-ir]").forEach(a=>a.classList.toggle("on",a.dataset.ir===v));
  $$(".dd").forEach(d=>d.classList.remove("abierto"));
  $$(".saltos a").forEach(a=>a.classList.toggle("on",a.getAttribute("href")==="#"+id));
  const dest=document.getElementById(id);
  if(VISTAS.includes(id)||!dest) scrollTo({top:0}); else requestAnimationFrame(()=>dest.scrollIntoView({behavior:"smooth",block:"start"}));
}
addEventListener("hashchange",ir);
addEventListener("popstate",ir);
/* URL propias (/adopta, /tienda…): las leen Google y los agentes de IA; aquí se navegan sin recargar. */
function vistaDeRuta(){ const p=decodeURIComponent(location.pathname.replace(/^\/|\/$/g,"")); return VISTAS.includes(p)?p:""; }
document.addEventListener("click",e=>{ const a=e.target.closest('a[href^="/"]'); if(!a||e.metaKey||e.ctrlKey||e.shiftKey||a.target) return;
  const u=new URL(a.href), p=u.pathname.replace(/^\/|\/$/g,""); if(u.origin!==location.origin||!(p===""||VISTAS.includes(p))) return;
  e.preventDefault(); history.pushState(null,"",u.pathname+u.hash); ir(); });
document.addEventListener("click",e=>{ const a=e.target.closest('a[href^="#"]'); if(!a) return; const h=a.getAttribute("href"); if(h==="#") return;
  if(a.dataset.cat){ cat=a.dataset.cat; busca=""; $("#q").value=""; pintarFiltros(); pintarProductos(); }
  if(a.dataset.esp){ esp=a.dataset.esp; pintarFiltrosAni(); pintarAnimales(); }
  if(h===location.hash){ e.preventDefault(); ir(); return; }
  if(location.pathname!=="/"){ e.preventDefault(); history.pushState(null,"","/"+h); ir(); } });

/* ---------- búsqueda ---------- */
$("#lupa").onclick=()=>{ document.body.classList.toggle("buscando"); if(document.body.classList.contains("buscando")) $("#q").focus(); };
$("#buscar").addEventListener("submit",e=>{ e.preventDefault(); const q=$("#q").value.trim().toLowerCase(); if(!q) return; evento("buscar", q);
  const ani=D.animales.find(a=>a.nombre.toLowerCase().includes(q)||a.tipo.toLowerCase().includes(q));
  const hayProd=D.productos.some(p=>(p.nombre+" "+p.cat+" "+p.detalle).toLowerCase().includes(q));
  document.body.classList.remove("buscando"); $("#q").blur();
  if(!hayProd && ani){ esp="todos"; pintarFiltrosAni(); pintarAnimales(); location.hash="#adopta"; }
  else { busca=q; cat="Todo"; pintarFiltros(); pintarProductos(); location.hash="#tienda"; } });

/* ---------- carrusel (fundido suave) ---------- */
const sl=$("#slides"), slides=$$(".slide",sl), pt=$("#puntos"); let cur=0, auto;
sl.classList.add("fundido"); slides.forEach(s=>s.querySelector("img")?.removeAttribute("loading"));
pt.innerHTML=slides.map((_,i)=>`<button aria-label="Ir al banner ${i+1}"></button>`).join("")+`<button class="pausa" aria-label="Pausar carrusel"><b>II</b></button>`;
const dots=$$("button:not(.pausa)",pt), pausa=$(".pausa",pt); let pausado=matchMedia("(prefers-reduced-motion:reduce)").matches;
const INTERVALO=6000;
function mostrar(i){ cur=(i+slides.length)%slides.length;
  slides.forEach((s,k)=>{ s.classList.toggle("activa",k===cur); s.setAttribute("aria-hidden",k!==cur); });
  dots.forEach((d,k)=>d.classList.toggle("on",k===cur));
  pt.style.setProperty("--dur", INTERVALO+"ms"); pt.classList.remove("corre"); void pt.offsetWidth; if(!pausado) pt.classList.add("corre"); }
function reiniciar(){ clearInterval(auto); if(!pausado) auto=setInterval(()=>{ if(actual==="inicio"&&!document.hidden) mostrar(cur+1); },INTERVALO);
  pausa.innerHTML=pausado?"&#9654;":"<b>II</b>"; pausa.setAttribute("aria-label",pausado?"Reanudar carrusel":"Pausar carrusel"); pt.classList.toggle("corre",!pausado); }
dots.forEach((d,i)=>d.onclick=()=>{ mostrar(i); reiniciar(); });
pausa.onclick=()=>{ pausado=!pausado; reiniciar(); mostrar(cur); };
let x0=null;
sl.addEventListener("pointerdown",e=>{ x0=e.clientX; },{passive:true});
sl.addEventListener("pointerup",e=>{ if(x0==null) return; const dx=e.clientX-x0; x0=null; if(Math.abs(dx)>45){ mostrar(cur+(dx<0?1:-1)); reiniciar(); } });
sl.addEventListener("mouseenter",()=>clearInterval(auto)); sl.addEventListener("mouseleave",reiniciar);
const marcar=()=>mostrar(cur);
/* profundidad: las capas del banner siguen suavemente al puntero */
if(matchMedia("(hover:hover) and (pointer:fine)").matches && !matchMedia("(prefers-reduced-motion:reduce)").matches){
  const hero=$(".hero.escena"); let tx=0,ty=0,px=0,py=0,anim=null;
  const paso=()=>{ px+=(tx-px)*.08; py+=(ty-py)*.08; const a=$(".slide.activa .arte",sl);
    if(a){ a.style.setProperty("--mx",px.toFixed(3)); a.style.setProperty("--my",py.toFixed(3)); }
    anim=(Math.abs(tx-px)+Math.abs(ty-py)>.002)?requestAnimationFrame(paso):null; };
  hero?.addEventListener("pointermove",e=>{ const r=hero.getBoundingClientRect(); tx=(e.clientX-r.left)/r.width*2-1; ty=(e.clientY-r.top)/r.height*2-1; if(!anim) anim=requestAnimationFrame(paso); });
  hero?.addEventListener("pointerleave",()=>{ tx=0; ty=0; if(!anim) anim=requestAnimationFrame(paso); });
}

/* ---------- menús desplegables (teclado) ---------- */
$$(".dd").forEach(d=>{ const b=$(".dd-b",d); b.addEventListener("keydown",e=>{ if(e.key==="ArrowDown"){ e.preventDefault(); d.classList.add("abierto"); $(".dd-m a",d).focus(); } }); });
document.addEventListener("click",e=>{ if(!e.target.closest(".dd")) $$(".dd").forEach(d=>d.classList.remove("abierto")); });

enlazar(); pintarFiltros(); pintarProductos(); pintarFiltrosAni(); pintarAnimales(); pintarCarro(); marcar(); reiniciar(); ir();
{ const k=RUTAS_ART.indexOf(decodeURIComponent(location.pathname.slice(1))); if(k>=0) abrirArt(k); }
})();
