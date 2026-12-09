import { SEMILLAS } from './motor/semillas.js';
import { OPERADORES, parametrosPorDefecto } from './motor/operadores.js';
import { desdeConway, evaluar } from './motor/pila.js';
import { datos } from './motor/datos.js';
import { desplegar } from './motor/despliegue.js';
import { Visor } from './vista/visor3d.js';
import { svgDespliegue } from './vista/despliegue-svg.js';
import { COLORES, colorDe } from './vista/colores.js';
import { aOBJ, aSTL, aSCAD, descargar } from './vista/exportar.js';

const $ = id => document.getElementById(id);
const TIPOS = { conway: 'Conway', propio: 'Propias', deformacion: 'Deformaciones' };
const NOMBRES_LADOS = { 3: 'triángulos', 4: 'cuadrados', 5: 'pentágonos', 6: 'hexágonos', 8: 'octógonos', 10: 'decágonos' };

const deEnlace = leerEnlace();
let estado = deEnlace || desdeConway('eD');
let historial = [], P = null, net = null, etiqueta = deEnlace ? (deEnlace.pasos.length ? 'propio' : deEnlace.semilla + (SEMILLAS[deEnlace.semilla]?.n ? deEnlace.n : '')) : 'eD';
const visor = new Visor($('visor'));

// ---------- interfaz fija ----------
$('leyenda').innerHTML = Object.entries(COLORES).map(([n, c]) => `<span><i style="background:${c}"></i>${NOMBRES_LADOS[n]}</span>`).join('');
$('semillas').innerHTML = Object.entries(SEMILLAS).map(([k, s]) => `<button type="button" data-semilla="${k}" title="${s.nombre}">${s.n || k.length > 1 ? s.nombre : k}</button>`).join('') +
  '<input type="number" id="lados" min="3" max="60" value="6" aria-label="Lados de la base">';
$('nuevo').innerHTML = Object.entries(TIPOS).map(([t, nom]) => `<optgroup label="${nom}">` +
  Object.entries(OPERADORES).filter(([, o]) => o.tipo === t).map(([k, o]) => `<option value="${k}">${o.nombre}${t === 'conway' && k.length === 1 ? ' (' + k + ')' : ''}</option>`).join('') + '</optgroup>').join('');

// ---------- estado ----------
function guardarHistorial() { historial.push(JSON.stringify(estado)); if (historial.length > 100) historial.shift(); }
function cambiar(fn, { historia = true } = {}) { if (historia) guardarHistorial(); fn(); recalcular(); pintarPila(); }

let pendiente = 0;
function recalcular() {
  cancelAnimationFrame(pendiente);
  pendiente = requestAnimationFrame(() => {
    try { P = evaluar(estado); $('error').textContent = ''; }
    catch (e) { $('error').textContent = e.message; return; }
    visor.colorAristas = getComputedStyle(document.body).color;
    visor.mostrar(P); pintarDatos(); despliegueLuego();
    $('nota').textContent = etiqueta;
    history.replaceState(null, '', '#' + encodeURIComponent(JSON.stringify(estado)));
  });
}

function leerEnlace() {
  try { const s = JSON.parse(decodeURIComponent(location.hash.slice(1))); return s && s.semilla && Array.isArray(s.pasos) ? s : null; } catch { return null; }
}

// ---------- pila ----------
function pintarPila() {
  const s = SEMILLAS[estado.semilla];
  $('pila').innerHTML = `<li class="semilla"><div class="cab"><b>${s.nombre}${s.n ? ' de ' + estado.n + ' lados' : ''}</b><small>semilla</small></div></li>` +
    estado.pasos.map((p, i) => {
      const o = OPERADORES[p.op], defs = o.params || {};
      const sl = Object.entries(defs).map(([k, d]) => {
        const v = p.p?.[k] ?? d.def, id = `p${i}_${k}`;
        return `<div class="sl"><label for="${id}">${d.etiqueta || k}</label><input type="range" id="${id}" data-i="${i}" data-k="${k}" min="${d.min}" max="${d.max}" step="${d.paso}" value="${v}"><output>${(+v).toFixed(d.paso >= 1 ? 0 : 2)}</output></div>`;
      }).join('');
      return `<li class="tipo-${o.tipo}${p.activo === false ? ' off' : ''}"><div class="cab">
        <input type="checkbox" data-act="${i}" ${p.activo === false ? '' : 'checked'} aria-label="Activar ${o.nombre}">
        <b>${o.nombre}</b><small>${TIPOS[o.tipo]}</small>
        <button type="button" data-sube="${i}" aria-label="Subir">↑</button><button type="button" data-baja="${i}" aria-label="Bajar">↓</button><button type="button" data-quita="${i}" aria-label="Quitar">✕</button>
      </div>${sl}</li>`;
    }).join('');
}

$('pila').addEventListener('input', e => {
  const t = e.target; if (t.type !== 'range') return;
  const p = estado.pasos[+t.dataset.i]; p.p = { ...p.p, [t.dataset.k]: +t.value };
  t.nextElementSibling.textContent = (+t.value).toFixed(+t.step >= 1 ? 0 : 2);
  etiqueta = 'propio'; recalcular();
});
$('pila').addEventListener('pointerdown', e => { if (e.target.type === 'range') guardarHistorial(); });
$('pila').addEventListener('change', e => {
  const t = e.target; if (t.dataset.act == null) return;
  cambiar(() => { estado.pasos[+t.dataset.act].activo = t.checked; });
});
$('pila').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const mover = (i, j) => { if (j < 0 || j >= estado.pasos.length) return; [estado.pasos[i], estado.pasos[j]] = [estado.pasos[j], estado.pasos[i]]; };
  if (b.dataset.sube) cambiar(() => mover(+b.dataset.sube, +b.dataset.sube - 1));
  if (b.dataset.baja) cambiar(() => mover(+b.dataset.baja, +b.dataset.baja + 1));
  if (b.dataset.quita) cambiar(() => estado.pasos.splice(+b.dataset.quita, 1));
  etiqueta = 'propio'; $('nota').textContent = etiqueta;
});
$('anadir').addEventListener('click', () => { const op = $('nuevo').value; etiqueta = 'propio'; cambiar(() => estado.pasos.push({ op, p: parametrosPorDefecto(op) })); });

