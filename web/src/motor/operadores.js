// Operadores: funciones puras (poliedro, parámetros) -> poliedro nuevo.
// Para añadir una transformación propia, escribe la función y regístrala en OPERADORES (al final).
import { sub, add, mul, dot, cross, len, nrm, lerp, newell, centro } from './vec.js';
import { puntos, orientar, aristas, mapaCaras, anillos, aristaMedia, limpiar } from './poliedro.js';

// ---------- Operadores de Conway (cambian la topología) ----------

/** Dual: cada cara pasa a ser vértice (recíproco polar del plano de la cara). */
export function dual(P) {
  const R = anillos(P);
  const v = P.f.map(f => { const q = puntos(P, f), n = newell(q); return mul(n, 1 / dot(n, centro(q))); });
  return orientar({ v, f: R.map(r => r.F).filter(F => F.length >= 3) });
}

/** Rectificar (ambo): vértices nuevos en el punto medio de cada arista. */
export function ambo(P) {
  const E = new Map(), v = [];
  const e = (a, b) => { const k = a < b ? a + ',' + b : b + ',' + a; if (!E.has(k)) { E.set(k, v.length); v.push(lerp(P.v[a], P.v[b], 0.5)); } return E.get(k); };
  const f = P.f.map(F => F.map((a, i) => e(a, F[(i + 1) % F.length])));
  anillos(P).forEach((r, vi) => { if (r.N.length >= 3) f.push(r.N.map(n => e(vi, n))); });
  return orientar({ v, f });
}

/** Valor de t que deja regulares las caras truncadas: un n-ágono pasa a 2n-ágono regular. Usa el tipo de cara más frecuente. */
export function tExacto(P) {
  const c = {}; P.f.forEach(f => { c[f.length] = (c[f.length] || 0) + 1; });
  const n = +Object.entries(c).sort((a, b) => b[1] - a[1])[0][0];
  return 1 / (2 + 2 * Math.cos(Math.PI / n));
}

/** Truncar: corta cada vértice a una fracción t de sus aristas (0 < t < 0.5). Sin t (null) usa el valor exacto. */
export function truncar(P, { t = null } = {}) {
  if (t == null) t = tExacto(P);
  const D = new Map(), v = [];
  const pt = (a, b) => { const k = a + ',' + b; if (!D.has(k)) { D.set(k, v.length); v.push(lerp(P.v[a], P.v[b], t)); } return D.get(k); };
  const f = P.f.map(F => F.flatMap((a, i) => { const b = F[(i + 1) % F.length]; return [pt(a, b), pt(b, a)]; }));
  anillos(P).forEach((r, vi) => { if (r.N.length >= 3) f.push(r.N.map(n => pt(vi, n))); });
  return orientar({ v, f });
}

/** Pirámides (kis): una pirámide sobre cada cara. Altura relativa a la arista media; negativa = hundida. */
export function kis(P, { h = 0.3, soloLados = 0 } = {}) {
  const v = P.v.slice(), f = [];
  P.f.forEach(F => {
    if (soloLados && F.length !== soloLados) { f.push(F); return; }
    const q = puntos(P, F), n = newell(q), c = centro(q);
    const ai = v.push(add(c, mul(n, h * aristaMedia(q)))) - 1;
    F.forEach((a, i) => f.push([a, F[(i + 1) % F.length], ai]));
  });
  return { v, f };
}

/** Estrellar: pirámides cuyas caras quedan en el plano de las caras vecinas (primera estelación). */
export function estrellar(P) {
  const v = P.v.slice(), f = [], fe = mapaCaras(P);
  const pl = P.f.map(F => { const q = puntos(P, F), n = newell(q), c = centro(q); return { n, c, d: dot(n, c) }; });
  P.f.forEach((F, fi) => {
    const q = puntos(P, F), { n, c } = pl[fi], L = aristaMedia(q);
    let acc = 0, k = 0;
    F.forEach((a, i) => {
      const g = fe.get(F[(i + 1) % F.length] + ',' + a); if (g == null) return;
      const G = pl[g], den = dot(G.n, n);
      if (den > 1e-4) { const x = (G.d - dot(G.n, c)) / den; if (x > 0) { acc += x; k++; } }
    });
    const s = k ? Math.min(acc / k, 6 * L) : 0.8 * L; // si las caras vecinas no se cortan (cubo), pirámide simple
    const ai = v.push(add(c, mul(n, s))) - 1;
    F.forEach((a, i) => f.push([a, F[(i + 1) % F.length], ai]));
  });
  return orientar({ v, f });
}

