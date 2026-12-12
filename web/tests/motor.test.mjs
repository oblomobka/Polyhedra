// node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import { desdeConway, evaluar } from '../src/motor/pila.js';
import { datos } from '../src/motor/datos.js';
import { desplegar, seSolapan } from '../src/motor/despliegue.js';

const CASOS = { T: [4, 6, 4], C: [8, 12, 6], tI: [60, 90, 32], eD: [60, 120, 62], sC: [24, 60, 38], jD: [32, 60, 30], cD: [80, 120, 42], A5: [10, 20, 12], P7: [14, 21, 9], xD: [32, 90, 60], Sh: [20, 36, 18], Du: [12, 18, 8], tSh: [72, 108, 38] };

for (const [n, [V, E, F]] of Object.entries(CASOS)) {
  test(`${n}: V, A, C y Euler`, () => {
    const d = datos(evaluar(desdeConway(n)));
    assert.deepEqual([d.V, d.E, d.F, d.euler], [V, E, F, 2]);
  });
}

test('despliegue sin solapes en sólidos convexos', () => {
  for (const n of ['T', 'C', 'D', 'tI', 'eD', 'sD', 'cD']) assert.equal(desplegar(evaluar(desdeConway(n))).solapes, 0, n);
});

test('operadores propios mantienen Euler en superficies cerradas', () => {
  for (const op of ['extruir', 'torsion', 'ondular', 'ruido', 'inflar', 'estirar']) {
    const pila = desdeConway('tO'); pila.pasos.push({ op, p: {} });
    assert.equal(datos(evaluar(pila)).euler, 2, op);
  }
});

test('calar y quitar caras abren la superficie', () => {
  const pila = desdeConway('tO'); pila.pasos.push({ op: 'quitar', p: { lados: 6 } });
  assert.ok(datos(evaluar(pila)).abierto);
});

test('notación inválida devuelve null', () => { assert.equal(desdeConway('zzQ'), null); });

test('modo exacto: arquimedianos uniformes con los diedros conocidos', async () => {
  const { datos: d } = await import('../src/motor/datos.js');
  const casos = { tC: [90, 125.26], eC: [135, 144.74], sC: [142.98, 153.23], sD: [152.93, 164.18], bD: [142.62, 148.28, 159.09] };
  for (const [n, diedros] of Object.entries(casos)) {
    const r = d(evaluar(desdeConway(n, { modo: 'exacto' })));
    assert.equal(r.aristas.length, 1, n + ': todas las aristas iguales');
    assert.deepEqual(r.diedros.map(([x]) => +x.toFixed(2)), diedros, n);
  }
});

test('evaluarPasos devuelve semilla y un sólido por paso', async () => {
  const { evaluarPasos, aConway } = await import('../src/motor/pila.js');
  const pila = desdeConway('sC');
  assert.equal(evaluarPasos(pila).length, pila.pasos.length + 1);
  assert.equal(aConway(pila).conway, 'sC');
});

test('los despliegues con estrellas se parten en piezas sin ninguna cara solapada', () => {
  for (const n of ['xD', 'xI', 'xO', 'tSh']) {
    const net = desplegar(evaluar(desdeConway(n)));
    for (let i = 0; i < net.poly.length; i++) for (let j = i + 1; j < net.poly.length; j++)
      assert.ok(!seSolapan(net.poly[i], net.poly[j]), `${n}: caras ${i} y ${j}`);
  }
});

test('con hoja A4 todas las piezas caben dentro de su hoja', async () => {
  const { svgDespliegue, escalaMM, RESERVA_PIEZA } = await import('../src/vista/despliegue-svg.js');
  const hoja = { w: 210, h: 297, margen: 10 };
  for (const [n, mm] of [['eD', 30], ['tI', 25], ['xD', 30]]) {
    const P = evaluar(desdeConway(n)), esc = escalaMM(P, mm);
    const net = desplegar(P, { limite: { w: (hoja.w - 2 * hoja.margen - RESERVA_PIEZA) / esc, h: (hoja.h - 2 * hoja.margen - RESERVA_PIEZA) / esc } });
    for (let i = 0; i < net.poly.length; i++) for (let j = i + 1; j < net.poly.length; j++)
      assert.ok(!seSolapan(net.poly[i], net.poly[j]), `${n}: caras ${i} y ${j}`);
    const r = svgDespliegue(P, net, { mm, hoja, laser: true });
    assert.equal(r.grande, 0, n);
    for (const s of r.hojas) for (const [, x, y] of s.matchAll(/(-?[\d.]+),(-?[\d.]+)/g))
      assert.ok(+x >= -0.01 && +x <= hoja.w + 0.01 && +y >= -0.01 && +y <= hoja.h + 0.01, `${n}: punto ${x},${y} fuera de la hoja`);
  }
});

test('límites de despliegue: los sólidos enormes no se despliegan y los del catálogo sí', async () => {
  const { viabilidad } = await import('../src/motor/viabilidad.js');
  for (const n of ['eD', 'sD', 'dbD', 'dccD', 'Sh', 'Du']) assert.equal(viabilidad(evaluar(desdeConway(n)), 40).bloqueo.length, 0, n);
  assert.ok(viabilidad(evaluar(desdeConway('cccD')), 40).bloqueo.length > 0);
  const aguja = evaluar({ semilla: 'P', n: 4, pasos: [{ op: 'estirar', p: { z: 12 } }], cursor: null });
  assert.ok(viabilidad(aguja, 40).bloqueo.some(t => t.includes('veces la más corta')));
});
