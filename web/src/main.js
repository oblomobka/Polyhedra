import { SEMILLAS } from './motor/semillas.js';
import { OPERADORES, parametrosPorDefecto } from './motor/operadores.js';
import { desdeConway, evaluarPasos, pasosConway, aConway } from './motor/pila.js';
import { datos } from './motor/datos.js';
import { desplegar } from './motor/despliegue.js';
import { Visor } from './vista/visor3d.js';
import { miniatura } from './vista/miniatura.js';
import { svgDespliegue, escalaMM, RESERVA_PIEZA } from './vista/despliegue-svg.js';
import { COLORES, colorDe } from './vista/colores.js';
import { aOBJ, aSTL, aSCAD, descargar } from './vista/exportar.js';
import { CATALOGO, NOMBRES } from './catalogo.js';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const TIPOS = { conway: 'Conway', ajuste: 'Ajuste', propio: 'Propia', deformacion: 'Deformación' };
const LADOS = { 3: 'triángulos', 4: 'cuadrados', 5: 'pentágonos', 6: 'hexágonos', 8: 'octógonos', 10: 'decágonos' };
const CONWAY = [['d', 'Dual'], ['a', 'Rectificar'], ['t', 'Truncar'], ['k', 'Pirámides'], ['x', 'Estrellar'], ['e', 'Expandir'], ['b', 'Biselar'], ['s', 'Romo'], ['g', 'Giro'], ['c', 'Chaflán'], ['j', 'Unir'], ['o', 'Orto']];
const AYUDA = {
  exacto: 'Tras truncar o rectificar se regulariza: aristas iguales y polígonos regulares, como tus .scad.',
  canonico: 'Tras cada operador se canoniza (Hart): caras planas y aristas tangentes a una esfera, de longitudes distintas.',
  libre: 'Sin ajustes: los deslizadores de cada paso mandan. Solo se aplana el giro, que si no se rompe.',
};

// ---------- estado ----------
// estado = { semilla, n, pasos: [{ op, p, activo?, auto? }], cursor }  cursor: índice del paso que se ve (-1 = semilla)
const leerEnlace = () => { try { const s = JSON.parse(decodeURIComponent(location.hash.slice(1))); return s && s.semilla && Array.isArray(s.pasos) ? s : null; } catch { return null; } };
let estado = leerEnlace() || { ...desdeConway('eD'), cursor: null };
const modo = () => document.querySelector('input[name=modo]:checked').value;
let pasado = [], futuro = [], historial = [{ txt: 'Inicio', json: JSON.stringify(estado) }], hIdx = 0;
let RES = [], P = null, net = null;
const cursor = () => estado.cursor == null || estado.cursor >= estado.pasos.length ? estado.pasos.length - 1 : estado.cursor;

