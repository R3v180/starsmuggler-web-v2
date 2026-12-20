/* ============================================================
   StarSmuggler Web — VFX: partículas pooled, explosiones,
   ondas expansivas, estelas de motor, polvo espacial.
   ============================================================ */
import * as THREE from 'three';

type Tipo = 'glow' | 'fuego' | 'humo' | 'chispa';

interface Particula {
  activa: boolean;
  tipo: Tipo;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  color: THREE.Color;
  tamaño: number;
  vida: number;      // restante
  vidaMax: number;
  drag: number;
  crece: number;     // cuánto crece con el tiempo (humo)
}

const MAX_PARTICULAS = 2600;

export class SistemaVFX {
  scene: THREE.Scene;
  private grupoAditivo: THREE.Points;
  private grupoHumo: THREE.Points;
  private geoAdit: THREE.BufferGeometry;
  private geoHumo: THREE.BufferGeometry;
  private posAdit: Float32Array;
  private posHumo: Float32Array;
  private colAdit: Float32Array;
  private colHumo: Float32Array;
  private sizeAdit: Float32Array;
  private sizeHumo: Float32Array;
  private particulas: Particula[] = [];

  // ondas expansivas
  private ondas: { mesh: THREE.Mesh; vida: number; vidaMax: number; vel: number }[] = [];
  private anilloMat: THREE.MeshBasicMaterial;
  // destellos (sprites)
  private destellos: { sprite: THREE.Sprite; vida: number; vidaMax: number; escala: number }[] = [];
  // luces reutilizables
  private luces: { luz: THREE.PointLight; vida: number; vidaMax: number; intensidad: number }[] = [];

  private tex: Record<string, THREE.Texture> = {};
  /** multiplicador de emisión según calidad (0.55/0.8/1) */
  escalaParticulas = 1;

  constructor(scene: THREE.Scene, texturas: Record<string, THREE.Texture>) {
    this.scene = scene;
    this.tex = texturas;
    this.anilloMat = new THREE.MeshBasicMaterial({
      color: 0xfff2cc, transparent: true, opacity: 0.9, side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending, depthWrite: false,
    });

    const mkSistema = (tex: THREE.Texture, aditivo: boolean) => {
      const geo = new THREE.BufferGeometry();
      const n = MAX_PARTICULAS;
      const pos = new Float32Array(n * 3);
      const col = new Float32Array(n * 3);
      const size = new Float32Array(n);
      for (let i = 0; i < n; i++) { pos[i * 3 + 1] = 1e9; size[i] = 0; }
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      geo.setAttribute('tam', new THREE.BufferAttribute(size, 1));
      const mat = new THREE.PointsMaterial({
        size: 3, map: tex, transparent: true, depthWrite: false,
        blending: aditivo ? THREE.AdditiveBlending : THREE.NormalBlending,
        vertexColors: true, sizeAttenuation: true, opacity: aditivo ? 0.85 : 0.5,
      });
      mat.onBeforeCompile = (shader) => {
        shader.vertexShader = shader.vertexShader
          .replace('uniform float size;', 'uniform float size; attribute float tam;')
          // limita el tamaño en pantalla: sin esto la atenuación por distancia
          // hace que cada partícula ocupe cientos de píxeles y se queme a blanco
          .replace('gl_PointSize = tam;', 'gl_PointSize = clamp(tam, 0.0, 24.0);');
      };
      const points = new THREE.Points(geo, mat);
      points.frustumCulled = false;
      return { geo, pos, col, size, points };
    };

    const a = mkSistema(texturas['glow'], true);
    this.geoAdit = a.geo; this.posAdit = a.pos; this.colAdit = a.col; this.sizeAdit = a.size;
    this.grupoAditivo = a.points;
    const h = mkSistema(texturas['humo'], false);
    this.geoHumo = h.geo; this.posHumo = h.pos; this.colHumo = h.col; this.sizeHumo = h.size;
    this.grupoHumo = h.points;

    scene.add(this.grupoAditivo, this.grupoHumo);

    for (let i = 0; i < MAX_PARTICULAS * 2; i++) {
      this.particulas.push({
        activa: false, tipo: 'glow', pos: new THREE.Vector3(), vel: new THREE.Vector3(),
        color: new THREE.Color(), tamaño: 1, vida: 0, vidaMax: 1, drag: 0, crece: 0,
      });
    }

    // pool de luces puntuales de efecto
    for (let i = 0; i < 5; i++) {
      const luz = new THREE.PointLight(0xffaa66, 0, 220, 2);
      luz.visible = false;
      scene.add(luz);
      this.luces.push({ luz, vida: 0, vidaMax: 1, intensidad: 0 });
    }
  }

