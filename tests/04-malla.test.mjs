// MALLA: los datos del plan coinciden con el Programa Curricular de Ingeniería de Petróleos 2026 (PDF de la Facultad de Minas)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { json } from './apoyo.mjs';

const datos = () => ({
  asignaturas: json('src/data/malla/asignaturas.json').asignaturas,
  plan: json('src/data/malla/plan.json').semestres,
  ...json('src/data/malla/componentes.json'),
});
const suma = (lista, campo) => lista.reduce((s, x) => s + x[campo], 0);
const CREDITOS_SEMESTRE = [17,17,18,17,19,15,18,15,20,16];
// Copiado del PDF: agrupación → [exigidos, obligatorios, optativos]
const AGRUPACIONES = {'matematicas-probabilidad-estadistica':[31,27,4],'quimica':[5,3,2],'fisica':[12,12,0],'ingenieria-basica':[12,12,0],'termodinamica':[6,3,3],'perforacion-produccion':[18,18,0],'yacimientos-evaluacion-formaciones':[18,18,0],'geologia':[10,7,3],'proyectos-ingenieria':[10,10,0],'optativas-disciplinares':[9,0,9],'trabajo-grado':[6,6,0],'libre':[35,0,35]};
// Cotejados con las tablas del PDF
const REQUISITOS = {'3006825':[],'3006829':[],'3006905':['1000007-M'],'3006906':['1000004-M'],'3006907':['1000005-M','1000003-M'],'3007000':[],'3007309':['3006829'],'3007419':['3007733'],'3007421':['3006829','3006825'],'3007426':['3007814'],'3007427':['3007732'],'3007428':['3007733'],'3007429':['3010465'],'3007430':['3007734'],'3007431':['3007000'],'3007485':[],'3007486':[],'3007599':['3007734'],'3007600':['3007427'],'3007601':['3007428'],'3007707':['3007000'],'3007710':['3007000'],'3007725':['3007430'],'3007726':['3006829'],'3007730':['3007601','3007430'],'3007732':['3007734'],'3007733':['3007309'],'3007734':['3007428','3007814'],'3007736':['3007430'],'3007767':['3007000'],'3007775':['3007000'],'3007814':['1000007-M'],'3008333':['3007427'],'3008563':['3007430'],'3008904':['3007430'],'3008997':['3007734'],'3009153':['3007734','3007428'],'3009154':['3007419'],'3009822':[],'3010054':['3007428'],'3010057':['3007428'],'3010181':['3007426'],'3010349':['3010465'],'3010407':['3010408'],'3010408':['3009822'],'3010435':['1000003-M'],'3010439':['3010407'],'3010461':['3007426'],'3010463':['3010478'],'3010465':['3007736'],'3010469':['3007000'],'3010474':['3010478'],'3010478':['1000019-M'],'3010530':['3010478'],'3010651':['1000005-M'],'3010663':['3007430'],'3010687':[],'1000004-M':[],'1000008-M':[],'1000005-M':['1000004-M'],'1000003-M':['1000008-M'],'1000019-M':['1000004-M','1000008-M'],'1000034-M':['3006829'],'1000035-M':[],'1000006-M':['1000005-M'],'1000007-M':['1000005-M','1000003-M'],'1000017-M':['1000019-M','1000005-M'],'1000020-M':['1000019-M','1000007-M']};
const CORREQUISITOS = {'3006825':['3006829'],'1000035-M':['1000034-M']};
const ordenado = (pares) => Object.fromEntries(pares.map(([k, v]) => [k, [...v].sort()]).sort());

test('plan: 172 créditos en 10 semestres, con las sumas del PDF', () => {
  const { plan } = datos();
  assert.deepEqual(plan.map((s) => s.creditos), CREDITOS_SEMESTRE);
  assert.equal(suma(plan, 'creditos'), 172);
});

