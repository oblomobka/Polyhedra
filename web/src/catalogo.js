// Catálogo y ruta de exploración. Las notaciones usan el modo exacto (arquimedianos uniformes y sus duales).
export const CATALOGO = [
  ['Platónicos', [['T', 'Tetraedro'], ['C', 'Cubo'], ['O', 'Octaedro'], ['D', 'Dodecaedro'], ['I', 'Icosaedro']]],
  ['Arquimedianos', [['tT', 'Tetraedro truncado'], ['aC', 'Cuboctaedro'], ['tC', 'Cubo truncado'], ['tO', 'Octaedro truncado'], ['eC', 'Rombicuboctaedro'], ['bC', 'Cuboctaedro truncado'], ['sC', 'Cubo romo'], ['aD', 'Icosidodecaedro'], ['tD', 'Dodecaedro truncado'], ['tI', 'Icosaedro truncado'], ['eD', 'Rombicosidodecaedro'], ['bD', 'Icosidodecaedro truncado'], ['sD', 'Dodecaedro romo']]],
  ['Catalanes (duales de los arquimedianos)', [['dtT', 'Triaquistetraedro'], ['jC', 'Rombododecaedro'], ['dtC', 'Triaquisoctaedro'], ['dtO', 'Tetraquishexaedro'], ['oC', 'Icositetraedro deltoidal'], ['dbC', 'Hexaquisoctaedro'], ['dsC', 'Icositetraedro pentagonal'], ['jD', 'Rombotriacontaedro'], ['dtD', 'Triaquisicosaedro'], ['dtI', 'Pentaquisdodecaedro'], ['oD', 'Hexecontaedro deltoidal'], ['dbD', 'Hexaquisicosaedro'], ['dsD', 'Hexecontaedro pentagonal']]],
  ['Estrellados', [['xO', 'Estrella octángula'], ['xD', 'Pequeño dodecaedro estrellado'], ['xI', 'Pequeño icosaedro triámbico']]],
  ['Prismas, pirámides y antiprismas', [['P6', 'Prisma hexagonal'], ['P5', 'Prisma pentagonal'], ['A5', 'Antiprisma pentagonal'], ['A8', 'Antiprisma octogonal'], ['Y4', 'Pirámide cuadrada'], ['Y5', 'Pirámide pentagonal']]],
  ['Goldberg y geodésicas', [['cC', 'Cubo achaflanado'], ['cD', 'Dodecaedro achaflanado'], ['ccD', 'Dodecaedro doblemente achaflanado'], ['dcD', 'Geodésica de frecuencia 2'], ['dccD', 'Geodésica de frecuencia 4']]],
  ['De este repositorio', [['Sh', 'Poliedro de Sharp'], ['Du', 'Sólido de Durero']]],
];
export const NOMBRES = Object.fromEntries(CATALOGO.flatMap(([, l]) => l));

const FAMILIAS = {
  'Platónicos': 'Sólido platónico: todas las caras son el mismo polígono regular y todos los vértices son iguales. Solo hay cinco.',
  'Arquimedianos': 'Sólido arquimediano: caras regulares de dos o más tipos y todos los vértices iguales. Hay trece (sin contar prismas y antiprismas).',
  'Catalanes (duales de los arquimedianos)': 'Sólido de Catalan: dual de un arquimediano. Todas sus caras son iguales, aunque no regulares, y sus vértices son de varios tipos.',
  'Estrellados': 'Poliedro estrellado: se obtiene levantando una pirámide sobre cada cara (o prolongándolas) hasta formar puntas.',
  'Prismas, pirámides y antiprismas': 'Familia infinita: dos polígonos paralelos unidos por cuadrados (prisma) o triángulos (antiprisma), o un polígono y un vértice (pirámide).',
  'Goldberg y geodésicas': 'Poliedro de Goldberg o geodésico: se acerca a la esfera repartiendo hexágonos (o triángulos) entre los pentágonos de un dodecaedro (o icosaedro).',
  'De este repositorio': 'Sólido de la colección de OpenSCAD de este repositorio.',
};

/** Familia de un sólido según su notación: { nombre, texto }. */
export function familiaDe(conway, otros = []) {
  const g = CATALOGO.find(([, l]) => l.some(([n]) => n === conway));
  if (g && !otros.length) return { nombre: g[0].replace(/ \(.*\)$/, ''), texto: FAMILIAS[g[0]] };
  return { nombre: 'Derivado', texto: 'Sólido derivado: sale de aplicar a una semilla operadores de Conway, ajustes y transformaciones propias. Su forma depende de los pasos del recorrido.' };
}
