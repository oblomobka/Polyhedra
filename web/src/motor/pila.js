// La pila de transformaciones: semilla + lista ordenada de pasos con sus parámetros.
// Es el estado completo de un diseño y se puede guardar como JSON.
import { crearSemilla } from './semillas.js';
import { OPERADORES, parametrosPorDefecto } from './operadores.js';
import { normalizar } from './poliedro.js';

// Atajos de Conway que se escriben como composición de operadores básicos.
const COMPUESTOS = { e: 'aa', j: 'da', o: 'daa', b: 'ta', m: 'kda', s: 'dg' };
const NECESITA_CANON = new Set(['d', 'a', 't', 'k', 'g', 'c']);

/**
 * Convierte notación de Conway ("tI", "dkD", "P6", "sC") en una pila.
 * modo 'exacto': regulariza tras t y a (y tras el dual de un giro), así salen los arquimedianos uniformes
 *   y, con d, sus duales catalanes. modo 'canonico': canoniza tras cada operador (forma canónica de Hart).
 * modo 'libre': nada, salvo aplanar el giro, que si no deja pentágonos alabeados.
 */
export function desdeConway(texto, { modo = 'exacto', canonica } = {}) {
  if (canonica != null) modo = canonica ? 'canonico' : 'libre';
  const m = /^([a-z]*)(Sh|Du|[TCODI]|[PAY])(\d*)$/.exec(String(texto).trim());
  if (!m) return null;
  const n = m[3] ? +m[3] : 6;
  if ('PAY'.includes(m[2]) && (n < 3 || n > 60)) return null;
  const pasos = pasosConway(m[1], modo);
  return pasos ? { semilla: m[2], n, pasos } : null;
}

/** Pasos para una cadena de letras de Conway (se aplican de derecha a izquierda), con sus ajustes según el modo. */
export function pasosConway(letras, modo = 'exacto') {
  const ops = letras.replace(/[ejobms]/g, c => COMPUESTOS[c]);
  if (/[^datkxgc]/.test(ops)) return null;
  const seq = [...ops].reverse(), pasos = [];
  seq.forEach((op, i) => {
    pasos.push({ op, p: parametrosPorDefecto(op) });
    const a = ajusteTras(op, seq[i - 1], modo);
    if (a) pasos.push({ op: a, p: parametrosPorDefecto(a), auto: true });
  });
  return pasos;
}

/** Paso de ajuste que conviene tras un operador de Conway en cada modo (null si ninguno). */
export function ajusteTras(op, anterior, modo) {
  if (modo === 'canonico') return NECESITA_CANON.has(op) ? 'canon' : null;
  if (op === 'g') return 'canon'; // el giro deja pentágonos alabeados: siempre se aplanan
  if (modo !== 'exacto') return null;
  if (op === 't' || op === 'a' || (op === 'd' && anterior === 'g')) return 'reg';
  if (op === 'c' || op === 'k') return 'canon';
  return null;
}

/**
 * Evalúa la pila y devuelve el sólido tras cada paso: [semilla, tras paso 0, tras paso 1, …].
 * Un paso con activo === false se salta (deja el mismo sólido que el anterior).
 * hasta: último índice de paso a evaluar (para ver cómo era el sólido unos pasos atrás).
 */
export function evaluarPasos(pila, hasta = pila.pasos.length - 1) {
  let P = crearSemilla(pila.semilla, pila.n);
  const res = [normalizar(P)];
  pila.pasos.slice(0, hasta + 1).forEach(paso => {
    if (paso.activo !== false) {
      const op = OPERADORES[paso.op];
      if (!op) throw new Error('Operador desconocido: ' + paso.op);
      P = op.aplicar(P, { ...parametrosPorDefecto(paso.op), ...paso.p });
    }
    res.push(normalizar(P));
  });
  return res;
}

/** Sólido final (o el del paso hasta). */
export const evaluar = (pila, hasta) => evaluarPasos(pila, hasta).at(-1);

/** Notación de Conway equivalente a los pasos de Conway activos (ignora ajustes); null si hay pasos de otro tipo. */
export function aConway(pila, hasta = pila.pasos.length - 1) {
  let s = '', otros = [];
  pila.pasos.slice(0, hasta + 1).forEach(p => {
    if (p.activo === false) return;
    const t = OPERADORES[p.op]?.tipo;
    if (t === 'conway') s = p.op + s; else if (t !== 'ajuste') otros.push(OPERADORES[p.op]?.nombre || p.op);
  });
  const semilla = pila.semilla + ('PAY'.includes(pila.semilla) ? pila.n : '');
  return { conway: simplificar(s) + semilla, otros };
}
const simplificar = s => s.replace(/dg/g, 's').replace(/daa/g, 'o').replace(/aa/g, 'e').replace(/ta/g, 'b').replace(/da/g, 'j');
