/* ============================================================
   StarSmuggler Web — Naves: carga GLB, normalización,
   tinte de facción, luces de motor.
   ============================================================ */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Faccion, COLORES_FACCION } from './data';
import { rand } from './util';

const loader = new GLTFLoader();

/** Config por modelo: escala destino (longitud en unidades) y giro correctivo. */
interface ModeloCfg { longitud: number; yaw?: number; }

const CFG: Record<string, ModeloCfg> = {
  'craft_cargo_a': { longitud: 13 },
  'craft_cargo_b': { longitud: 13 },
  'space_truck': { longitud: 20 },
  'striker': { longitud: 12 },
  'challenger': { longitud: 12 },
  'zenith': { longitud: 12.5 },
  'insurgent': { longitud: 11.5 },
  'omen': { longitud: 13.5 },
  'imperial': { longitud: 17 },
  'dispatcher': { longitud: 11.5 },
};

const glibs = new Map<string, Promise<THREE.Group>>();

function cargarGlb(ruta: string): Promise<THREE.Group> {
  if (!glibs.has(ruta)) {
    glibs.set(ruta, new Promise((res, rej) => {
      loader.load(ruta, (g) => {
        const modelo = g.scene as THREE.Group;
        res(modelo);
      }, undefined, rej);
    }));
  }
  return glibs.get(ruta)!;
}

/** Clona materiales para poder tintar por facción. */
function clonarMateriales(obj: THREE.Object3D) {
  obj.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh && m.material) {
      if (Array.isArray(m.material)) {
        m.material = m.material.map((mat) => mat.clone());
      } else {
        m.material = m.material.clone();
      }
    }
  });
}

const TINTES: Record<Faccion, { tinte: number; brillo: number; rugosidad: number }> = {
  policia: { tinte: 0xbfd8ff, brillo: 1.15, rugosidad: 0.25 },
  piratas: { tinte: 0x8a6a60, brillo: 0.62, rugosidad: 0.95 },
  cazarrecompensas: { tinte: 0xd8c4b0, brillo: 0.9, rugosidad: 0.5 },
  comerciantes: { tinte: 0xcfe8d4, brillo: 0.95, rugosidad: 0.55 },
  jugador: { tinte: 0xffffff, brillo: 1.0, rugosidad: 0.4 },
};

export interface NaveModelo {
  grupo: THREE.Group;         // grupo raíz (con escala y orientación aplicadas)
  motores: THREE.Vector3[];    // posiciones locales de motores (en grupo)
  radio: number;              // radio de colisión aprox
  glowSprites: THREE.Sprite[];
  plumes: THREE.Mesh[];       // conos de escape alargados
}

