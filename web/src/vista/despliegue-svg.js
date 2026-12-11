// Dibuja un despliegue como SVG. Modo láser: medidas en mm 1:1,
// colores RGB puros y trazo fino (0,1 mm, para que se vea; el 0,001 se pone al mandar a cortar): verde = corte exterior, rojo = grabado vectorial (hendido del
// plegado, números y letras en trazos, sin textos), magenta = marco del material (no se corta).
// Con hoja = { w, h, margen } (mm) reparte las piezas en hojas de ese tamaño y devuelve un SVG por hoja.
import { sub, len } from '../motor/vec.js';
import { colorDe } from './colores.js';
import { seSolapan } from '../motor/despliegue.js';
import { trazosTexto } from './trazos.js';

/** Colores RGB del SVG láser: cada operación de la máquina va en su color. */
export const LASER = { corte: '#00ff00', interior: '#0000ff', grabado: '#ff0000', marco: '#ff00ff', trazo: 0.1 };

/** Escala mm por unidad del modelo para que la arista más corta mida mm. */
export function escalaMM(P, mm) {
  let min = Infinity;
  P.f.forEach(f => f.forEach((a, i) => { min = Math.min(min, len(sub(P.v[a], P.v[f[(i + 1) % f.length]]))); }));
  return Math.max(1, mm) / min;
}

/** Espacio que se reserva alrededor de cada pieza para pestañas y su letra (mm). */
export const RESERVA_PIEZA = 18;

