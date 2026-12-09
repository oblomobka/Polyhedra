// Despliegue plano (net): árbol de caras desplegado sobre el plano, con comprobación de solapes.
import { sub, dot, cross, len, nrm, newell } from './vec.js';
import { puntos, mapaCaras } from './poliedro.js';

/** Proyección en el plano de una cara orientada hacia fuera (separación de ejes: caras convexas). */
export function seSolapan(p, q) {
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
 * Despliega el sólido en una o varias piezas planas sin solapes.
 * Crece cada pieza cara a cara desde una raíz; una cara que caería encima de otra de la misma pieza
 * se deja para una pieza nueva. Prueba varias raíces y recorridos y se queda con el de menos piezas.
 *
 * Devuelve { poly, arbol, ady, solapes, piezas, pieza }:
 * poly[fi] = puntos 2D de la cara fi (ya colocada en su pieza); arbol = Set de "fi_gi" para aristas que se pliegan;
 * ady[fi][i] = { a, b, g } arista i de la cara fi y la cara vecina g (undefined si es borde abierto);
 * pieza[fi] = índice de la pieza de la cara fi; piezas = número de piezas; solapes = 0.
 */
export function desplegar(P, { intentos = 24, separacion = 0.5, limite = null } = {}) {
  // limite = { w, h } en las unidades del modelo: ninguna pieza puede pasar de ese rectángulo (en cualquiera de los dos sentidos)
  const cabe = c => !limite || ((c[1] - c[0] <= limite.w && c[3] - c[2] <= limite.h) || (c[1] - c[0] <= limite.h && c[3] - c[2] <= limite.w));
  const unir = (a, b) => [Math.min(a[0], b[0]), Math.max(a[1], b[1]), Math.min(a[2], b[2]), Math.max(a[3], b[3])];
  const F = P.f.length, fe = mapaCaras(P), N = P.f.map(f => newell(puntos(P, f)));
  const ady = P.f.map(f => f.map((a, i) => { const b = f[(i + 1) % f.length]; return { a, b, g: fe.get(b + ',' + a) }; }));
  const colocar = (fi, a, b, A2, B2) => {
    const o = P.v[a], u = nrm(sub(P.v[b], o)), w = cross(N[fi], u);
    const d = [B2[0] - A2[0], B2[1] - A2[1]], l = Math.hypot(d[0], d[1]), U = [d[0] / l, d[1] / l], W = [-U[1], U[0]], m = {};
    P.f[fi].forEach(i => { const r = sub(P.v[i], o), x = dot(r, u), y = dot(r, w); m[i] = [A2[0] + x * U[0] + y * W[0], A2[1] + x * U[1] + y * W[1]]; });
    return m;
  };
  const caja = p => [Math.min(...p.map(s => s[0])), Math.max(...p.map(s => s[0])), Math.min(...p.map(s => s[1])), Math.max(...p.map(s => s[1]))];
  const choca = (p, cp, lista) => lista.some(({ poly: q, caja: B }) => !(cp[1] < B[0] || B[1] < cp[0] || cp[3] < B[2] || B[3] < cp[2]) && seSolapan(p, q));

  const probar = (raiz, profundidad) => {
    const pos = new Array(F), pieza = new Array(F).fill(-1), arbol = new Set(), grupos = [];
    const orden = [raiz, ...P.f.keys()];
    for (const r0 of orden) {
      if (pieza[r0] >= 0) continue;
      const k = grupos.length, colocadas = [];
      const f0 = P.f[r0], l = len(sub(P.v[f0[1]], P.v[f0[0]]));
      pos[r0] = colocar(r0, f0[0], f0[1], [0, 0], [l, 0]); pieza[r0] = k;
      const p0 = f0.map(i => pos[r0][i]); colocadas.push({ poly: p0, caja: caja(p0) });
      let cajaPieza = caja(p0);
      const cola = [r0];
      while (cola.length) {
        const fi = profundidad ? cola.pop() : cola.shift();
        for (const { a, b, g } of ady[fi]) {
          if (g == null || pieza[g] >= 0) continue;
          const m = colocar(g, a, b, pos[fi][a], pos[fi][b]), pg = P.f[g].map(i => m[i]), cg = caja(pg);
          if (choca(pg, cg, colocadas)) continue; // se intentará por otra arista o irá a otra pieza
          const nueva = unir(cajaPieza, cg);
          if (!cabe(nueva)) continue; // no cabe en la hoja: irá a otra pieza
          cajaPieza = nueva; pos[g] = m; pieza[g] = k; colocadas.push({ poly: pg, caja: cg });
          arbol.add(Math.min(fi, g) + '_' + Math.max(fi, g)); cola.push(g);
        }
      }
      colocadas.cajaPieza = cajaPieza; grupos.push(colocadas);
    }
    // Las piezas de una sola cara se intentan pegar a otra pieza por cualquiera de sus aristas.
    for (let k = 0; k < grupos.length; k++) {
      const caras = [...pieza.keys()].filter(fi => pieza[fi] === k);
      if (caras.length !== 1) continue;
      const fi = caras[0];
      for (const { a, b, g } of ady[fi]) {
        if (g == null || pieza[g] === k) continue;
        const m = colocar(fi, a, b, pos[g][a], pos[g][b]), pf = P.f[fi].map(i => m[i]), cf = caja(pf), destino = pieza[g];
        if (!grupos[destino] || choca(pf, cf, grupos[destino]) || !cabe(unir(grupos[destino].cajaPieza, cf))) continue;
        pos[fi] = m; pieza[fi] = destino; grupos[destino].push({ poly: pf, caja: cf }); grupos[destino].cajaPieza = unir(grupos[destino].cajaPieza, cf); grupos[k] = null;
        arbol.add(Math.min(fi, g) + '_' + Math.max(fi, g)); break;
      }
    }
    // renumera las piezas que quedan
    const vivas = grupos.map((g, k) => g ? k : -1).filter(k => k >= 0), nuevo = new Map(vivas.map((k, i) => [k, i]));
    for (let fi = 0; fi < F; fi++) pieza[fi] = nuevo.get(pieza[fi]);
    const sueltas = vivas.filter(k => grupos[k].length === 1).length;
    return { pos, pieza, arbol, piezas: vivas.length, sueltas };
  };

  let mejor = null;
  const paso = Math.max(1, Math.floor(F / intentos));
  for (let r = 0; r < F && !(mejor && mejor.piezas === 1); r += paso) for (const prof of [false, true]) {
    const res = probar(r, prof);
    if (!mejor || res.piezas < mejor.piezas || (res.piezas === mejor.piezas && res.sueltas < mejor.sueltas)) mejor = res;
    if (mejor.piezas === 1) break;
  }

  // Coloca las piezas en filas, sin tocarse, ocupando un rectángulo razonable.
  const { pos, pieza, arbol, piezas } = mejor;
  let poly = P.f.map((f, fi) => f.map(i => pos[fi][i]));
  if (piezas > 1) {
    const L = P.f.reduce((s, f) => s + len(sub(P.v[f[1]], P.v[f[0]])), 0) / F, gap = separacion * L;
    const cajas = Array.from({ length: piezas }, (_, k) => caja(poly.filter((_, fi) => pieza[fi] === k).flat()));
    const area = cajas.reduce((s, c) => s + (c[1] - c[0] + gap) * (c[3] - c[2] + gap), 0), ancho = Math.max(Math.sqrt(area) * 1.4, ...cajas.map(c => c[1] - c[0]));
    const orden = cajas.map((c, k) => k).sort((x, y) => (cajas[y][3] - cajas[y][2]) - (cajas[x][3] - cajas[x][2]));
    const mover = []; let x = 0, y = 0, alto = 0;
    for (const k of orden) {
      const c = cajas[k], w = c[1] - c[0], h = c[3] - c[2];
      if (x > 0 && x + w > ancho) { x = 0; y -= alto + gap; alto = 0; }
      mover[k] = [x - c[0], y - c[3]]; x += w + gap; alto = Math.max(alto, h);
    }
    poly = poly.map((p, fi) => p.map(([px, py]) => [px + mover[pieza[fi]][0], py + mover[pieza[fi]][1]]));
  }
  return { poly, arbol, ady, solapes: 0, piezas, pieza };
}
