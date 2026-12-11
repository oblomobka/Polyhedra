// Fascículo en PDF: portada, ficha del sólido, transformaciones, montaje y, en A4 o A3, las hojas de despiece.
// Usa jsPDF (se carga solo al pedir el PDF) y dibuja todo en vectores, en mm.
import { proyectar } from './miniatura.js';
import { colorDe } from './colores.js';

const JSPDF = 'https://cdn.jsdelivr.net/npm/jspdf@4.2.1/dist/jspdf.umd.min.js';
let carga = null;
function cargarJsPDF() {
  if (window.jspdf) return Promise.resolve(window.jspdf);
  carga ??= new Promise((ok, mal) => {
    const s = Object.assign(document.createElement('script'), { src: JSPDF, async: true });
    s.onload = () => (window.jspdf ? ok(window.jspdf) : mal(new Error('jsPDF no se cargó')));
    s.onerror = () => { carga = null; mal(new Error('No se pudo cargar jsPDF')); };
    document.head.appendChild(s);
  });
  return carga;
}

const TINTA = [17, 17, 17], GRIS = [95, 95, 95], LINEA = [205, 205, 205];
const PALETA = ['#2f55d4', '#f4b400', '#ff4a1c', '#ef7fb0'];
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const aclarar = (c, t) => c.map(x => Math.round(x + (255 - x) * t));
// La fuente estándar del PDF no tiene algunos signos: se cambian por equivalentes.
const limpio = t => String(t).replace(/−/g, '-').replace(/→|▶/g, '>').replace(/◀/g, '<').replace(/≈/g, '~').replace(/[“”]/g, '"').replace(/[‘’]/g, "'");

/**
 * Crea el fascículo y devuelve un Blob PDF.
 * f = { P, titulo, nota, familia: {nombre, texto}, modo, d (datos), recorrido: [{ n, nombre, detalle, P, activo }],
 *       mm, medida: [x, y, z], hoja: {w, h, margen}, nombreHoja, paginas (o null), nHojas, piezas, pegar, sinPestana, color }
 */
