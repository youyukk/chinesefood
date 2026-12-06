import * as THREE from 'three';
import { SPECIES, EXTRA_SPECIES_LIST } from '../data/species.js';
import { createV2Creature } from '../world/creaturesV2.js';
import { applyPaprikaFishToSystem } from '../world/paprikaFish.js';
import { pondBedHeightAt } from '../world/terrainMath.js';
import { LAYOUT } from '../world/layout.js';
import { PI2, clamp, dampAngle, SeededRandom } from '../utils.js';

// 浅塘里各处都游着水产。开局时每种水产都有一尾在近岸水域，
// 其余个体分布到塘心与远岸，供玩家涉水寻找。
const SPAWNS = {
  bass: [
    { x: 2.8, z: 8.9, rx: 1.8, rz: 1.2, speed: 0.2, phase: 0.4, depth: -0.3 },
    { x: -13.8, z: 4.5, rx: 2.0, rz: 1.4, speed: 0.16, phase: 2.2, depth: -1.24 },
    { x: 7.2, z: -9.5, rx: 1.5, rz: 1.4, speed: 0.22, phase: 4.5, depth: -1.33 },
  ],
  crucian: [
    { x: -3.0, z: 9.5, rx: 1.8, rz: 1.2, speed: 0.19, phase: 1.4, depth: -0.28 },
    { x: -6.9, z: 15.2, rx: 2.0, rz: 1.4, speed: 0.15, phase: 3.8, depth: -1.03 },
    { x: 18.0, z: -6.5, rx: 2.0, rz: 2.0, speed: 0.13, phase: 5.2, depth: -1.12 },
  ],
  bighead: [
    { x: 0.5, z: -1.5, rx: 1.8, rz: 1.4, speed: 0.08, phase: 2.7, depth: -0.34 },
    { x: -4.8, z: -9.4, rx: 1.7, rz: 1.2, speed: 0.1, phase: 0.8, depth: -1.72 },
  ],
  shrimp: [
    { x: 3.8, z: 9.2, rx: 1.1, rz: 0.8, speed: 0.38, phase: 0.2, depth: -0.16 },
    { x: -11.0, z: 7.3, rx: 1.6, rz: 1.2, speed: 0.36, phase: 1.7, depth: -0.98 },
    { x: 15.8, z: 4.8, rx: 1.6, rz: 1.2, speed: 0.42, phase: 3.3, depth: -1.03 },
    { x: -7.0, z: -7.4, rx: 1.4, rz: 1.0, speed: 0.33, phase: 4.9, depth: -0.96 },
  ],
  crab: [
    { x: -4.2, z: 8.4, rx: 1.1, rz: 0.85, speed: 0.1, phase: 1.0, depth: -0.44 },
    { x: 11.5, z: -5.0, rx: 1.4, rz: 1.0, speed: 0.08, phase: 2.5, depth: -1.8 },
    { x: -16.8, z: 5.2, rx: 1.4, rz: 0.9, speed: 0.09, phase: 4.1, depth: -1.74 },
    { x: 6.5, z: -10.5, rx: 1.1, rz: 0.8, speed: 0.11, phase: 5.7, depth: -1.82 },
  ],
  squid: [
    { x: 5.2, z: 9.4, rx: 1.5, rz: 1.0, speed: 0.18, phase: 0.6, depth: -0.2 },
    { x: -13.0, z: -6.2, rx: 1.6, rz: 1.1, speed: 0.14, phase: 2.9, depth: -1.22 },
    { x: 16.5, z: 8.4, rx: 1.2, rz: 1.0, speed: 0.21, phase: 4.4, depth: -1.33 },
  ],
  scallop: [
    { x: 2.0, z: 10.2, rx: 0, rz: 0, speed: 0, phase: 0.4, depth: -0.5 },
    { x: -6.2, z: 10.2, rx: 0, rz: 0, speed: 0, phase: 1.8, depth: -1.9 },
    { x: 14.5, z: 5.0, rx: 0, rz: 0, speed: 0, phase: 3.1, depth: -1.9 },
    { x: -14.5, z: -5.5, rx: 0, rz: 0, speed: 0, phase: 4.7, depth: -1.9 },
  ],
  clam: [
    { x: 3.6, z: 10.6, rx: 0, rz: 0, speed: 0, phase: 0.3, depth: -0.5 },
    { x: -5.3, z: 12.1, rx: 0, rz: 0, speed: 0, phase: 1.1, depth: -1.95 },
    { x: 6.1, z: 8.9, rx: 0, rz: 0, speed: 0, phase: 2.0, depth: -1.95 },
    { x: -13.8, z: 6.4, rx: 0, rz: 0, speed: 0, phase: 2.8, depth: -1.95 },
    { x: 13.5, z: 5.2, rx: 0, rz: 0, speed: 0, phase: 3.5, depth: -1.95 },
    { x: 5.3, z: -8.2, rx: 0, rz: 0, speed: 0, phase: 4.4, depth: -1.95 },
    { x: -8.4, z: -5.8, rx: 0, rz: 0, speed: 0, phase: 5.1, depth: -1.95 },
    { x: 15.4, z: 3.5, rx: 0, rz: 0, speed: 0, phase: 5.8, depth: -1.95 },
  ],
  mantis: [
    { x: 4.0, z: 8.0, rx: 1.1, rz: 0.85, speed: 0.16, phase: 0.7, depth: -0.35 },
    { x: -8.4, z: 10.9, rx: 1.4, rz: 1.0, speed: 0.13, phase: 2.2, depth: -1.4 },
    { x: 18.5, z: -5.0, rx: 1.2, rz: 0.9, speed: 0.12, phase: 3.8, depth: -1.48 },
    { x: 2.6, z: -4.4, rx: 1.4, rz: 1.0, speed: 0.14, phase: 5.3, depth: -1.42 },
  ],
};

