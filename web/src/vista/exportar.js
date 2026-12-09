// Exportaciones para fabricar: OBJ (conserva los polígonos), STL (impresión 3D) y SVG.
import { sub, cross, nrm, centro } from '../motor/vec.js';
import { puntos } from '../motor/poliedro.js';

export function aOBJ(P, escala = 50) {
  return '# Atlas de poliedros\n' + P.v.map(p => `v ${(p[0] * escala).toFixed(5)} ${(p[1] * escala).toFixed(5)} ${(p[2] * escala).toFixed(5)}`).join('\n') +
    '\n' + P.f.map(f => 'f ' + f.map(i => i + 1).join(' ')).join('\n') + '\n';
}

export function aSTL(P, escala = 50) {
  let s = 'solid poliedro\n';
  for (const F of P.f) {
    const q = puntos(P, F).map(p => p.map(x => x * escala)), m = centro(q);
    for (let i = 0; i < q.length; i++) {
      const a = q[i], b = q[(i + 1) % q.length], n = nrm(cross(sub(a, m), sub(b, m)));
      s += `facet normal ${n.join(' ')}\n outer loop\n  vertex ${m.join(' ')}\n  vertex ${a.join(' ')}\n  vertex ${b.join(' ')}\n endloop\nendfacet\n`;
    }
  }
  return s + 'endsolid poliedro\n';
}

export function descargar(nombre, contenido, tipo = 'text/plain') {
  const url = URL.createObjectURL(new Blob([contenido], { type: tipo }));
  const a = Object.assign(document.createElement('a'), { href: url, download: nombre });
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/** OpenSCAD: polyhedron() con las caras en sentido horario visto desde fuera, como pide OpenSCAD. */
export function aSCAD(P, escala = 50, nombre = 'poliedro') {
  const id = 'Poliedro_' + String(nombre).replace(/\W/g, '_');
  const pts = P.v.map(p => '    [' + p.map(x => (x * escala).toFixed(5)).join(', ') + ']').join(',\n');
  const caras = P.f.map(f => '    [' + f.slice().reverse().join(', ') + ']').join(',\n');
  return `// ${nombre}: generado con el Atlas de poliedros (web/)\n// Escala: la arista más corta mide lo indicado en la web, en mm\n\nmodule ${id}() {\n  polyhedron(\n   points = [\n${pts}\n   ],\n   faces = [\n${caras}\n   ]);\n}\n\n${id}();\n`;
}
