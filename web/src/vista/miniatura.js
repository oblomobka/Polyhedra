// Miniatura SVG de un poliedro (sin three.js): vista fija, caras ordenadas de atrás adelante.
import { dot, nrm, newell, centro } from '../motor/vec.js';
import { colorDe } from './colores.js';

const LUZ = nrm([-0.5, 0.7, 0.8]);
const rotar = ([x, y, z]) => { // giro fijo agradable: 30° en z y -60° en x (el eje z queda inclinado hacia el espectador)
  const a = 0.5, b = -1.05, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
  const x1 = x * ca - y * sa, y1 = x * sa + y * ca;
  return [x1, y1 * cb - z * sb, y1 * sb + z * cb];
};
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));

export function miniatura(P, tam = 72) {
  const v = P.v.map(rotar), r = tam * 0.44, c = tam / 2;
  const caras = P.f.map(f => { const q = f.map(i => v[i]); return { f, n: newell(q), z: centro(q)[2] }; }).filter(x => x.n[2] > 0).sort((a, b) => a.z - b.z);
  const pt = f => f.map(i => (c + v[i][0] * r).toFixed(1) + ',' + (c - v[i][1] * r).toFixed(1)).join(' ');
  return `<svg viewBox="0 0 ${tam} ${tam}" width="${tam}" height="${tam}" aria-hidden="true"><g stroke="currentColor" stroke-width=".6" stroke-linejoin="round">` +
    caras.map(({ f, n }) => { const k = 0.62 + 0.38 * Math.max(0, dot(n, LUZ)); return `<polygon points="${pt(f)}" fill="rgb(${rgb(colorDe(f.length)).map(x => Math.round(x * k))})"/>`; }).join('') + '</g></svg>';
}
