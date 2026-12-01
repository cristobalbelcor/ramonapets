# Ramona Pets · Fundación de rescate animal

Sitio web de la **Fundación Ramona Pets**, que rescata, rehabilita y da en adopción perros y gatos en Bogotá y alrededores desde 2015.

**En vivo:** https://ramonapets.classify.in.net

![Portada en escritorio](docs/capturas/pc-inicio.jpg)

## Qué incluye

- **Portada con carrusel**: tres escenas (rescata, apadrina, compra) con fundido, barra de progreso, pausa, deslizar con el dedo y parallax suave con el mouse. El círculo punteado gira por detrás de cada animal gracias a una máscara CSS con la silueta de la foto.
- **Adopta**: fichas de los rescatados que buscan hogar o necesitan apoyo, pasos del proceso y formulario de adopción.
- **Cómo ayudar**: donaciones (con copiado de cuentas en un toque), apadrinamiento, donación en especie, hogar de paso, voluntariado y difusión.
- **Tienda con causa** con carrito y pedido por WhatsApp, **rifas**, **Nosotros**, finales felices y artículos de "Aprende con Ramona".
- **Experiencia móvil** tipo app: barra de pestañas inferior, primera pantalla que se ajusta al alto de cada celular y áreas táctiles de 44 px.
- **Vista previa al compartir** (Open Graph) con imagen propia de 1200×630.

## Capturas

| Celular | | | |
|---|---|---|---|
| ![](docs/capturas/movil-inicio.jpg) | ![](docs/capturas/movil-adopta.jpg) | ![](docs/capturas/movil-ayudar.jpg) | ![](docs/capturas/movil-tienda.jpg) |

| Escritorio | |
|---|---|
| ![](docs/capturas/pc-adopta.jpg) | ![](docs/capturas/pc-ayudar.jpg) |
| ![](docs/capturas/pc-tienda.jpg) | ![](docs/capturas/pc-nosotros.jpg) |

## Tecnología

Sitio estático sin dependencias ni paso de compilación:

| Archivo | Para qué |
|---|---|
| `index.html` | Todas las vistas (SPA por hash: `#inicio`, `#adopta`, `#ayudar`, `#tienda`, `#rifas`, `#nosotros`) e íconos SVG en sprite |
| `styles.css` | Estilos, animaciones de entrada y diseño responsivo (escritorio, tableta y celular) |
| `app.js` | Navegación, carrusel, carrito, buscador y parallax |
| `data.js` | **Todo lo editable**: rescatados, productos, cuentas, deuda veterinaria, rifas y contacto |
| `img/` | Fotos en WebP/JPG, siluetas de máscara y logo |

Para actualizar contenidos basta con editar `data.js`.

## Correr en local

```bash
python3 -m http.server 8000
# abrir http://localhost:8000
```

> Usa un servidor local: las máscaras CSS del carrusel no cargan abriendo el archivo directamente (`file://`).

## Despliegue

Servido desde una Raspberry Pi con un túnel de Cloudflare. Los archivos CSS y JS llevan `?v=N` para forzar la recarga en cada versión.