export async function fasciculo(f) {
  const { jsPDF } = await cargarJsPDF();
  const conHojas = !!f.paginas;
  const W = conHojas ? f.hoja.w : 210, H = conHojas ? f.hoja.h : 297, k = W / 210;
  const doc = new jsPDF({ unit: 'mm', format: [W, H], orientation: W > H ? 'l' : 'p', compress: true });
  doc.setProperties({ title: limpio(`${f.titulo} · Atlas de poliedros`), subject: 'Fascículo para construir el sólido', creator: 'Atlas de poliedros' });
  const M = 18 * k, AN = W - 2 * M;
  let pag = 1;

  // --- utilidades de dibujo ---
  const fuente = (pt, peso = 'normal', color = TINTA) => { doc.setFont('helvetica', peso); doc.setFontSize(pt * k); doc.setTextColor(...color); };
  const texto = (t, x, y, op = {}) => doc.text(limpio(t), x, y, op);
  const parrafo = (t, x, y, ancho, pt = 10, color = TINTA, peso = 'normal') => {
    fuente(pt, peso, color); const l = doc.splitTextToSize(limpio(t), ancho); doc.text(l, x, y); return y + l.length * pt * k * 0.3528 * 1.35;
  };
  const poligono = (pts, estilo) => doc.lines(pts.slice(1).map((p, i) => [p[0] - pts[i][0], p[1] - pts[i][1]]), pts[0][0], pts[0][1], [1, 1], estilo, true);
  const dibujoSolido = (P, x, y, tam, grosor = 0.25) => {
    doc.setLineJoin('round'); doc.setDrawColor(...TINTA); doc.setLineWidth(grosor);
    proyectar(P, tam).forEach(({ pts, rgb: c }) => { doc.setFillColor(...c); poligono(pts.map(([a, b]) => [x + a, y + b]), 'FD'); });
  };
  const pie = () => {
    fuente(8, 'normal', GRIS); texto('Atlas de poliedros', M, H - 10 * k); texto(String(pag), W - M, H - 10 * k, { align: 'right' });
  };
  const titulo = (t, y) => { fuente(22, 'bold'); texto(t, M, y); return y + 6 * k; };
  const seccion = (t, y) => { doc.setDrawColor(...TINTA); doc.setLineWidth(0.5 * k); doc.line(M, y, W - M, y); fuente(11, 'bold'); texto(t, M, y + 5.5 * k); return y + 11 * k; };
  const nueva = () => { pie(); doc.addPage([W, H], W > H ? 'l' : 'p'); pag++; };

  // --- 1. Portada ---
  fuente(9, 'normal', GRIS); texto('Atlas de poliedros · fascículo', M, 20 * k);
  fuente(30, 'bold'); const lt = doc.splitTextToSize(limpio(f.titulo), AN); doc.text(lt, M, 36 * k);
  let y = 36 * k + (lt.length - 1) * 11 * k + 11 * k;
  fuente(20, 'bold', rgb(PALETA[0])); texto(f.nota, M, y);
  const tam = Math.min(AN, H - y - 85 * k);
  dibujoSolido(f.P, (W - tam) / 2, y + 8 * k, tam, 0.3 * k);
  y = H - 62 * k;
  [[f.d.V, 'vértices'], [f.d.E, 'aristas'], [f.d.F, 'caras']].forEach(([n, l], i) => {
    const x = M + i * 34 * k; fuente(24, 'bold'); texto(String(n), x, y); fuente(9, 'normal', GRIS); texto(l, x, y + 5 * k);
  });
  fuente(9, 'normal', GRIS); texto('Familia', W - M, y - 8 * k, { align: 'right' }); fuente(13, 'bold'); texto(f.familia.nombre, W - M, y, { align: 'right' });
  doc.setDrawColor(...LINEA); doc.setLineWidth(0.3 * k); doc.line(M, y + 11 * k, W - M, y + 11 * k);
  fuente(9, 'normal', GRIS);
  texto(`Arista más corta ${f.mm} mm · montado mide ${f.medida.map(v => Math.round(v)).join(' × ')} mm`, M, y + 17 * k);
  texto(conHojas ? `${f.nHojas} ${f.nHojas === 1 ? 'hoja' : 'hojas'} de despiece ${f.nombreHoja} en este fascículo` : `Despiece aparte en SVG: ${f.nHojas} ${f.nHojas === 1 ? 'hoja' : 'hojas'} de ${f.nombreHoja}`, M, y + 22 * k);
  PALETA.forEach((c, i) => { doc.setFillColor(...rgb(c)); doc.rect(i * W / 4, H - 6 * k, W / 4 + 0.2, 6 * k, 'F'); });
  fuente(8, 'normal', GRIS); texto('1', W - M, H - 10 * k, { align: 'right' });

  // --- 2. Ficha ---
  doc.addPage([W, H], W > H ? 'l' : 'p'); pag++;
  y = titulo('Ficha del sólido', M + 6 * k) + 4 * k;
  fuente(13, 'bold'); texto(`${f.titulo}`, M, y); y += 6 * k;
  y = parrafo(f.familia.texto, M, y, AN, 10, GRIS) + 3 * k;
  const MODOS = { exacto: 'Exacto: después de cada operador las aristas se igualan y las caras se hacen regulares cuando la forma lo permite.', canonico: 'Canónico: aristas tangentes a una esfera y caras planas; las longitudes pueden variar.', libre: 'Libre: los operadores se aplican tal cual, sin ajuste posterior.' };
  fuente(10, 'bold'); texto('Notación de Conway', M, y); fuente(10, 'bold', rgb(PALETA[0])); texto(f.nota, M + 40 * k, y); y += 5 * k;
  y = parrafo(MODOS[f.modo] || '', M, y, AN, 9, GRIS) + 4 * k;

  y = seccion('Transformaciones', y);
  const cols = 4, cw = AN / cols, th = 30 * k;
  f.recorrido.forEach((r, i) => {
    const c = i % cols; if (c === 0 && i) y += th + 16 * k;
    if (c === 0 && y + th + 14 * k > H - 22 * k) { nueva(); y = M + 4 * k; }
    const x = M + c * cw;
    if (!r.activo) doc.setGState?.(new doc.GState({ opacity: 0.4 }));
    dibujoSolido(r.P, x + (cw - th) / 2, y, th, 0.15 * k);
    if (!r.activo) doc.setGState?.(new doc.GState({ opacity: 1 }));
    fuente(8, 'bold'); texto(`${r.n}. ${r.nombre}${r.activo ? '' : ' (inactivo)'}`, x + cw / 2, y + th + 4 * k, { align: 'center', maxWidth: cw - 2 * k });
    if (r.detalle) { fuente(7, 'normal', GRIS); doc.text(doc.splitTextToSize(limpio(r.detalle), cw - 4 * k).slice(0, 2), x + cw / 2, y + th + 7.5 * k, { align: 'center' }); }
    if (c < cols - 1 && i < f.recorrido.length - 1) { fuente(10, 'normal', GRIS); texto('>', x + cw, y + th / 2, { align: 'center' }); }
  });
  y += th + 18 * k;
  if (y > H - 80 * k) { nueva(); y = M + 4 * k; }

  y = seccion('Datos', y);
  const tablas = [
    ['Caras', Object.entries(f.d.caras).map(([n, c]) => [`${n} lados`, c, colorDe(+n)])],
    ['Vértices', Object.entries(f.d.vertices).map(([n, c]) => [`grado ${n}`, c])],
    ['Ángulos diedros', f.d.diedros.slice(0, 12).map(([a, c]) => [`${a.toFixed(2)}°`, c])],
    ['Aristas (relativas)', f.d.aristas.slice(0, 12).map(([a, c]) => [`${a.toFixed(4)}  ·  ${(a * f.mm).toFixed(1)} mm`, c])],
  ];
  const tw = AN / 4; let yMax = y;
  tablas.forEach(([t, filas], i) => {
    const x = M + i * tw; let yy = y; fuente(9, 'bold'); texto(t, x, yy); yy += 5 * k;
    filas.forEach(([a, c, col]) => {
      let xa = x; if (col) { doc.setFillColor(...rgb(col)); doc.setDrawColor(...TINTA); doc.setLineWidth(0.15); doc.rect(x, yy - 2.6 * k, 3 * k, 3 * k, 'FD'); xa += 4.5 * k; }
      fuente(8.5); texto(a, xa, yy); texto(`× ${c}`, x + tw - 4 * k, yy, { align: 'right' });
      doc.setDrawColor(...LINEA); doc.setLineWidth(0.2); doc.line(x, yy + 1.3 * k, x + tw - 4 * k, yy + 1.3 * k); yy += 4.6 * k;
    });
    yMax = Math.max(yMax, yy);
  });
  y = yMax + 4 * k;
  fuente(9, 'normal', GRIS);
  texto(`Euler: ${f.d.V} - ${f.d.E} + ${f.d.F} = ${f.d.euler}${f.d.abierto ? ' (superficie abierta)' : f.d.euler !== 2 ? ' (con agujeros)' : ''}`, M, y);
  texto(`Montado: ${f.medida.map(v => v.toFixed(0)).join(' × ')} mm`, W - M, y, { align: 'right' });
  pie();

  // --- 3. Montaje ---
  doc.addPage([W, H], W > H ? 'l' : 'p'); pag++;
  y = titulo('Montaje', M + 6 * k) + 4 * k;
  y = seccion('Necesitas', y);
  const nec = [
    conHojas ? `Las ${f.nHojas} hojas de despiece de este fascículo, impresas al 100 % (sin «ajustar a la página») en cartulina de 160 a 300 g/m².` : `Las ${f.nHojas} hojas de despiece de ${f.nombreHoja}, en el SVG para láser o plóter (se descarga aparte).`,
    'Regla metálica, cúter o tijeras, y un punzón romo o plegadera para hendir.',
    'Cola blanca o pegamento de contacto, un palillo para repartirlo y unas pinzas.',
  ];
  nec.forEach(t => { fuente(10); texto('·', M, y); y = parrafo(t, M + 4 * k, y, AN - 4 * k, 10) + 1.5 * k; });
  y += 3 * k;
  y = seccion('Pasos', y);
  const pasos = [
    conHojas ? 'Comprueba la escala: la regla de control de cada hoja debe medir 50 mm.' : 'Corta con láser o plóter: verde es corte, rojo es hendido de los plegados y grabado de números y letras, magenta es el borde del material (no se corta).',
    'Hiende todas las líneas de plegado (discontinuas) con el punzón y la regla antes de cortar. Así el pliegue sale recto.',
    'Recorta por las líneas continuas, pestañas incluidas.',
    'Pliega todas las aristas marcadas. En sólidos convexos todas van hacia el mismo lado; si el sólido tiene entrantes, algunas se pliegan al revés: guíate por el dibujo de la portada.',
    `Pega cada pestaña bajo la arista que lleva su mismo número. ${f.piezas > 1 ? `Hay ${f.piezas} piezas (letras A, B…): monta cada una por separado y únelas después por los números.` : 'Todo sale de una sola pieza.'}`,
    'Deja para el final la cara más fácil de cerrar y presiónala desde fuera con las pinzas o desde dentro con un lápiz.',
  ];
  if (f.sinPestana.length) pasos.push(`Las aristas ${f.sinPestana.join(', ')} no tienen sitio para pestaña: únelas por dentro con cinta.`);
  pasos.forEach((t, i) => {
    doc.setFillColor(...rgb(PALETA[i % 4])); doc.circle(M + 3 * k, y - 1.3 * k, 3 * k, 'F');
    fuente(9, 'bold', i % 4 === 1 ? TINTA : [255, 255, 255]); texto(String(i + 1), M + 3 * k, y - 0.1 * k, { align: 'center' });
    y = parrafo(t, M + 9 * k, y, AN - 9 * k, 10) + 3 * k;
  });
  y += 2 * k;
  y = seccion('Consejos', y);
  [
    'Pega pocas pestañas a la vez y deja secar: si la pieza se deforma, las últimas no cierran.',
    'Con cartulina gruesa, hiende por la cara exterior del pliegue para que no se agriete.',
    'Para piezas rígidas (DM, metacrilato) no pliegues: corta cada cara por separado y usa los ángulos diedros de la ficha para biselar los cantos.',
    'Si alguna cara no cabe en la hoja, baja la arista más corta o elige una hoja mayor.',
  ].forEach(t => { fuente(10); texto('·', M, y); y = parrafo(t, M + 4 * k, y, AN - 4 * k, 10, GRIS) + 1.5 * k; });
  y += 3 * k;
  y = seccion('Cómo leer el despiece', y);
  const ley = (dib, t) => { dib(M, y - 1.5 * k); fuente(9.5); texto(t, M + 22 * k, y); y += 7 * k; };
  doc.setDrawColor(...TINTA);
  ley((x, yy) => { doc.setLineWidth(0.35); doc.setLineDashPattern([], 0); doc.line(x, yy, x + 16 * k, yy); }, 'Línea continua: corte.');
  ley((x, yy) => { doc.setLineWidth(0.35); doc.setLineDashPattern([1.8, 1.4], 0); doc.line(x, yy, x + 16 * k, yy); doc.setLineDashPattern([], 0); }, 'Línea discontinua: plegado (hendir antes).');
  ley((x, yy) => { doc.setFillColor(238, 238, 238); doc.setLineWidth(0.3); poligono([[x, yy + 2 * k], [x + 3 * k, yy - 2 * k], [x + 13 * k, yy - 2 * k], [x + 16 * k, yy + 2 * k]], 'FD'); }, 'Trapecio gris: pestaña de pegado.');
  ley((x) => { fuente(9.5, 'bold'); texto('12', x + 8 * k, y, { align: 'center' }); }, 'Número junto a una arista: se pega con la otra arista del mismo número.');
  if (f.piezas > 1) ley((x) => { fuente(11, 'bold'); texto('A', x + 8 * k, y, { align: 'center' }); }, 'Letra: pieza a la que pertenece cada grupo de caras.');
  pie();

  // --- 4. Hojas de despiece ---
  if (conHojas) f.paginas.forEach((els, i) => {
    doc.addPage([W, H], W > H ? 'l' : 'p'); pag++;
    dibujarHoja(doc, els, f.color, poligono);
    const mg = f.hoja.margen;
    if (mg >= 6) {
      const letras = els.filter(e => e.t === 'letra').map(e => e.txt);
      doc.setFont('helvetica', 'normal'); doc.setFontSize(7.5); doc.setTextColor(...GRIS);
      doc.text(limpio(`Hoja ${i + 1} de ${f.paginas.length} · ${f.nota} · arista más corta ${f.mm} mm${letras.length ? ' · piezas ' + letras.join(', ') : ''}`), mg, mg * 0.6);
      doc.text(String(pag), W - mg, H - mg * 0.35, { align: 'right' });
      // Regla de control de 50 mm
      const x0 = mg, yR = H - mg * 0.5;
      doc.setDrawColor(...TINTA); doc.setLineWidth(0.25); doc.setLineDashPattern([], 0); doc.line(x0, yR, x0 + 50, yR);
      for (let t = 0; t <= 50; t += 10) doc.line(x0 + t, yR, x0 + t, yR - (t % 50 ? 1.2 : 2));
      doc.text('50 mm', x0 + 52, yR);
    }
  });

  return doc.output('blob');
}

