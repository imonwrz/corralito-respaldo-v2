# Corralito · El control de su rancho (versión de respaldo)

App web instalable (PWA) para productores de borregos en México. AgroTech Challenge 2027.

- Funciona **sin internet** después de abrirla una vez (service worker `sw-respaldo.js`).
- Datos guardados en el celular (IndexedDB, con localStorage de respaldo).
- Sin dependencias externas: letra Atkinson Hyperlegible (OFL) e íconos propios incluidos.

**Abrir la app:** https://imonwrz.github.io/corralito-respaldo-v2/

## Archivos
| Archivo | Qué hace |
|---|---|
| `index.html` | Página de la app |
| `estilos.css` | Paleta "del rancho", letra grande, contraste alto |
| `js/herramientas.js` | Fechas, huella SHA-256, código QR, Excel .xlsx y almacenamiento |
| `js/iconos.js` | Íconos y logo en SVG |
| `js/rancho-ejemplo.js` | Datos de ejemplo "Rancho La Esperanza" |
| `js/asistentes.js` | Registros paso a paso (parto, pesar, salud, destete, empadre, bajas, animal nuevo) |
| `js/app.js` | Pantallas, avisos, indicadores e innovaciones |
| `sw-respaldo.js`, `respaldo.webmanifest` | Instalación y uso sin internet |