  /** Cuántas luces del pool están habilitadas según calidad (2/3/5).
   *  Las que exceden el límite se sacan de la escena (menos coste de shader). */
  setLimiteLuces(n: number) {
    for (let i = 0; i < this.luces.length; i++) {
      const enEscena = i < n;
      if (enEscena && this.luces[i].luz.parent !== this.scene) this.scene.add(this.luces[i].luz);
      else if (!enEscena && this.luces[i].luz.parent === this.scene) this.scene.remove(this.luces[i].luz);
    }
  }

  /** partículas activas ahora mismo (para el panel F1) */
  activas(): number {
    let n = 0;
    for (const p of this.particulas) if (p.activa) n++;
    return n;
  }

  private spawn(tipo: Tipo, pos: THREE.Vector3, vel: THREE.Vector3, color: THREE.ColorRepresentation, tamaño: number, vida: number, drag = 0, crece = 0) {
    const p = this.particulas.find(q => !q.activa);
    if (!p) return;
    p.activa = true; p.tipo = tipo;
    p.pos.copy(pos); p.vel.copy(vel);
    p.color.set(color);
    p.tamaño = tamaño; p.vida = vida; p.vidaMax = vida; p.drag = drag; p.crece = crece;
  }

  /* ---------- EFECTOS ---------- */

  explosión(pos: THREE.Vector3, escala = 1, colorFuego = 0xff9a3d) {
    const f = this.escalaParticulas;
    // destello
    this.destello(pos, 4 * escala, 0xffe8b0, 0.22);
    this.destello(pos, 2.2 * escala, colorFuego, 0.35);
    // luz
    this.luz(pos, colorFuego, 3.5 * escala, 0.5);
    // fuego
    for (let i = 0; i < Math.round(26 * escala * f); i++) {
      const dir = new THREE.Vector3().randomDirection();
      this.spawn('fuego', pos, dir.multiplyScalar(rand(6, 26) * escala), colorFuego, rand(2.5, 5) * escala, rand(0.3, 0.65), 2.5);
    }
    // chispas
    for (let i = 0; i < Math.round(30 * escala * f); i++) {
      const dir = new THREE.Vector3().randomDirection();
      this.spawn('chispa', pos, dir.multiplyScalar(rand(24, 60) * escala), 0xffd9a0, rand(0.7, 1.6) * escala, rand(0.3, 0.8), 1.5);
    }
    // humo
    for (let i = 0; i < Math.round(14 * escala * f); i++) {
      const dir = new THREE.Vector3().randomDirection().multiplyScalar(rand(2, 9) * escala);
      this.spawn('humo', pos.clone().addScaledVector(dir, 0.5), dir, 0x222428, rand(4, 8) * escala, rand(1.4, 2.4), 0.8, 2.2);
    }
    // onda expansiva
    this.onda(pos, escala);
  }

  onda(pos: THREE.Vector3, escala = 1) {
    const geo = new THREE.RingGeometry(0.85, 1, 40);
    const mesh = new THREE.Mesh(geo, this.anilloMat.clone());
    mesh.position.copy(pos);
    mesh.lookAt(0, 0, 0);
    mesh.scale.setScalar(escala * 2);
    this.scene.add(mesh);
    this.ondas.push({ mesh, vida: 0.55, vidaMax: 0.55, vel: 60 * escala });
  }

