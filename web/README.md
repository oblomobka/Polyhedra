# Atlas de poliedros (web)

Taller web para entender, transformar y fabricar poliedros con three.js. Sin paso de compilación: módulos ES y three.js desde CDN, así que funciona tal cual en GitHub Pages.

## Ponerlo en marcha

```bash
npx serve .          # o: python3 -m http.server
# abre http://localhost:3000 (o :8000)
npm test             # pruebas del motor con node --test, sin dependencias
```

Ejecuta esos comandos dentro de `web/`.

Para publicarlo: en *Settings → Pages* del repositorio elige la rama `main` y la carpeta `/ (root)`. La web quedará en `https://oblomobka.github.io/Polyhedra/web/`.

## Puente con los sólidos OpenSCAD del repositorio

- Las semillas **Sharp** (`Sh`) y **Durero** (`Du`) usan las mismas coordenadas que `Others/Sharpohedron.scad` y `Others/Durero.scad`, así que se les pueden aplicar todas las transformaciones: `tSh`, `kDu`, extrusiones, torsiones…
- **Descargar OpenSCAD** genera un `module` con `polyhedron(points, faces)` a la escala en mm elegida, en el mismo estilo que los archivos `.scad` del repositorio.

## Idea central: semilla + pila de transformaciones

Un diseño es un JSON pequeño:

```json
{ "semilla": "P", "n": 8, "pasos": [
  { "op": "estirar", "p": { "z": 3 } },
  { "op": "t", "p": { "t": 0.3 } },
  { "op": "extruir", "p": { "inset": 0.3, "altura": 0.4 } },
  { "op": "torsion", "p": { "grados": 60 } }
] }
```

Los pasos se aplican en orden, como los modificadores de Blender. Cada paso se puede activar o desactivar, reordenar y ajustar con sus deslizadores.

### Recorrido

Bajo el visor, el **recorrido** muestra la semilla y cada paso con una miniatura y su número de caras. Al pulsar una tarjeta, o con *Paso atrás* y *Paso adelante* (también con las flechas del teclado), ves el sólido en ese punto y editas ese paso. Los pasos posteriores quedan pendientes, en gris, y no se pierden. Un operador nuevo se inserta justo detrás del paso que estás viendo. *Deshacer* y *Rehacer* (Ctrl+Z, Ctrl+Mayús+Z) y el *Historial de cambios* recuperan cualquier estado anterior.

### Notación de Conway y modos

La notación (`tI`, `sD`, `dkC`…) es un atajo que se traduce a pasos. Lo que se añade tras cada operador depende del modo:

- **Exacto** (por defecto): truncar usa el valor que deja polígonos regulares, por ejemplo t = 1/(2+√2) en el cubo, y tras truncar o rectificar se añade **Regularizar**. Salen los arquimedianos uniformes, con aristas iguales y los mismos diedros que los `.scad` del repositorio, y con `d` sus duales catalanes exactos (`dtC`, `jC`, `dsC`…).
- **Canónico**: canoniza tras cada operador (algoritmo de Hart). Caras planas y aristas tangentes a una esfera, pero de longitudes distintas.
- **Libre**: sin ajustes, mandan los deslizadores. Solo el giro se aplana siempre, porque si no el romo sale roto.

Regularizar y Canonizar también se pueden añadir a mano en cualquier punto; con pocas iteraciones dan formas intermedias.

El estado completo viaja en el `#` de la URL: copiar el enlace es compartir el diseño.

## Estructura

```
index.html                 página y mapa de importación de three.js
estilo.css
src/main.js                interfaz: recorrido, historial, datos, despliegue, exportación
src/catalogo.js            catálogo de sólidos con nombre
src/motor/                 geometría pura, sin DOM ni three.js (se prueba en node)
  vec.js                   vectores [x,y,z]
  poliedro.js              { v, f }, aristas, anillos de vértices, orientar, normalizar
  semillas.js              T C O D I, prismas, antiprismas, pirámides, Sharp y Durero
  operadores.js            Conway, transformaciones propias, deformaciones y el REGISTRO
  pila.js                  notación de Conway → pila (modos), evaluación paso a paso
  datos.js                 Euler, caras, grados, ángulos diedros, aristas
  despliegue.js            desplegado plano con detección de solapes
src/vista/
  visor3d.js               escena three.js con OrbitControls
  miniatura.js             miniaturas SVG del recorrido
  fasciculo.js             fascículo PDF (portada, ficha, transformaciones, montaje y hojas)
  trazos.js                tipografía de un trazo para grabar números y letras
  despliegue-svg.js        SVG en pantalla y para láser (colores por operación)
  exportar.js              OBJ (conserva polígonos), STL, OpenSCAD, descargas
  colores.js               color por número de lados
tests/motor.test.mjs
```

