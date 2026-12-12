// ¿Merece la pena desplegar este sólido en papel? Límites prácticos para no intentar lo imposible.
import { datos } from './datos.js';

export const LIMITES = {
  aristaPapel: 8,      // mm: arista más corta que aún se pliega bien y admite pestaña
  carasMax: 360,       // más caras: cientos de pestañas, días de montaje y errores que se acumulan
  proporcionMax: 8,    // arista más larga / más corta: las caras pequeñas no se pueden plegar ni pegar
  tamanoMax: 1000,     // mm: con la arista más corta a 8 mm el sólido ya mediría más de un metro
  carasAviso: 150, proporcionAviso: 4,
};

/**
 * Devuelve { bloqueo: [motivos], avisos: [motivos] }. Con algún bloqueo no se plantea el despliegue.
 * mm: arista más corta elegida.
 */
export function viabilidad(P, mm) {
  const d = datos(P), L = LIMITES, bloqueo = [], avisos = [];
  const prop = Math.max(...d.aristas.map(a => a[0]));
  let diam = 0;
  for (let i = 0; i < P.v.length; i++) for (let j = i + 1; j < P.v.length; j++) {
    const a = P.v[i], b = P.v[j]; diam = Math.max(diam, Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]));
  }
  const tamMin = diam / d.aristaMin * L.aristaPapel;
  if (d.F > L.carasMax) bloqueo.push(`Tiene ${d.F} caras (el límite práctico son ${L.carasMax}): son cientos de pestañas que pegar, los pequeños errores se acumulan y la última cara no llega a cerrar.`);
  if (prop > L.proporcionMax) bloqueo.push(`La arista más larga mide ${prop.toFixed(1)} veces la más corta (el límite son ${L.proporcionMax}): para que las caras grandes quepan en la hoja, las pequeñas quedan tan diminutas que no se pueden plegar ni llevar pestaña.`);
  if (tamMin > L.tamanoMax) bloqueo.push(`Aun con la arista más corta a ${L.aristaPapel} mm, el sólido mediría ${Math.round(tamMin / 10)} cm: demasiado grande para que el papel se sostenga.`);
  if (!bloqueo.length) {
    if (d.F > L.carasAviso) avisos.push(`${d.F} caras: es un montaje largo; mejor en cartulina fina y por piezas.`);
    if (prop > L.proporcionAviso) avisos.push(`Aristas muy desiguales (×${prop.toFixed(1)}): sube la arista más corta para que las caras pequeñas se puedan plegar.`);
    if (mm < L.aristaPapel) avisos.push(`Con aristas de ${mm} mm las pestañas son casi imposibles de pegar: usa al menos ${L.aristaPapel} mm.`);
  }
  return { bloqueo, avisos, caras: d.F, proporcion: prop, tamanoMin: tamMin };
}