const MAX_MARKERS = 28;

// 200 种扩展海鲜的分布：黄金角 + 种子随机，尽量铺满整片塘，
// 同时保证每个物种至少有一个个体。school 表示该物种在塘中的群体数量。
const EXTRA_SPAWNS = (() => {
  const rng = new SeededRandom(0x5ea5eed);
  const map = {};
  const total = EXTRA_SPECIES_LIST.length;
  EXTRA_SPECIES_LIST.forEach((species, index) => {
    const entries = [];
    const count = Math.max(1, species.school || 1);
    for (let j = 0; j < count; j += 1) {
      const motion = species.motion || 'swim';
      let rx = 0;
      let rz = 0;
      let speed = 0;
      if (motion === 'swim') {
        const small = species.length < 0.3;
        rx = small ? rng.range(0.3, 0.8) : rng.range(0.55, 1.25);
        rz = small ? rng.range(0.25, 0.6) : rng.range(0.4, 0.9);
        speed = (small ? rng.range(0.22, 0.38) : rng.range(0.1, 0.23)) * (species.kind === 'fish' ? 1 : 0.8);
      } else if (motion === 'crawl' || motion === 'bottom') {
        rx = rng.range(0.16, 0.46);
        rz = rng.range(0.12, 0.36);
        speed = rng.range(0.035, 0.075);
      } else if (motion === 'drift') {
        rx = rng.range(0.5, 0.9);
        rz = rng.range(0.35, 0.7);
        speed = rng.range(0.04, 0.08);
      }
      const angle = index * 2.399963 + j * 1.171 + rng.range(-0.24, 0.24);
      const radial = Math.sqrt((index + 0.5 + j * 0.37) / total) * 0.7 + rng.range(0, 0.05);
      const rawX = Math.cos(angle) * LAYOUT.pond.rx * radial;
      const rawZ = Math.sin(angle) * LAYOUT.pond.rz * radial;
      const maxX = LAYOUT.pond.rx * 0.9 - rx;
      const maxZ = LAYOUT.pond.rz * 0.9 - rz;
      const x = clamp(rawX, -maxX, maxX);
      const z = clamp(rawZ, -maxZ, maxZ);
      entries.push({
        x,
        z,
        rx,
        rz,
        speed,
        phase: rng.range(0, PI2),
        depth: 0,
      });
    }
    map[species.id] = entries;
  });
  return map;
})();

const ALL_SPAWNS = { ...SPAWNS, ...EXTRA_SPAWNS };

