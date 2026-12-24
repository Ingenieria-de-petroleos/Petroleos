// Los SVG de la marca, trazados a partir del logo de Ingeniería de Petróleos. Uso: node tools/logos.mjs y luego npm run marca
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import opentype from 'opentype.js';

const ruta = (r) => fileURLToPath(new URL(r, new URL('..', import.meta.url)));
const [NOCHE, MARINO, CRUDO, ORO, ORO_CLARO] = ['#0b1f3a', '#12315c', '#061021', '#d4af37', '#e6c766'];

// Trazado sobre el logo que usa la Facultad de Minas (coordenadas de la imagen ampliada: centro 457 390, radio 370)
const vista = (dentro) => `<g transform="translate(512 512) scale(1.378) translate(-457 -390)">${dentro}</g>`;
const trazo = (d, ancho, color = CRUDO) => `<path fill="none" stroke="${color}" stroke-width="${ancho}" d="${d}"/>`;
const escena = `<circle cx="480" cy="357" r="145" fill="${ORO}"/>`
  + `<path fill="${CRUDO}" d="M313 401 560 309 571 339 324 430ZM547 284C585 294 608 326 604 372L570 369C573 349 567 335 556 327L538 318Z"/>`
  + trazo('M447 364 402 528M447 364 498 528M421 446H478M341 418 349 474', 21) + trazo('M590 366V528', 8)
  + `<circle cx="349" cy="474" r="47" fill="${CRUDO}"/><circle cx="447" cy="364" r="16" fill="#fff"/>`
  + `<path fill="${CRUDO}" d="M180 522H730V660H180Z"/>` + trazo('M180 564H730', 14, ORO) + trazo('M330 601H585', 12, ORO);
const centro = `<clipPath id="o"><circle cx="457" cy="390" r="250"/></clipPath>`
  + vista(`<circle cx="457" cy="390" r="257" fill="${NOCHE}"/><g clip-path="url(#o)">${escena}</g><circle cx="457" cy="390" r="257" fill="none" stroke="#fff" stroke-width="17"/>`);
const fondo = `<circle cx="512" cy="512" r="510" fill="${NOCHE}"/><circle cx="512" cy="512" r="494" fill="none" stroke="${ORO}" stroke-width="8"/>`;
const puntos = `<g fill="${ORO}"><circle cx="84" cy="512" r="15"/><circle cx="940" cy="512" r="15"/></g>`;
// El símbolo (barra, favicon) no lleva las letras: el centro crece para que se lea en chico
const SIMBOLO = fondo + `<g transform="translate(512 512) scale(1.3) translate(-512 -512)">${centro}</g>`;

const fuente = (peso) => {
  const b = readFileSync(ruta(`node_modules/@fontsource/montserrat/files/montserrat-latin-${peso}-normal.woff`));
  return opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength));
};
const F = fuente(800);
// Texto convertido a trazos: el SVG no depende de ninguna letra instalada
const letras = (texto, x, y, cuerpo, color) => `<path fill="${color}" d="${F.getPath(texto, x, y, cuerpo).toPathData(1)}"/>`;
const ancho = (texto, cuerpo) => F.getAdvanceWidth(texto, cuerpo);
const svg = (caja, w, h, dentro) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${caja}" width="${w}" height="${h}">${dentro}</svg>\n`;
const simbolo = (x, y, lado) => `<g transform="translate(${x} ${y}) scale(${(lado / 1024).toFixed(5)})">${SIMBOLO}</g>`;

const horizontal = (arriba, abajo) => {
  const w = Math.ceil(236 + Math.max(ancho('Ingeniería de', 74), ancho('Petróleos', 92)) + 8);
  return svg(`0 0 ${w} 208`, w * 3, 624, simbolo(4, 4, 200) + letras('Ingeniería de', 236, 88, 74, arriba) + letras('Petróleos', 236, 178, 92, abajo));
};
// Texto en arco, letra por letra y convertido a trazos. abre: grados que ocupa; abajo: se lee derecho en la base
const enArco = (texto, cuerpo, radio, abre, color, abajo = false) => {
  const letrasT = [...texto];
  const anchos = letrasT.map((l) => ancho(l, cuerpo));
  const extra = ((abre * Math.PI / 180) * radio - anchos.reduce((s, x) => s + x, 0)) / (letrasT.length - 1);
  const largo = anchos.reduce((s, x) => s + x, 0) + extra * (letrasT.length - 1);
  let x = 0;
  return letrasT.map((l, i) => {
    const medio = x + anchos[i] / 2 - largo / 2;
    x += anchos[i] + extra;
    if (l === ' ') return '';
    const giro = (medio / radio) * (180 / Math.PI) * (abajo ? -1 : 1);
    return `<path fill="${color}" transform="translate(512 512) rotate(${giro.toFixed(2)}) translate(${(-anchos[i] / 2).toFixed(1)} ${abajo ? radio : -radio})" d="${F.getPath(l, 0, 0, cuerpo).toPathData(1)}"/>`;
  }).join('');
};
const sello = svg('0 0 1024 1024', 1024, 1024, fondo + puntos + centro
  + enArco('INGENIERÍA DE PETRÓLEOS', 62, 397, 133, '#fff') + enArco('FACULTAD DE MINAS', 58, 450, 95, '#fff', true));
const icono = svg('0 0 1024 1024', 1024, 1024, `<rect width="1024" height="1024" fill="#fff"/>${simbolo(92, 92, 840)}`);

const escribir = (r, t) => writeFileSync(ruta(r), t);
escribir('public/img/marca/simbolo.svg', svg('0 0 1024 1024', 500, 500, SIMBOLO));
escribir('public/favicon.svg', svg('0 0 1024 1024', 64, 64, SIMBOLO));
escribir('public/img/marca/horizontal.svg', horizontal(NOCHE, MARINO));
escribir('public/img/marca/negativo.svg', horizontal('#fff', ORO_CLARO));
escribir('public/img/marca/principal-sello.svg', sello);
escribir('public/img/marca/icono-app.svg', icono);
console.log('marca lista');
