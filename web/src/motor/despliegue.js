// Despliegue plano (net): árbol de caras desplegado sobre el plano, con comprobación de solapes.
import { sub, dot, cross, len, nrm, newell } from './vec.js';
import { puntos, mapaCaras } from './poliedro.js';

/** Proyección en el plano de una cara orientada hacia fuera (separación de ejes: caras convexas). */
function seSolapan(p, q) {
  for (const poly of [p, q]) for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], ax = [b[1] - a[1], a[0] - b[0]], l = Math.hypot(ax[0], ax[1]) || 1;
    let p1 = 1e9, p2 = -1e9, q1 = 1e9, q2 = -1e9;
    for (const s of p) { const v = (s[0] * ax[0] + s[1] * ax[1]) / l; p1 = Math.min(p1, v); p2 = Math.max(p2, v); }
    for (const s of q) { const v = (s[0] * ax[0] + s[1] * ax[1]) / l; q1 = Math.min(q1, v); q2 = Math.max(q2, v); }
    if (Math.min(p2, q2) - Math.max(p1, q1) < 1e-4) return false;
  }
  return true;
}

/**
 * Devuelve { poly, arbol, ady, solapes }:
 * poly[fi] = puntos 2D de la cara fi; arbol = Set de "fi_gi" para aristas que se pliegan;
 * ady[fi][i] = { a, b, g } arista i de la cara fi y la cara vecina g (undefined si es borde abierto).
 */
export function desplegar(P, { intentos = 24 } = {}) {
  const F = P.f.length, fe = mapaCaras(P), N = P.f.map(f => newell(puntos(P, f)));
  const ady = P.f.map(f => f.map((a, i) => { const b = f[(i + 1) % f.length]; return { a, b, g: fe.get(b + ',' + a) }; }));
  const colocar = (fi, a, b, A2, B2) => {
    const o = P.v[a], u = nrm(sub(P.v[b], o)), w = cross(N[fi], u);
    const d = [B2[0] - A2[0], B2[1] - A2[1]], l = Math.hypot(d[0], d[1]), U = [d[0] / l, d[1] / l], W = [-U[1], U[0]], m = {};
    P.f[fi].forEach(i => { const r = sub(P.v[i], o), x = dot(r, u), y = dot(r, w); m[i] = [A2[0] + x * U[0] + y * W[0], A2[1] + x * U[1] + y * W[1]]; });
    return m;
  };
  const probar = (raiz, profundidad) => {
    const pos = new Array(F), arbol = new Set(), piezas = [];
    for (const r0 of [raiz, ...P.f.keys()]) {
      if (pos[r0]) continue; // superficies abiertas pueden dar varias piezas
      const f0 = P.f[r0], l = len(sub(P.v[f0[1]], P.v[f0[0]]));
      const off = piezas.length * 0; pos[r0] = colocar(r0, f0[0], f0[1], [off, 0], [off + l, 0]); piezas.push(r0);
      const cola = [r0];
      while (cola.length) {
        const fi = profundidad ? cola.pop() : cola.shift();
        for (const { a, b, g } of ady[fi]) {
          if (g == null || pos[g]) continue;
          pos[g] = colocar(g, a, b, pos[fi][a], pos[fi][b]);
          arbol.add(Math.min(fi, g) + '_' + Math.max(fi, g)); cola.push(g);
        }
      }
    }
    const poly = P.f.map((f, fi) => f.map(i => pos[fi][i]));
    const caja = poly.map(p => [Math.min(...p.map(s => s[0])), Math.max(...p.map(s => s[0])), Math.min(...p.map(s => s[1])), Math.max(...p.map(s => s[1]))]);
    let solapes = 0;
    for (let i = 0; i < F && solapes < 50; i++) for (let j = i + 1; j < F; j++) {
      const A = caja[i], B = caja[j];
      if (A[1] < B[0] || B[1] < A[0] || A[3] < B[2] || B[3] < A[2]) continue;
      if (seSolapan(poly[i], poly[j])) solapes++;
    }
    return { poly, arbol, ady, solapes, piezas: piezas.length };
  };
  let mejor = null;
  const paso = Math.max(1, Math.floor(F / intentos));
  for (let r = 0; r < F; r += paso) for (const prof of [false, true]) {
    const res = probar(r, prof);
    if (!mejor || res.solapes < mejor.solapes) mejor = res;
    if (mejor.solapes === 0) return mejor;
  }
  return mejor;
}