test('plan: los créditos de cada semestre cuadran con sus materias', () => {
  const { plan, asignaturas } = datos();
  const porCodigo = new Map(asignaturas.map((a) => [a.codigo, a]));
  for (const s of plan) {
    const total = s.items.reduce((t, i) => t + (i.tipo === 'bolsa' ? i.creditos : porCodigo.get(i.codigo).creditos), 0);
    assert.equal(total, s.creditos, `semestre ${s.semestre}`);
    for (const i of s.items) if (i.tipo === 'asignatura') assert.equal(porCodigo.get(i.codigo).semestre, s.semestre, i.codigo);
  }
});

test('componentes: 48 fundamentación, 89 disciplinar y 35 libre elección', () => {
  const { componentes, agrupaciones } = datos();
  assert.deepEqual(componentes.map((c) => c.id), ['fundamentacion', 'disciplinar', 'libre']);
  assert.deepEqual(Object.fromEntries(agrupaciones.map((a) => [a.id, [a.exigidos, a.obligatorios, a.optativos]])), AGRUPACIONES);
  assert.deepEqual(componentes.map((c) => suma(agrupaciones.filter((a) => a.componente === c.id), 'exigidos')), [48,89,35]);
});

test('asignaturas: códigos únicos, agrupación válida y obligatorias que suman lo exigido', () => {
  const { asignaturas, agrupaciones } = datos();
  assert.equal(new Set(asignaturas.map((a) => a.codigo)).size, asignaturas.length);
  for (const a of asignaturas) {
    assert.match(a.codigo, /^\d{7}(-M)?$/);
    assert.ok(a.nombre.length > 4 && a.creditos > 0, a.codigo);
    assert.ok(agrupaciones.some((g) => g.id === a.agrupacion), `${a.codigo}: ${a.agrupacion}`);
  }
  for (const g of agrupaciones) assert.equal(suma(asignaturas.filter((a) => a.obligatoria && a.agrupacion === g.id), 'creditos'), g.obligatorios, g.id);
});

test('prerrequisitos y correquisitos: iguales al PDF, uno por uno', () => {
  const { asignaturas } = datos();
  assert.deepEqual(ordenado(asignaturas.map((a) => [a.codigo, a.prerrequisitos])), ordenado(Object.entries(REQUISITOS)));
  assert.deepEqual(ordenado(asignaturas.filter((a) => a.correquisitos).map((a) => [a.codigo, a.correquisitos])), ordenado(Object.entries(CORREQUISITOS)));
});

test('prerrequisitos: sin ciclos y siempre de un semestre anterior', () => {
  const { asignaturas } = datos();
  const porCodigo = new Map(asignaturas.map((a) => [a.codigo, a]));
  for (const a of asignaturas.filter((x) => x.semestre && x.obligatoria)) for (const p of a.prerrequisitos) assert.ok(porCodigo.get(p).semestre < a.semestre, `${p} → ${a.codigo}`);
  const visitar = (codigo, camino) => { assert.ok(!camino.includes(codigo), `ciclo ${camino} ${codigo}`); porCodigo.get(codigo).prerrequisitos.forEach((p) => visitar(p, [...camino, codigo])); };
  asignaturas.forEach((a) => visitar(a.codigo, []));
});

test('requisitos de avance: los porcentajes del PDF', () => {
  const avance = Object.fromEntries(datos().asignaturas.filter((a) => a.requisitosAvance).map((a) => [a.codigo, a.requisitosAvance.map((r) => `${r.porcentaje} ${r.componente}`).sort()]));
  assert.deepEqual(avance, {'3010407':['20 disciplinar'],'3010408':['40 fundamentacion'],'3010439':['100 fundamentacion','70 disciplinar']});
});

test('trabajo de grado: también se cumple con práctica o posgrado', () => {
  for (const codigo of ['3007486','3010687','3007485']) assert.equal(datos().asignaturas.find((a) => a.codigo === codigo)?.agrupacion, 'trabajo-grado', codigo);
});
