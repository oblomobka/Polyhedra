// Un poliedro es { v: [[x,y,z], ...], f: [[i0, i1, ...], ...] }.
// Las caras se guardan en sentido antihorario visto desde fuera.
import { sub, add, mul, dot, len, newell, centro } from './vec.js';

export const puntos = (P, f) => f.map(i => P.v[i]);

/** Da la vuelta a las caras cuya normal apunta hacia el centro. Vale para sólidos estrellados respecto al origen. */
export function orientar(P) {
  P.f = P.f.map(f => {
    const q = puntos(P, f);
    return dot(newell(q), centro(q)) < 0 ? f.slice().reverse() : f;
  });
  return P;
}

/** Lista de aristas sin repetir, cada una como [a, b] con a < b. */
export function aristas(P) {
  const m = new Map();
  P.f.forEach(f => f.forEach((a, i) => {
    const b = f[(i + 1) % f.length], k = a < b ? a + ',' + b : b + ',' + a;
    if (!m.has(k)) m.set(k, [Math.min(a, b), Math.max(a, b)]);
  }));
  return [...m.values()];
}

/** Mapa de arista dirigida "a,b" -> índice de la cara que la recorre en ese sentido. */
export function mapaCaras(P) {
  const m = new Map();
  P.f.forEach((f, fi) => f.forEach((a, i) => m.set(a + ',' + f[(i + 1) % f.length], fi)));
  return m;
}

/** Para cada vértice: vecinos (N) y caras (F) en orden cíclico alrededor de él. */
export function anillos(P) {
  const fe = mapaCaras(P), primera = [];
  P.f.forEach((f, fi) => f.forEach(a => { if (primera[a] == null) primera[a] = fi; }));
  return P.v.map((_, v) => {
    const N = [], F = [];
    let fi = primera[v], g = 0;
    if (fi == null) return { N, F };
    do {
      const f = P.f[fi], i = f.indexOf(v), n = f[(i + 1) % f.length];
      N.push(n); F.push(fi);
      fi = fe.get(n + ',' + v);
    } while (fi != null && fi !== primera[v] && ++g < 500);
    return { N, F };
  });
}

export function aristaMedia(q) {
  let s = 0;
  for (let i = 0; i < q.length; i++) s += len(sub(q[i], q[(i + 1) % q.length]));
  return s / q.length;
}

/** Escala para que el vértice más lejano quede a distancia 1 del origen. */
export function normalizar(P) {
  const r = Math.max(...P.v.map(len)) || 1;
  return { v: P.v.map(x => mul(x, 1 / r)), f: P.f };
}

/** Elimina vértices que ninguna cara usa (tras quitar caras, por ejemplo). */
export function limpiar(P) {
  const usado = new Map(), v = [];
  const f = P.f.map(c => c.map(i => {
    if (!usado.has(i)) { usado.set(i, v.length); v.push(P.v[i]); }
    return usado.get(i);
  }));
  return { v, f };
}

export const copiar = P => ({ v: P.v.map(x => x.slice()), f: P.f.map(x => x.slice()) });
export { add };