/** Cambio con entrada en el historial: deshacer lo devuelve exactamente aquí. */
function cambiar(txt, fn, { pintar = true } = {}) {
  pasado.push(JSON.stringify(estado)); futuro = []; fn();
  historial = historial.slice(0, hIdx + 1); historial.push({ txt, json: JSON.stringify(estado) }); hIdx = historial.length - 1;
  if (pintar) todo(); else pintarHistorial();
}
function irA(json) { estado = JSON.parse(json); todo(); }
$('deshacer').onclick = () => { if (!pasado.length) return; futuro.push(JSON.stringify(estado)); irA(pasado.pop()); hIdx = Math.max(0, hIdx - 1); pintarHistorial(); };
$('rehacer').onclick = () => { if (!futuro.length) return; pasado.push(JSON.stringify(estado)); irA(futuro.pop()); hIdx = Math.min(historial.length - 1, hIdx + 1); pintarHistorial(); };
document.addEventListener('keydown', e => {
  if (!(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'z' || e.target.matches('input[type=text],input[type=number]')) return;
  e.preventDefault(); (e.shiftKey ? $('rehacer') : $('deshacer')).click();
});
$('atras').onclick = () => { if (cursor() >= 0) cambiar('Paso atrás', () => { estado.cursor = cursor() - 1; }); };
$('adelante').onclick = () => { if (cursor() < estado.pasos.length - 1) cambiar('Paso adelante', () => { estado.cursor = cursor() + 1; }); };

/** Inserta pasos justo después del que se está viendo; los que venían detrás quedan pendientes, no se pierden. */
function insertar(pasos, txt) {
  cambiar(txt, () => { const i = cursor() + 1; estado.pasos.splice(i, 0, ...pasos); estado.cursor = i + pasos.length - 1; });
}

// ---------- interfaz fija ----------
const visor = new Visor($('visor'));
$('leyenda').innerHTML = Object.entries(COLORES).map(([n, c]) => `<span><i style="background:${c}"></i>${LADOS[n]}</span>`).join('');
$('semillas').innerHTML = Object.entries(SEMILLAS).map(([k, s]) => `<button type="button" data-semilla="${k}" title="${s.nombre}">${s.n || k.length > 1 ? s.nombre : k}</button>`).join('') +
  '<input type="number" id="lados" min="3" max="60" value="6" aria-label="Lados de la base">';
$('opsc').innerHTML = CONWAY.map(([k, t]) => `<button type="button" data-c="${k}"><b>${k}</b>${t}</button>`).join('');
$('opsp').innerHTML = Object.entries(OPERADORES).filter(([, o]) => o.tipo === 'propio' || o.tipo === 'deformacion' || o.tipo === 'ajuste')
  .map(([k, o]) => `<button type="button" class="c-${o.tipo}" data-o="${k}">${o.nombre}</button>`).join('');
$('catalogo').innerHTML = CATALOGO.map(([g, l]) => `<h3>${g}</h3>` + l.map(([n, t]) => `<button type="button" data-n="${n}"><span>${t}</span><b>${n}</b></button>`).join('')).join('');
const pintarModo = () => { $('ayudamodo').textContent = AYUDA[modo()]; };
document.querySelectorAll('input[name=modo]').forEach(r => r.addEventListener('change', pintarModo)); pintarModo();

document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.semilla) {
    const k = b.dataset.semilla, n = Math.max(3, Math.min(60, +$('lados').value || 6));
    cambiar('Semilla ' + SEMILLAS[k].nombre, () => { estado = { semilla: k, n, pasos: [], cursor: null }; });
  } else if (b.dataset.c) insertar(pasosConway(b.dataset.c, modo()), 'Añadir ' + b.textContent.slice(1));
  else if (b.dataset.o) insertar([{ op: b.dataset.o, p: parametrosPorDefecto(b.dataset.o) }], 'Añadir ' + OPERADORES[b.dataset.o].nombre);
  else if (b.dataset.n) { cargar(b.dataset.n); if (!b.closest('.tool')) $('visor').scrollIntoView({ behavior: 'smooth', block: 'center' }); }
});
function cargar(txt) {
  const pila = desdeConway(txt, { modo: modo() });
  if (!pila) { $('error').textContent = 'No reconozco esa notación. Ejemplos: tI, sD, dkC, P6, xD, tSh.'; return; }
  $('error').textContent = ''; cambiar('Cargar ' + txt, () => { estado = { ...pila, cursor: null }; });
}
$('fnot').addEventListener('submit', e => { e.preventDefault(); cargar($('notacion').value); });

// ---------- cálculo ----------
let pendiente = 0, conPaso = true;
/** Recalcula y repinta. Mientras se arrastra un deslizador (paso = false) no se rehace su panel, para no cortar el gesto. */
function todo({ paso = true } = {}) {
  conPaso = conPaso || paso;
  cancelAnimationFrame(pendiente);
  pendiente = requestAnimationFrame(() => {
    try { RES = evaluarPasos(estado); $('error').textContent = ''; } catch (e) { $('error').textContent = e.message; return; }
    P = RES[cursor() + 1];
    visor.colorAristas = getComputedStyle(document.body).color; visor.mostrar(P);
    const { conway, otros } = aConway(estado, cursor());
    $('nota').textContent = conway + (otros.length ? ' +' + otros.length : '');
    $('nom').textContent = otros.length ? (NOMBRES[conway] ? NOMBRES[conway] + ' + ' : '') + otros.join(', ').toLowerCase() : NOMBRES[conway] || '';
    if (document.activeElement !== $('notacion')) $('notacion').value = conway;
    pintarTira(); if (conPaso) pintarPaso(); conPaso = false; pintarDatos(); pintarHistorial(); despliegueLuego();
    $('atras').disabled = cursor() < 0; $('adelante').disabled = cursor() >= estado.pasos.length - 1;
    $('deshacer').disabled = !pasado.length; $('rehacer').disabled = !futuro.length;
    history.replaceState(null, '', '#' + encodeURIComponent(JSON.stringify(estado)));
  });
}

