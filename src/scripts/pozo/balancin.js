// El balancín de bombeo mecánico, con sus partes de verdad: patín, torre, viga en I, cabeza de caballo, reductor, manivelas y cabezal
import { ExtrudeGeometry, Group, Path, Shape } from 'three';
import { aro, barra, brida, caja, cilindro, escalera, malla, metal, perfil, pintura, tender, tubo, tumbado } from './piezas.js';

export const Z = 1.35; // plano del balancín
const PX = 0.35, PY = 1.58; // eje de la viga
const CX = -0.78, CY = 0.68, R = 0.26; // eje del reductor y radio de la manivela
export const BOCA = 1.62; // x del pozo

const extruido = (forma, fondo, mat, z) => malla(new ExtrudeGeometry(forma, { depth: fondo, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2, curveSegments: 40 }), mat, 0, 0, z);

/** Viga en I: dos aletas, el alma y sus rigidizadores */
function vigaI(mat, largo, alto, x, y, z) {
  const g = new Group();
  for (const s of [-1, 1]) g.add(caja(largo, 0.032, 0.17, mat, 0, (s * alto) / 2, 0));
  g.add(caja(largo, alto, 0.036, mat, 0, 0, 0));
  for (let i = -largo / 2 + 0.12; i < largo / 2; i += 0.32) g.add(caja(0.022, alto - 0.02, 0.14, mat, i, 0, 0));
  g.position.set(x, y, z);
  return g;
}

function patin(g, { acero, negro }) {
  for (const dz of [-0.3, 0.3]) g.add(vigaI(negro, 3.1, 0.1, 0, 0.09, Z + dz));
  for (let x = -1.5; x <= 1.5; x += 0.5) g.add(caja(0.07, 0.07, 0.62, negro, x, 0.09, Z));
  for (const x of [-1.45, -0.5, 0.5, 1.45]) for (const dz of [-0.3, 0.3]) g.add(cilindro(0.028, 0.06, acero, x, 0.17, Z + dz, 6));
}

/** Torre de cuatro patas con cruces de refuerzo y escalera */
function torre(g, { casco, acero }) {
  const base = (dx, dz) => [PX + dx * 0.46, 0.15, Z + dz * 0.34], tope = (dx, dz) => [PX + dx * 0.07, PY - 0.14, Z + dz * 0.1];
  const en = (dx, dz, f) => base(dx, dz).map((v, i) => v + (tope(dx, dz)[i] - v) * f);
  for (const dx of [-1, 1]) for (const dz of [-1, 1]) g.add(perfil(0.062, casco, base(dx, dz), tope(dx, dz)));
  for (const [f0, f1] of [[0.04, 0.42], [0.42, 0.74]]) {
    for (const dz of [-1, 1]) g.add(perfil(0.026, casco, en(-1, dz, f0), en(1, dz, f1)), perfil(0.026, casco, en(1, dz, f0), en(-1, dz, f1)), perfil(0.03, casco, en(-1, dz, f1), en(1, dz, f1)));
    for (const dx of [-1, 1]) g.add(perfil(0.026, casco, en(dx, -1, f1), en(dx, 1, f1)));
  }
  g.add(escalera(acero, PX + 0.02, Z + 0.4, 0.15, 1.18));
  g.add(caja(0.3, 0.06, 0.3, casco, PX, PY - 0.12, Z), tumbado('z', 0.085, 0.3, acero, PX, PY - 0.04, Z));
}

/** La viga que se mece, con la cabeza de caballo calada y el balancín de cola */
function viga(g, { casco, oro, acero }) {
  const v = new Group();
  v.position.set(PX, PY + 0.06, Z);
  v.add(vigaI(casco, 2.25, 0.2, -0.02, 0, 0), tumbado('z', 0.05, 0.3, acero, 0, -0.04, 0), tumbado('z', 0.042, 0.52, acero, -1.08, -0.08, 0));
  const cabeza = new Shape();
  cabeza.absarc(0, 0, 1.3, -0.33, 0.24, false);
  cabeza.absarc(0, 0, 1.02, 0.17, -0.2, true);
  cabeza.closePath();
  const ventana = new Path();
  ventana.absarc(1.17, 0.015, 0.055, 0, Math.PI * 2, false);
  cabeza.holes.push(ventana);
  v.add(extruido(cabeza, 0.05, oro, -0.09), extruido(cabeza, 0.05, oro, 0.04));
  for (const a of [-0.25, -0.05, 0.17]) v.add(caja(0.05, 0.05, 0.13, oro, Math.cos(a) * 1.27, Math.sin(a) * 1.27, 0));
  g.add(v);
  return v;
}

/** Manivela con su contrapeso en sector */
function manivela(dz, { casco, oro, acero }) {
  const m = new Group(), brazo = new Shape();
  brazo.moveTo(-0.1, -0.1);
  brazo.lineTo(R + 0.08, -0.05);
  brazo.absarc(R + 0.08, 0, 0.05, -Math.PI / 2, Math.PI / 2, false);
  brazo.lineTo(-0.1, 0.1);
  const peso = new Shape();
  peso.absarc(0, 0, 0.46, Math.PI * 0.78, Math.PI * 1.22, false);
  peso.absarc(0, 0, 0.13, Math.PI * 1.22, Math.PI * 0.78, true);
  m.add(extruido(brazo, 0.05, casco, -0.025), extruido(peso, 0.09, oro, -0.045), tumbado('z', 0.07, 0.13, acero, 0, 0, 0), tumbado('z', 0.034, 0.14, acero, R, 0, 0));
  m.position.set(CX, CY, Z + dz);
  return m;
}

