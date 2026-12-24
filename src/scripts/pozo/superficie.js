// La locación: terreno con relieve y maleza, placa de concreto, cerca, tanques y separador
import { Color, ConeGeometry, DodecahedronGeometry, Group, InstancedMesh, MeshStandardMaterial, Object3D, PlaneGeometry, SphereGeometry, Vector2 } from 'three';
import { BOCA, Z } from './balancin.js';
import { aro, brida, caja, cilindro, escalera, malla, metal, perfil, pintura, sombra, tubo, tumbado } from './piezas.js';
import { ANCHO, FONDO } from './subsuelo.js';
import { azar, estratificada } from './texturas.js';

const PLACA = { x0: -1.9, x1: 2.35, z0: 0.6, z1: 1.95 };
const libre = (x, z) => !(x > PLACA.x0 - 0.15 && x < PLACA.x1 + 0.15 && z > PLACA.z0 - 0.45) && !(x > -4.2 && x < -1.5 && z > -1.7 && z < 0.95);

function material(color, opciones, repetir, relieve = 1) {
  const { map, normalMap } = estratificada(color, opciones);
  map.repeat.set(...repetir);
  normalMap.repeat.set(...repetir);
  return new MeshStandardMaterial({ map, normalMap, normalScale: new Vector2(relieve, relieve), roughness: 0.97 });
}

function terreno() {
  const geo = new PlaneGeometry(ANCHO, FONDO, 150, 70), p = geo.attributes.position;
  for (let i = 0; i < p.count; i += 1) {
    const x = p.getX(i), z = -p.getY(i);
    const borde = Math.min(1, (ANCHO / 2 - Math.abs(x)) * 4, (FONDO / 2 - Math.abs(z)) * 4);
    const alto = 0.05 + 0.04 * Math.sin(x * 2.1) * Math.cos(z * 2.7) + 0.018 * Math.sin(x * 7.3 + z * 5.1);
    p.setZ(i, libre(x, z) ? Math.max(0, alto * borde) : 0.004 * borde);
  }
  geo.computeVertexNormals();
  const m = malla(geo, material('#6b6043', { laminas: 2, contraste: 0.05, grano: 0.45, fuerza: 3.5, semilla: 31 }, [3, 1.4]));
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.006;
  return m;
}

/** Miles de piezas sueltas (pasto y piedras) en una sola llamada de dibujo */
function regar(geo, mat, cuantas, colores, escala, dado) {
  const m = new InstancedMesh(geo, mat, cuantas), o = new Object3D(), c = new Color();
  for (let i = 0; i < cuantas; i += 1) {
    let x, z;
    do { x = (dado() - 0.5) * (ANCHO - 0.15); z = (dado() - 0.5) * (FONDO - 0.15); } while (!libre(x, z));
    o.position.set(x, 0.05, z);
    o.rotation.set((dado() - 0.5) * 0.7, dado() * 6.3, (dado() - 0.5) * 0.7);
    o.scale.setScalar(escala * (0.5 + dado()));
    o.updateMatrix();
    m.setMatrixAt(i, o.matrix);
    m.setColorAt(i, c.set(colores[Math.floor(dado() * colores.length)]));
  }
  return sombra(m);
}

function maleza(escena) {
  const dado = azar(41), mate = new MeshStandardMaterial({ roughness: 1 });
  escena.add(
    regar(new ConeGeometry(0.013, 0.13, 4), mate, 2600, ['#56682f', '#6d7a38', '#8a8449', '#465c2c'], 1, dado),
    regar(new DodecahedronGeometry(0.035), mate, 260, ['#7d766a', '#5f584e', '#948b7c'], 1, dado),
    regar(new SphereGeometry(0.075, 7, 5), mate, 130, ['#33481f', '#425a27', '#2c3d1c'], 1, dado),
  );
}

function cerca(mat) {
  const g = new Group(), { x0, x1, z0 } = PLACA;
  const tramos = [[[x0, z0 - 0.08], [x1, z0 - 0.08]], [[x1, z0 - 0.08], [x1, PLACA.z1]]];
  for (const [[ax, az], [bx, bz]] of tramos) {
    const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 0.3);
    for (let i = 0; i <= n; i += 1) g.add(perfil(0.022, mat, [ax + ((bx - ax) * i) / n, 0, az + ((bz - az) * i) / n], [ax + ((bx - ax) * i) / n, 0.34, az + ((bz - az) * i) / n]));
    for (const y of [0.18, 0.33]) g.add(perfil(0.014, mat, [ax, y, az], [bx, y, bz]));
  }
  return g;
}