// ---------- recorrido ----------
function pintarTira() {
  const c = cursor(), s = SEMILLAS[estado.semilla], d0 = RES[0];
  const tarjeta = (i, titulo, sub, Q, cls) => `<li class="${cls}"><button type="button" data-ir="${i}" aria-current="${i === c}">${miniatura(Q, 64)}<b>${esc(titulo)}</b><small>${sub}</small></button></li>`;
  let h = tarjeta(-1, s.n ? s.nombre + ' ' + estado.n : s.nombre, `${d0.f.length} caras`, d0, 'k-semilla' + (c === -1 ? ' sel' : ''));
  estado.pasos.forEach((p, i) => {
    const o = OPERADORES[p.op], Q = RES[i + 1];
    const cls = ['k-' + o.tipo, o.tipo === 'ajuste' ? 'ajuste' : '', i === c ? 'sel' : '', i > c ? 'pend' : '', p.activo === false ? 'off' : ''].join(' ');
    h += `<li class="flecha" aria-hidden="true">›</li>` + tarjeta(i, (o.tipo === 'conway' ? p.op + ' · ' : '') + o.nombre, `${Q.f.length} caras`, Q, cls);
  });
  $('tira').innerHTML = h;
  // Solo desplaza la tira en horizontal: scrollIntoView movería también la página entera.
  const t = $('tira'), sel = t.querySelector('.sel');
  if (sel) { const a = sel.offsetLeft - t.offsetLeft, b = a + sel.offsetWidth; if (a < t.scrollLeft) t.scrollLeft = a - 8; else if (b > t.scrollLeft + t.clientWidth) t.scrollLeft = b - t.clientWidth + 8; }
}
$('tira').addEventListener('click', e => {
  const b = e.target.closest('button[data-ir]'); if (!b) return;
  const i = +b.dataset.ir; if (i !== cursor()) cambiar('Ver paso ' + (i + 1), () => { estado.cursor = i; });
});
$('tira').addEventListener('keydown', e => {
  if (e.key === 'ArrowLeft') { e.preventDefault(); $('atras').click(); }
  if (e.key === 'ArrowRight') { e.preventDefault(); $('adelante').click(); }
});
function pintarHistorial() {
  $('historial').innerHTML = historial.map((h, i) => `<li class="${i === hIdx ? 'ahora' : ''}"><button type="button" data-h="${i}">${esc(h.txt)}</button></li>`).join('');
}
$('historial').addEventListener('click', e => {
  const b = e.target.closest('button[data-h]'); if (!b) return;
  pasado.push(JSON.stringify(estado)); futuro = []; hIdx = +b.dataset.h; irA(historial[hIdx].json);
});

