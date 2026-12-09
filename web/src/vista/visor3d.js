// Visor three.js: caras con color plano por número de lados y aristas en tinta.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { aristas, puntos } from '../motor/poliedro.js';
import { centro } from '../motor/vec.js';
import { colorDe } from './colores.js';

export class Visor {
  constructor(contenedor) {
    this.el = contenedor;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
    contenedor.appendChild(this.renderer.domElement);
    this.escena = new THREE.Scene();
    this.camara = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
    this.camara.position.set(2.6, 2.0, 4.2);
    this.controles = new OrbitControls(this.camara, this.renderer.domElement);
    this.controles.enableDamping = true;
    this.controles.autoRotate = !matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.controles.autoRotateSpeed = 1.2;
    this.controles.addEventListener('start', () => { this.controles.autoRotate = false; });
    this.escena.add(new THREE.HemisphereLight(0xffffff, 0x444455, 1.6));
    const sol = new THREE.DirectionalLight(0xffffff, 2.2); sol.position.set(-2, 3, 4); this.escena.add(sol);
    this.grupo = new THREE.Group(); this.escena.add(this.grupo);
    this.matCaras = new THREE.MeshStandardMaterial({ vertexColors: true, flatShading: true, side: THREE.DoubleSide, roughness: 0.75, metalness: 0, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
    this.matAristas = new THREE.LineBasicMaterial({ color: 0x111111 });
    new ResizeObserver(() => this.ajustar()).observe(contenedor);
    const bucle = () => { this.controles.update(); this.renderer.render(this.escena, this.camara); requestAnimationFrame(bucle); };
    bucle();
  }

  ajustar() {
    const w = this.el.clientWidth, h = this.el.clientHeight; if (!w || !h) return;
    this.renderer.setSize(w, h, false); this.camara.aspect = w / h; this.camara.updateProjectionMatrix();
  }

  set colorAristas(css) { this.matAristas.color.set(css); }

  /** Dibuja el poliedro P. Cada cara se triangula en abanico desde su centro (sirve también para caras no convexas suaves). */
  mostrar(P) {
    this.grupo.children.forEach(o => o.geometry.dispose()); this.grupo.clear();
    const pos = [], col = [], c = new THREE.Color();
    for (const F of P.f) {
      const q = puntos(P, F), m = centro(q); c.set(colorDe(F.length));
      for (let i = 0; i < q.length; i++) {
        const a = q[i], b = q[(i + 1) % q.length];
        pos.push(...m, ...a, ...b); for (let k = 0; k < 3; k++) col.push(c.r, c.g, c.b);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.computeVertexNormals();
    // Nuestro z es "arriba"; en three.js es y. Rotamos el grupo para que las torsiones y prismas queden de pie.
    this.grupo.rotation.x = -Math.PI / 2;
    this.grupo.add(new THREE.Mesh(g, this.matCaras));
    const lp = []; for (const [a, b] of aristas(P)) lp.push(...P.v[a], ...P.v[b]);
    const gl = new THREE.BufferGeometry(); gl.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3));
    this.grupo.add(new THREE.LineSegments(gl, this.matAristas));
  }

  captura() { return this.renderer.domElement.toDataURL('image/png'); }
}
