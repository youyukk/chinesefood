import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { FARM, FARM_ANIMALS, FARM_ANIMAL_COUNTS } from './FarmConfig.js';
import { PI2, SeededRandom, clamp, damp, dampAngle, makeCanvasTexture } from '../utils.js';
import {
  createChicken,
  createDuck,
  createGoose,
  createPigeon,
  createCow,
  createSheep,
  createPig,
  createFrog,
  createRabbit,
  ANIMAL_MATERIAL,
} from './FarmAnimalModels.js';

const BUILDERS = {
  chicken: createChicken,
  duck: createDuck,
  goose: createGoose,
  pigeon: createPigeon,
  cow: createCow,
  sheep: createSheep,
  pig: createPig,
  frog: createFrog,
  rabbit: createRabbit,
};

const INFO = Object.fromEntries(FARM_ANIMALS.map((entry) => [entry.id, entry]));

/**
 * 农场动物只做轻量、可信的行为：
 * 鸡鸭鹅在林缘和池边踱步啄食，牛羊慢慢吃草，猪拱土，兔和蛙在草里跳。
 * 不追人、不互动伤害；走近就会记入“农场见闻”。
 */
export class FarmAnimals {
  constructor(scene, { onDiscover } = {}) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.group.name = 'farm-animals';
    this.scene.add(this.group);
    this.onDiscover = onDiscover;
    this.animals = [];
    this.discovered = new Set();
    this.discoveryEnabled = false;
    this.capturedCount = 0;
    this.hovered = null;
    this.aiAccumulator = 0;
    this.rng = new SeededRandom(0xf4a6e2);
    this.buildHighlight();
    this.build();
  }

  add(metaId, variant, home, area, options = {}) {
    const builder = BUILDERS[metaId];
    const built = builder(variant);
    const meta = INFO[metaId];
    const root = built.root;
    root.name = `${metaId}-${this.animals.length}`;
    root.position.set(home[0], options.baseY ?? FARM.groundY, home[1]);
    root.rotation.y = options.yaw ?? this.rng.range(-Math.PI, Math.PI);
    this.group.add(root);

    const animal = {
      ...built,
      meta,
      type: metaId,
      variant,
      home: { x: home[0], z: home[1] },
      area,
      baseY: options.baseY ?? FARM.groundY,
      static: !!options.static,
      perched: !!options.perched,
      state: 'idle',
      timer: this.rng.range(1.2, 5.5),
      speed: options.speed ?? this.speedFor(metaId),
      walkPhase: this.rng.range(0, PI2),
      bobPhase: this.rng.range(0, PI2),
      hopPhase: 0,
      hopHeight: options.hopHeight ?? (metaId === 'rabbit' ? 0.17 : metaId === 'frog' ? 0.12 : 0),
      headDown: 0,
      target: null,
      moving: false,
      root,
    };
    // 小体型动物稍微放大一点，保证在 3.36m 的高视点下也能看清；
    // 每只仍有轻微体量差异，群体不会像复制粘贴。
    const readability = {
      chicken: 1.2, duck: 1.2, goose: 1.12, pigeon: 1.28,
      cow: 1.0, sheep: 1.06, pig: 1.02, frog: 1.28, rabbit: 1.22,
    }[metaId] ?? 1;
    const scale = options.scale ?? this.rng.range(0.94, 1.06) * readability;
    built.visual.scale.setScalar(scale);
    animal.visualScale = scale;
    this.flattenVisual(built, metaId);
    if (built.ears) animal.earPhase = this.rng.range(0, PI2);
    this.animals.push(animal);
    return animal;
  }

  /**
   * 260 只动物如果每只保留头/腿/翅膀多个 Mesh，主渲染 + 阴影会有两千多次 draw call，
   * 鼠标转向会明显拖滞。把一只动物的所有部件在静止姿势下烘进一个 Mesh，
   * 保留整体移动、跳跃和身体的呼吸，换取 1/7 左右的 draw call。
   */
  flattenVisual(built, metaId) {
    const visual = built.visual;
    visual.updateMatrixWorld(true);
    const inv = new THREE.Matrix4().copy(visual.matrixWorld).invert();
    const geometries = [];
    visual.traverse((child) => {
      if (!child.isMesh || !child.geometry) return;
      const geometry = child.geometry.clone();
      const matrix = new THREE.Matrix4().copy(inv).multiply(child.matrixWorld);
      geometry.applyMatrix4(matrix);
      geometries.push(geometry);
    });
    if (geometries.length <= 1) return;
    const merged = mergeGeometries(geometries, false);
    if (!merged) return;
    const mesh = new THREE.Mesh(merged, ANIMAL_MATERIAL);
    mesh.castShadow = metaId === 'cow' || metaId === 'sheep' || metaId === 'pig';
    mesh.receiveShadow = false;
    visual.clear();
    visual.add(mesh);
    built.head = null;
    built.legs = [];
    built.tail = null;
    built.wings = [];
    built.ears = null;
  }

  speedFor(type) {
    return {
      chicken: 0.66,
      duck: 0.5,
      goose: 0.52,
      pigeon: 0.55,
      cow: 0.34,
      sheep: 0.4,
      pig: 0.46,
      frog: 0.75,
      rabbit: 1.0,
    }[type] || 0.5;
  }

  buildHighlight() {
    this.highlight = new THREE.Group();
    this.highlight.name = 'animal-hover-highlight';
    this.highlight.visible = false;
    this.highlightRing = new THREE.Mesh(
      new THREE.RingGeometry(0.55, 0.72, 28),
      new THREE.MeshBasicMaterial({ color: '#ffd36f', transparent: true, opacity: 0.82, side: THREE.DoubleSide, depthWrite: false, blending: THREE.AdditiveBlending }),
    );
    this.highlightRing.rotation.x = -Math.PI / 2;
    this.highlightRing.position.y = 0.035;
    this.highlight.add(this.highlightRing);
    const glowTex = makeCanvasTexture(64, 64, (ctx, w, h) => {
      const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, 'rgba(255,238,155,.92)');
      g.addColorStop(0.42, 'rgba(255,207,95,.3)');
      g.addColorStop(1, 'rgba(255,190,70,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    });
    this.highlightSphere = new THREE.Mesh(
      new THREE.SphereGeometry(1, 12, 8),
      new THREE.MeshBasicMaterial({ color: '#ffd36f', wireframe: true, transparent: true, opacity: 0.4, depthWrite: false, blending: THREE.AdditiveBlending }),
    );
    this.highlight.add(this.highlightSphere);
    this.highlightGlow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTex, color: '#ffe39a', transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    this.highlightGlow.scale.set(1.4, 1.4, 1);
    this.highlight.add(this.highlightGlow);
    this.highlightLight = new THREE.PointLight('#ffd36f', 2.2, 5, 2);
    this.highlight.add(this.highlightLight);
    this.scene.add(this.highlight);
  }

  setHover(animal) {
    if (!animal || animal.captured) {
      this.clearHover();
      return;
    }
    this.hovered = animal;
  }

  clearHover() {
    this.hovered = null;
    if (this.highlight) this.highlight.visible = false;
  }

  updateHighlight(time) {
    if (!this.hovered || this.hovered.captured || !this.hovered.root.visible) {
      this.clearHover();
      return;
    }
    const a = this.hovered;
    const radius = Math.max(0.32, a.height * 0.5);
    this.highlight.visible = true;
    this.highlight.position.set(a.root.position.x, a.baseY + 0.04, a.root.position.z);
    this.highlightRing.scale.setScalar(radius / 0.62);
    this.highlightRing.material.opacity = 0.82 + Math.sin(time * 4.5) * 0.12;
    this.highlightSphere.position.set(0, a.height * 0.52, 0);
    this.highlightSphere.scale.setScalar(radius * 1.08);
    this.highlightSphere.material.opacity = 0.28 + Math.sin(time * 4.2) * 0.1;
    this.highlightGlow.position.set(0, a.height * 0.55, 0);
    this.highlightGlow.scale.setScalar(radius * 3.2);
    this.highlightGlow.material.opacity = 0.7 + Math.sin(time * 3.4) * 0.12;
    this.highlightLight.position.set(0, a.height * 0.55, 0);
    this.highlightLight.intensity = 2.4 + Math.sin(time * 4.2) * 0.4;
  }

  /** 用相机射线挑最近的活体动物，比给 260 只动物挂透明碰撞盒更轻。 */
  pick(raycaster) {
    if (!this._pickSphere) {
      this._pickSphere = new THREE.Sphere();
      this._pickPoint = new THREE.Vector3();
      this._pickCenter = new THREE.Vector3();
    }
    const ray = raycaster.ray;
    let best = null;
    let bestDistance = Infinity;
    for (const animal of this.animals) {
      if (animal.captured || !animal.root.visible) continue;
      const center = this._pickCenter.set(
        animal.root.position.x,
        animal.root.position.y + animal.height * 0.48 * animal.visualScale,
        animal.root.position.z,
      );
      const radius = Math.max(animal.type === 'frog' ? 0.48 : 0.3, animal.height * animal.visualScale * 0.58);
      this._pickSphere.set(center, radius);
      const hit = ray.intersectSphere(this._pickSphere, this._pickPoint);
      if (!hit) continue;
      const distance = ray.origin.distanceTo(hit);
      if (distance < bestDistance) {
        bestDistance = distance;
        best = { animal, distance, point: hit.clone() };
      }
    }
    return best;
  }

  capture(animal) {
    if (!animal || animal.captured) return false;
    animal.captured = true;
    animal.root.visible = false;
    animal.moving = false;
    if (this.hovered === animal) this.clearHover();
    this.capturedCount += 1;
    return true;
  }

  build() {
    const rng = this.rng;
    const counts = { ...FARM_ANIMAL_COUNTS };
    const total = Object.values(counts).reduce((sum, n) => sum + n, 0);
    const bag = [];
    while (bag.length < total) {
      let added = false;
      for (const meta of FARM_ANIMALS) {
        if (counts[meta.id] > 0) {
          bag.push(meta.id);
          counts[meta.id] -= 1;
          added = true;
        }
      }
      if (!added) break;
    }
    const blocked = (x, z) => {
      if (x * x + z * z > 29 * 29) return true;
      for (const b of FARM.navBlockers) {
        const dx = (x - b.x) / (b.rx + 1.1);
        const dz = (z - b.z) / (b.rz + 1.1);
        if (dx * dx + dz * dz < 1) return true;
      }
      const px = (x - FARM.pond.x) / (FARM.pond.rx + 1.3);
      const pz = (z - FARM.pond.z) / (FARM.pond.rz + 1.3);
      if (px * px + pz * pz < 1) return true;
      return false;
    };
    // 全农场均匀网格 + 抖动，每个点只放一只；物种交错分配。
    const cells = [];
    for (let gx = -29; gx <= 29; gx += 2.7) {
      for (let gz = -29; gz <= 29; gz += 2.7) {
        const x = gx + rng.range(-0.85, 0.85);
        const z = gz + rng.range(-0.85, 0.85);
        if (!blocked(x, z)) cells.push([x, z]);
      }
    }
    for (let i = cells.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rng.next() * (i + 1));
      [cells[i], cells[j]] = [cells[j], cells[i]];
    }
    while (cells.length < total) {
      const a = rng.range(0, PI2);
      const r = Math.sqrt(rng.next()) * 28.5;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      if (!blocked(x, z)) cells.push([x, z]);
    }
    const variants = {
      chicken: ['hen-brown', 'hen-white', 'rooster'],
      duck: ['mallard', 'white', 'gray'],
      goose: ['white', 'gray'],
      pigeon: ['blue', 'white', 'brown'],
      cow: ['holstein', 'brown'],
      sheep: ['white', 'gray', 'lamb'],
      pig: ['pink', 'spotted'],
      frog: ['green', 'yellow'],
      rabbit: ['tan', 'gray', 'white'],
    };
    const counters = {};
    const roamArea = { x: 0, z: 0, rx: 29, rz: 29, kind: 'circle' };
    for (let i = 0; i < total; i += 1) {
      const type = bag[i];
      counters[type] = counters[type] ?? 0;
      const list = variants[type] || ['default'];
      const variant = list[counters[type] % list.length];
      counters[type] += 1;
      const [x, z] = cells[i];
      this.add(type, variant, [x, z], roamArea, {
        yaw: rng.range(-Math.PI, Math.PI),
        speed: this.speedFor(type) * rng.range(0.82, 1.16),
        scale: rng.range(0.92, 1.07),
      });
    }
  }

  pickTarget(animal) {
    for (let attempt = 0; attempt < 28; attempt += 1) {
      const a = this.rng.range(0, PI2);
      const r = Math.sqrt(this.rng.next()) * 28.5;
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      if (x * x + z * z > 29 * 29) continue;
      let blocked = false;
      for (const b of FARM.navBlockers) {
        const dx = (x - b.x) / (b.rx + 1.1);
        const dz = (z - b.z) / (b.rz + 1.1);
        if (dx * dx + dz * dz < 1) { blocked = true; break; }
      }
      if (blocked) continue;
      const px = (x - FARM.pond.x) / (FARM.pond.rx + 1.3);
      const pz = (z - FARM.pond.z) / (FARM.pond.rz + 1.3);
      if (px * px + pz * pz < 1) continue;
      const dx = x - animal.root.position.x;
      const dz = z - animal.root.position.z;
      if (dx * dx + dz * dz < 0.8) continue;
      return { x, z };
    }
    return null;
  }

  update(dt, time, playerPosition) {
    this.updateHighlight(time);
    this.aiAccumulator += dt;
    if (this.aiAccumulator < 1 / 30) return;
    const stepDt = Math.min(0.08, this.aiAccumulator);
    this.aiAccumulator = 0;
    const playerX = playerPosition.x;
    const playerZ = playerPosition.z;
    for (const animal of this.animals) {
      if (animal.captured) continue;
      // 侧向发现，动物的高度不影响判断。
      if (this.discoveryEnabled && !this.discovered.has(animal.type)) {
        const d = Math.hypot(animal.root.position.x - playerX, animal.root.position.z - playerZ);
        if (d < animal.meta.discoveryRadius) {
          this.discovered.add(animal.type);
          this.onDiscover?.(animal.meta, animal);
        }
      }

      if (animal.static) {
        this.animateIdle(animal, dt, time);
        continue;
      }

      animal.timer -= stepDt;
      if (animal.state === 'walk') {
        if (!animal.target || animal.timer <= 0) {
          animal.state = 'idle';
          animal.target = null;
          animal.timer = this.rng.range(1.4, 6.0);
          animal.moving = false;
        } else {
          const dx = animal.target.x - animal.root.position.x;
          const dz = animal.target.z - animal.root.position.z;
          const dist = Math.hypot(dx, dz);
          if (dist < 0.18) {
            animal.target = null;
            animal.state = 'idle';
            animal.timer = this.rng.range(1.2, 5.5);
            animal.moving = false;
          } else {
            const heading = Math.atan2(-dz, dx);
            animal.root.rotation.y = dampAngle(animal.root.rotation.y, heading, 5.2, stepDt);
            const step = Math.min(dist, animal.speed * stepDt * (animal.type === 'rabbit' || animal.type === 'frog' ? 1.4 : 1));
            const vx = Math.cos(animal.root.rotation.y) * step;
            const vz = -Math.sin(animal.root.rotation.y) * step;
            animal.root.position.x += vx;
            animal.root.position.z += vz;
            animal.moving = true;
            animal.walkPhase += stepDt * (animal.type === 'rabbit' ? 13 : animal.type === 'frog' ? 10 : 7.5);
            if (animal.hopHeight > 0) animal.hopPhase += stepDt * (animal.type === 'rabbit' ? 8.5 : 6.5);
          }
        }
      } else if (animal.timer <= 0) {
        const target = this.pickTarget(animal);
        if (target) {
          animal.target = target;
          animal.state = 'walk';
          animal.timer = this.rng.range(3.0, 8.5);
        } else {
          animal.timer = this.rng.range(1.5, 4.0);
        }
      }

      const moving = animal.state === 'walk' && animal.moving;
      const hop = animal.hopHeight > 0 && moving ? Math.abs(Math.sin(animal.hopPhase)) * animal.hopHeight : 0;
      animal.root.position.y = animal.baseY + hop;
      if (hop > 0.001) {
        animal.visual.rotation.z = Math.sin(animal.hopPhase * 2) * 0.05;
      } else {
        animal.visual.rotation.z = 0;
      }
      this.animateLegs(animal, moving, stepDt, time);
      this.animateHead(animal, moving, stepDt, time);
      this.animateBody(animal, moving, time);
    }
  }

  animateLegs(animal, moving, dt, time) {
    if (!animal.legs.length) return;
    const amp = animal.type === 'cow' ? 0.22 : animal.type === 'sheep' ? 0.3 : animal.type === 'pig' ? 0.34 : 0.5;
    animal.legs.forEach((leg, i) => {
      const side = i % 2 === 0 ? 1 : -1;
      const phase = animal.walkPhase + (i >= 2 ? Math.PI : 0) + (side > 0 ? 0 : Math.PI);
      const target = moving ? Math.sin(phase) * amp : 0;
      leg.rotation.z = damp(leg.rotation.z, target, 12, dt);
    });
  }

  animateHead(animal, moving, dt, time) {
    if (!animal.head) return;
    let target = 0;
    let targetY = 0;
    if (animal.type === 'cow' || animal.type === 'sheep') {
      target = moving ? 0.08 : 0.58 + Math.sin(time * 0.6 + animal.bobPhase) * 0.07;
      targetY = Math.sin(time * 0.27 + animal.bobPhase) * 0.08;
    } else if (animal.type === 'pig') {
      target = moving ? 0.06 : 0.34 + Math.sin(time * 0.9 + animal.bobPhase) * 0.1;
    } else if (animal.type === 'chicken') {
      const peck = Math.max(0, Math.sin(time * 1.25 + animal.bobPhase) - 0.83) / 0.17;
      target = moving ? 0.02 : 0.1 + peck * 0.52;
    } else if (animal.type === 'duck' || animal.type === 'goose') {
      target = moving ? 0.02 : 0.12 + Math.max(0, Math.sin(time * 0.7 + animal.bobPhase) - 0.7) * 0.45;
    } else if (animal.type === 'pigeon') {
      const peck = Math.max(0, Math.sin(time * 2.2 + animal.bobPhase) - 0.8) / 0.2;
      target = 0.06 + peck * 0.4;
    } else if (animal.type === 'rabbit') {
      target = 0.08 + Math.max(0, Math.sin(time * 1.7 + animal.bobPhase) - 0.9) * 0.4;
    } else if (animal.type === 'frog') {
      target = -0.03;
    }
    animal.head.rotation.z = damp(animal.head.rotation.z, -target, 5.5, dt);
    animal.head.rotation.y = damp(animal.head.rotation.y, targetY, 2.4, dt);
    if (animal.type === 'rabbit' && animal.ears) {
      const twitch = Math.max(0, Math.sin(time * 3.1 + animal.earPhase) - 0.92) * 0.28;
      animal.ears[0].rotation.z = damp(animal.ears[0].rotation.z, twitch, 10, dt);
      animal.ears[1].rotation.z = damp(animal.ears[1].rotation.z, -twitch * 0.7, 10, dt);
    }
  }

  animateBody(animal, moving, time) {
    animal.visual.position.y = Math.sin(time * (animal.type === 'frog' ? 3.0 : 1.8) + animal.bobPhase) * (animal.type === 'cow' ? 0.008 : 0.012);
    if (animal.tail) {
      animal.tail.rotation.y = Math.sin(time * 1.25 + animal.bobPhase) * 0.22;
      animal.tail.rotation.z = Math.sin(time * 1.6 + animal.bobPhase) * 0.06;
    }
    if (animal.type === 'chicken' && !moving) {
      animal.visual.rotation.x = Math.sin(time * 0.9 + animal.bobPhase) * 0.015;
    } else if (animal.type === 'duck' || animal.type === 'goose') {
      animal.visual.rotation.z = Math.sin(time * 1.6 + animal.bobPhase) * (moving ? 0.035 : 0.012);
    }
    if (animal.type === 'frog' && !moving) {
      const throat = 1 + Math.max(0, Math.sin(time * 3.8 + animal.bobPhase)) * 0.13;
      animal.visual.scale.set(animal.visualScale, animal.visualScale * throat, animal.visualScale);
    } else if (animal.visualScale && animal.type === 'frog') {
      animal.visual.scale.setScalar(animal.visualScale);
    }
  }

  animateIdle(animal, dt, time) {
    if (!animal.head) return;
    // 栖在鸽楼上的鸽子只有头部轻动，不改变位置。
    let target = 0;
    if (animal.type === 'pigeon') {
      target = 0.06 + Math.max(0, Math.sin(time * 1.4 + animal.bobPhase) - 0.87) * 0.4;
    }
    animal.head.rotation.z = damp(animal.head.rotation.z, -target, 4, dt);
    animal.head.rotation.y = Math.sin(time * 0.4 + animal.bobPhase) * 0.2;
    animal.visual.position.y = Math.sin(time * 1.6 + animal.bobPhase) * 0.004;
  }
}