// ---------- paso seleccionado ----------
function pintarPaso() {
  const i = cursor();
  if (i < 0) { $('paso').innerHTML = `<div class="cab"><b>Semilla: ${esc(SEMILLAS[estado.semilla].nombre)}</b></div><p>Añade operadores con los botones. Se insertan detrás del paso que estás viendo.</p>`; return; }
  const p = estado.pasos[i], o = OPERADORES[p.op], prev = RES[i];
  const sl = Object.entries(o.params || {}).map(([k, d]) => {
    const auto = p.p?.[k] == null && d.auto, v = auto ? d.auto(prev) : p.p?.[k] ?? d.def, dec = d.paso >= 1 ? 0 : d.paso < 0.01 ? 3 : 2;
    return `<div class="sl"><label for="q_${k}">${esc(d.etiqueta || k)}</label><input type="range" id="q_${k}" data-k="${k}" data-dec="${dec}" min="${d.min}" max="${d.max}" step="${d.paso}" value="${v}"><output>${(+v).toFixed(dec)}${auto ? ' exacto' : ''}</output></div>` +
      (d.auto && !auto ? `<button type="button" class="go" data-exacto="${k}">Volver al valor exacto</button>` : '');
  }).join('');
  $('paso').innerHTML = `<div class="cab"><b>Paso ${i + 1}: ${esc(o.nombre)}</b>
    <label class="chk"><input type="checkbox" id="activo" ${p.activo === false ? '' : 'checked'}> Activo</label>
    <button type="button" id="subir" title="Mover antes">↑</button><button type="button" id="bajar" title="Mover después">↓</button><button type="button" id="quitar">Quitar</button></div>
    ${sl || '<p>Este paso no tiene parámetros.</p>'}`;
}
$('paso').addEventListener('pointerdown', e => { if (e.target.type === 'range') cambiar('Ajustar ' + OPERADORES[estado.pasos[cursor()].op].nombre, () => {}, { pintar: false }); });
$('paso').addEventListener('input', e => {
  const t = e.target; if (t.type !== 'range') return;
  const p = estado.pasos[cursor()]; p.p = { ...p.p, [t.dataset.k]: +t.value };
  t.nextElementSibling.textContent = (+t.value).toFixed(+t.dataset.dec);
  historial[hIdx].json = JSON.stringify(estado);
  todo({ paso: false });
});
$('paso').addEventListener('change', e => { if (e.target.type === 'range') todo(); if (e.target.id === 'activo') cambiar((e.target.checked ? 'Activar ' : 'Desactivar ') + OPERADORES[estado.pasos[cursor()].op].nombre, () => { estado.pasos[cursor()].activo = e.target.checked; }); });
$('paso').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const i = cursor(), L = estado.pasos;
  if (b.id === 'quitar') cambiar('Quitar ' + OPERADORES[L[i].op].nombre, () => { L.splice(i, 1); estado.cursor = i - 1; });
  if (b.id === 'subir' && i > 0) cambiar('Mover paso', () => { [L[i - 1], L[i]] = [L[i], L[i - 1]]; estado.cursor = i - 1; });
  if (b.id === 'bajar' && i < L.length - 1) cambiar('Mover paso', () => { [L[i + 1], L[i]] = [L[i], L[i + 1]]; estado.cursor = i + 1; });
  if (b.dataset.exacto) cambiar('Valor exacto', () => { L[i].p = { ...L[i].p, [b.dataset.exacto]: null }; });
});

// ---------- datos ----------
function pintarDatos() {
  const d = datos(P);
  $('euler').innerHTML = `<span><b>${d.V}</b> vértices</span><span>− <b>${d.E}</b> aristas</span><span>+ <b>${d.F}</b> caras</span><span>= <b>${d.euler}</b>${d.abierto ? ' (abierto)' : d.euler !== 2 ? ' (con agujeros)' : ''}</span>`;
  const li = (a, b) => `<li><span>${a}</span><span>× ${b}</span></li>`, mas = l => l.length > 10 ? `<li><span>y ${l.length - 10} más</span></li>` : '';
  $('datos').innerHTML =
    `<div><h3>Caras</h3><ul>${Object.entries(d.caras).map(([k, c]) => li(`<i style="background:${colorDe(+k)}"></i>${k} lados`, c)).join('')}</ul></div>` +
    `<div><h3>Vértices (aristas que llegan)</h3><ul>${Object.entries(d.vertices).map(([k, c]) => li('grado ' + k, c)).join('')}</ul></div>` +
    `<div><h3>Ángulos diedros</h3><ul>${d.diedros.slice(0, 10).map(([k, c]) => li(k.toFixed(2) + '°', c)).join('')}${mas(d.diedros)}</ul></div>` +
    `<div><h3>Longitud de arista (relativa)</h3><ul>${d.aristas.slice(0, 10).map(([k, c]) => li(k.toFixed(4), c)).join('')}${mas(d.aristas)}</ul></div>`;
}