/** Giro (gyro): cada n-ágono se convierte en n pentágonos girados. Base del romo (snub = dual del giro). */
export function giro(P) {
  const v = P.v.slice(), T = new Map(), f = [];
  const th = (a, b) => { const k = a + ',' + b; if (!T.has(k)) { T.set(k, v.length); v.push(lerp(P.v[a], P.v[b], 1 / 3)); } return T.get(k); };
  P.f.forEach(F => {
    const c = v.push(centro(puntos(P, F))) - 1, m = F.length;
    for (let j = 0; j < m; j++) { const a = F[j], b = F[(j + 1) % m], d = F[(j + 2) % m]; f.push([c, th(a, b), th(b, a), b, th(b, d)]); }
  });
  return orientar({ v, f });
}

/** Chaflán: cada arista se convierte en un hexágono (poliedros de Goldberg). */
export function chaflan(P, { t = 0.3 } = {}) {
  const v = P.v.slice(), I = new Map(), fe = mapaCaras(P), f = [];
  const inf = P.f.map(F => { const q = puntos(P, F); return { c: centro(q), n: newell(q), L: aristaMedia(q) }; });
  const ins = (fi, a) => { const k = fi + ',' + a; if (!I.has(k)) { const { c, n, L } = inf[fi]; I.set(k, v.length); v.push(add(lerp(P.v[a], c, t), mul(n, t * L * 0.3))); } return I.get(k); };
  P.f.forEach((F, fi) => {
    f.push(F.map(a => ins(fi, a)));
    F.forEach((a, i) => { const b = F[(i + 1) % F.length], g = fe.get(b + ',' + a); if (a < b && g != null) f.push([a, ins(fi, a), ins(fi, b), b, ins(g, b), ins(g, a)]); });
  });
  return orientar({ v, f });
}

/** Forma canónica (algoritmo de George Hart): aristas tangentes a la esfera unidad y caras planas. */
export function canonizar(P, { iter = 200 } = {}) {
  let v = P.v.map(x => x.slice());
  const E = aristas(P), k = 0.25;
  for (let r = 0; r < iter; r++) {
    let tc = [0, 0, 0];
    for (const [a, b] of E) {
      const d = sub(v[b], v[a]), t = sub(v[a], mul(d, dot(d, v[a]) / dot(d, d))), c = mul(t, (1 - len(t)) * k * 0.5);
      v[a] = add(v[a], c); v[b] = add(v[b], c); tc = add(tc, t);
    }
    tc = mul(tc, 1 / E.length); v = v.map(x => sub(x, tc));
    const nv = v.map(x => x.slice());
    for (const F of P.f) {
      const q = F.map(i => v[i]), c = centro(q); let n = newell(q); if (dot(n, c) < 0) n = mul(n, -1);
      for (const i of F) nv[i] = add(nv[i], mul(n, dot(sub(c, v[i]), n) * k));
    }
    v = nv;
  }
  return orientar({ v, f: P.f });
}

/**
 * Regularizar: relaja el sólido para que todas las aristas midan lo mismo y cada cara sea un polígono regular plano.
 * Desde la topología de un arquimediano (tC, eD, sC…) llega a su forma uniforme exacta, la de los .scad del repositorio.
 * Con pocas iteraciones da formas intermedias entre la de partida y la regular.
 */
export function regularizar(P, { iter = 300 } = {}) {
  let v = P.v.map(x => x.slice());
  const E = aristas(P);
  for (let r = 0; r < iter; r++) {
    const L = E.reduce((s, [a, b]) => s + len(sub(v[a], v[b])), 0) / E.length;
    const acc = v.map(() => [0, 0, 0]), cnt = v.map(() => 0);
    for (const F of P.f) {
      const n = F.length, q = F.map(i => v[i]), c = centro(q), nn = newell(q);
      const d0 = sub(q[0], c), u = nrm(sub(d0, mul(nn, dot(d0, nn)))), w = cross(nn, u);
      const R = L / (2 * Math.sin(Math.PI / n));
      let sx = 0, sy = 0;
      q.forEach((p, i) => { const d = sub(p, c), a = Math.atan2(dot(d, w), dot(d, u)) - 2 * Math.PI * i / n; sx += Math.cos(a); sy += Math.sin(a); });
      const fi = Math.atan2(sy, sx);
      F.forEach((vi, i) => {
        const a = fi + 2 * Math.PI * i / n;
        acc[vi] = add(acc[vi], add(c, add(mul(u, R * Math.cos(a)), mul(w, R * Math.sin(a))))); cnt[vi]++;
      });
    }
    v = v.map((x, i) => cnt[i] ? lerp(x, mul(acc[i], 1 / cnt[i]), 0.5) : x);
    const g = centro(v); v = v.map(x => sub(x, g));
  }
  return orientar({ v, f: P.f });
}