function clearanceFor(species) {
  if (species.clearance != null) return species.clearance;
  if (species.kind === 'shell') return 0.035;
  if (species.kind === 'echinoderm') return 0.025;
  if (species.kind === 'worm') return 0.025;
  if (species.kind === 'crustacean') return 0.1;
  if (species.kind === 'cephalopod') return 0.09;
  if (species.motion === 'bottom' || species.motion === 'crawl' || species.motion === 'burrow') {
    return Math.max(0.035, species.length * 0.17);
  }
  return 0.04;
}

function getSpawnRootY(species, x, z) {
  const bed = pondBedHeightAt(x, z);
  const motion = species.motion || 'swim';
  if (motion === 'drift') return LAYOUT.waterY - 0.08;
  if (species.kind === 'shell' || species.kind === 'echinoderm' || species.kind === 'worm') {
    return bed + clearanceFor(species);
  }
  if (motion === 'crawl' || motion === 'bottom' || motion === 'burrow') {
    return bed + clearanceFor(species);
  }
  if (species.kind === 'crustacean') return LAYOUT.waterY - 0.12;
  if (species.kind === 'cephalopod') return LAYOUT.waterY - 0.17;
  // 浅水塘里，鱼背接近水面，玩家涉水时能直接看见。
  return LAYOUT.waterY - 0.18 - Math.min(0.12, species.length * 0.05);
}

function displayScaleFor(species, index) {
  let base = species.displayScale;
  if (base == null) {
    if (!species.id.startsWith('bd-')) {
      base = species.kind === 'fish' ? 0.88 : 1;
    } else if (species.kind === 'fish') {
      base = clamp(0.38 / Math.max(0.1, species.length), 1, 1.8);
    } else if (species.kind === 'shell') {
      base = clamp(0.21 / Math.max(0.04, species.length), 1.25, 3);
    } else if (species.kind === 'crustacean') {
      base = clamp(0.26 / Math.max(0.06, species.length), 1.1, 2.2);
    } else if (species.kind === 'echinoderm') {
      base = clamp(0.16 / Math.max(0.06, species.length), 1.1, 2.1);
    } else if (species.kind === 'worm') {
      base = clamp(0.2 / Math.max(0.08, species.length), 1.2, 2.2);
    } else if (species.kind === 'jellyfish') {
      base = 1.35;
    } else {
      base = 1.15;
    }
  }
  return base * (0.96 + (index % 3) * 0.03);
}

export class FishSystem {
  constructor(scene, { quality = {} } = {}) {
    this.scene = scene;
    this.quality = quality;
    this.maxRenderedFish = quality.fishCap || Infinity;
    this.updateInterval = 1 / (quality.fishHz || 60);
    this.simAccumulator = 0;
    this.visibilityAccumulator = 0;
    this.group = new THREE.Group();
    this.group.name = 'pond-creatures';
    this.scene.add(this.group);
    this.fish = [];
    this.elapsed = 0;
    this.targetSpecies = new Set();
    this.remaining = new Map();
    this.markersEnabled = false;
    this.catchCallback = null;
    this.spawnAll();
    this.createMarkers();
  }

  spawnAll() {
    for (const species of Object.values(SPECIES)) {
      const entries = ALL_SPAWNS[species.id] || [];
      entries.forEach((entry, index) => {
        const root = createV2Creature(species);
        root.name = `${species.id}-${index}`;
        const initialY = getSpawnRootY(species, entry.x, entry.z);
        const scale = displayScaleFor(species, index);
        root.scale.setScalar(scale);
        const rotationY = (index * 2.11 + entry.phase) % PI2;
        root.position.set(entry.x, initialY, entry.z);
        root.rotation.y = rotationY;
        this.group.add(root);
        const fish = {
          id: `${species.id}-${index}`,
          species,
          root,
          entry,
          baseScale: scale,
          initial: {
            x: entry.x,
            z: entry.z,
            y: initialY,
            rotationY,
          },
          lastX: entry.x,
          lastZ: entry.z,
          heading: rotationY,
          caught: false,
          catching: false,
          catchAge: 0,
          catchStartY: initialY,
          seed: entry.phase + index * 0.77,
          baseDepth: initialY,
          wakePhase: Math.random() * PI2,
        };
        root.userData.fish = fish;
        this.fish.push(fish);
        if (species.kind === 'shell') {
          // 贝类稍稍歪着卧在沙里，朝向更自然。
          root.rotation.z = (index % 2 ? 1 : -1) * 0.05;
        }
      });
    }
  }