function dibujarHoja(doc, els, color, poligono) {
  const de = t => els.filter(e => e.t === t);
  doc.setLineJoin('round'); doc.setLineDashPattern([], 0);
  if (color) de('cara').forEach(e => { doc.setFillColor(...aclarar(rgb(colorDe(e.lados)), 0.55)); poligono(e.pts, 'F'); });
  doc.setDrawColor(...TINTA); doc.setLineWidth(0.25);
  de('tab').forEach(e => {
    doc.setFillColor(238, 238, 238); poligono(e.pts, 'F');
    e.pts.slice(1).forEach((p, i) => doc.line(e.pts[i][0], e.pts[i][1], p[0], p[1]));
  });
  de('corte').forEach(({ pts: [A, B] }) => doc.line(A[0], A[1], B[0], B[1]));
  doc.setLineDashPattern([1.8, 1.4], 0);
  de('pliegue').forEach(({ pts: [A, B] }) => doc.line(A[0], A[1], B[0], B[1]));
  doc.setLineDashPattern([], 0);
  doc.setTextColor(...TINTA);
  doc.setFont('helvetica', 'normal');
  de('num').forEach(e => { doc.setFontSize(e.fs * 2.835); doc.text(e.txt, e.pts[0][0], e.pts[0][1], { align: 'center' }); });
  doc.setFont('helvetica', 'bold');
  de('letra').forEach(e => { doc.setFontSize(e.fs * 2.835); doc.text(e.txt, e.pts[0][0], e.pts[0][1]); });
}
