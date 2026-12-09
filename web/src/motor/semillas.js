// Sólidos de partida.
import { sub, len } from './vec.js';
import { orientar } from './poliedro.js';
import { dual } from './operadores.js';

const PHI = (1 + Math.sqrt(5)) / 2;

/** Caras = triángulos de vértices separados exactamente L entre sí. */
function deTriangulos(v, L) {
  const f = [], n = v.length, ok = (a, b) => Math.abs(len(sub(v[a], v[b])) - L) < 1e-6;
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (ok(i, j))
    for (let k = j + 1; k < n; k++) if (ok(i, k) && ok(j, k)) f.push([i, j, k]);
  return orientar({ v, f });
}

const T = () => deTriangulos([[1, 1, 1], [1, -1, -1], [-1, 1, -1], [-1, -1, 1]], 2 * Math.SQRT2);
const O = () => deTriangulos([[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], Math.SQRT2);
const I = () => {
  const v = [];
  for (const a of [1, -1]) for (const b of [1, -1]) v.push([0, a, b * PHI], [a, b * PHI, 0], [b * PHI, 0, a]);
  return deTriangulos(v, 2);
};

export function prisma(n) {
  const v = [], f = [[], []], h = Math.sin(Math.PI / n);
  for (let i = 0; i < n; i++) {
    const a = 2 * Math.PI * i / n, j = (i + 1) % n;
    v.push([Math.cos(a), Math.sin(a), h], [Math.cos(a), Math.sin(a), -h]);
    f[0].push(2 * i); f[1].push(2 * i + 1);
    f.push([2 * i, 2 * j, 2 * j + 1, 2 * i + 1]);
  }
  return orientar({ v, f });
}

export function antiprisma(n) {
  const v = [], f = [[], []], s = 2 * Math.sin(Math.PI / n), c = 2 * Math.sin(Math.PI / (2 * n));
  const h = Math.sqrt(Math.max(s * s - c * c, 0.01)) / 2;
  for (let i = 0; i < n; i++) {
    const a = 2 * Math.PI * i / n, b = a + Math.PI / n, j = (i + 1) % n;
    v.push([Math.cos(a), Math.sin(a), h], [Math.cos(b), Math.sin(b), -h]);
    f[0].push(2 * i); f[1].push(2 * i + 1);
    f.push([2 * i, 2 * j, 2 * i + 1], [2 * i + 1, 2 * j, 2 * j + 1]);
  }
  return orientar({ v, f });
}

export function piramide(n) {
  const v = [], s = 2 * Math.sin(Math.PI / n), h = s > 1 ? Math.sqrt(s * s - 1) : 0.6, f = [[]];
  for (let i = 0; i < n; i++) { const a = 2 * Math.PI * i / n; v.push([Math.cos(a), Math.sin(a), -h / 3]); f[0].push(i); }
  v.push([0, 0, h * 2 / 3]);
  for (let i = 0; i < n; i++) f.push([i, (i + 1) % n, n]);
  return orientar({ v, f });
}

// Sólidos de los archivos OpenSCAD de este repositorio (../Others), con sus mismas coordenadas.
// Poliedro de Sharp (Abraham Sharp, 1717): 6 rombos y 12 cometas, V = 20, C = 18. Ver Others/Sharpohedron.scad.
function sharp() {
  const a = 0.5, rl = 1 / 3, b = a - rl, k = rl * 3 / 5, c = a - k;
  const v = [[+a, +a, +a], [-a, +b, +b], [-b, +a, +b], [-b, +b, +a], [-c, +c, +c], [+a, -b, +b], [+b, -a, +b], [+b, -b, +a], [+c, -c, +c],
    [-a, -a, +a], [+a, +b, -b], [+b, +a, -b], [+b, +b, -a], [+c, +c, -c], [-a, +a, -a], [+a, -a, -a], [-a, -b, -b], [-b, -a, -b], [-b, -b, -a], [-c, -c, -c]];
  const f = [[0, 7, 9, 3], [0, 10, 15, 5], [0, 2, 14, 11], [9, 6, 15, 17], [9, 16, 14, 1], [14, 18, 15, 12],
    [0, 3, 4, 2], [0, 5, 8, 7], [0, 11, 13, 10], [9, 1, 4, 3], [9, 7, 8, 6], [9, 17, 19, 16], [14, 2, 4, 1], [14, 12, 13, 11], [14, 16, 19, 18], [15, 6, 8, 5], [15, 10, 13, 12], [15, 18, 19, 17]];
  return orientar({ v, f });
}
// Sólido de Durero (Melancolía I): datos de dmccooey.com, como en Others/Durero.scad.
function durero() {
  const C0 = 0.205698288537214990965, C1 = 0.347016074064856157130, C2 = 0.356279886776419160300, C3 = 0.359972004940126234189,
    C4 = 0.411396577074429981930, C5 = 0.623489801858733530525, C6 = 0.644458423263304291813, C7 = 0.719944009880252468378;
  const v = [[0, C7, -C1], [0, -C7, C1], [C5, C3, C1], [C5, -C3, -C1], [-C5, C3, C1], [-C5, -C3, -C1], [-C2, C0, C6], [C2, -C0, -C6], [C2, C0, C6], [-C2, -C0, -C6], [0, -C4, C6], [0, C4, -C6]];
  const f = [[0, 11, 9, 5, 4], [1, 10, 6, 4, 5], [2, 8, 10, 1, 3], [3, 7, 11, 0, 2], [4, 6, 8, 2, 0], [5, 9, 7, 3, 1], [6, 10, 8], [7, 9, 11]];
  return orientar({ v, f });
}

export const SEMILLAS = {
  T: { nombre: 'Tetraedro', crear: T },
  C: { nombre: 'Cubo', crear: () => dual(O()) },
  O: { nombre: 'Octaedro', crear: O },
  D: { nombre: 'Dodecaedro', crear: () => dual(I()) },
  I: { nombre: 'Icosaedro', crear: I },
  P: { nombre: 'Prisma', n: true, crear: prisma },
  A: { nombre: 'Antiprisma', n: true, crear: antiprisma },
  Y: { nombre: 'Pirámide', n: true, crear: piramide },
  Sh: { nombre: 'Sharp', crear: sharp },
  Du: { nombre: 'Durero', crear: durero },
};

export function crearSemilla(letra, n = 6) {
  const s = SEMILLAS[letra];
  if (!s) throw new Error('Semilla desconocida: ' + letra);
  return s.n ? s.crear(Math.max(3, Math.min(60, n | 0))) : s.crear();
}
