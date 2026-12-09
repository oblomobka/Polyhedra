// Dibuja un despliegue como SVG. Modo láser: medidas en mm, corte rojo, plegado azul discontinuo.
import { sub, len } from '../motor/vec.js';
import { colorDe } from './colores.js';
import { seSolapan } from '../motor/despliegue.js';

export function svgDespliegue(P, net, { mm = 40, pestanas = true, numeros = true, color = true, laser = false } = {}) {
  const { poly, arbol, ady, piezas = 1, pieza = [] } = net;
  let min = Infinity;
  P.f.forEach(f => f.forEach((a, i) => { min = Math.min(min, len(sub(P.v[a], P.v[f[(i + 1) % f.length]]))); }));
  const esc = Math.max(1, mm) / min, Q = poly.map(p => p.map(([x, y]) => [x * esc, -y * esc]));
  const tabsCara = new Map(), corte = [], pliegue = [], tabs = [], textos = [], num = new Map(), sinPestana = [];
  let k = 0;
  const seg = (A, B) => `M${A[0].toFixed(2)} ${A[1].toFixed(2)}L${B[0].toFixed(2)} ${B[1].toFixed(2)}`;
  const geo = (A, B) => { const dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy), U = [dx / l, dy / l]; return { l, U, fuera: [-U[1], U[0]], dentro: [U[1], -U[0]] }; };
  // 1) pliegues y bordes de corte (cada arista de corte aparece dos veces, una en cada cara)
  const cortes = new Map();
  Q.forEach((p, fi) => ady[fi].forEach(({ g }, i) => {
    const A = p[i], B = p[(i + 1) % p.length];
    if (g == null) { corte.push(seg(A, B)); return; } // borde abierto
    const clave = Math.min(fi, g) + '_' + Math.max(fi, g);
    if (arbol.has(clave)) { if (fi < g) pliegue.push(seg(A, B)); return; }
    if (!cortes.has(clave)) cortes.set(clave, []);
    cortes.get(clave).push({ fi, g, A, B });
  }));
  // 2) una pestaña por arista de corte, en el lado donde no pisa ninguna cara ni otra pestaña
  const cajas = Q.map(p => [Math.min(...p.map(q => q[0])), Math.max(...p.map(q => q[0])), Math.min(...p.map(q => q[1])), Math.max(...p.map(q => q[1]))]);
  const libre = t => {
    const c = [Math.min(...t.map(q => q[0])), Math.max(...t.map(q => q[0])), Math.min(...t.map(q => q[1])), Math.max(...t.map(q => q[1]))];
    const toca = (B, q) => !(c[1] < B[0] || B[1] < c[0] || c[3] < B[2] || B[3] < c[2]) && seSolapan(t, q);
    return !Q.some((q, i) => toca(cajas[i], q)) && !tabs.some(q => seSolapan(t, q));
  };
  // f: fracción de la altura; ang: ángulo de los lados respecto a la arista (más agudo = cabe en huecos estrechos)
  const pestana = ({ A, B }, [f, ang]) => {
    const { l, U, fuera } = geo(A, B), tg = Math.tan(ang * Math.PI / 180);
    let h = Math.min(0.22 * l, 7) * f, c = h / tg;
    if (c > 0.42 * l) { c = 0.42 * l; h = c * tg; }
    return [A, [A[0] + U[0] * c + fuera[0] * h, A[1] + U[1] * c + fuera[1] * h], [B[0] - U[0] * c + fuera[0] * h, B[1] - U[1] * c + fuera[1] * h], B];
  };
  for (const [clave, occ] of cortes) {
    num.set(clave, ++k);
    occ.sort((x, y) => x.fi - y.fi);
    let elegida = null;
    if (pestanas) for (const f of [[1, 50], [0.7, 32], [0.5, 20], [0.4, 12]]) { for (const o of occ) { const t = pestana(o, f); if (libre(t)) { elegida = o; tabs.push(t); tabsCara.set(t, o.fi); break; } } if (elegida) break; }
    if (pestanas && !elegida) sinPestana.push(k);
    for (const o of occ) {
      if (o === elegida) pliegue.push(seg(o.A, o.B)); else corte.push(seg(o.A, o.B));
      if (numeros) {
        const { l, dentro } = geo(o.A, o.B), fs = Math.max(2.2, Math.min(l * 0.16, 5));
        const m = [(o.A[0] + o.B[0]) / 2 + dentro[0] * fs * 1.1, (o.A[1] + o.B[1]) / 2 + dentro[1] * fs * 1.1];
        textos.push(`<text x="${m[0].toFixed(2)}" y="${(m[1] + fs * 0.35).toFixed(2)}" font-size="${fs.toFixed(2)}">${k}</text>`);
      }
    }
  }
  // letra de cada pieza, encima de su esquina superior izquierda
  const etiquetas = [];
  if (piezas > 1) {
    const L = Q.flat(), fs = Math.max(8, Math.max(Math.max(...L.map(p => p[0])) - Math.min(...L.map(p => p[0])), Math.max(...L.map(p => p[1])) - Math.min(...L.map(p => p[1]))) * 0.025);
    for (let k = 0; k < piezas; k++) {
      const pts = Q.filter((_, fi) => pieza[fi] === k).flat().concat(tabs.filter(t => pieza[tabsCara.get(t)] === k).flat()); if (!pts.length) continue;
      etiquetas.push({ x: Math.min(...pts.map(p => p[0])), y: Math.min(...pts.map(p => p[1])) - fs * 0.3, fs, txt: String.fromCharCode(65 + (k % 26)) });
    }
  }
  const todos = Q.flat().concat(tabs.flat(), etiquetas.flatMap(e => [[e.x, e.y - e.fs], [e.x + e.fs, e.y]]));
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
  s += etiquetas.map(e => `<text x="${e.x.toFixed(2)}" y="${e.y.toFixed(2)}" font-size="${e.fs.toFixed(2)}" font-weight="700" fill="${laser ? '#000' : 'currentColor'}" font-family="Archivo,Arial,sans-serif">${e.txt}</text>`).join('');
  if (textos.length) s += `<g fill="${laser ? '#000' : 'currentColor'}" text-anchor="middle" font-family="Archivo,Arial,sans-serif">${textos.join('')}</g>`;
  return { svg: s + '</svg>', ancho: w, alto: h, pegar: k, sinPestana };
}
