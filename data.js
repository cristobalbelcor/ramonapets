/* ===== Datos editables de Ramona Pets =====
   Todo lo que cambia seguido vive aquí: contacto, productos, animalitos, rifas, metas. */
window.RP = {
  whatsapp: "573138970593",
  telefono: "313 897 0593",
  correo: "petsramona@gmail.com",
  instagram: "https://instagram.com/fundacionramona.pets",
  facebook: "https://www.facebook.com/Ramonapets.bienestaranimal/",
  threads: "https://www.threads.com/@fundacionramona.pets",
  tiktok: "https://www.tiktok.com/@fundacionramona.pets",
  forms: {
    adopcion: "https://docs.google.com/forms/d/e/1FAIpQLSdwWjbP4tuUgO_iuXPOE4ivVWG3bChFmIeJsnBBVmLpOdU84Q/viewform",
    donacion: "https://docs.google.com/forms/d/e/1FAIpQLSdN5XwWIC1RepD_bFj56ikvdOFFUm-eFcY3thwuLPT4Un3NRw/viewform",
    hogar: "https://docs.google.com/forms/d/e/1FAIpQLSeAG9iI5sByI6Ik1fL2nLvHzImULU6yV5Sp1W-Do5Ik48I0gQ/viewform",
    voluntarios: "https://docs.google.com/forms/d/e/1FAIpQLSe7TraePKt7vzuYWQ6sRRC4c5WhAtUzJVTn5C3ZuTM-rcgMVA/viewform"
  },
  cuentas: [
    { banco: "Bancolombia", detalle: "Cuenta de ahorros", numero: "101 0000 1562", copiar: "10100001562" },
    { banco: "Nequi", detalle: "A nombre de la fundación", numero: "313 897 0593", copiar: "3138970593" },
    { banco: "Daviplata", detalle: "A nombre de la fundación", numero: "313 897 0593", copiar: "3138970593" }
  ],
  /* Meta de la deuda veterinaria. Actualiza "pendiente" cuando cambie; si lo dejas en null se oculta la barra. */
  deuda: { total: 15000000, pendiente: 15000000 },

  /* Productos de la tienda. precio: número en pesos, o null para "Pregunta el precio".
     foto: ruta de la imagen en img/prod/. */
  productos: [
    { id: "medias-perritos", nombre: "Medias con perritos", cat: "Medias", foto: "img/prod/medias-perritos.webp", detalle: "Medias de algodón con perritos tejidos. Cada compra ayuda a un rescatado.", precio: null, destacado: true },
    { id: "medias-gatitos", nombre: "Medias con gatitos", cat: "Medias", foto: "img/prod/medias-gatitos.webp", detalle: "Medias de algodón lila con gatitos traviesos.", precio: null, destacado: true },
    { id: "camiseta-gatos", nombre: "Camiseta con gatos", cat: "Camisetas", foto: "img/prod/camiseta-gatos.webp", detalle: "Camiseta crema con tres gaticos ilustrados. Pregunta por tallas.", precio: null, destacado: true },
    { id: "camiseta-perros", nombre: "Camiseta con perritos", cat: "Camisetas", foto: "img/prod/camiseta-perros.webp", detalle: "Camiseta lila con perritos rescatados ilustrados. Pregunta por tallas.", precio: null, destacado: true },
    { id: "panoleta", nombre: "Pañoleta para perrito", cat: "Para tu peludo", foto: "img/prod/panoleta.webp", detalle: "Pañoleta coral con huellitas para que tu peludo salga elegante.", precio: null },
    { id: "taza", nombre: "Taza peluda", cat: "Accesorios", foto: "img/prod/taza.webp", detalle: "Taza de cerámica con gatito y perrito abrazados.", precio: null },
    { id: "tote-patitas", nombre: "Bolsa de tela con huellitas", cat: "Accesorios", foto: "img/prod/tote-patitas.webp", detalle: "Bolsa de lona para el paseo o el mercado.", precio: null },
    { id: "lampara", nombre: "Lámpara LED personalizada", cat: "Accesorios", foto: "img/prod/lampara.webp", detalle: "Lámpara con el retrato de tu mascota grabado.", precio: null }
  ],

  /* Rescatados que buscan hogar o apoyo. estado: "hogar" (busca familia) | "ayuda" (necesita apoyo). */
  animales: [
    { nombre: "Regalo", especie: "gato", tipo: "Gato", foto: "img/regalo.jpg", estado: "hogar", edad: "≈ 7 meses", texto: "Gatico naranja de unos 7 meses, rescatado de un humedal amenazado por una obra. Llegó con heridas en la piel y la cabeza y mucho miedo a las personas. Hoy sana sus heridas y recupera la confianza; necesita atención veterinaria, alimento y padrinos." },
    { nombre: "Cielo", especie: "gato", tipo: "Gato", foto: "img/cielo.jpg", estado: "hogar", edad: "", texto: "Gatita rescatada de un humedal con jaula trampa. Es temerosa de los humanos y aprende a su ritmo que está segura. Se confirmó que no está embarazada. Necesita esterilización, vacunas, arena y alimento para gato." },
    { nombre: "Alma y Peter", especie: "perro", tipo: "Perros", foto: "img/alma-peter.jpg", estado: "hogar", edad: "", texto: "Los encontramos en Teusaquillo bajo la lluvia, mojados y pidiendo comida en restaurantes; creemos que fueron abandonados. Llegaron desnutridos y hoy se recuperan. Sus padrinos reciben sus avances en un grupo de WhatsApp." },
    { nombre: "Perrita de Boyacá", especie: "perro", tipo: "Perro", foto: "img/boyaca.jpg", estado: "hogar", edad: "", texto: "Se acercó a pedir comida en un restaurante de carretera en Boyacá. Tenía una herida en un bracito y estaba llena de pulgas. Es nerviosa y trabajamos con paciencia en su adaptación. Su rescate es en honor a Sid. Busca padrinos." },
    { nombre: "Caramela", especie: "perro", tipo: "Perro", foto: "img/caramela.jpg", estado: "hogar", edad: "", texto: "La encontramos en carretera y la ecografía confirmó que estaba embarazada de mínimo 3 bebés (parto previsto del 17 al 23 de noviembre). Necesita comida de cachorro, vacunas y desparasitación para ella y sus bebés, y su esterilización." },
    { nombre: "Niko León", especie: "perro", tipo: "Perro", foto: "img/niko.jpg", estado: "ayuda", edad: "", texto: "Lo encontraron entre la basura en Usme y pasó meses encerrado sin ver el sol. Llegó desnutrido y da vueltas en círculos. Sus exámenes virales salieron negativos y fue valorado por neurología. Necesita tratamiento, medicamentos y controles." }
  ],

  /* Rifas activas. Para publicar una: { titulo, premio, valor, fecha, foto, vendidos:[números], total:100 } */
  rifas: [],

  /* Planes de apadrinamiento (monto mensual en pesos; null = monto libre). Confirmar montos con Alejandra. */
  padrinos: [
    { monto: 5000, que: "Ayuda con desparasitantes y antipulgas" },
    { monto: 20000, que: "Cubre la comida de un rescatado" },
    { monto: 50000, que: "Comida, medicinas y controles" },
    { monto: null, que: "Aporta lo que puedas cada mes" }
  ],

  /* Formas de ayudar que se muestran en el inicio */
  formas: [
    { pre: "Quiero", t: "Adoptar", d: "Dale un hogar para siempre", img: "img/foto/adopta-p.webp", ir: "#adopta", color: "#F8C48C" },
    { pre: "Quiero", t: "Apadrinar", d: "Desde $5.000 al mes", img: "img/foto/apadrina.webp", ir: "#apadrina", color: "#F5A08A" },
    { pre: "Quiero", t: "Donar", d: "Ayúdanos con la deuda", img: "img/foto/dona.webp", ir: "#dona", color: "#F7D35A" },
    { pre: "Quiero donar", t: "Alimento", d: "Concentrado e insumos", img: "img/foto/alimento.webp", ir: "#especie", color: "#9FDDB9" },
    { pre: "Quiero ser", t: "Hogar de paso", d: "Recíbelo mientras sana", img: "img/foto/hogar.webp", ir: "#hogar", color: "#9DCFF2" },
    { pre: "Quiero ser", t: "Voluntario", d: "Únete al equipo", img: "img/foto/voluntario.webp", ir: "#voluntarios", color: "#F4A9CF" }
  ],

  /* Categorías de la tienda (círculos) */
  categorias: [
    { cat: "Medias", img: "img/foto/cat-medias.webp" },
    { cat: "Camisetas", img: "img/foto/cat-camisetas.webp" },
    { cat: "Accesorios", img: "img/foto/cat-accesorios.webp" },
    { cat: "Para tu peludo", img: "img/foto/cat-peludo.webp" }
  ],

  /* Consejos (artículos cortos) */
  consejos: [
    { tag: "Adopción", titulo: "5 preguntas antes de adoptar", foto: "img/foto/hero-pareja-p.webp",
      resumen: "Adoptar es un compromiso de 10 a 15 años. Estas preguntas te ayudan a saber si es el momento.",
      cuerpo: "<p>Un perro o un gato puede acompañarte entre 10 y 15 años. Antes de llenar el formulario, respóndete con sinceridad:</p><ol><li><b>¿Tengo tiempo?</b> Necesitan paseos, juego y compañía todos los días.</li><li><b>¿Tengo espacio?</b> Y si vivo en arriendo, ¿el contrato permite mascotas?</li><li><b>¿Me alcanza el presupuesto?</b> Comida, vacunas, desparasitación, veterinario y emergencias.</li><li><b>¿Toda mi familia está de acuerdo?</b> Incluidas alergias y la llegada de bebés.</li><li><b>¿Qué pasa si me mudo o cambia mi vida?</b> Tu peludo debe ir contigo.</li></ol><p>Si respondiste que sí a todo, ¡estás listo para cambiar una vida!</p>" },
    { tag: "Salud", titulo: "Alimentos peligrosos para perros y gatos", foto: "img/foto/alimento.webp",
      resumen: "Chocolate, uvas, cebolla y más: lo que nunca debes darles y qué hacer si lo comen.",
      cuerpo: "<p>Algunos alimentos que para nosotros son normales pueden intoxicar gravemente a perros y gatos:</p><ul><li><b>Chocolate y café</b> (cafeína y teobromina).</li><li><b>Uvas y uvas pasas</b>: pueden causar falla renal en perros.</li><li><b>Cebolla, ajo y cebollín</b>, crudos o cocinados.</li><li><b>Xilitol</b>: el endulzante de chicles y dulces sin azúcar.</li><li><b>Alcohol</b> y masa cruda con levadura.</li><li><b>Huesos cocinados</b>: se astillan.</li><li>En gatos, los <b>lirios</b> (la planta) son muy tóxicos, y la leche suele caerles mal.</li></ul><p><b>Si crees que tu peludo comió algo de esto, llévalo al veterinario de inmediato.</b> No esperes síntomas ni le provoques el vómito sin indicación profesional.</p>" },
    { tag: "Bienestar", titulo: "¿Por qué esterilizar?", foto: "img/escuelas.jpg",
      resumen: "Esterilizar evita camadas que terminan en la calle y protege la salud de tu peludo.",
      cuerpo: "<p>Cada año nacen miles de perros y gatos que terminan abandonados. Esterilizar es la forma más efectiva de evitarlo.</p><ul><li><b>Evita camadas no deseadas</b> y el abandono.</li><li>En hembras, <b>reduce el riesgo de tumores mamarios e infecciones del útero</b> (piometra).</li><li>En machos, <b>evita el cáncer testicular</b> y suele reducir el marcaje y las escapadas.</li></ul><p>Pregúntale a tu veterinario la edad adecuada para tu peludo. En Ramona Pets hemos apoyado más de 1.000 esterilizaciones en jornadas de bajo costo.</p>" }
  ],


  historias: ["img/f1.jpg", "img/f2.jpg", "img/f3.jpg", "img/f4.jpg"]
};