  destello(pos: THREE.Vector3, escala: number, color: THREE.ColorRepresentation, vida = 0.25) {
    const mat = new THREE.SpriteMaterial({
      map: this.tex['destello'], color, transparent: true,
      blending: THREE.AdditiveBlending, depthWrite: false, opacity: 1,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.position.copy(pos);
    sprite.scale.setScalar(escala);
    this.scene.add(sprite);
    this.destellos.push({ sprite, vida, vidaMax: vida, escala });
  }

  luz(pos: THREE.Vector3, color: THREE.ColorRepresentation, intensidad: number, vida = 0.4) {
    const l = this.luces.find(q => q.vida <= 0);
    if (!l) return;
    l.luz.position.copy(pos);
    l.luz.color.set(color);
    l.luz.visible = true;
    l.vida = vida; l.vidaMax = vida; l.intensidad = intensidad;
  }

  impactoEscudo(pos: THREE.Vector3, normal: THREE.Vector3) {
    this.destello(pos, 3.2, 0x74c6ff, 0.18);
    for (let i = 0; i < 8; i++) {
      const dir = normal.clone().add(new THREE.Vector3().randomDirection().multiplyScalar(0.7)).normalize();
      this.spawn('chispa', pos, dir.multiplyScalar(rand(10, 26)), 0x9ad8ff, rand(0.5, 1.1), rand(0.15, 0.35), 2);
    }
  }

  impactoCasco(pos: THREE.Vector3, normal: THREE.Vector3) {
    this.destello(pos, 2.2, 0xffd9a0, 0.14);
    for (let i = 0; i < 10; i++) {
      const dir = normal.clone().add(new THREE.Vector3().randomDirection().multiplyScalar(0.8)).normalize();
      this.spawn('chispa', pos, dir.multiplyScalar(rand(14, 40)), 0xffc98a, rand(0.4, 1), rand(0.2, 0.5), 2);
    }
  }

  impactoIon(pos: THREE.Vector3) {
    this.destello(pos, 3.4, 0x7df9ff, 0.22);
    for (let i = 0; i < 12; i++) {
      const dir = new THREE.Vector3().randomDirection();
      this.spawn('chispa', pos, dir.multiplyScalar(rand(8, 30)), 0x9ff8ff, rand(0.5, 1.3), rand(0.2, 0.5), 2.5);
    }
  }

  estelaMotor(pos: THREE.Vector3, color: THREE.ColorRepresentation, potencia: number, dt: number) {
    // pocos puntos pequeños y poco opacos: la estela acompaña, nunca tapa
    const n = Math.max(1, Math.round(potencia * 1.2 * dt * 60 * this.escalaParticulas));
    for (let i = 0; i < n; i++) {
      this._estJitter.randomDirection().multiplyScalar(0.25);
      this._estPos.copy(pos).add(this._estJitter);
      this._estVel.copy(this._estJitter).multiplyScalar(1.5);
      this.spawn('glow', this._estPos, this._estVel, color, rand(0.35, 0.65) * (0.6 + potencia * 0.5), rand(0.2, 0.45), 0);
    }
  }
  // temporales de estela (se llaman cada frame por cada motor)
  private _estJitter = new THREE.Vector3();
  private _estPos = new THREE.Vector3();
  private _estVel = new THREE.Vector3();

  humoDano(pos: THREE.Vector3, dt: number) {
    if (Math.random() < dt * 22) {
      this.spawn('humo', pos, new THREE.Vector3().randomDirection().multiplyScalar(2), 0x1c1e22, rand(1.5, 3), rand(0.9, 1.6), 0.7, 1.6);
    }
    if (Math.random() < dt * 12) {
      this.spawn('chispa', pos, new THREE.Vector3().randomDirection().multiplyScalar(rand(6, 16)), 0xffb060, 0.5, rand(0.2, 0.5), 1);
    }
  }

  /* ---------- ACTUALIZAR ---------- */
  actualizar(dt: number) {
    // partículas
    let ia = 0, ih = 0;
    for (const p of this.particulas) {
      if (!p.activa) continue;
      p.vida -= dt;
      if (p.vida <= 0) { p.activa = false; continue; }
      p.vel.multiplyScalar(1 - p.drag * dt);
      p.pos.addScaledVector(p.vel, dt);
      const k = p.vida / p.vidaMax;
      const alpha = p.tipo === 'humo' ? Math.min(1, k * 2) * 0.5 : Math.min(1, k * 1.6);
      const tamaño = p.tamaño * (1 + p.crece * (1 - k));
      const col = p.color;
      if (p.tipo === 'humo') {
        if (ih < MAX_PARTICULAS) {
          this.posHumo[ih * 3] = p.pos.x; this.posHumo[ih * 3 + 1] = p.pos.y; this.posHumo[ih * 3 + 2] = p.pos.z;
          this.colHumo[ih * 3] = col.r * alpha; this.colHumo[ih * 3 + 1] = col.g * alpha; this.colHumo[ih * 3 + 2] = col.b * alpha;
          this.sizeHumo[ih] = tamaño * 3.2;
          ih++;
        }
      } else {
        if (ia < MAX_PARTICULAS) {
          this.posAdit[ia * 3] = p.pos.x; this.posAdit[ia * 3 + 1] = p.pos.y; this.posAdit[ia * 3 + 2] = p.pos.z;
          this.colAdit[ia * 3] = col.r * alpha; this.colAdit[ia * 3 + 1] = col.g * alpha; this.colAdit[ia * 3 + 2] = col.b * alpha;
          this.sizeAdit[ia] = p.tipo === 'glow' ? tamaño * 1.4 : tamaño * 3.2;
          ia++;
        }
      }
    }
    // ocultar los restantes
    for (let i = ia; i < MAX_PARTICULAS; i++) { this.posAdit[i * 3 + 1] = 1e9; this.sizeAdit[i] = 0; }
    for (let i = ih; i < MAX_PARTICULAS; i++) { this.posHumo[i * 3 + 1] = 1e9; this.sizeHumo[i] = 0; }
    this.geoAdit.attributes.position.needsUpdate = true;
    this.geoAdit.attributes.color.needsUpdate = true;
    this.geoAdit.attributes['tam'].needsUpdate = true;
    this.geoHumo.attributes.position.needsUpdate = true;
    this.geoHumo.attributes.color.needsUpdate = true;
    this.geoHumo.attributes['tam'].needsUpdate = true;

    // ondas
    for (let i = this.ondas.length - 1; i >= 0; i--) {
      const o = this.ondas[i];
      o.vida -= dt;
      const k = Math.max(0, o.vida / o.vidaMax);
      (o.mesh.material as THREE.MeshBasicMaterial).opacity = k * 0.85;
      o.mesh.scale.addScalar(o.vel * dt);
      if (o.vida <= 0) {
        this.scene.remove(o.mesh);
        o.mesh.geometry.dispose();
        (o.mesh.material as THREE.Material).dispose();
        this.ondas.splice(i, 1);
      }
    }
    // destellos
    for (let i = this.destellos.length - 1; i >= 0; i--) {
      const d = this.destellos[i];
      d.vida -= dt;
      const k = Math.max(0, d.vida / d.vidaMax);
      d.sprite.material.opacity = k;
      d.sprite.scale.setScalar(d.escala * (1 + (1 - k) * 0.8));
      if (d.vida <= 0) {
        this.scene.remove(d.sprite);
        d.sprite.material.dispose();
        this.destellos.splice(i, 1);
      }
    }
    // luces
    for (const l of this.luces) {
      if (l.vida > 0) {
        l.vida -= dt;
        l.luz.intensity = l.intensidad * Math.max(0, l.vida / l.vidaMax);
        if (l.vida <= 0) l.luz.visible = false;
      }
    }
  }
}

function rand(min: number, max: number) { return min + Math.random() * (max - min); }

/* ---------- POLVO ESPACIAL (sensación de velocidad) ---------- */
export class PolvoEspacial {
  private points: THREE.Points;
  private geo: THREE.BufferGeometry;
  private pos: Float32Array;
  private readonly radio = 260;
  private readonly num = 500;

  constructor(scene: THREE.Scene, textura: THREE.Texture) {
    this.geo = new THREE.BufferGeometry();
    this.pos = new Float32Array(this.num * 3);
    for (let i = 0; i < this.num * 3; i++) this.pos[i] = (Math.random() - 0.5) * this.radio * 2;
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    const mat = new THREE.PointsMaterial({
      size: 0.35, map: textura, transparent: true, opacity: 0.5,
      color: 0xbfe8ff, depthWrite: false, blending: THREE.AdditiveBlending,
    });
    this.points = new THREE.Points(this.geo, mat);
    this.points.frustumCulled = false;
    scene.add(this.points);
  }

  actualizar(camPos: THREE.Vector3) {
    // reposicionar las motas que quedan lejos alrededor de la cámara
    const r = this.radio;
    for (let i = 0; i < this.num; i++) {
      const ix = i * 3;
      const dx = this.pos[ix] - camPos.x, dy = this.pos[ix + 1] - camPos.y, dz = this.pos[ix + 2] - camPos.z;
      if (dx > r) this.pos[ix] -= r * 2; else if (dx < -r) this.pos[ix] += r * 2;
      if (dy > r) this.pos[ix + 1] -= r * 2; else if (dy < -r) this.pos[ix + 1] += r * 2;
      if (dz > r) this.pos[ix + 2] -= r * 2; else if (dz < -r) this.pos[ix + 2] += r * 2;
    }
    this.geo.attributes.position.needsUpdate = true;
  }
}

/* ---------- LÍNEAS DE VELOCIDAD (boost) ----------
   Segmentos aditivos que estiran con la velocidad y solo aparecen
   con boost / velocidad alta, a los lados del campo de visión. */
export class LineasVelocidad {
  private geo: THREE.BufferGeometry;
  private pos: Float32Array;
  private mesh: THREE.LineSegments;
  private readonly num = 44;

  constructor(scene: THREE.Scene) {
    const pos = new Float32Array(this.num * 6);
    this.geo = new THREE.BufferGeometry();
    this.geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = new THREE.LineBasicMaterial({
      color: 0xbfe8ff, transparent: true, opacity: 0,
      blending: THREE.AdditiveBlending, depthWrite: false,
    });
    this.mesh = new THREE.LineSegments(this.geo, mat);
    this.mesh.frustumCulled = false;
    this.pos = pos;
    scene.add(this.mesh);
  }

  /** actualiza las líneas alrededor de la nave.
   *  intensidad 0..1 (velocidad rel. o boost), dirAdelante = -Z mundo de la nave */
  actualizar(posNave: THREE.Vector3, dirAdelante: THREE.Vector3, intensidad: number, dt: number, camPos: THREE.Vector3) {
    const mat = this.mesh.material as THREE.LineBasicMaterial;
    mat.opacity = Math.min(0.5, intensidad * 0.5);
    if (mat.opacity <= 0.01) { this.mesh.visible = false; return; }
    this.mesh.visible = true;
    const largo = 6 + intensidad * 34;
    const avance = intensidad * 340 * dt;
    for (let i = 0; i < this.num; i++) {
      const ix = i * 6;
      // reposición envolvente alrededor de la cámara/nave en el plano perpendicular
      const dx = this.pos[ix] - camPos.x, dy = this.pos[ix + 1] - camPos.y, dz = this.pos[ix + 2] - camPos.z;
      const r = 300;
      if (dx > r || dx < -r || dy > r || dy < -r || dz > r || dz < -r) {
        LV_tmp.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).cross(dirAdelante).normalize().multiplyScalar(26 + Math.random() * 60);
        this.pos[ix] = posNave.x + LV_tmp.x; this.pos[ix + 1] = posNave.y + LV_tmp.y; this.pos[ix + 2] = posNave.z + LV_tmp.z;
      }
      // fin del segmento = principio − dirección de avance
      this.pos[ix + 3] = this.pos[ix] - dirAdelante.x * avance - dirAdelante.x * largo * 0.0;
      this.pos[ix + 4] = this.pos[ix + 1] - dirAdelante.y * avance;
      this.pos[ix + 5] = this.pos[ix + 2] - dirAdelante.z * avance;
    }
    this.geo.attributes.position.needsUpdate = true;
  }
}
const LV_tmp = new THREE.Vector3();