// ---------- Operadores propios, no canónicos (ejemplos para ampliar) ----------

/** Extruir: cada cara se encoge (inset) y se levanta; los laterales salen como cuadriláteros. */
export function extruir(P, { inset = 0.25, altura = 0.15, soloLados = 0 } = {}) {
  const v = P.v.slice(), f = [];
  P.f.forEach(F => {
    if (soloLados && F.length !== soloLados) { f.push(F); return; }
    const q = puntos(P, F), n = newell(q), c = centro(q), L = aristaMedia(q);
    const nu = F.map(i => v.push(add(lerp(P.v[i], c, inset), mul(n, altura * L))) - 1);
    f.push(nu);
    F.forEach((a, i) => { const j = (i + 1) % F.length; f.push([a, F[j], nu[j], nu[i]]); });
  });
  return { v, f };
}

/** Calar: abre un hueco en cada cara dejando un marco (útil para luminarias y estructuras). */
export function calar(P, { marco = 0.2, soloLados = 0 } = {}) {
  const v = P.v.slice(), f = [];
  P.f.forEach(F => {
    if (soloLados && F.length !== soloLados) { f.push(F); return; }
    const q = puntos(P, F), c = centro(q);
    const nu = F.map(i => v.push(lerp(P.v[i], c, marco)) - 1);
    F.forEach((a, i) => { const j = (i + 1) % F.length; f.push([a, F[j], nu[j], nu[i]]); });
  });
  return { v, f };
}

/** Quitar caras de n lados: deja el sólido abierto (cáscaras, pantallas). */
export function quitarCaras(P, { lados = 3 } = {}) {
  return limpiar({ v: P.v, f: P.f.filter(F => F.length !== lados) });
}

// ---------- Deformaciones (mueven vértices, no cambian la topología) ----------

/** Torsión alrededor del eje z: gira cada vértice en proporción a su altura. */
export function torsion(P, { grados = 45 } = {}) {
  const k = grados * Math.PI / 180;
  return { f: P.f, v: P.v.map(([x, y, z]) => { const a = k * z, c = Math.cos(a), s = Math.sin(a); return [x * c - y * s, x * s + y * c, z]; }) };
}

/** Estirar por ejes. */
export function estirar(P, { x = 1, y = 1, z = 1.4 } = {}) {
  return { f: P.f, v: P.v.map(p => [p[0] * x, p[1] * y, p[2] * z]) };
}

/** Inflar hacia la esfera (1) o desinflar hacia el centro (negativo). */
export function inflar(P, { f: k = 0.5 } = {}) {
  const r = P.v.reduce((s, p) => s + len(p), 0) / P.v.length;
  return { f: P.f, v: P.v.map(p => lerp(p, mul(nrm(p), r), k)) };
}

/** Ondular: modula el radio con una onda según el ángulo alrededor del eje z. */
export function ondular(P, { amplitud = 0.12, lobulos = 5 } = {}) {
  return { f: P.f, v: P.v.map(p => mul(p, 1 + amplitud * Math.cos(lobulos * Math.atan2(p[1], p[0])))) };
}

/** Ruido con semilla: rompe la regularidad de forma reproducible. */
export function ruido(P, { cantidad = 0.05, semilla = 7 } = {}) {
  let s = (semilla | 0) || 1; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647 * 2 - 1;
  return { f: P.f, v: P.v.map(p => add(p, [rnd() * cantidad, rnd() * cantidad, rnd() * cantidad])) };
}

