// Dibuja un despliegue como SVG. Modo láser: medidas en mm, corte rojo, plegado azul discontinuo.
import { sub, len } from '../motor/vec.js';
import { colorDe } from './colores.js';

export function svgDespliegue(P, net, { mm = 40, pestanas = true, numeros = true, color = true, laser = false } = {}) {
  const { poly, arbol, ady } = net;
  let min = Infinity;
  P.f.forEach(f => f.forEach((a, i) => { min = Math.min(min, len(sub(P.v[a], P.v[f[(i + 1) % f.length]]))); }));
  const esc = Math.max(1, mm) / min, Q = poly.map(p => p.map(([x, y]) => [x * esc, -y * esc]));
  const corte = [], pliegue = [], tabs = [], textos = [], num = new Map();
  let k = 0;
  const seg = (A, B) => `M${A[0].toFixed(2)} ${A[1].toFixed(2)}L${B[0].toFixed(2)} ${B[1].toFixed(2)}`;
  Q.forEach((p, fi) => ady[fi].forEach(({ g }, i) => {
    const A = p[i], B = p[(i + 1) % p.length];
    if (g == null) { corte.push(seg(A, B)); return; } // borde abierto
    const clave = Math.min(fi, g) + '_' + Math.max(fi, g);
    if (arbol.has(clave)) { if (fi < g) pliegue.push(seg(A, B)); return; }
    const dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy), U = [dx / l, dy / l], fuera = [-U[1], U[0]], dentro = [U[1], -U[0]];
    if (!num.has(clave)) num.set(clave, ++k);
    if (pestanas && fi < g) {
      const h = Math.min(0.22 * l, 7), c = Math.min(h, l * 0.3);
      tabs.push([A, [A[0] + U[0] * c + fuera[0] * h, A[1] + U[1] * c + fuera[1] * h], [B[0] - U[0] * c + fuera[0] * h, B[1] - U[1] * c + fuera[1] * h], B]);
      pliegue.push(seg(A, B));
    } else corte.push(seg(A, B));
    if (numeros) {
      const fs = Math.max(2.2, Math.min(l * 0.16, 5)), m = [(A[0] + B[0]) / 2 + dentro[0] * fs * 1.1, (A[1] + B[1]) / 2 + dentro[1] * fs * 1.1];
      textos.push(`<text x="${m[0].toFixed(2)}" y="${(m[1] + fs * 0.35).toFixed(2)}" font-size="${fs.toFixed(2)}">${num.get(clave)}</text>`);
    }
  }));
  const todos = Q.flat().concat(tabs.flat());
  const x0 = Math.min(...todos.map(p => p[0])) - 2, x1 = Math.max(...todos.map(p => p[0])) + 2;
  const y0 = Math.min(...todos.map(p => p[1])) - 2, y1 = Math.max(...todos.map(p => p[1])) + 2, w = x1 - x0, h = y1 - y0;
  const cc = laser ? '#ff0000' : 'currentColor', fc = laser ? '#0000ff' : 'currentColor';
  const sw = laser ? 'stroke-width="0.1"' : 'stroke-width="1.2" vector-effect="non-scaling-stroke"';
  const tp = t => t.map(p => p[0].toFixed(2) + ',' + p[1].toFixed(2)).join(' ');
  let s = `<svg xmlns="http://www.w3.org/2000/svg" ${laser ? `width="${w.toFixed(1)}mm" height="${h.toFixed(1)}mm" ` : ''}viewBox="${x0.toFixed(2)} ${y0.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)}">`;
  if (color) s += Q.map((p, fi) => `<polygon points="${tp(p)}" fill="${colorDe(P.f[fi].length)}" fill-opacity="${laser ? 0.25 : 0.55}"/>`).join('');
  if (!laser) s += tabs.map(t => `<polygon points="${tp(t)}" fill="currentColor" fill-opacity=".08"/>`).join('');
  s += tabs.map(t => `<polyline points="${tp(t)}" fill="none" stroke="${cc}" ${sw}/>`).join('');
  s += `<path d="${corte.join('')}" fill="none" stroke="${cc}" ${sw}/>`;
  s += `<path d="${pliegue.join('')}" fill="none" stroke="${fc}" ${sw} stroke-dasharray="${laser ? '2 1' : '5 4'}"/>`;
  if (textos.length) s += `<g fill="${laser ? '#000' : 'currentColor'}" text-anchor="middle" font-family="Archivo,Arial,sans-serif">${textos.join('')}</g>`;
  return { svg: s + '</svg>', ancho: w, alto: h, pegar: k };
}
