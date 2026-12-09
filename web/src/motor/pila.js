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
 * Con canonica = true inserta un paso "canon" tras cada operador, como el atlas original.
 */
export function desdeConway(texto, { canonica = true } = {}) {
  const m = /^([a-z]*)(Sh|Du|[TCODI]|[PAY])(\d*)$/.exec(String(texto).trim());
  if (!m) return null;
  const ops = m[1].replace(/[ejobms]/g, c => COMPUESTOS[c]);
  if (/[^datkxgc]/.test(ops)) return null;
  const n = m[3] ? +m[3] : 6;
  if ('PAY'.includes(m[2]) && (n < 3 || n > 60)) return null;
  const pasos = [];
  for (const op of [...ops].reverse()) {
    pasos.push({ op, p: parametrosPorDefecto(op) });
    if (op === 'g' || (canonica && NECESITA_CANON.has(op))) pasos.push({ op: 'canon', p: parametrosPorDefecto('canon') });
  }
  return { semilla: m[2], n, pasos };
}

/** Evalúa la pila. Un paso con activo === false se salta (para comparar con y sin él). */
export function evaluar(pila) {
  let P = crearSemilla(pila.semilla, pila.n);
  for (const paso of pila.pasos) {
    if (paso.activo === false) continue;
    const op = OPERADORES[paso.op];
    if (!op) throw new Error('Operador desconocido: ' + paso.op);
    P = op.aplicar(P, { ...parametrosPorDefecto(paso.op), ...paso.p });
  }
  return normalizar(P);
}