/** Reductor, motor con aletas, poleas y correa */
function transmision(g, { casco, acero, negro }) {
  g.add(caja(0.42, 0.34, 0.36, casco, CX, 0.66, Z, 0.09), caja(0.5, 0.36, 0.3, casco, CX, 0.32, Z), caja(0.56, 0.04, 0.42, negro, CX, 0.16, Z));
  for (let i = -0.15; i <= 0.16; i += 0.1) g.add(caja(0.018, 0.3, 0.38, casco, CX + i, 0.66, Z));
  g.add(tumbado('z', 0.05, 0.56, acero, CX, CY, Z), tumbado('x', 0.13, 0.32, casco, -1.38, 0.34, Z));
  for (let i = -0.12; i <= 0.13; i += 0.04) g.add(tumbado('x', 0.147, 0.012, negro, -1.38 + i, 0.34, Z));
  g.add(caja(0.34, 0.06, 0.3, negro, -1.38, 0.18, Z), tumbado('z', 0.075, 0.05, acero, -1.38, 0.34, Z + 0.21), tumbado('z', 0.17, 0.05, acero, -0.92, 0.62, Z + 0.21));
  g.add(tubo([[-1.4, 0.415, Z + 0.21], [-0.93, 0.79, Z + 0.21], [-0.75, 0.66, Z + 0.21], [-0.85, 0.46, Z + 0.21], [-1.4, 0.265, Z + 0.21], [-1.455, 0.34, Z + 0.21], [-1.4, 0.415, Z + 0.21]], 0.012, negro, 90, 0.2));
}

/** Cabezal: bridas apiladas, válvulas con volante y la línea que sale */
function cabezal(g, { casco, oro, acero, negro }) {
  g.add(cilindro(0.1, 0.34, negro, BOCA, 0.2, Z), brida(0.16, acero, BOCA, 0.08, Z), brida(0.14, acero, BOCA, 0.3, Z), cilindro(0.055, 0.22, acero, BOCA, 0.47, Z), brida(0.1, casco, BOCA, 0.42, Z));
  for (const s of [-1, 1]) {
    const volante = aro(0.075, 0.012, oro, BOCA + s * 0.26, 0.2, Z);
    volante.rotation.set(0, Math.PI / 2, 0);
    g.add(tumbado('x', 0.038, 0.36, acero, BOCA + s * 0.16, 0.2, Z), brida(0.075, casco, BOCA + s * 0.16, 0.2, Z, 'x'), volante);
  }
  g.add(tubo([[BOCA, 0.2, Z], [BOCA, 0.18, Z + 0.3], [BOCA, 0.07, Z + 0.42], [BOCA, 0.02, 2.04]], 0.04, acero, 40, 0.1));
}

/** Arma el balancín y devuelve la función que lo mueve: manivela, bielas, viga y varilla van enlazadas */
export function balancin(escena) {
  const g = new Group();
  const M = { casco: pintura('#17395f'), oro: pintura('#c29a2b'), acero: metal('#a9b0b8'), negro: metal('#20252c', 0.6, 0.6) };
  patin(g, M);
  torre(g, M);
  const v = viga(g, M);
  transmision(g, M);
  cabezal(g, M);
  const manivelas = [-0.31, 0.31].map((dz) => manivela(dz, M));
  const bielas = [-0.27, 0.27].map(() => barra(0.028, M.casco)), cables = [-0.04, 0.04].map(() => barra(0.006, M.negro));
  const puente = caja(0.07, 0.035, 0.16, M.negro, BOCA, 1, Z), varilla = barra(0.017, metal('#e6e9ee', 0.12, 1));
  g.add(...manivelas, ...bielas, ...cables, puente, varilla);
  escena.add(g);
  return (t) => {
    const giro = t * 1.5, angulo = 0.17 * Math.sin(giro), fase = -giro - Math.PI / 2;
    v.rotation.z = angulo;
    const colaX = PX - 1.08 * Math.cos(angulo) + 0.08 * Math.sin(angulo), colaY = PY + 0.06 - 1.08 * Math.sin(angulo) - 0.08 * Math.cos(angulo);
    manivelas.forEach((m) => { m.rotation.z = fase; });
    bielas.forEach((b, i) => tender(b, CX + R * Math.cos(fase), CY + R * Math.sin(fase), Z + (i ? 0.37 : -0.37), colaX, colaY, Z + (i ? 0.24 : -0.24)));
    // El cable cuelga siempre tangente a la cabeza: sube y baja sin irse de lado
    const carrera = PY - 0.5 + 1.3 * angulo;
    cables.forEach((c, i) => tender(c, BOCA + 0.04, PY + 0.06, Z + (i ? 0.05 : -0.05), BOCA, carrera, Z + (i ? 0.05 : -0.05)));
    puente.position.y = carrera;
    tender(varilla, BOCA, carrera, Z, BOCA, 0.5, Z);
  };
}