  createMarkers() {
    const ringCanvas = document.createElement('canvas');
    ringCanvas.width = 256;
    ringCanvas.height = 256;
    const rc = ringCanvas.getContext('2d');
    rc.clearRect(0, 0, 256, 256);
    const halo = rc.createRadialGradient(128, 128, 44, 128, 128, 124);
    halo.addColorStop(0, 'rgba(255,211,127,.04)');
    halo.addColorStop(0.58, 'rgba(255,211,127,.11)');
    halo.addColorStop(0.82, 'rgba(255,202,110,.2)');
    halo.addColorStop(1, 'rgba(255,202,110,0)');
    rc.fillStyle = halo;
    rc.fillRect(0, 0, 256, 256);
    rc.save();
    rc.translate(128, 128);
    // 外圈暗边让金圈在浅色水面上也清晰
    rc.strokeStyle = 'rgba(36,42,30,.7)';
    rc.lineWidth = 13;
    rc.beginPath();
    rc.arc(0, 0, 89, 0, Math.PI * 2);
    rc.stroke();
    rc.strokeStyle = '#f4cf7c';
    rc.lineWidth = 7;
    rc.beginPath();
    rc.arc(0, 0, 89, 0, Math.PI * 2);
    rc.stroke();
    rc.strokeStyle = 'rgba(255,243,199,.75)';
    rc.lineWidth = 1.6;
    rc.beginPath();
    rc.arc(0, 0, 96, 0, Math.PI * 2);
    rc.stroke();
    rc.fillStyle = '#f7d487';
    for (let i = 0; i < 4; i += 1) {
      const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
      rc.save();
      rc.rotate(a);
      rc.beginPath();
      rc.moveTo(0, -108);
      rc.lineTo(7, -95);
      rc.lineTo(-7, -95);
      rc.closePath();
      rc.fill();
      rc.restore();
    }
    rc.strokeStyle = 'rgba(36,42,30,.6)';
    rc.lineWidth = 4;
    rc.beginPath();
    rc.arc(0, 0, 34, 0, Math.PI * 2);
    rc.stroke();
    rc.strokeStyle = '#f3ce7d';
    rc.lineWidth = 2.5;
    rc.beginPath();
    rc.arc(0, 0, 34, 0, Math.PI * 2);
    rc.stroke();
    rc.fillStyle = 'rgba(248,218,151,.9)';
    rc.beginPath();
    rc.arc(0, 0, 5, 0, Math.PI * 2);
    rc.fill();
    rc.restore();
    const ringTexture = new THREE.CanvasTexture(ringCanvas);
    ringTexture.colorSpace = THREE.SRGBColorSpace;
    ringTexture.anisotropy = 4;
    const ringGeo = new THREE.PlaneGeometry(2.5, 2.5);
    ringGeo.rotateX(-Math.PI / 2);
    const ringMat = new THREE.MeshBasicMaterial({
      map: ringTexture,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      side: THREE.DoubleSide,
      toneMapped: false,
    });
    this.markerRings = new THREE.InstancedMesh(ringGeo, ringMat, MAX_MARKERS);
    this.markerRings.count = 0;
    this.markerRings.frustumCulled = false;
    this.markerRings.renderOrder = 6;
    this.group.add(this.markerRings);

    const positions = new Float32Array(MAX_MARKERS * 3);
    positions.fill(-999);
    const glintGeo = new THREE.BufferGeometry();
    glintGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const diamond = document.createElement('canvas');
    diamond.width = 128;
    diamond.height = 128;
    const dctx = diamond.getContext('2d');
    dctx.clearRect(0, 0, 128, 128);
    const glow = dctx.createRadialGradient(64, 64, 4, 64, 64, 62);
    glow.addColorStop(0, 'rgba(255,236,184,.55)');
    glow.addColorStop(0.7, 'rgba(255,214,130,.08)');
    glow.addColorStop(1, 'rgba(255,214,130,0)');
    dctx.fillStyle = glow;
    dctx.fillRect(0, 0, 128, 128);
    dctx.beginPath();
    dctx.moveTo(64, 17);
    dctx.lineTo(91, 63);
    dctx.lineTo(64, 109);
    dctx.lineTo(37, 63);
    dctx.closePath();
    const diamondFill = dctx.createLinearGradient(40, 20, 86, 108);
    diamondFill.addColorStop(0, '#fff4ce');
    diamondFill.addColorStop(0.45, '#f5d38b');
    diamondFill.addColorStop(1, '#c6974b');
    dctx.fillStyle = diamondFill;
    dctx.fill();
    dctx.strokeStyle = 'rgba(70,49,24,.65)';
    dctx.lineWidth = 2.5;
    dctx.stroke();
    dctx.beginPath();
    dctx.moveTo(64, 30);
    dctx.lineTo(64, 93);
    dctx.strokeStyle = 'rgba(255,251,229,.55)';
    dctx.lineWidth = 1.4;
    dctx.stroke();
    const diamondTexture = new THREE.CanvasTexture(diamond);
    diamondTexture.colorSpace = THREE.SRGBColorSpace;
    const glintMat = new THREE.PointsMaterial({
      map: diamondTexture,
      color: '#fff5d9',
      size: 0.72,
      transparent: true,
      opacity: 0.96,
      depthWrite: false,
      alphaTest: 0.04,
      sizeAttenuation: true,
      blending: THREE.NormalBlending,
      toneMapped: false,
    });
    this.markerGlints = new THREE.Points(glintGeo, glintMat);
    this.markerGlints.frustumCulled = false;
    this.markerGlints.renderOrder = 7;
    this.markerGlints.geometry.setDrawRange(0, 0);
    this.group.add(this.markerGlints);

    this.markerDummy = new THREE.Object3D();
    this.markerPositions = positions;
  }

