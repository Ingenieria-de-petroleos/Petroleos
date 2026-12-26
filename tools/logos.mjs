// Los SVG de la marca, trazados a partir del logo de Ingeniería de Petróleos. Uso: node tools/logos.mjs y luego npm run marca
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import opentype from 'opentype.js';

const ruta = (r) => fileURLToPath(new URL(r, new URL('..', import.meta.url)));
const [NOCHE, MARINO, CRUDO, ORO, ORO_CLARO] = ['#0b1f3a', '#12315c', '#061021', '#d4af37', '#e6c766'];

// Trazado del logo de Ingeniería de Petróleos: el balancín dentro de la gota
const TRAZOS = JSON.parse(readFileSync(ruta('tools/logo-trazos.json'), 'utf8'));
const DIBUJO = `<circle cx="512" cy="512" r="512" fill="${TRAZOS.fondo}"/>` + TRAZOS.capas.map((c) => c.d ? `<path fill="${c.color}" d="${c.d}"/>` : `<g fill="${c.color}">${c.circulos.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('')}</g>`).join('');

const fuente = (peso) => {
  const b = readFileSync(ruta(`node_modules/@fontsource/montserrat/files/montserrat-latin-${peso}-normal.woff`));
  return opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
};
const F = fuente(800);
// Texto convertido a trazos: el SVG no depende de ninguna letra instalada
const letras = (texto, x, y, cuerpo, color) => `<path fill="${color}" d="${F.getPath(texto, x, y, cuerpo).toPathData(1)}"/>`;
const ancho = (texto, cuerpo) => F.getAdvanceWidth(texto, cuerpo);
const svg = (caja, w, h, dentro) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${caja}" width="${w}" height="${h}">${dentro}</svg>\n`;
const simbolo = (x, y, lado) => `<g transform="translate(${x} ${y}) scale(${(lado / 1024).toFixed(5)})">${DIBUJO}</g>`;

const horizontal = (arriba, abajo) => {
  const w = Math.ceil(236 + Math.max(ancho('Ingeniería de', 74), ancho('Petróleos', 92)) + 8);
  return svg(`0 0 ${w} 208`, w * 3, 624, simbolo(4, 4, 200) + letras('Ingeniería de', 236, 88, 74, arriba) + letras('Petróleos', 236, 178, 92, abajo));
};
const sello = svg('0 0 1024 1024', 1024, 1024, DIBUJO);
const icono = svg('0 0 1024 1024', 1024, 1024, `<rect width="1024" height="1024" fill="#fff"/>${simbolo(92, 92, 840)}`);

const escribir = (r, t) => writeFileSync(ruta(r), t);
escribir('public/img/marca/simbolo.svg', svg('0 0 1024 1024', 500, 500, DIBUJO));
escribir('public/favicon.svg', svg('0 0 1024 1024', 64, 64, DIBUJO));
escribir('public/img/marca/horizontal.svg', horizontal(NOCHE, MARINO));
escribir('public/img/marca/negativo.svg', horizontal('#fff', ORO_CLARO));
escribir('public/img/marca/principal-sello.svg', sello);
escribir('public/img/marca/icono-app.svg', icono);
console.log('marca lista');