## Añadir una transformación propia

1. Escribe una función pura en `src/motor/operadores.js`. Recibe `{ v, f }` y un objeto de parámetros, y devuelve un poliedro nuevo. Mantén las caras en sentido antihorario visto desde fuera, o llama a `orientar()` al final.
2. Regístrala en `OPERADORES` con su nombre, tipo y parámetros:

```js
export function pellizcar(P, { fuerza = 0.3 } = {}) {
  // ejemplo: acerca al eje z los vértices del ecuador
  return { f: P.f, v: P.v.map(([x, y, z]) => { const k = 1 - fuerza * (1 - Math.abs(z)); return [x * k, y * k, z]; }) };
}

// en OPERADORES:
pellizcar: { nombre: 'Pellizcar', tipo: 'deformacion', aplicar: pellizcar,
  params: { fuerza: { min: 0, max: 1, paso: 0.01, def: 0.3, etiqueta: 'Fuerza' } } },
```

Aparece sola entre los botones, con sus deslizadores en el panel del paso. Tipos: `conway`, `propio` (cambia la topología) y `deformacion` (solo mueve vértices).

Utilidades que ayudan: `anillos(P)` da para cada vértice sus vecinos y caras en orden; `mapaCaras(P)` da la cara a cada lado de una arista; `newell` y `centro` dan normal y centro de una cara.

## Qué incluye ya

- Conway: dual, rectificar, truncar, pirámides, estrellar, giro, chaflán, y los compuestos e, j, o, b, m, s.
- Ajustes: regularizar (aristas iguales, polígonos regulares) y canonizar (forma canónica de Hart).
- Propias: extruir caras, calar (abrir huecos con marco), quitar caras de n lados. Las tres admiten "solo caras de n lados".
- Deformaciones: torsión, estirar, inflar, ondular, ruido con semilla.
- Datos: V − A + C, tipos de cara, grado de vértices, ángulos diedros agrupados, relación de aristas.
- Fabricación: despliegue con pestañas y aristas numeradas, SVG láser a escala, OBJ, STL y OpenSCAD a la misma escala en mm, PNG del visor, JSON del diseño.

## Límites conocidos

- El despliegue crece cara a cara y, si una cara caería encima de otra, abre una pieza nueva (A, B…): nunca hay caras solapadas. Las aristas con el mismo número unen también piezas distintas. Cada pestaña se pone en el lado de la arista donde no pisa nada, estrechándola si hace falta; si no cabe en ninguno, la arista se indica para unirla con cinta.
- Hoja de trabajo: elige A4, A3, A2, A1, 50 × 70, 70 × 100, láser 600 × 300 y 1200 × 800 o una medida propia, con margen. Las piezas se cortan para caber en la hoja (dejando sitio a pestañas y letra) y se reparten en varias hojas, aprovechando huecos y girándolas 90° si hace falta. El botón SVG láser descarga un archivo por hoja. Si una sola cara no cabe en la hoja, se avisa: baja la arista o elige una hoja mayor.
- SVG láser: RGB puro, mm 1:1, verde = corte exterior, rojo = grabado vectorial (hendido de los plegados y números y letras en una tipografía de un trazo, sin textos que convertir), magenta = marco del material, que no se corta. Sin rellenos. El trazo es fino (0,1 mm) para que se vea; el 0,001 se pone al mandar a cortar.
- Límites de despliegue (src/motor/viabilidad.js): no se despliega un sólido con más de 360 caras, con la arista más larga más de 8 veces la más corta, o que mediría más de 1 m aunque la arista más corta fuera de 8 mm. Se explica el motivo y se puede desplegar de todas formas. Avisos suaves por encima de 150 caras, proporción 4 o aristas de menos de 8 mm.
- Fascículo PDF: portada con el sólido dibujado en vectores, ficha (familia, notación, transformaciones con miniaturas, datos), montaje (material, pasos, consejos, leyenda) y, si la hoja es A4 o A3, las hojas de despiece a escala real con regla de control de 50 mm. Con otras hojas el fascículo sale en A4 sin las hojas, que van en el SVG. jsPDF se carga de jsDelivr solo al pedirlo.
- Descargas del modelo 3D (STL, OBJ, OpenSCAD, imagen) bajo el visor; copiar enlace y diseño JSON junto a la notación, que también acepta pegar un enlace de diseño.
- Las caras se triangulan en abanico desde su centro; las caras muy cóncavas se verán mal.
- "Dual" asume caras más o menos planas y el sólido centrado en el origen.
- "Regularizar" busca aristas iguales y caras regulares: sobre topologías que no admiten esa forma (Sharp, catalanes) deforma el sólido.
