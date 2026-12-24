// El corte del subsuelo en 3D: trampa anticlinal, balancín bombeando y pozo horizontal. La cámara baja con la página.
import { ACESFilmicToneMapping, DirectionalLight, HemisphereLight, PCFShadowMap, PMREMGenerator, PerspectiveCamera, Scene, Vector3, WebGLRenderer } from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { balancin } from './pozo/balancin.js';
import { subsuelo } from './pozo/subsuelo.js';
import { superficie } from './pozo/superficie.js';
import { pausa } from './pozo/texturas.js';
import { tuberia } from './pozo/tuberia.js';

// Una toma por capa de texto: desde dónde mira la cámara y hacia dónde
const TOMAS = [
  [[10.4, 4.6, 18], [0, -1.95, 0]],
  [[3.9, 2.5, 7.4], [0.25, 0.65, 1.2]],
  [[-3.4, 0.4, 11], [0.3, -1.7, 1]],
  [[2.6, -1.2, 9], [0.2, -2.7, 1]],
  [[-4.2, -2.2, 11.5], [-0.3, -3.6, 0.5]],
].map(([p, m]) => [new Vector3(...p), new Vector3(...m)]);

/** Luz de estudio: un sol rasante que marca el relieve, un contraluz frío y el reflejo de una sala */
function preparar(lienzo) {
  const motor = new WebGLRenderer({ canvas: lienzo, antialias: true, alpha: true, powerPreference: 'high-performance' });
  motor.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  motor.toneMapping = ACESFilmicToneMapping;
  motor.toneMappingExposure = 1.08;
  motor.shadowMap.enabled = true;
  motor.shadowMap.type = PCFShadowMap;
  // Las sombras son lo más caro: se recalculan cada pocos cuadros, no en todos
  motor.shadowMap.autoUpdate = false;
  const escena = new Scene(), camara = new PerspectiveCamera(27, 1, 0.1, 90);
  escena.environment = new PMREMGenerator(motor).fromScene(new RoomEnvironment(), 0.04).texture;
  escena.environmentIntensity = 0.45;
  const luz = new DirectionalLight('#ffe8c4', 3.1);
  luz.position.set(-5.5, 6.5, 7);
  luz.castShadow = true;
  luz.shadow.mapSize.set(2048, 2048);
  luz.shadow.radius = 3;
  Object.assign(luz.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 30 });
  luz.shadow.bias = -0.0002;
  luz.shadow.normalBias = 0.012;
  const contra = new DirectionalLight('#8fbcf0', 1.7);
  contra.position.set(7, 3, -5);
  escena.add(luz, contra, new HemisphereLight('#d6e4ff', '#2a1c10', 0.55));
  return { motor, escena, camara };
}

/** Lleva la cámara a su sitio entre dos tomas; en pantallas angostas se aleja para que el bloque quepa */
function encuadrar(camara, paso, pos, mira) {
  const i = Math.min(TOMAS.length - 2, Math.floor(paso)), f = paso - i, s = f * f * (3 - 2 * f);
  pos.lerpVectors(TOMAS[i][0], TOMAS[i + 1][0], s);
  mira.lerpVectors(TOMAS[i][1], TOMAS[i + 1][1], s);
  const lejos = camara.aspect < 0.75 ? 2 : camara.aspect < 1.1 ? 1.55 : camara.aspect < 1.5 ? 1.18 : 1;
  camara.position.copy(pos).sub(mira).multiplyScalar(lejos).add(mira);
  camara.lookAt(mira);
}

/** El modelo se corre para dejarle sitio al texto: a la derecha en pantallas anchas, arriba en las angostas */
function ajustar(camara, w, h) {
  camara.aspect = w / h;
  if (w > 860) camara.setViewOffset(w, h, -w * 0.2, 0, w, h);
  else camara.setViewOffset(w, h, 0, h * 0.17, w, h);
}