/** Crea una nave: modelo normalizado + tinte de facción + glows de motor. */
export async function crearNave(idModelo: string, faccion: Faccion, texGlow: THREE.Texture): Promise<NaveModelo> {
  const cfg = CFG[idModelo] ?? { longitud: 12 };
  const original = await cargarGlb(`/assets/naves/${idModelo}.glb`);
  const modelo = original.clone(true);
  clonarMateriales(modelo);

  // Tinte por facción
  const tinte = TINTES[faccion];
  const colorFaccion = new THREE.Color(COLORES_FACCION[faccion].primario);
  modelo.traverse((o) => {
    const m = o as THREE.Mesh;
    if (m.isMesh && m.material) {
      // bandera de sombra (solo cuesta algo si el sol tiene castShadow = calidad alta)
      m.castShadow = true;
      m.receiveShadow = false;
      const mats = Array.isArray(m.material) ? m.material : [m.material];
      for (const mat of mats) {
        const std = mat as THREE.MeshStandardMaterial;
        if (std.color) {
          if (faccion === 'piratas') {
            // óxido/negro con acentos rojos
            std.color.multiply(new THREE.Color(tinte.tinte));
            if (Math.random() < 0.25) std.color.lerp(colorFaccion, 0.5);
          } else if (faccion === 'policia') {
            std.color.lerp(new THREE.Color(0xe8f0ff), 0.55);
            std.emissive = new THREE.Color(0x14357a);
            std.emissiveIntensity = 0.6;
          } else if (faccion === 'cazarrecompensas') {
            std.color.lerp(new THREE.Color(0x7c7f85), 0.4);
          } else if (faccion === 'comerciantes') {
            std.color.lerp(new THREE.Color(0xd4e6d8), 0.35);
          }
          std.color.multiplyScalar(tinte.brillo);
          if ('roughness' in std) std.roughness = tinte.rugosidad;
        }
      }
    }
  });

  // Normalizar: centrar + escala + orientación (−Z adelante)
  const caja = new THREE.Box3().setFromObject(modelo);
  const dim = caja.getSize(new THREE.Vector3());
  const tamaño = Math.max(dim.x, dim.y, dim.z);
  const escala = cfg.longitud / tamaño;
  const centro = caja.getCenter(new THREE.Vector3());
  const grupo = new THREE.Group();
  const interior = new THREE.Group();
  interior.add(modelo);
  modelo.position.set(-centro.x, -centro.y, -centro.z);
  interior.scale.setScalar(escala);
  if (cfg.yaw) interior.rotation.y = cfg.yaw;
  grupo.add(interior);

  // Motores: parte trasera (+Z local si adelante es −Z)
  const cajaFinal = new THREE.Box3().setFromObject(grupo);
  const dimF = cajaFinal.getSize(new THREE.Vector3());
  const atras = cajaFinal.max.z - dimF.z * 0.06;
  const ancho = dimF.x;
  const nMotores = ancho > 9 ? 2 : 1;
  const motores: THREE.Vector3[] = [];
  if (nMotores === 1) {
    motores.push(new THREE.Vector3(0, 0, atras));
  } else {
    motores.push(new THREE.Vector3(-ancho * 0.22, 0, atras));
    motores.push(new THREE.Vector3(ancho * 0.22, 0, atras));
  }

  // Sprites de glow de motor
  const glowSprites: THREE.Sprite[] = [];
  const colorLuz = COLORES_FACCION[faccion].luz;
  for (const p of motores) {
    const mat = new THREE.SpriteMaterial({
      map: texGlow, color: colorLuz, transparent: true,
      blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0.95,
    });
    const s = new THREE.Sprite(mat);
    s.position.copy(p);
    s.scale.setScalar(cfg.longitud * 0.11);
    grupo.add(s);
    glowSprites.push(s);
  }

  // plume alargado: cono aditivo con la BASE en la tobera y la punta hacia
  // atrás (+Z local). Fundido a transparente hacia la punta (alpha por
  // vértice: canal alfa del atributo color de 4 componentes).
  const plumes: THREE.Mesh[] = [];
  const largoPlume = cfg.longitud * 0.62;
  const plumeGeo = new THREE.ConeGeometry(cfg.longitud * 0.05, largoPlume, 12, 1, true);
  plumeGeo.rotateX(Math.PI / 2);            // punta hacia +Z (atrás de la nave)
  plumeGeo.translate(0, 0, largoPlume / 2); // base (tobera) en el origen local
  {
    const posiciones = plumeGeo.attributes.position;
    const colores = new Float32Array(posiciones.count * 4);
    for (let i = 0; i < posiciones.count; i++) {
      const t = THREE.MathUtils.clamp(posiciones.getZ(i) / largoPlume, 0, 1); // 0 base → 1 punta
      const a = (1 - t) * (1 - t); // fundido cuadrático hacia la punta
      colores[i * 4] = 1; colores[i * 4 + 1] = 1; colores[i * 4 + 2] = 1; colores[i * 4 + 3] = a;
    }
    plumeGeo.setAttribute('color', new THREE.BufferAttribute(colores, 4));
  }
  const plumeMat = new THREE.MeshBasicMaterial({
    color: colorLuz, vertexColors: true, transparent: true, opacity: 0.5,
    blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
  });
  for (const p of motores) {
    const plume = new THREE.Mesh(plumeGeo, plumeMat.clone());
    plume.position.copy(p);
    plume.scale.set(1, 1, 0.35);
    grupo.add(plume);
    plumes.push(plume);
  }

  const radio = Math.max(dimF.x, dimF.y, dimF.z) * 0.42;
  return { grupo, motores, radio, glowSprites, plumes };
}

/** Modula los glows y plumes del motor (0..1+boost). */
export function actualizarGlows(nave: NaveModelo, potencia: number, boost: boolean) {
  const pulso = rand(0.92, 1.08);
  for (const s of nave.glowSprites) {
    if (s.userData.tamañoBase === undefined) s.userData.tamañoBase = s.scale.x;
    s.scale.setScalar(s.userData.tamañoBase * (0.55 + potencia * 0.5 + (boost ? 0.7 : 0)) * pulso);
    (s.material as THREE.SpriteMaterial).opacity = 0.4 + Math.min(0.4, potencia * 0.3 + (boost ? 0.15 : 0));
  }
  const estiramiento = 0.45 + potencia * 0.8 + (boost ? 0.8 : 0);
  for (const pl of nave.plumes) {
    pl.scale.set(0.7 + potencia * 0.2, 0.7 + potencia * 0.2, estiramiento * pulso);
    (pl.material as THREE.MeshBasicMaterial).opacity = 0.28 + Math.min(0.3, potencia * 0.2 + (boost ? 0.1 : 0));
  }
}
