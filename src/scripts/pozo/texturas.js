// Texturas de roca calculadas en el navegador: color y relieve salen del mismo mapa de alturas, sin descargar nada
import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from 'three';

// En pantallas pequeñas basta la mitad: cuatro veces menos cálculo
const LADO = typeof innerWidth === 'number' && innerWidth <= 860 ? 256 : 512;
/** Devuelve el turno al navegador entre textura y textura para no congelar la página */
export const pausa = () => new Promise((seguir) => setTimeout(seguir));

export function azar(semilla = 7) {
  let n = semilla;
  return () => (n = (n * 16807) % 2147483647) / 2147483647;
}

/** Ruido suave que se repite sin costura: `celdas` manchas a lo ancho */
function ruido(celdas, dado) {
  const v = Float32Array.from({ length: celdas * celdas }, dado);
  const en = (i, j) => v[(j % celdas) * celdas + (i % celdas)];
  return (x, y) => {
    const px = x * celdas, py = y * celdas, i = Math.floor(px), j = Math.floor(py);
    const fx = px - i, fy = py - j, sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
    const a = en(i, j) + (en(i + 1, j) - en(i, j)) * sx, b = en(i, j + 1) + (en(i + 1, j + 1) - en(i, j + 1)) * sx;
    return a + (b - a) * sy;
  };
}

/** Granos apretados: devuelve [distancia al grano más cercano, al segundo, tono del grano] */
function granos(celdas, dado) {
  const puntos = Float32Array.from({ length: celdas * celdas * 3 }, dado);
  return (x, y) => {
    const px = x * celdas, py = y * celdas, ci = Math.floor(px), cj = Math.floor(py);
    let d1 = 9, d2 = 9, tono = 0;
    for (let j = cj - 1; j <= cj + 1; j += 1) {
      for (let i = ci - 1; i <= ci + 1; i += 1) {
        const k = (((j + celdas) % celdas) * celdas + ((i + celdas) % celdas)) * 3;
        const d = Math.hypot(i + puntos[k] - px, j + puntos[k + 1] - py);
        if (d < d1) { d2 = d1; d1 = d; tono = puntos[k + 2]; } else if (d < d2) d2 = d;
      }
    }
    return [d1, d2, tono];
  };
}

const lienzo = () => {
  const c = document.createElement('canvas');
  c.width = c.height = LADO;
  return c;
};
function textura(c, color) {
  const t = new CanvasTexture(c);
  if (color) t.colorSpace = SRGBColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping;
  t.anisotropy = 8;
  return t;
}
const hex = (h) => [1, 3, 5].map((i) => Number.parseInt(h.slice(i, i + 2), 16));

/** Del mapa de alturas salen las normales, para que la luz rasante marque cada grano */
function normales(alturas, fuerza) {
  const c = lienzo(), g = c.getContext('2d'), img = g.createImageData(LADO, LADO);
  const h = (x, y) => alturas[((y + LADO) % LADO) * LADO + ((x + LADO) % LADO)];
  for (let y = 0; y < LADO; y += 1) {
    for (let x = 0; x < LADO; x += 1) {
      const dx = (h(x - 1, y) - h(x + 1, y)) * fuerza, dy = (h(x, y + 1) - h(x, y - 1)) * fuerza, l = Math.hypot(dx, dy, 1);
      img.data.set([128 + (127 * dx) / l, 128 + (127 * dy) / l, 128 + 127 / l, 255], (y * LADO + x) * 4);
    }
  }
  g.putImageData(img, 0, 0);
  return textura(c, false);
}

/** Pinta una roca: `pixel(u, v)` devuelve [r, g, b, altura] */
function pintar(pixel, fuerza) {
  const c = lienzo(), g = c.getContext('2d'), img = g.createImageData(LADO, LADO), alturas = new Float32Array(LADO * LADO);
  for (let y = 0; y < LADO; y += 1) {
    for (let x = 0; x < LADO; x += 1) {
      const [r, v, b, h] = pixel(x / LADO, y / LADO);
      img.data.set([r, v, b, 255], (y * LADO + x) * 4);
      alturas[y * LADO + x] = h;
    }
  }
  g.putImageData(img, 0, 0);
  return { map: textura(c, true), normalMap: normales(alturas, fuerza) };
}

/** Roca en láminas (arenisca, lutita, caliza, suelo): vetas onduladas, grano fino y grietas */
export function estratificada(color, { laminas = 14, contraste = 0.16, grietas = 0, grano = 0.14, fuerza = 2.4, semilla = 3 } = {}) {
  const dado = azar(semilla), base = hex(color);
  const onda = ruido(4, dado), medio = ruido(16, dado), fino = ruido(128, dado), grieta = ruido(9, dado), vetas = ruido(laminas * 2, dado);
  return pintar((u, v) => {
    const w = v + (onda(u, v) - 0.5) * 0.09 + (medio(u, v) - 0.5) * 0.02;
    const banda = vetas(0.13, ((w % 1) + 1) % 1) - 0.5, g = fino(u, v) - 0.5, mancha = medio(u, v) - 0.5;
    const rota = grietas && Math.abs(grieta(u + mancha * 0.12, v) - 0.5) < 0.012 ? grietas : 0;
    const k = 1 + banda * contraste * 2 + g * grano * 2 + mancha * 0.14 - rota;
    return [base[0] * k, base[1] * k, base[2] * k, banda * 1.2 + g * 0.7 + mancha - rota * 3];
  }, fuerza);
}

/** Roca porosa: granos de cuarzo con el fluido llenando los huecos */
export function porosa(grano, fluido, { celdas = 72, fuerza = 2.2, semilla = 11 } = {}) {
  const dado = azar(semilla), cg = hex(grano), cf = hex(fluido);
  const forma = granos(celdas, dado), fino = ruido(128, dado), nube = ruido(5, dado);
  return pintar((u, v) => {
    const [d1, d2, tono] = forma(u, v), borde = d2 - d1;
    const g = fino(u, v) - 0.5, n = nube(u, v) - 0.5;
    if (borde < 0.13 + n * 0.14) return [cf[0] * (1 + n * 0.5), cf[1] * (1 + n * 0.5), cf[2] * (1 + n * 0.5), 0];
    const k = 0.82 + tono * 0.36 + g * 0.3 + n * 0.12;
    return [cg[0] * k, cg[1] * k, cg[2] * k, Math.min(0.9, borde * 1.6) + g * 0.3];
  }, fuerza);
}
