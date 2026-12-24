// Materiales y piezas de taller que comparten la maquinaria y el subsuelo
import {
  BoxGeometry, CatmullRomCurve3, CylinderGeometry, Group, Mesh, MeshPhysicalMaterial, MeshStandardMaterial, TorusGeometry, TubeGeometry, Vector3,
} from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/** Pintura industrial: color mate con una capa de barniz que coge el reflejo del estudio */
export const pintura = (color) => new MeshPhysicalMaterial({ color, roughness: 0.52, metalness: 0.25, clearcoat: 0.45, clearcoatRoughness: 0.35 });
export const metal = (color, roughness = 0.36, metalness = 0.9) => new MeshStandardMaterial({ color, roughness, metalness });

export function sombra(m) {
  m.castShadow = m.receiveShadow = true;
  return m;
}
export const malla = (geo, mat, x = 0, y = 0, z = 0) => {
  const m = sombra(new Mesh(geo, mat));
  m.position.set(x, y, z);
  return m;
};
export const caja = (w, h, d, mat, x, y, z, r = 0.012) => malla(new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.2, h / 2.2, d / 2.2)), mat, x, y, z);
export const cilindro = (r, h, mat, x, y, z, caras = 32) => malla(new CylinderGeometry(r, r, h, caras), mat, x, y, z);
/** Cilindro acostado: eje 'x' o 'z' */
export function tumbado(eje, r, h, mat, x, y, z, caras) {
  const m = cilindro(r, h, mat, x, y, z, caras);
  m.rotation[eje === 'x' ? 'z' : 'x'] = Math.PI / 2;
  return m;
}

const EJE = new Vector3(0, 1, 0), VA = new Vector3(), VB = new Vector3();
/** Estira una pieza de 1 de alto entre dos puntos, sin crear geometría nueva */
export function tender(b, ax, ay, az, bx, by, bz) {
  VA.set(ax, ay, az);
  VB.set(bx, by, bz).sub(VA);
  b.scale.set(1, VB.length(), 1);
  b.position.copy(VA).addScaledVector(VB, 0.5);
  b.quaternion.setFromUnitVectors(EJE, VB.normalize());
}
const unidad = new BoxGeometry(1, 1, 1);
/** Perfil cuadrado (torres, escaleras) entre dos puntos */
export function perfil(grosor, mat, a, b) {
  const g = new Group(), m = sombra(new Mesh(unidad, mat));
  m.scale.set(grosor, 1, grosor);
  g.add(m);
  tender(g, ...a, ...b);
  return g;
}
/** Barra redonda que se puede volver a tender en cada cuadro */
export const barra = (grosor, mat) => sombra(new Mesh(new CylinderGeometry(grosor, grosor, 1, 12), mat));
export function tubo(puntos, radio, mat, tramos = 80, tension = 0.08) {
  const curva = new CatmullRomCurve3(puntos.map((p) => new Vector3(...p)), false, 'catmullrom', tension);
  return sombra(new Mesh(new TubeGeometry(curva, tramos, radio, 14), mat));
}
export const aro = (r, grosor, mat, x, y, z) => {
  const m = malla(new TorusGeometry(r, grosor, 8, 48), mat, x, y, z);
  m.rotation.x = Math.PI / 2;
  return m;
};

/** Brida: disco con su corona de pernos, mirando por el eje y, x o z */
export function brida(r, mat, x, y, z, eje = 'y') {
  const g = new Group();
  g.add(cilindro(r, r * 0.34, mat, 0, 0, 0, 28));
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * Math.PI * 2;
    g.add(cilindro(r * 0.1, r * 0.56, mat, Math.cos(a) * r * 0.76, 0, Math.sin(a) * r * 0.76, 6));
  }
  g.position.set(x, y, z);
  if (eje === 'x') g.rotation.z = Math.PI / 2;
  if (eje === 'z') g.rotation.x = Math.PI / 2;
  return g;
}

/** Escalera de gato entre dos alturas */
export function escalera(mat, x, z, desde, hasta, ancho = 0.14) {
  const g = new Group();
  for (const dx of [-ancho / 2, ancho / 2]) g.add(perfil(0.016, mat, [x + dx, desde, z], [x + dx, hasta, z]));
  for (let y = desde + 0.07; y < hasta; y += 0.085) g.add(perfil(0.01, mat, [x - ancho / 2, y, z], [x + ancho / 2, y, z]));
  return g;
}