$('semillas').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  const k = b.dataset.semilla, n = Math.max(3, Math.min(60, +$('lados').value || 6));
  etiqueta = SEMILLAS[k].n ? k + n : k;
  cambiar(() => { estado.semilla = k; estado.n = n; });
});
$('fnot').addEventListener('submit', e => {
  e.preventDefault();
  const pila = desdeConway($('notacion').value, { canonica: $('canonica').checked });
  if (!pila) { $('error').textContent = 'No reconozco esa notación. Ejemplos: tI, sD, dkC, P6, xD.'; return; }
  etiqueta = $('notacion').value.trim(); cambiar(() => { estado = pila; });
});
$('deshacer').addEventListener('click', () => { if (!historial.length) return; estado = JSON.parse(historial.pop()); recalcular(); pintarPila(); });
$('enlace').addEventListener('click', async () => {
  const b = $('enlace');
  try { await navigator.clipboard.writeText(location.href); b.textContent = 'Copiado'; } catch { b.textContent = 'No se pudo'; }
  setTimeout(() => { b.textContent = 'Copiar enlace'; }, 1600);
});

// ---------- datos ----------
function pintarDatos() {
  const d = datos(P);
  $('euler').innerHTML = `<span><b>${d.V}</b> vértices</span><span>− <b>${d.E}</b> aristas</span><span>+ <b>${d.F}</b> caras</span><span>= <b>${d.euler}</b>${d.abierto ? ' (superficie abierta)' : d.euler !== 2 ? ' (con agujeros)' : ''}</span>`;
  const li = (a, b) => `<li><span>${a}</span><span>× ${b}</span></li>`;
  $('datos').innerHTML =
    `<div><h3>Caras</h3><ul>${Object.entries(d.caras).map(([k, c]) => li(`<i style="background:${colorDe(+k)}"></i>${k} lados`, c)).join('')}</ul></div>` +
    `<div><h3>Vértices (grado)</h3><ul>${Object.entries(d.vertices).map(([k, c]) => li('grado ' + k, c)).join('')}</ul></div>` +
    `<div><h3>Ángulos diedros</h3><ul>${d.diedros.slice(0, 12).map(([k, c]) => li(k.toFixed(1) + '°', c)).join('')}${d.diedros.length > 12 ? `<li><span>y ${d.diedros.length - 12} más</span></li>` : ''}</ul></div>` +
    `<div><h3>Aristas (relativas)</h3><ul>${d.aristas.slice(0, 12).map(([k, c]) => li(k.toFixed(2), c)).join('')}${d.aristas.length > 12 ? `<li><span>y ${d.aristas.length - 12} más</span></li>` : ''}</ul></div>`;
}

// ---------- despliegue y exportación ----------
let tNet = 0;
function despliegueLuego() { clearTimeout(tNet); tNet = setTimeout(() => { net = desplegar(P); pintarDespliegue(); }, 150); }
const opcionesNet = laser => ({ mm: +$('mm').value || 40, pestanas: $('pestanas').checked, numeros: $('numeros').checked, color: $('colorear').checked, laser });
function pintarDespliegue() {
  if (!net) return;
  const r = svgDespliegue(P, net, opcionesNet(false));
  $('despliegue').innerHTML = r.svg;
  $('netmeta').textContent = `Tamaño: ${Math.round(r.ancho)} × ${Math.round(r.alto)} mm · ${P.f.length} caras · ${r.pegar} aristas para pegar` +
    (net.piezas > 1 ? ` · ${net.piezas} piezas` : '') + (net.solapes ? ` · Ojo: ${net.solapes} caras se solapan; córtalo en varias piezas.` : '');
}
['pestanas', 'numeros', 'colorear'].forEach(id => $(id).addEventListener('change', pintarDespliegue));
$('mm').addEventListener('input', pintarDespliegue);
const factorMM = () => (+$('mm').value || 40) / datos(P).aristaMin;
const nombre = ext => `poliedro-${etiqueta.replace(/[^\w-]/g, '')}.${ext}`;
$('bsvg').addEventListener('click', () => descargar(nombre('svg'), svgDespliegue(P, net || desplegar(P), opcionesNet(true)).svg, 'image/svg+xml'));
$('bobj').addEventListener('click', () => descargar(nombre('obj'), aOBJ(P, factorMM())));
$('bstl').addEventListener('click', () => descargar(nombre('stl'), aSTL(P, factorMM())));
$('bscad').addEventListener('click', () => descargar(nombre('scad'), aSCAD(P, factorMM(), etiqueta)));
$('bjson').addEventListener('click', () => descargar(nombre('json'), JSON.stringify(estado, null, 2), 'application/json'));
$('bpng').addEventListener('click', () => { const a = Object.assign(document.createElement('a'), { href: visor.captura(), download: nombre('png') }); a.click(); });

matchMedia('(prefers-color-scheme: dark)').addEventListener('change', recalcular);
pintarPila(); recalcular();
