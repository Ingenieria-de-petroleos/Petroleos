// El bloque de roca: estratos irregulares, la trampa anticlinal y sus fluidos ordenados por densidad
import { CanvasTexture, Color, ExtrudeGeometry, Mesh, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Shape, Vector2 } from 'three';
import { malla, tubo } from './piezas.js';
import { estratificada, pausa, porosa } from './texturas.js';

export const ANCHO = 9, FONDO = 4, FRENTE = FONDO / 2 + 0.04;
const GOC = -2.35, OWC = -3.5; // contactos gas-petróleo y petróleo-agua: son horizontales
const domo = (x) => Math.exp(-(((x - 0.6) / 2.2) ** 2));
// Los límites entre capas nunca son rectos: dos ondas sueltas los quiebran
const quiebre = (x, k) => 0.045 * Math.sin(x * 2.3 + k) + 0.022 * Math.sin(x * 6.1 + k * 3);
const capa = (base, alza, k) => (x) => base + alza * domo(x) + quiebre(x, k);

function roca({ map, normalMap }, relieve = 1) {
  map.repeat.set(0.42, 0.42);
  normalMap.repeat.set(0.42, 0.42);
  return new MeshStandardMaterial({ map, normalMap, normalScale: new Vector2(relieve, relieve), roughness: 0.93, emissive: new Color('#ffffff'), emissiveMap: map, emissiveIntensity: 0 });
}

async function materiales() {
  const recetas = {
    tierra: () => roca(estratificada('#4d3a2b', { laminas: 4, grano: 0.3, contraste: 0.2, fuerza: 3.4 })),
    arenisca: () => roca(estratificada('#a4845a', { laminas: 18, contraste: 0.2, semilla: 5 })),
    caliza: () => roca(estratificada('#8c8577', { laminas: 7, contraste: 0.1, grietas: 0.14, semilla: 9 })),
    sello: () => roca(estratificada('#414852', { laminas: 40, contraste: 0.24, grano: 0.07, semilla: 13 }), 0.8),
    gas: () => roca(porosa('#cdbb90', '#efe3b4')),
    crudo: () => roca(porosa('#946428', '#120902', { celdas: 60, semilla: 17 })),
    agua: () => roca(porosa('#a89a7c', '#1d5f8c', { semilla: 23 })),
    base: () => roca(estratificada('#34302d', { laminas: 10, grietas: 0.2, grano: 0.22, fuerza: 3.2, semilla: 29 })),
  };
  const M = {};
  for (const [nombre, receta] of Object.entries(recetas)) {
    await pausa();
    M[nombre] = receta();
  }
  return M;
}

/** Un estrato: el perfil entre dos curvas, extruido a lo largo del bloque */
function estrato(arriba, abajo, mat, desde = -ANCHO / 2, hasta = ANCHO / 2) {
  const N = 140, s = new Shape(), x = (i) => desde + ((hasta - desde) * i) / N;
  s.moveTo(x(0), arriba(x(0)));
  for (let i = 1; i <= N; i += 1) s.lineTo(x(i), arriba(x(i)));
  for (let i = N; i >= 0; i -= 1) s.lineTo(x(i), Math.min(abajo(x(i)), arriba(x(i)) - 0.004));
  return malla(new ExtrudeGeometry(s, { depth: FONDO, bevelEnabled: false }), mat, 0, 0, -FONDO / 2);
}

/** La sombra oscura de cada contacto entre capas, en la cara que se ve */
function contacto(curva) {
  const puntos = Array.from({ length: 90 }, (_, i) => {
    const x = -ANCHO / 2 + (ANCHO * i) / 89;
    return [x, curva(x), FONDO / 2];
  });
  return tubo(puntos, 0.009, new MeshBasicMaterial({ color: '#15100c', transparent: true, opacity: 0.55 }), 260);
}

/** Sombra suave bajo el bloque, para que descanse sobre algo */
function peana() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d'), r = g.createRadialGradient(128, 128, 20, 128, 128, 128);
  r.addColorStop(0, 'rgba(0,0,0,0.7)');
  r.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 256, 256);
  const m = new Mesh(new PlaneGeometry(ANCHO * 1.7, FONDO * 2.6), new MeshBasicMaterial({ map: new CanvasTexture(c), transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2;
  m.position.y = -5.75;
  return m;
}

export async function subsuelo(escena) {
  const suelo = () => 0, a = capa(-0.3, 0, 1), b = capa(-1.25, 0.35, 2), c = capa(-2.1, 0.75, 4), techo = capa(-3, 1, 5), piso = capa(-4.6, 1, 7), fin = () => -5.4;
  const M = await materiales();
  escena.add(estrato(suelo, a, M.tierra), estrato(a, b, M.arenisca), estrato(b, c, M.caliza), estrato(c, techo, M.sello), estrato(piso, fin, M.base));
  // En la roca almacén: gas en la cresta, petróleo y debajo agua
  let g0 = null, g1 = null;
  for (let x = -ANCHO / 2; x <= ANCHO / 2; x += 0.02) if (techo(x) > GOC) { g0 ??= x; g1 = x; }
  if (g0 !== null) escena.add(estrato(techo, (x) => Math.max(GOC, piso(x)), M.gas, g0, g1));
  const minimo = (nivel) => (x) => Math.min(techo(x), nivel);
  const acotado = (f) => (x) => Math.max(f(x), piso(x));
  escena.add(estrato(minimo(GOC), acotado(minimo(OWC)), M.crudo), estrato(minimo(OWC), piso, M.agua));
  escena.add(...[a, b, c, techo, piso].map(contacto), peana());
  return M;
}