  setCatchCallback(callback) {
    this.catchCallback = callback;
  }

  configureRecipe(recipe) {
    this.targetSpecies.clear();
    for (const ingredient of recipe.ingredients) {
      if (ingredient.source === 'pond') this.targetSpecies.add(ingredient.species);
    }
    this.remaining.clear();
    this.setMarkersEnabled(false);
  }

  setRemaining(remaining) {
    this.remaining.clear();
    Object.entries(remaining).forEach(([species, count]) => {
      this.remaining.set(species, Math.max(0, count));
    });
  }

  setMarkersEnabled(enabled) {
    this.markersEnabled = enabled;
    if (!enabled) {
      this.markerRings.count = 0;
      this.markerGlints.geometry.setDrawRange(0, 0);
    }
  }

  resetRound() {
    this.elapsed = 0;
    this.fish.forEach((fish) => {
      fish.caught = false;
      fish.catching = false;
      fish.catchAge = 0;
      fish.root.visible = true;
      fish.root.scale.setScalar(fish.baseScale);
      fish.root.position.set(fish.initial.x, fish.initial.y, fish.initial.z);
      fish.root.rotation.set(0, fish.initial.rotationY, fish.species.kind === 'shell' ? 0.05 : 0);
      fish.lastX = fish.initial.x;
      fish.lastZ = fish.initial.z;
      fish.heading = fish.initial.rotationY;
      fish.baseDepth = fish.initial.y;
    });
    this.markerRings.count = 0;
    this.markerGlints.geometry.setDrawRange(0, 0);
  }

  isNeeded(fish) {
    if (!this.targetSpecies.has(fish.species.id)) return false;
    const remaining = this.remaining.has(fish.species.id) ? this.remaining.get(fish.species.id) : 1;
    return remaining > 0;
  }

  isCatchable(fish) {
    return Boolean(fish && !fish.caught && !fish.catching);
  }

  startCatch(fish) {
    if (!this.isCatchable(fish)) return false;
    fish.catching = true;
    fish.catchAge = 0;
    fish.catchStartY = fish.root.position.y;
    if (this.catchCallback) this.catchCallback(fish, fish.species);
    return true;
  }

  finishCatch(fish) {
    fish.catching = false;
    fish.caught = true;
    fish.root.visible = false;
  }

  getCameraDistance(fish, camera) {
    return camera.position.distanceTo(fish.root.position);
  }