// ---------- Registro ----------
// tipo: 'conway' (letra de la notación), 'ajuste' (canonizar, regularizar), 'propio' (topología no canónica), 'deformacion' (solo geometría).
// params: { nombre: { min, max, paso, def, etiqueta } }
export const OPERADORES = {
  d: { nombre: 'Dual', tipo: 'conway', aplicar: dual },
  a: { nombre: 'Rectificar', tipo: 'conway', aplicar: ambo },
  t: { nombre: 'Truncar', tipo: 'conway', aplicar: truncar, params: { t: { min: 0.02, max: 0.49, paso: 0.001, def: null, etiqueta: 'Profundidad', auto: tExacto } } },
  k: { nombre: 'Pirámides', tipo: 'conway', aplicar: kis, params: { h: { min: -0.8, max: 2, paso: 0.01, def: 0.3, etiqueta: 'Altura' }, soloLados: { min: 0, max: 12, paso: 1, def: 0, etiqueta: 'Solo caras de n lados (0 = todas)' } } },
  x: { nombre: 'Estrellar', tipo: 'conway', aplicar: estrellar },
  g: { nombre: 'Giro', tipo: 'conway', aplicar: giro },
  c: { nombre: 'Chaflán', tipo: 'conway', aplicar: chaflan, params: { t: { min: 0.05, max: 0.45, paso: 0.01, def: 0.3, etiqueta: 'Ancho' } } },
  reg: { nombre: 'Regularizar', tipo: 'ajuste', aplicar: regularizar, params: { iter: { min: 0, max: 1000, paso: 10, def: 300, etiqueta: 'Iteraciones' } } },
  canon: { nombre: 'Canonizar', tipo: 'ajuste', aplicar: canonizar, params: { iter: { min: 10, max: 600, paso: 10, def: 200, etiqueta: 'Iteraciones' } } },
  extruir: { nombre: 'Extruir caras', tipo: 'propio', aplicar: extruir, params: { inset: { min: 0, max: 0.9, paso: 0.01, def: 0.25, etiqueta: 'Encogido' }, altura: { min: -1, max: 1.5, paso: 0.01, def: 0.15, etiqueta: 'Altura' }, soloLados: { min: 0, max: 12, paso: 1, def: 0, etiqueta: 'Solo caras de n lados (0 = todas)' } } },
  calar: { nombre: 'Calar caras', tipo: 'propio', aplicar: calar, params: { marco: { min: 0.05, max: 0.9, paso: 0.01, def: 0.2, etiqueta: 'Marco' }, soloLados: { min: 0, max: 12, paso: 1, def: 0, etiqueta: 'Solo caras de n lados (0 = todas)' } } },
  quitar: { nombre: 'Quitar caras', tipo: 'propio', aplicar: quitarCaras, params: { lados: { min: 3, max: 12, paso: 1, def: 3, etiqueta: 'Lados' } } },
  torsion: { nombre: 'Torsión', tipo: 'deformacion', aplicar: torsion, params: { grados: { min: -360, max: 360, paso: 1, def: 45, etiqueta: 'Grados por unidad de altura' } } },
  estirar: { nombre: 'Estirar', tipo: 'deformacion', aplicar: estirar, params: { x: { min: 0.2, max: 3, paso: 0.01, def: 1, etiqueta: 'X' }, y: { min: 0.2, max: 3, paso: 0.01, def: 1, etiqueta: 'Y' }, z: { min: 0.2, max: 3, paso: 0.01, def: 1.4, etiqueta: 'Z' } } },
  inflar: { nombre: 'Inflar', tipo: 'deformacion', aplicar: inflar, params: { f: { min: -1, max: 1, paso: 0.01, def: 0.5, etiqueta: 'Hacia la esfera' } } },
  ondular: { nombre: 'Ondular', tipo: 'deformacion', aplicar: ondular, params: { amplitud: { min: -0.5, max: 0.5, paso: 0.01, def: 0.12, etiqueta: 'Amplitud' }, lobulos: { min: 1, max: 12, paso: 1, def: 5, etiqueta: 'Lóbulos' } } },
  ruido: { nombre: 'Ruido', tipo: 'deformacion', aplicar: ruido, params: { cantidad: { min: 0, max: 0.3, paso: 0.005, def: 0.05, etiqueta: 'Cantidad' }, semilla: { min: 1, max: 999, paso: 1, def: 7, etiqueta: 'Semilla' } } },
};

export const parametrosPorDefecto = op => Object.fromEntries(Object.entries(OPERADORES[op]?.params || {}).map(([k, p]) => [k, p.def]));
export { cross };
