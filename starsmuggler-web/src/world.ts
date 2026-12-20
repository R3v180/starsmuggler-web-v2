/* ============================================================
   StarSmuggler Web — Mundo: construcción de sectores
   Estaciones compuestas, puertas de salto, asteroides
   (instanciados), planetas de fondo, cielos equirectangulares.
   ============================================================ */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { SECTORES, sectorDef, sectoresVecinos, estacionDeSector } from './data';
import { sombrasActivas } from './calidad';

const loader = new GLTFLoader();
const cacheModelos = new Map<string, Promise<THREE.Group>>();

function cargar(ruta: string): Promise<THREE.Group> {
  if (!cacheModelos.has(ruta)) {
    cacheModelos.set(ruta, new Promise((res, rej) =>
      loader.load(ruta, g => res(g.scene as THREE.Group), undefined, rej)));
  }
  return cacheModelos.get(ruta)!;
}

/* ---------- RNG determinista por sector ---------- */
function mulberry32(semilla: number) {
  return function () {
    let t = (semilla += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function hashCadena(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

export interface Puerta {
  pos: THREE.Vector3;
  destino: string;
  radio: number;
  grupo: THREE.Group;
}

export interface Estacion3D {
  pos: THREE.Vector3;
  radio: number;           // zona de atraque
  grupo: THREE.Group;
  placaNombre: THREE.Sprite;
}

export interface Sector3D {
  id: string;
  grupo: THREE.Group;
  estacion: Estacion3D;
  puertas: Puerta[];
  asteroides: { pos: THREE.Vector3; radio: number }[];
  planetas: THREE.Mesh[];
  luces: THREE.Light[];
  animables: { t: number; tick(t: number, dt: number): void }[];
}

/* ---------- Cielo ---------- */
const cacheCielos = new Map<string, THREE.Texture>();
export async function cargarCielo(archivo: string): Promise<THREE.Texture> {
  if (!cacheCielos.has(archivo)) {
    const tex = await new THREE.TextureLoader().loadAsync(`/assets/cielo/${archivo}`);
    tex.mapping = THREE.EquirectangularReflectionMapping;
    tex.colorSpace = THREE.SRGBColorSpace;
    cacheCielos.set(archivo, tex);
  }
  return cacheCielos.get(archivo)!;
}

/* ---------- Portal de puerta de salto (shader) ---------- */
function materialPortal(color: number): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: { uTiempo: { value: 0 }, uColor: { value: new THREE.Color(color) } },
    vertexShader: `
      varying vec2 vUv;
      void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `
      uniform float uTiempo; uniform vec3 uColor; varying vec2 vUv;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
      float ruido(vec2 p){
        vec2 i = floor(p); vec2 f = fract(p);
        f = f*f*(3.0-2.0*f);
        return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y);
      }
      void main(){
        vec2 c = vUv - 0.5;
        float d = length(c) * 2.0;
        float ang = atan(c.y, c.x);
        float vortice = ruido(vec2(ang * 3.0 + uTiempo, d * 4.0 - uTiempo * 1.5));
        vortice += 0.5 * ruido(vec2(ang * 6.0 - uTiempo * 0.7, d * 8.0 + uTiempo));
        float anillo = smoothstep(1.0, 0.35, d);
        float centro = smoothstep(0.9, 0.0, d);
        float alpha = anillo * (0.25 + vortice * 0.5) + centro * 0.18;
        gl_FragColor = vec4(uColor, alpha);
      }`,
  });
}

/* ---------- Etiqueta de texto (sprite) ---------- */
function spriteTexto(texto: string, color = '#9ffbe8', escala = 40): THREE.Sprite {
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d')!;
  canvas.width = 512; canvas.height = 128;
  ctx.fillStyle = 'rgba(4,16,20,0.72)';
  ctx.fillRect(0, 30, 512, 68);
  ctx.strokeStyle = 'rgba(110,247,228,0.8)'; ctx.lineWidth = 3;
  ctx.strokeRect(0, 30, 512, 68);
  ctx.font = '44px "Kenney Future", sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(texto, 256, 66);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  s.scale.set(escala, escala * 0.25, 1);
  return s;
}

/* ---------- Construcción ---------- */
export async function construirSector(id: string): Promise<Sector3D> {
  const def = sectorDef(id);
  const rng = mulberry32(hashCadena(id));
  const grupo = new THREE.Group();
  const animables: { t: number; tick(t: number, dt: number): void }[] = [];
  const luces: THREE.Light[] = [];

  /* --- Estación --- */
  const estDef = estacionDeSector(id);
  const estacionGrupo = new THREE.Group();
  const esNegro = estDef.tipo === 'mercado_negro';

  if (esNegro) {
    // Refugio Sigma: hangar_round + chatarrería
    const nucleo = await cargar('/assets/estaciones/hangar_round_a.glb');
    const nucleoM = nucleo.clone(true);
    nucleoM.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) { m.material = (m.material as THREE.Material).clone(); const s = m.material as THREE.MeshStandardMaterial; s.color.multiplyScalar(0.62); s.roughness = 0.9; } });
    nucleoM.scale.setScalar(22);
    estacionGrupo.add(nucleoM);
    const glass = await cargar('/assets/estaciones/hangar_round_glass.glb');
    const glassM = glass.clone(true);
    glassM.scale.setScalar(22);
    glassM.position.set(0, 0, -70);
    estacionGrupo.add(glassM);
    // contenedores y barriles esparcidos
    const cont = await cargar('/assets/props/container_flat.glb');
    const barr = await cargar('/assets/props/barrels.glb');
    for (let i = 0; i < 14; i++) {
      const c = (rng() < 0.6 ? cont : barr).clone(true);
      c.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) m.material = (m.material as THREE.Material).clone(); });
      c.scale.setScalar(4 + rng() * 3);
      const a = rng() * Math.PI * 2, d = 42 + rng() * 55;
      c.position.set(Math.cos(a) * d, (rng() - 0.5) * 10, Math.sin(a) * d);
      c.rotation.set(rng() * 0.4, rng() * Math.PI * 2, rng() * 0.4);
      estacionGrupo.add(c);
    }
    // tiras rojas de neón degradado
    const neonRojo = new THREE.MeshBasicMaterial({ color: 0xff4030, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false });
    // casco real del hangar redondo: flancos x≈[10,78] en y∈[2,18], z∈[2,64] (centro 44,·,33)
    for (const [y, largo, dx] of [[12, 58, 34.5], [19, 58, 33.5]] as [number, number, number][]) {
      for (const lado of [-1, 1]) {
        const tira = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.6, largo), neonRojo);
        tira.position.set(44 + lado * dx, y, 33);
        estacionGrupo.add(tira);
      }
    }
    // luces rojas parpadeantes
    for (let i = 0; i < 3; i++) {
      const luz = new THREE.PointLight(0xff2418, 26, 190, 2);
      const a = (i / 3) * Math.PI * 2;
      luz.position.set(Math.cos(a) * 40, 26, Math.sin(a) * 40);
      estacionGrupo.add(luz);
      animables.push({ t: rng() * 3, tick(t: number) { luz.intensity = 16 + Math.sin(t * (5 + i)) * 14; } });
    }
  } else {
    // Estación legal: hangar grande + módulos + antenas
    const nucleo = await cargar('/assets/estaciones/hangar_large_a.glb');
    const nucleoM = nucleo.clone(true);
    nucleoM.scale.setScalar(26);
    estacionGrupo.add(nucleoM);
    // módulos laterales
    const modulo = await cargar('/assets/estaciones/hangar_large_b.glb');
    for (const lado of [-1, 1]) {
      const m = modulo.clone(true);
      m.scale.setScalar(20);
      m.position.set(lado * 58, -2, 14);
      m.rotation.y = lado * -0.35;
      estacionGrupo.add(m);
    }
    // tiras de ventanas emisivas (contraste contra el cielo)
    const tiraMat = new THREE.MeshBasicMaterial({ color: 0x9fe8ff, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
    // casco real del hangar: techo plano y=26 (x∈[31,73]), frontal z=0 (x∈[26,78])
    // tiras longitudinales SOBRE el techo del hangar (centro x=52, z=39)
    for (const x of [37, 47, 57, 67]) {
      const tira = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.6, 70), tiraMat);
      tira.position.set(x, 26.7, 39);
      estacionGrupo.add(tira);
    }
    // tira transversal sobre el techo
    const tiraX = new THREE.Mesh(new THREE.BoxGeometry(42, 2.6, 2.6), tiraMat);
    tiraX.position.set(52, 26.7, 53);
    estacionGrupo.add(tiraX);
    // tiras verticales en el frontal del hangar (frontal z=0)
    for (const x of [32, 52, 72]) {
      const tiraF = new THREE.Mesh(new THREE.BoxGeometry(2.6, 16, 2.6), tiraMat);
      tiraF.position.set(x, 8, -0.7);
      estacionGrupo.add(tiraF);
    }
    // faro superior parpadeante
    const faroMat = new THREE.SpriteMaterial({ color: 0x6ef7e4, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
    const faro = new THREE.Sprite(faroMat);
    faro.position.set(0, 58, 0);
    faro.scale.setScalar(10);
    estacionGrupo.add(faro);
    animables.push({ t: 0, tick(t: number) { faroMat.opacity = 0.25 + Math.abs(Math.sin(t * 2.4)) * 0.75; } });

    // torres
    const torre = await cargar('/assets/estaciones/structure_closed.glb');
    for (const [x, z] of [[-38, -40], [38, -40], [0, -62]] as [number, number][]) {
      const t = torre.clone(true);
      t.scale.setScalar(15);
      t.position.set(x, 10, z);
      estacionGrupo.add(t);
    }
    // platos satélite giratorios
    const plato = await cargar('/assets/estaciones/satellite_dish_detailed.glb');
    for (const [x, y, z] of [[-24, 34, -20], [26, 36, -30]] as [number, number, number][]) {
      const p = plato.clone(true);
      p.scale.setScalar(9);
      p.position.set(x, y, z);
      estacionGrupo.add(p);
      animables.push({ t: 0, tick(t: number) { p.rotation.y = Math.sin(t * 0.3) * 1.2; } });
    }
    // luces azul/blanco limpio
    const luz1 = new THREE.PointLight(0xcfe6ff, 60, 320, 2);
    luz1.position.set(0, 45, 0);
    estacionGrupo.add(luz1);
    const luz2 = new THREE.PointLight(0x2f6bff, 22, 240, 2);
    luz2.position.set(60, 10, 40);
    estacionGrupo.add(luz2);
    const luz3 = new THREE.PointLight(0x2f6bff, 22, 240, 2);
    luz3.position.set(-60, 10, 40);
    estacionGrupo.add(luz3);
  }

  // Baliza de atraque (anillo pulsante)
  const balizaMat = new THREE.MeshBasicMaterial({ color: esNegro ? 0xff5a3d : 0x6ef7e4, transparent: true, opacity: 0.35, side: THREE.DoubleSide });
  const baliza = new THREE.Mesh(new THREE.TorusGeometry(26, 1.2, 8, 40), balizaMat);
  baliza.rotation.x = Math.PI / 2;
  baliza.position.y = 4;
  estacionGrupo.add(baliza);
  animables.push({ t: 0, tick(t: number) { balizaMat.opacity = 0.2 + Math.abs(Math.sin(t * 2)) * 0.5; } });

  const placaNombre = spriteTexto(estDef.nombre.toUpperCase(), esNegro ? '#ff9d8a' : '#9ffbe8', 90);
  placaNombre.position.set(0, 60, 0);
  estacionGrupo.add(placaNombre);

  estacionGrupo.position.set(0, 0, 0);
  grupo.add(estacionGrupo);
  const estacion: Estacion3D = { pos: new THREE.Vector3(0, 0, 0), radio: 150, grupo: estacionGrupo, placaNombre };

  /* --- Puertas de salto --- */
  const vecinas = sectoresVecinos(id);
  const puertas: Puerta[] = [];
  for (let i = 0; i < vecinas.length; i++) {
    const destino = vecinas[i];
    const ang = (i / vecinas.length) * Math.PI * 2 + hashCadena(id) % 6;
    const dist = 2500 + rng() * 400;
    const pos = new THREE.Vector3(Math.cos(ang) * dist, (rng() - 0.5) * 260, Math.sin(ang) * dist);
    const g = new THREE.Group();
    const modelo = destino === 's5' ? 'gate_complex' : (rng() < 0.5 ? 'gate_simple' : 'gate_complex');
    const marco = await cargar(`/assets/estaciones/${modelo}.glb`);
    const marcoM = marco.clone(true);
    const escalaP = 46;
    marcoM.scale.setScalar(escalaP);
    // orientar la puerta hacia la estación
    const dirCentro = estacion.pos.clone().sub(pos).normalize();
    g.position.copy(pos);
    g.lookAt(estacion.pos);
    const marcoInt = new THREE.Group();
    marcoInt.add(marcoM);
    g.add(marcoInt);
    // portal animado
    const portalMat = materialPortal(destino === 's5' ? 0xff5a3d : destino === 's1' || id === 's1' ? 0x7db8ff : 0x9a6dff);
    const portal = new THREE.Mesh(new THREE.CircleGeometry(escalaP * 0.44, 40), portalMat);
    portal.position.z = 0.5;
    g.add(portal);
    animables.push({ t: 0, tick(t: number) { portalMat.uniforms.uTiempo.value = t; } });
    const luzP = new THREE.PointLight(destino === 's5' ? 0xff5a3d : 0x9a6dff, 30, 260, 2);
    g.add(luzP);
    luces.push(luzP);
    const placa = spriteTexto('→ ' + sectorDef(destino).nombre.toUpperCase(), '#c9a4ff', 70);
    placa.position.set(0, escalaP * 0.75, 0);
    g.add(placa);
    grupo.add(g);
    puertas.push({ pos, destino, radio: 95, grupo: g });
    void dirCentro;
  }

  /* --- Asteroides (instanciados) --- */
  const asteroides: { pos: THREE.Vector3; radio: number }[] = [];
  const rocas = ['rock_large_1', 'rock_large_2', 'rock_large_3', 'meteor_detailed', 'rocks'];
  const nCampos = 3 + Math.floor(rng() * 3);
  for (let c = 0; c < nCampos; c++) {
    const nombreRoca = rocas[Math.floor(rng() * rocas.length)];
    const geoRoca = await extraerGeometria(`/assets/entorno/${nombreRoca}.glb`);
    if (!geoRoca) continue;
    const nInst = 26 + Math.floor(rng() * 22);
    const ang = rng() * Math.PI * 2;
    const dist = 500 + rng() * 1900;
    const centro = new THREE.Vector3(Math.cos(ang) * dist, (rng() - 0.5) * 300, Math.sin(ang) * dist);
    const mat = new THREE.MeshStandardMaterial({ color: new THREE.Color().setHSL(0.08, 0.12, 0.28 + rng() * 0.14), roughness: 0.95, metalness: 0.05, flatShading: true });
    const inst = new THREE.InstancedMesh(geoRoca, mat, nInst);
    const m4 = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const s = new THREE.Vector3();
    const p = new THREE.Vector3();
    for (let i = 0; i < nInst; i++) {
      const radio = 9 + rng() * 30;
      const a2 = rng() * Math.PI * 2;
      const d2 = rng() * (220 + rng() * 320);
      p.set(centro.x + Math.cos(a2) * d2, centro.y + (rng() - 0.5) * 200, centro.z + Math.sin(a2) * d2);
      q.setFromEuler(new THREE.Euler(rng() * 6.28, rng() * 6.28, rng() * 6.28));
      const esc = radio / 8;
      s.setScalar(esc);
      m4.compose(p, q, s);
      inst.setMatrixAt(i, m4);
      asteroides.push({ pos: p.clone(), radio: radio * 0.85 });
    }
    inst.instanceMatrix.needsUpdate = true;
    grupo.add(inst);
  }

  /* --- Planetas de fondo --- */
  const planetas: THREE.Mesh[] = [];
  const nPlanetas = 1 + Math.floor(rng() * 2);
  const modelosPlaneta = ['planet_1', 'planet_2', 'planet_5', 'planet_8'];
  for (let i = 0; i < nPlanetas; i++) {
    const nombre = modelosPlaneta[Math.floor(rng() * modelosPlaneta.length)];
    const obj = await cargar(`/assets/entorno/${nombre}.glb`);
    const clon = obj.clone(true);
    const malla = primerMesh(clon);
    if (!malla) continue;
    const mesh = malla.clone();
    const mat = (mesh.material as THREE.MeshStandardMaterial).clone();
    mat.emissive = new THREE.Color(0x0a0d18);
    mat.emissiveIntensity = 0.5;
    mesh.material = mat;
    const escala = 420 + rng() * 480;
    const angP = rng() * Math.PI * 2;
    const distP = 8000 + rng() * 6000;
    const pg = new THREE.Group();
    pg.add(mesh);
    pg.position.set(Math.cos(angP) * distP, (rng() - 0.5) * 5000, Math.sin(angP) * distP);
    pg.scale.setScalar(escala / 4);
    mesh.rotation.y = rng() * 6;
    grupo.add(pg);
    planetas.push(mesh);
    const mallaRef = mesh;
    animables.push({ t: 0, tick(t: number) { mallaRef.rotation.y = t * 0.008; } });
  }

  /* --- Campo estelar lejano (profundidad) --- */
  {
    const nEstrellas = 1600;
    const posiciones = new Float32Array(nEstrellas * 3);
    const colores = new Float32Array(nEstrellas * 3);
    const c = new THREE.Color();
    for (let i = 0; i < nEstrellas; i++) {
      const v = new THREE.Vector3().randomDirection().multiplyScalar(23000 + rng() * 9000);
      posiciones[i * 3] = v.x; posiciones[i * 3 + 1] = v.y; posiciones[i * 3 + 2] = v.z;
      c.setHSL(0.55 + rng() * 0.08, rng() * 0.5, 0.55 + rng() * 0.45);
      colores[i * 3] = c.r; colores[i * 3 + 1] = c.g; colores[i * 3 + 2] = c.b;
    }
    const geoEst = new THREE.BufferGeometry();
    geoEst.setAttribute('position', new THREE.BufferAttribute(posiciones, 3));
    geoEst.setAttribute('color', new THREE.BufferAttribute(colores, 3));
    const estrellas = new THREE.Points(geoEst, new THREE.PointsMaterial({
      size: 55, vertexColors: true, transparent: true, opacity: 0.85,
      depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true,
    }));
    estrellas.frustumCulled = false;
    grupo.add(estrellas);
  }

  /* --- Sol direccional por sector --- */
  const luzSol = new THREE.DirectionalLight(0xfff2df, 2.4);
  luzSol.position.set(4000, 2600, -2000);
  // sombras SOLO en calidad alta y SOLO de naves + estación (se marcan al crearlas):
  // cubre la zona central del sector, donde está casi toda la acción
  if (sombrasActivas) {
    luzSol.castShadow = true;
    luzSol.shadow.mapSize.set(2048, 2048);
    luzSol.shadow.camera.near = 1;
    luzSol.shadow.camera.far = 14000;
    luzSol.shadow.camera.left = -2800;
    luzSol.shadow.camera.right = 2800;
    luzSol.shadow.camera.top = 2800;
    luzSol.shadow.camera.bottom = -2800;
    luzSol.shadow.bias = -0.0005;
    // la estación proyecta y recibe sombras
    estacionGrupo.traverse(o => {
      const m = o as THREE.Mesh;
      if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; }
    });
  }
  grupo.add(luzSol);
  const ambiente = new THREE.HemisphereLight(0x9ab5d8, 0x1a1410, 0.55);
  grupo.add(ambiente);
  luces.push(luzSol);

  return { id, grupo, estacion, puertas, asteroides, planetas, luces, animables };
}

/** Devuelve la primera malla de un objeto. */
function primerMesh(raiz: THREE.Object3D): THREE.Mesh | null {
  let encontrada: THREE.Mesh | null = null;
  raiz.traverse((o) => {
    if (encontrada) return;
    const m = o as THREE.Mesh;
    if (m.isMesh && m.geometry) encontrada = m;
  });
  return encontrada;
}

/** Extrae la primera geometría de un GLB aplicando transformadas. */
async function extraerGeometria(ruta: string): Promise<THREE.BufferGeometry | null> {
  const raiz = await cargar(ruta);
  raiz.updateMatrixWorld(true);
  const malla = primerMesh(raiz);
  if (!malla) return null;
  const geo = malla.geometry.clone();
  geo.applyMatrix4(malla.matrixWorld);
  geo.computeBoundingSphere();
  return geo;
}

export function listaSectores() { return SECTORES; }