// ---------- despliegue y exportación ----------
let tNet = 0;
/** Hoja elegida en mm, o null si no hay límite. */
function hojaElegida() {
  const v = $('hoja').value; $('hojaotra').hidden = v !== 'otra';
  if (!v) return null;
  const [w, h] = v === 'otra' ? [+$('hw').value || 300, +$('hh').value || 200] : v.split('x').map(Number);
  return { w, h, margen: Math.max(0, +$('margen').value || 0) };
}
function despliegueLuego() {
  clearTimeout(tNet);
  tNet = setTimeout(() => {
    const hoja = hojaElegida(), esc = escalaMM(P, +$('mm').value || 40);
    const limite = hoja ? { w: (hoja.w - 2 * hoja.margen - RESERVA_PIEZA) / esc, h: (hoja.h - 2 * hoja.margen - RESERVA_PIEZA) / esc } : null;
    net = desplegar(P, { limite: limite && limite.w > 0 && limite.h > 0 ? limite : null }); pintarDespliegue();
  }, 200);
}
const opcionesNet = laser => ({ mm: +$('mm').value || 40, pestanas: $('pestanas').checked, numeros: $('numeros').checked, color: $('colorear').checked, laser, hoja: hojaElegida() });
function pintarDespliegue() {
  if (!net) return;
  const r = svgDespliegue(P, net, opcionesNet(false));
  $('despliegue').innerHTML = r.svg;
  const hoja = hojaElegida();
  $('netmeta').textContent = (hoja ? `${r.nHojas} ${r.nHojas === 1 ? 'hoja' : 'hojas'} de ${r.ancho} × ${r.alto} mm` : `Tamaño: ${Math.round(r.ancho)} × ${Math.round(r.alto)} mm`) +
    ` · ${P.f.length} caras · ${r.pegar} aristas para pegar` +
    (net.piezas > 1 ? ` · ${net.piezas} piezas (A, B…): las aristas con el mismo número unen también piezas distintas` : ' · una sola pieza') +
    (r.grande ? ` · Ojo: ${r.grande} ${r.grande === 1 ? 'pieza no cabe' : 'piezas no caben'} en la hoja ni girada; baja la arista o elige una hoja mayor.` : '') +
    (r.sinPestana.length ? ` · Sin sitio para pestaña en las aristas ${r.sinPestana.join(', ')}: únelas con cinta.` : '');
}
['hoja', 'hw', 'hh', 'margen'].forEach(id => $(id).addEventListener('input', () => { guardarHoja(); despliegueLuego(); }));
$('mm').addEventListener('change', despliegueLuego);
function guardarHoja() { try { localStorage.setItem('atlas-hoja', JSON.stringify({ v: $('hoja').value, w: $('hw').value, h: $('hh').value, m: $('margen').value })); } catch {} }
try { const g = JSON.parse(localStorage.getItem('atlas-hoja')); if (g) { $('hoja').value = g.v; $('hw').value = g.w; $('hh').value = g.h; $('margen').value = g.m; } } catch {}
['pestanas', 'numeros', 'colorear'].forEach(id => $(id).addEventListener('change', pintarDespliegue));
$('mm').addEventListener('input', pintarDespliegue);
const factorMM = () => (+$('mm').value || 40) / datos(P).aristaMin;
const nombre = ext => `poliedro-${$('nota').textContent.replace(/[^\w-]/g, '')}.${ext}`;
$('bsvg').onclick = () => {
  const r = svgDespliegue(P, net || desplegar(P), opcionesNet(true));
  if (r.hojas.length === 1) return descargar(nombre('svg'), r.hojas[0], 'image/svg+xml');
  r.hojas.forEach((h, i) => setTimeout(() => descargar(nombre('svg').replace(/\.svg$/, `-hoja${i + 1}.svg`), h, 'image/svg+xml'), i * 400));
};
$('bobj').onclick = () => descargar(nombre('obj'), aOBJ(P, factorMM()));
$('bstl').onclick = () => descargar(nombre('stl'), aSTL(P, factorMM()));
$('bscad').onclick = () => descargar(nombre('scad'), aSCAD(P, factorMM(), $('nota').textContent));
$('bjson').onclick = () => descargar(nombre('json'), JSON.stringify(estado, null, 2), 'application/json');
$('bpng').onclick = () => { const a = Object.assign(document.createElement('a'), { href: visor.captura(), download: nombre('png') }); a.click(); };
$('enlace').onclick = async () => {
  const b = $('enlace');
  try { await navigator.clipboard.writeText(location.href); b.textContent = 'Copiado'; } catch { b.textContent = 'No se pudo'; }
  setTimeout(() => { b.textContent = 'Copiar enlace'; }, 1600);
};

matchMedia('(prefers-color-scheme: dark)').addEventListener('change', todo);
todo();
