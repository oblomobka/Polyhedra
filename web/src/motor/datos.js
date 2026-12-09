// Datos útiles para entender y fabricar: Euler, tipos de cara, grados, diedros y aristas.
import { sub, dot, len, newell } from './vec.js';
import { puntos, aristas, mapaCaras } from './poliedro.js';

/** Agrupa valores cercanos: [[valorMedio, cuántos], ...]. */
function agrupar(valores, tol) {
  const a = valores.slice().sort((x, y) => x - y), r = [];
  for (const x of a) { const l = r[r.length - 1]; if (l && x - l.ini <= tol) { l.s += x; l.c++; } else r.push({ ini: x, s: x, c: 1 }); }
  return r.map(g => [g.s / g.c, g.c]);
}

export function datos(P) {
  const E = aristas(P), fe = mapaCaras(P), N = P.f.map(f => newell(puntos(P, f)));
  const caras = {}, grado = new Array(P.v.length).fill(0);
  P.f.forEach(F => { caras[F.length] = (caras[F.length] || 0) + 1; F.forEach(a => grado[a]++); });
  const vertices = {}; grado.forEach(d => { if (d) vertices[d] = (vertices[d] || 0) + 1; });
  const L = E.map(([a, b]) => len(sub(P.v[a], P.v[b]))), min = Math.min(...L);
  const diedros = [], bordes = [];
  E.forEach(([a, b], i) => {
    const f = fe.get(a + ',' + b), g = fe.get(b + ',' + a);
    if (f != null && g != null) diedros.push(180 - Math.acos(Math.max(-1, Math.min(1, dot(N[f], N[g])))) * 180 / Math.PI);
    else bordes.push(i);
  });
  const V = grado.filter(Boolean).length;
  return {
    V, E: E.length, F: P.f.length, euler: V - E.length + P.f.length, abierto: bordes.length > 0,
    caras, vertices, diedros: agrupar(diedros, 0.8), aristas: agrupar(L.map(x => x / min), 0.025), aristaMin: min,
  };
}