  /**
   * 按屏幕投影查找鼠标/手指附近的鱼，鱼本身与其水面标记都可以点中。
   */
  findFishAtScreen(camera, ndc, width, height, { mobile = false, includeNonTarget = true } = {}) {
    let best = null;
    let bestDistance = Infinity;
    const point = new THREE.Vector3();
    for (const fish of this.fish) {
      if (fish.caught || fish.catching || !fish.root.visible) continue;
      if (!includeNonTarget && !this.isNeeded(fish)) continue;
      const sx = fish.root.position.x;
      const sz = fish.root.position.z;
      point.set(sx, fish.root.position.y, sz).project(camera);
      if (point.z < -1 || point.z > 1) continue;
      const px = (point.x * 0.5 + 0.5) * width;
      const py = (-point.y * 0.5 + 0.5) * height;
      // 水面标记比水下鱼体更容易点中，取两者中离手指更近的投影。
      point.set(sx, 0.04, sz).project(camera);
      const surfaceX = (point.x * 0.5 + 0.5) * width;
      const surfaceY = (-point.y * 0.5 + 0.5) * height;
      const threshold = mobile
        ? (fish.species.kind === 'shell' ? 74 : 62)
        : (fish.species.kind === 'shell' ? 52 : 42) + fish.species.length * 4;
      const directDist = Math.hypot(px - (ndc.x * 0.5 + 0.5) * width, py - (-ndc.y * 0.5 + 0.5) * height);
      const surfaceDist = Math.hypot(surfaceX - (ndc.x * 0.5 + 0.5) * width, surfaceY - (-ndc.y * 0.5 + 0.5) * height);
      const screenDist = Math.min(directDist, surfaceDist);
      const cameraDist = camera.position.distanceTo(fish.root.position);
      if (cameraDist > 35) continue;
      let allowedRadius = threshold;
      if (this.isNeeded(fish)) {
        // 金色水纹本身就是一个巨大的可见命中区域，点到圈内即可。
        const markerScale = fish.species.kind === 'shell' ? 0.7 : 0.78 + fish.species.length * 0.12;
        const markerWorldRadius = 1.24 * markerScale;
        const fovRad = (camera.fov * Math.PI) / 180;
        const pxPerMeter = height / (2 * Math.tan(fovRad / 2) * Math.max(1, cameraDist));
        allowedRadius = Math.max(threshold, markerWorldRadius * pxPerMeter * 0.9);
      }
      if (screenDist > allowedRadius) continue;
      const score = screenDist + (cameraDist > 20 ? 20 : 0);
      if (score < bestDistance) {
        bestDistance = score;
        best = fish;
      }
    }
    return best;
  }

  /**
   * 找出视野正前方、捕捞范围内最合适的目标，供「撒网」大按钮和提示使用。
   */
  findTargetInView(camera, range = LAYOUT.netRange) {
    const forward = new THREE.Vector3();
    camera.getWorldDirection(forward);
    let bestNeeded = null;
    let bestNeededScore = Infinity;
    let bestAny = null;
    let bestAnyScore = Infinity;
    const camDir = new THREE.Vector3();
    const projected = new THREE.Vector3();
    for (const fish of this.fish) {
      if (!fish.root.visible || !this.isCatchable(fish)) continue;
      camDir.copy(fish.root.position).sub(camera.position);
      const dist = camDir.length();
      if (dist > range) continue;
      camDir.normalize();
      const dot = forward.dot(camDir);
      if (dot < 0.2) continue;
      projected.copy(fish.root.position).project(camera);
      if (projected.z < -1 || projected.z > 1) continue;
      const centerDist = Math.hypot(projected.x, projected.y);
      const score = centerDist * 9 + dist * 0.08;
      if (this.isNeeded(fish)) {
        if (score < bestNeededScore) {
          bestNeededScore = score;
          bestNeeded = fish;
        }
      } else if (score < bestAnyScore) {
        bestAnyScore = score;
        bestAny = fish;
      }
    }
    // 当前食材优先；如果眼前只有别的水产，也会照常落网。
    return bestNeeded || bestAny;
  }

  findNearestNeeded(camera) {
    let best = null;
    let bestDistance = Infinity;
    for (const fish of this.fish) {
      if (!fish.root.visible || !this.isCatchable(fish) || !this.isNeeded(fish)) continue;
      const dist = camera.position.distanceTo(fish.root.position);
      if (dist < bestDistance) {
        bestDistance = dist;
        best = fish;
      }
    }
    return best ? { fish: best, distance: bestDistance } : null;
  }

