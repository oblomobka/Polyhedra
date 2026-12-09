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