/**
 * El bucle solo corre con la portada a la vista y la pestaña abierta, y nunca si se pide menos movimiento.
 * Va a 30 cuadros; si ni así da el equipo, se apaga y queda dibujando solo cuando hay scroll.
 */
function animar(seccion, cuadro, quieto) {
  let pedido = 0, antes = 0, visible = true, lentos = 0, apagado = quieto;
  const parar = () => cancelAnimationFrame(pedido);
  const bucle = (ms) => {
    pedido = requestAnimationFrame(bucle);
    const dt = ms - antes;
    if (dt < 30) return;
    antes = ms;
    lentos = dt > 90 ? lentos + 1 : 0;
    cuadro(ms, dt);
    if (lentos > 5) {
      apagado = true;
      parar();
    }
  };
  const seguir = () => {
    parar();
    if (apagado || !visible || document.hidden) return;
    antes = performance.now();
    pedido = requestAnimationFrame(bucle);
  };
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; seguir(); }).observe(seccion);
  document.addEventListener('visibilitychange', seguir);
  return { seguir, parar, apagado: () => apagado };
}

/** Arma la escena por partes, cediendo el turno entre una y otra, y devuelve lo que se mueve y lo que se resalta */
async function construir(escena) {
  const M = await subsuelo(escena);
  await pausa();
  superficie(escena);
  await pausa();
  return { bombear: balancin(escena), fluir: tuberia(escena), BRILLO: [[], [], [M.sello], [M.gas, M.crudo], [M.agua]] };
}

export async function montar(seccion) {
  const marco = seccion.querySelector('.pozo'), lienzo = marco.querySelector('canvas'), sarta = seccion.querySelector('.sarta i');
  const { motor, escena, camara } = preparar(lienzo);
  const { bombear, fluir, BRILLO } = await construir(escena);

  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const pos = new Vector3(), mira = new Vector3();
  let paso = 0, meta = 0, antes = 0, cuadros = 0, animacion;

  const leer = () => {
    const { top, height } = seccion.getBoundingClientRect();
    const avance = Math.min(1, Math.max(0, -top / (height - innerHeight || 1)));
    meta = quieto ? 0 : avance * (TOMAS.length - 1);
    sarta.style.transform = `scaleY(${avance})`;
  };
  function pintar(ms) {
    const t = quieto ? 0.55 : ms / 1000;
    encuadrar(camara, paso, pos, mira);
    const activa = Math.round(paso);
    BRILLO.forEach((mats, n) => mats.forEach((m) => { m.emissiveIntensity += ((n === activa ? 0.22 : 0) - m.emissiveIntensity) * 0.08; }));
    bombear(t);
    fluir(t);
    motor.shadowMap.needsUpdate = cuadros % 5 === 0;
    cuadros += 1;
    motor.render(escena, camara);
  }
  const medir = () => {
    const { clientWidth: w, clientHeight: h } = marco;
    if (!w || !h) return;
    motor.setSize(w, h, false);
    cuadros = 0;
    ajustar(camara, w, h);
    leer();
    pintar(antes);
  };
  // Sin bucle (equipo lento) la cámara salta a su sitio en cada scroll
  const alBajar = () => { leer(); if (animacion?.apagado() && !quieto) { paso = meta; pintar(antes); } };
  addEventListener('scroll', alBajar, { passive: true });
  new ResizeObserver(medir).observe(marco);
  animacion = animar(seccion, (ms, dt) => { paso += (meta - paso) * Math.min(1, dt / 160); antes = ms; pintar(ms); }, quieto);
  lienzo.addEventListener('webglcontextlost', () => { animacion.parar(); marco.classList.remove('pozo--vivo'); });
  // Los sombreadores se compilan sin bloquear; mientras tanto se ve la imagen fija
  await motor.compileAsync(escena, camara);
  medir();
  paso = meta;
  pintar(0);
  marco.classList.add('pozo--vivo');
  animacion.seguir();
}