/** Tanque de almacenamiento con anillos, baranda en el techo y escalera */
function tanque(x, z, r, h, { blanco, acero }) {
  const g = new Group();
  g.add(cilindro(r, h, blanco, x, h / 2, z, 64), malla(new ConeGeometry(r * 1.02, r * 0.22, 64), blanco, x, h + r * 0.11, z), cilindro(r * 1.06, 0.06, acero, x, 0.03, z, 64));
  for (const f of [0.34, 0.67, 1]) g.add(aro(r * 1.004, 0.012, blanco, x, h * f, z));
  g.add(aro(r * 0.98, 0.01, acero, x, h + 0.19, z));
  for (let i = 0; i < 16; i += 1) {
    const a = (i / 16) * Math.PI * 2, px = x + Math.cos(a) * r * 0.98, pz = z + Math.sin(a) * r * 0.98;
    g.add(perfil(0.014, acero, [px, h, pz], [px, h + 0.19, pz]));
  }
  g.add(escalera(acero, x + r * 0.35, z + r * 0.97, 0, h + 0.19, 0.13), brida(0.08, acero, x, 0.18, z + r, 'z'));
  return g;
}

function separador(g, { casco, acero, negro }) {
  const X = -2.45, Y = 0.42, z = 0.62;
  g.add(tumbado('x', 0.21, 0.95, casco, X, Y, z, 48));
  for (const s of [-1, 1]) {
    const tapa = malla(new SphereGeometry(0.21, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), casco, X + s * 0.475, Y, z);
    tapa.rotation.z = (-s * Math.PI) / 2;
    tapa.scale.y = 0.5;
    g.add(tapa, caja(0.09, 0.22, 0.36, negro, X + s * 0.3, 0.12, z), brida(0.215, casco, X + s * 0.47, Y, z, 'x'));
  }
  g.add(cilindro(0.045, 0.2, acero, X - 0.2, Y + 0.28, z), brida(0.085, acero, X - 0.2, Y + 0.38, z), cilindro(0.03, 0.14, acero, X + 0.25, Y + 0.25, z), tumbado('z', 0.055, 0.04, negro, X + 0.25, Y + 0.34, z + 0.02));
}

export function superficie(escena) {
  const M = { blanco: pintura('#cfccc2'), casco: pintura('#17395f'), acero: metal('#9aa2ac', 0.42), negro: metal('#23282f', 0.65, 0.5) };
  const concreto = material('#8d8a82', { laminas: 2, contraste: 0.03, grano: 0.22, grietas: 0.18, semilla: 37 }, [2, 1], 0.6);
  escena.add(terreno(), caja(PLACA.x1 - PLACA.x0, 0.05, PLACA.z1 - PLACA.z0, concreto, (PLACA.x0 + PLACA.x1) / 2, 0.022, (PLACA.z0 + PLACA.z1) / 2), cerca(metal('#c9a53a', 0.5, 0.5)));
  maleza(escena);
  const g = new Group();
  g.add(tanque(-3.55, -0.55, 0.55, 0.95, M), tanque(-2.35, -1.05, 0.44, 0.78, M));
  separador(g, M);
  g.add(tubo([[BOCA - 0.3, 0.2, Z], [BOCA - 0.45, 0.09, 0.95], [BOCA - 0.9, 0.09, 0.42], [-1.4, 0.09, 0.42], [-1.75, 0.42, 0.62], [-1.95, 0.42, 0.62]], 0.036, M.acero, 120));
  g.add(tubo([[-2.65, 0.75, 0.62], [-2.65, 0.95, 0.3], [-2.35, 0.95, -0.4], [-2.35, 0.88, -0.75]], 0.026, M.acero));
  for (const x of [-1.2, -0.3, 0.45]) g.add(caja(0.07, 0.09, 0.12, M.negro, x, 0.05, 0.42), brida(0.062, M.acero, x + 0.12, 0.09, 0.42, 'x'));
  escena.add(g);
}