  getActiveTargets(camera) {
    if (!this.markersEnabled) return [];
    const grouped = new Map();
    for (const fish of this.fish) {
      if (!fish.root.visible || !this.isCatchable(fish) || !this.isNeeded(fish)) continue;
      if (!grouped.has(fish.species.id)) grouped.set(fish.species.id, []);
      grouped.get(fish.species.id).push(fish);
    }
    const active = [];
    for (const [species, group] of grouped) {
      const remaining = Math.max(1, this.remaining.get(species) || 0);
      group.sort((a, b) => {
        if (!camera) return 0;
        return camera.position.distanceToSquared(a.root.position) - camera.position.distanceToSquared(b.root.position);
      });
      active.push(...group.slice(0, remaining));
    }
    return active.slice(0, MAX_MARKERS);
  }

  updateMarkers(time, camera) {
    const active = this.getActiveTargets(camera);
    const count = active.length;
    if (this.markerRings.count !== count) this.markerRings.count = count;
    const dummy = this.markerDummy;
    const pulse = 1 + Math.sin(time * 2.1) * 0.055;
    for (let i = 0; i < count; i += 1) {
      const fish = active[i];
      const shell = fish.species.kind === 'shell';
      const scale = (shell ? 0.7 : 0.78 + fish.species.length * 0.12) * pulse;
      dummy.position.set(fish.root.position.x, LAYOUT.waterY + 0.045, fish.root.position.z);
      dummy.rotation.set(0, 0, 0);
      dummy.rotation.x = -Math.PI / 2;
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      this.markerRings.setMatrixAt(i, dummy.matrix);
      this.markerPositions[i * 3] = fish.root.position.x;
      this.markerPositions[i * 3 + 1] = LAYOUT.waterY + 0.82 + Math.sin(time * 1.9 + fish.seed) * 0.06;
      this.markerPositions[i * 3 + 2] = fish.root.position.z;
    }
    this.markerRings.instanceMatrix.needsUpdate = true;
    this.markerGlints.geometry.attributes.position.needsUpdate = true;
    this.markerGlints.geometry.setDrawRange(0, count);
    if (this.markerRings.material) {
      this.markerRings.material.opacity = 0.82 + Math.sin(time * 1.9) * 0.12;
    }
  }

  updateVisibility(camera) {
    if (!camera || !Number.isFinite(this.maxRenderedFish)) return;
    if (!this.visibilityCandidates) {
      this.visibilityCandidates = this.fish.map((fish) => ({ fish, distance: 0, needed: false }));
    }
    const candidates = this.visibilityCandidates;
    for (let i = 0; i < candidates.length; i += 1) {
      const candidate = candidates[i];
      const fish = candidate.fish;
      candidate.distance = fish.caught ? Infinity : camera.position.distanceToSquared(fish.root.position);
      candidate.needed = !fish.caught && this.isNeeded(fish);
    }
    candidates.sort((a, b) => a.distance - b.distance);
    let shown = 0;
    for (const candidate of candidates) {
      if (candidate.fish.caught) {
        candidate.fish.root.visible = false;
        continue;
      }
      const visible = candidate.needed || candidate.fish.catching || shown < this.maxRenderedFish;
      if (visible) shown += 1;
      candidate.fish.root.visible = visible;
    }
  }

