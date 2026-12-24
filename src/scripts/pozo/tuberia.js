// El pozo por dentro: cemento, revestimiento, tubería con sarta, punzados y el crudo subiendo
import { BackSide, CatmullRomCurve3, ConeGeometry, InstancedMesh, Matrix4, MeshStandardMaterial, SphereGeometry, TubeGeometry, Vector3, Mesh } from 'three';
import { BOCA } from './balancin.js';
import { brida, cilindro, malla, metal } from './piezas.js';
import { FRENTE } from './subsuelo.js';

const CUANTAS = 70;

export function tuberia(escena) {
  const puntos = [[BOCA, 0], [BOCA, -1.2], [BOCA, -2.25], [1.44, -2.7], [0.92, -2.9], [0, -2.92], [-1.7, -2.95]].map(([x, y]) => new Vector3(x, y, FRENTE));
  const curva = new CatmullRomCurve3(puntos, false, 'catmullrom', 0.35);
  const funda = (radio, opciones) => new Mesh(new TubeGeometry(curva, 160, radio, 24), new MeshStandardMaterial({ transparent: true, depthWrite: false, ...opciones }));
  const acero = metal('#c3c9d1', 0.24);
  // Cemento por fuera (solo la pared del fondo, como cortado) y revestimiento translúcido
  escena.add(funda(0.125, { color: '#b9b6ad', roughness: 0.9, side: BackSide, opacity: 0.85 }), funda(0.085, { color: '#cfd8e2', roughness: 0.08, metalness: 0.6, opacity: 0.3 }));
  escena.add(cilindro(0.022, 2.3, acero, BOCA, -1.15, FRENTE));
  for (const y of [-0.04, -0.55, -1.06, -1.57, -2.08]) escena.add(brida(0.1, acero, BOCA, y, FRENTE));
  escena.add(cilindro(0.062, 0.3, metal('#c29a2b', 0.3), BOCA, -2.33, FRENTE), malla(new SphereGeometry(0.085, 24, 16), acero, -1.7, -2.95, FRENTE));
  // Punzados: los huecos por donde el crudo entra al tramo horizontal
  const punta = new ConeGeometry(0.015, 0.11, 8), oscuro = new MeshStandardMaterial({ color: '#140b03', roughness: 0.4 });
  for (let x = -1.45; x <= 0.45; x += 0.19) {
    for (const s of [-1, 1]) {
      const p = malla(punta, oscuro, x, -2.935 + s * 0.14, FRENTE - 0.02);
      p.rotation.z = s > 0 ? 0 : Math.PI;
      escena.add(p);
    }
  }
  const crudo = new InstancedMesh(new SphereGeometry(0.03, 10, 8), new MeshStandardMaterial({ color: '#c98616', roughness: 0.15, metalness: 0.4, emissive: '#6b3d00', emissiveIntensity: 0.8 }), CUANTAS);
  escena.add(crudo);
  const m = new Matrix4(), p = new Vector3();
  return (t) => {
    for (let i = 0; i < CUANTAS; i += 1) {
      curva.getPointAt(1 - ((t * 0.07 + i / CUANTAS) % 1), p);
      const k = 0.65 + ((i * 37) % 10) / 14;
      crudo.setMatrixAt(i, m.makeScale(k, k, k).setPosition(p.x + Math.sin(i * 7) * 0.028, p.y + Math.cos(i * 5) * 0.028, p.z + 0.03));
    }
    crudo.instanceMatrix.needsUpdate = true;
  };
}