export function svgDespliegue(P, net, { mm = 40, pestanas = true, numeros = true, color = true, laser = false, hoja = null } = {}) {
  const { poly, arbol, ady, piezas = 1, pieza = [] } = net;
  const esc = escalaMM(P, mm), Q = poly.map(p => p.map(([x, y]) => [x * esc, -y * esc]));
  // Elementos sueltos, cada uno con su pieza: así se pueden mover las piezas a sus hojas.
  const E = []; // { k: pieza, t: 'cara'|'tab'|'corte'|'pliegue'|'num'|'letra', pts, ... }
  const sinPestana = [], num = new Map();
  let nk = 0;
  const geo = (A, B) => { const dx = B[0] - A[0], dy = B[1] - A[1], l = Math.hypot(dx, dy), U = [dx / l, dy / l]; return { l, U, fuera: [-U[1], U[0]], dentro: [U[1], -U[0]] }; };
  Q.forEach((p, fi) => E.push({ k: pieza[fi] ?? 0, t: 'cara', pts: p, lados: P.f[fi].length }));
  const cortes = new Map();
  Q.forEach((p, fi) => ady[fi].forEach(({ g }, i) => {
    const A = p[i], B = p[(i + 1) % p.length], k = pieza[fi] ?? 0;
    if (g == null) { E.push({ k, t: 'corte', pts: [A, B] }); return; } // borde abierto
    const clave = Math.min(fi, g) + '_' + Math.max(fi, g);
    if (arbol.has(clave)) { if (fi < g) E.push({ k, t: 'pliegue', pts: [A, B] }); return; }
    if (!cortes.has(clave)) cortes.set(clave, []);
    cortes.get(clave).push({ fi, g, A, B, k });
  }));
  // Una pestaña por arista de corte, en el lado donde no pisa ninguna cara ni otra pestaña.
  const cajas = Q.map(p => [Math.min(...p.map(q => q[0])), Math.max(...p.map(q => q[0])), Math.min(...p.map(q => q[1])), Math.max(...p.map(q => q[1]))]);
  const tabs = [];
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
    num.set(clave, ++nk);
    occ.sort((x, y) => x.fi - y.fi);
    let elegida = null;
    if (pestanas) for (const f of [[1, 50], [0.7, 32], [0.5, 20], [0.4, 12]]) {
      for (const o of occ) { const t = pestana(o, f); if (libre(t)) { elegida = o; tabs.push(t); E.push({ k: o.k, t: 'tab', pts: t }); break; } }
      if (elegida) break;
    }
    if (pestanas && !elegida) sinPestana.push(nk);
    for (const o of occ) {
      E.push({ k: o.k, t: o === elegida ? 'pliegue' : 'corte', pts: [o.A, o.B] });
      if (numeros) {
        const { l, dentro } = geo(o.A, o.B), fs = Math.max(2.2, Math.min(l * 0.16, 5));
        E.push({ k: o.k, t: 'num', pts: [[(o.A[0] + o.B[0]) / 2 + dentro[0] * fs * 1.1, (o.A[1] + o.B[1]) / 2 + dentro[1] * fs * 1.1 + fs * 0.35]], fs, txt: String(nk) });
      }
    }
  }
  // Letra de cada pieza, encima de su esquina superior izquierda.
  const caja = pts => [Math.min(...pts.map(p => p[0])), Math.max(...pts.map(p => p[0])), Math.min(...pts.map(p => p[1])), Math.max(...pts.map(p => p[1]))];
  if (piezas > 1) for (let k = 0; k < piezas; k++) {
    const pts = E.filter(e => e.k === k && (e.t === 'cara' || e.t === 'tab')).flatMap(e => e.pts); if (!pts.length) continue;
    const c = caja(pts), fs = 8;
    E.push({ k, t: 'letra', pts: [[c[0], c[2] - 2]], fs, txt: String.fromCharCode(65 + (k % 26)) + (k >= 26 ? Math.floor(k / 26) : '') });
  }
  const ptsDe = e => e.t === 'letra' || e.t === 'num' ? [e.pts[0], [e.pts[0][0] + e.fs, e.pts[0][1] - e.fs]] : e.pts;

  // Reparto en hojas: estanterías, girando 90° la pieza que solo cabe tumbada.
  let hojas = [{ elems: E }], grande = 0;
  if (hoja) {
    const W = hoja.w - 2 * hoja.margen, H = hoja.h - 2 * hoja.margen, gap = 4;
    const grupos = Array.from({ length: piezas }, (_, k) => E.filter(e => e.k === k)).filter(g => g.length);
    const items = grupos.map(g => {
      const c = caja(g.flatMap(ptsDe)); let w = c[1] - c[0], h = c[3] - c[2], rot = false;
      if ((w > W || h > H) && h <= W && w <= H) { rot = true; [w, h] = [h, w]; }
      if (w > W || h > H) grande++;
      return { g, c, w, h, rot };
    }).sort((a, b) => b.h - a.h);
    // Primer hueco libre: cada hoja guarda sus estanterías y se prueba en todas antes de abrir otra.
    hojas = [];
    const colocar = (it, w, h) => {
      for (const hj of hojas) {
        for (const f of hj.filas) if (h <= f.h && f.x + w <= W) { const p = [f.x, f.y]; f.x += w + gap; return [hj, p]; }
        const ult = hj.filas.at(-1), y = ult ? ult.y + ult.h + gap : 0;
        if (y + h <= H && w <= W) { hj.filas.push({ y, h, x: w + gap }); return [hj, [0, y]]; }
      }
      return null;
    };
    for (const it of items) {
      let r = colocar(it, it.w, it.h), rot = it.rot;
      // Si no hay hueco, prueba girada (si también cabe así en la hoja).
      if (!r && it.h <= W && it.w <= H) { r = colocar(it, it.h, it.w); if (r) rot = !rot; }
      if (!r) { hojas.push({ elems: [], filas: [] }); r = colocar(it, it.w, it.h) || (hojas.at(-1).filas.push({ y: 0, h: it.h, x: it.w + gap }), [hojas.at(-1), [0, 0]]); rot = it.rot; }
      const [hj, [x, y]] = r, ox = hoja.margen + x, oy = hoja.margen + y;
      const T = rot ? ([px, py]) => [ox + (it.c[3] - py), oy + (px - it.c[0])] : ([px, py]) => [ox + px - it.c[0], oy + py - it.c[2]];
      for (const e of it.g) hj.elems.push({ ...e, pts: e.pts.map(T) });
    }
  }

  const cc = laser ? LASER.corte : 'currentColor', fc = laser ? LASER.grabado : 'currentColor';
  const sw = laser ? `stroke-width="${LASER.trazo}"` : 'stroke-width="1.2" vector-effect="non-scaling-stroke"';
  const tp = t => t.map(p => p[0].toFixed(2) + ',' + p[1].toFixed(2)).join(' ');
  const seg = ([A, B], d = [0, 0]) => `M${(A[0] + d[0]).toFixed(2)} ${(A[1] + d[1]).toFixed(2)}L${(B[0] + d[0]).toFixed(2)} ${(B[1] + d[1]).toFixed(2)}`;
  const mueve = (pts, d) => pts.map(p => [p[0] + d[0], p[1] + d[1]]);
  const linea = (pts, d) => 'M' + pts.map(p => (p[0] + d[0]).toFixed(2) + ' ' + (p[1] + d[1]).toFixed(2)).join('L');
  const dibujar = (elems, d = [0, 0]) => {
    const de = t => elems.filter(e => e.t === t);
    let s = '';
    // En láser no hay rellenos: el negro y los colores de relleno se grabarían.
    if (color && !laser) s += de('cara').map(e => `<polygon points="${tp(mueve(e.pts, d))}" fill="${colorDe(e.lados)}" fill-opacity=".55"/>`).join('');
    if (!laser) s += de('tab').map(e => `<polygon points="${tp(mueve(e.pts, d))}" fill="currentColor" fill-opacity=".08"/>`).join('');
    s += de('tab').map(e => `<polyline points="${tp(mueve(e.pts, d))}" fill="none" stroke="${cc}" ${sw}/>`).join('');
    s += `<path d="${de('corte').map(e => seg(e.pts, d)).join('')}" fill="none" stroke="${cc}" ${sw}/>`;
    s += `<path d="${de('pliegue').map(e => seg(e.pts, d)).join('')}" fill="none" stroke="${fc}" ${sw}${laser ? '' : ' stroke-dasharray="5 4"'}/>`;
    if (laser) {
      const tr = [...de('letra').flatMap(e => trazosTexto(e.txt, e.pts[0][0], e.pts[0][1], e.fs * 0.8)),
        ...de('num').flatMap(e => trazosTexto(e.txt, e.pts[0][0], e.pts[0][1], e.fs * 0.8, true))];
      if (tr.length) s += `<path d="${tr.map(l => linea(l, d)).join('')}" fill="none" stroke="${LASER.grabado}" ${sw}/>`;
    } else {
      const txt = e => `<text x="${(e.pts[0][0] + d[0]).toFixed(2)}" y="${(e.pts[0][1] + d[1]).toFixed(2)}" font-size="${e.fs.toFixed(2)}">${e.txt}</text>`;
      s += `<g fill="currentColor" font-family="Archivo,Arial,sans-serif"><g font-weight="700">${de('letra').map(txt).join('')}</g><g text-anchor="middle">${de('num').map(txt).join('')}</g></g>`;
    }
    return s;
  };

  const marco = (x, y, w, h) => `<rect x="${x.toFixed(2)}" y="${y.toFixed(2)}" width="${w.toFixed(2)}" height="${h.toFixed(2)}" fill="none" stroke="${LASER.marco}" ${sw}/>`;
  if (!hoja) {
    const c = caja(E.flatMap(ptsDe)), x0 = c[0] - 2, y0 = c[2] - 2, w = c[1] - c[0] + 4, h = c[3] - c[2] + 4;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" ${laser ? `width="${w.toFixed(1)}mm" height="${h.toFixed(1)}mm" ` : ''}viewBox="${x0.toFixed(2)} ${y0.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)}">${laser ? marco(x0, y0, w, h) : ''}${dibujar(E)}</svg>`;
    return { svg, hojas: [svg], ancho: w, alto: h, pegar: nk, sinPestana, nHojas: 1, grande };
  }
  const { w: W, h: H } = hoja;
  const hojasSVG = hojas.map(hj => `<svg xmlns="http://www.w3.org/2000/svg"${laser ? ` width="${W}mm" height="${H}mm"` : ''} viewBox="0 0 ${W} ${H}">${laser ? marco(0, 0, W, H) : ''}${dibujar(hj.elems)}</svg>`);
  // Vista previa: las hojas en fila, con su borde y su número.
  const sep = Math.max(W, H) * 0.06, cols = Math.max(1, Math.min(hojas.length, Math.ceil(Math.sqrt(hojas.length * H / W * 1.6))));
  const filas = Math.ceil(hojas.length / cols), TW = cols * W + (cols - 1) * sep, TH = filas * (H + sep);
  const prev = hojas.map((hj, i) => {
    const d = [(i % cols) * (W + sep), Math.floor(i / cols) * (H + sep) + sep * 0.7];
    return `<rect x="${d[0]}" y="${d[1]}" width="${W}" height="${H}" fill="var(--bg,#fff)" stroke="currentColor" stroke-opacity=".35" ${sw}/>` +
      `<text x="${d[0]}" y="${d[1] - sep * 0.2}" font-size="${(sep * 0.45).toFixed(1)}" fill="currentColor" font-family="Archivo,Arial,sans-serif">Hoja ${i + 1}</text>` + dibujar(hj.elems, d);
  }).join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${TW} ${TH}">${prev}</svg>`;
  return { svg, hojas: hojasSVG, paginas: hojas.map(hj => hj.elems), ancho: W, alto: H, pegar: nk, sinPestana, nHojas: hojas.length, grande };
}