  update(dt, time, camera) {
    this.simAccumulator += dt;
    this.visibilityAccumulator += dt;
    if (this.visibilityAccumulator >= 0.2) {
      this.visibilityAccumulator = 0;
      this.updateVisibility(camera);
    }
    if (this.simAccumulator < this.updateInterval) return;
    const step = Math.min(0.1, this.simAccumulator);
    this.simAccumulator = 0;
    this.elapsed += step;
    const t = this.elapsed;

    for (const fish of this.fish) {
      if (!fish.root.visible) continue;
      if (fish.mixer) fish.mixer.update(dt);

      if (fish.catching) {
        fish.catchAge += step;
        const progress = clamp(fish.catchAge / 0.72, 0, 1);
        const arc = Math.sin(progress * Math.PI) * 2.25;
        fish.root.position.y = fish.catchStartY + arc + progress * 1.1;
        fish.root.rotation.z = Math.sin(progress * Math.PI * 2) * 0.4;
        fish.root.rotation.x = progress * 0.5;
        const s = fish.baseScale * (1 - progress * 0.62);
        fish.root.scale.setScalar(s);
        if (progress >= 1) this.finishCatch(fish);
        continue;
      }
      if (fish.caught) continue;

      const entry = fish.entry;
      const species = fish.species;
      const motion = species.motion || 'swim';

      if (motion === 'settled') {
        fish.root.position.y = fish.baseDepth + Math.sin(t * 0.8 + fish.seed) * 0.006;
        fish.root.rotation.y = fish.initial.rotationY + Math.sin(t * 0.22 + fish.seed) * 0.04;
        fish.root.rotation.z = (Math.sin(t * 0.6 + fish.seed) * 0.008);
        continue;
      }

      const speedFactor = motion === 'crawl' || motion === 'burrow' ? 0.56 : motion === 'bottom' ? 0.75 : 1;
      const angle = entry.phase + t * entry.speed * speedFactor + Math.sin(t * 0.21 + fish.seed) * 0.24;
      const x = entry.x + Math.cos(angle) * entry.rx;
      const z = entry.z + Math.sin(angle + fish.seed * 0.09) * entry.rz;

      if (motion === 'drift') {
        fish.root.position.set(x, fish.baseDepth + Math.sin(t * 0.7 + fish.seed) * 0.08, z);
        fish.root.rotation.y = fish.initial.rotationY + Math.sin(t * 0.35 + fish.seed) * 0.35;
        fish.root.rotation.z = Math.sin(t * 0.9 + fish.seed) * 0.05;
        const pulse = 1 + Math.sin(t * 1.35 + fish.seed) * 0.07;
        fish.root.scale.setScalar(fish.baseScale * pulse);
        continue;
      }

      const bedY = pondBedHeightAt(x, z);
      let y;
      if (motion === 'bottom' || motion === 'crawl' || motion === 'burrow') {
        y = bedY + clearanceFor(species) + Math.sin(t * 1.35 + fish.seed) * 0.012;
      } else {
        y = fish.baseDepth + Math.sin(t * 1.4 + fish.seed) * 0.045;
        if (species.kind === 'crustacean' && species.form === 'prawn') {
          y += Math.max(0, Math.sin(t * 2.3 + fish.seed)) * 0.08;
        }
      }

      const dx = x - fish.lastX;
      const dz = z - fish.lastZ;
      if (Math.hypot(dx, dz) > 0.00005) {
        const targetHeading = Math.atan2(-dz, dx);
        fish.heading = dampAngle(fish.heading, targetHeading, motion === 'crawl' ? 2.8 : 5.5, step);
      }
      fish.lastX = x;
      fish.lastZ = z;
      fish.root.position.set(x, y, z);
      fish.root.rotation.y = fish.heading;
      fish.root.scale.setScalar(fish.baseScale);
      if (motion === 'crawl' || motion === 'burrow') {
        fish.root.rotation.z = fish.initial.rotationY * 0 + Math.sin(t * 1.3 + fish.seed) * 0.028;
      } else if (species.kind === 'fish') {
        fish.root.rotation.z = Math.sin(t * 1.8 + fish.seed) * 0.035;
        fish.root.rotation.x = Math.sin(t * 0.72 + fish.seed) * 0.025;
      } else if (species.kind === 'crustacean') {
        fish.root.rotation.z = Math.sin(t * 1.7 + fish.seed) * 0.03;
        fish.root.rotation.x = Math.sin(t * 0.8 + fish.seed) * 0.025;
      } else {
        fish.root.rotation.z = Math.sin(t * 0.9 + fish.seed) * 0.045;
      }
    }

    this.updateMarkers(time, camera);
  }

  async loadExternalFishAssets() {
    try {
      this.externalFishCount = await applyPaprikaFishToSystem(this);
      return this.externalFishCount;
    } catch (error) {
      console.warn('精选鱼类资产未加载，继续使用程序化模型：', error);
      return 0;
    }
  }

  getSpeciesCount() {
    return this.fish.reduce((acc, fish) => {
      acc[fish.species.id] = (acc[fish.species.id] || 0) + 1;
      return acc;
    }, {});
  }
}
