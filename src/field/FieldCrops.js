import * as THREE from 'three';
import { FIELD, FIELD_CROPS } from './FieldConfig.js';
import { buildCropGeometry, setFieldCropWind } from './FieldCropModels.js';
import { SeededRandom, PI2, makeCanvasTexture } from '../utils.js';

const PLANTING = {
  wheat: { sx: 1.02, sz: 0.74, wind: 1.0 },
  rice: { sx: 1.0, sz: 0.76, baseY: 0.045, wind: 1.0 },
  corn: { sx: 1.28, sz: 1.04, wind: 0.72 },
  sugarcane: { sx: 1.34, sz: 1.1, wind: 0.6 },
  sorghum: { sx: 1.36, sz: 1.12, wind: 0.72 },
  rapeseed: { sx: 1.1, sz: 0.88, wind: 0.9 },
  soybean: { sx: 1.05, sz: 0.87, wind: 0.85 },
  peanut: { sx: 0.92, sz: 0.76, wind: 0.75 },
  sesame: { sx: 0.98, sz: 0.8, wind: 0.85 },
  garlic: { sx: 0.72, sz: 0.58, wind: 0.75 },
  ginger: { sx: 0.95, sz: 0.78, wind: 0.75 },
  scallion: { sx: 0.72, sz: 0.6, wind: 0.9 },
  chili: { sx: 0.98, sz: 0.82, wind: 0.78 },
  radish: { sx: 0.92, sz: 0.76, wind: 0.7 },
  cabbage: { sx: 1.12, sz: 0.94, wind: 0.55 },
  'sweet-potato': { sx: 0.98, sz: 0.82, wind: 0.68 },
  potato: { sx: 0.95, sz: 0.8, wind: 0.7 },
  taro: { sx: 1.28, sz: 1.08, wind: 0.6 },
  tomato: { sx: 1.18, sz: 1.02, wind: 0.66 },
  apple: { sx: 2.8, sz: 2.55, wind: 0.3 },
  pineapple: { sx: 1.55, sz: 1.4, wind: 0.35 },
  cucumber: { sx: 1.25, sz: 1.1, wind: 0.62 },
  eggplant: { sx: 1.2, sz: 1.05, wind: 0.56 },
  pumpkin: { sx: 2.5, sz: 2.2, wind: 0.34 },
  'winter-melon': { sx: 2.7, sz: 2.45, wind: 0.32 },
  loofah: { sx: 1.35, sz: 1.2, wind: 0.58 },
  'bitter-melon': { sx: 1.3, sz: 1.15, wind: 0.55 },
  'green-bean': { sx: 0.95, sz: 0.82, wind: 0.72 },
  pea: { sx: 0.9, sz: 0.78, wind: 0.72 },
  carrot: { sx: 0.8, sz: 0.68, wind: 0.6 },
  onion: { sx: 0.72, sz: 0.62, wind: 0.6 },
  celery: { sx: 0.95, sz: 0.82, wind: 0.7 },
  lettuce: { sx: 0.92, sz: 0.8, wind: 0.45 },
  spinach: { sx: 0.8, sz: 0.7, wind: 0.48 },
  strawberry: { sx: 0.88, sz: 0.76, wind: 0.45 },
  grape: { sx: 2.9, sz: 2.5, wind: 0.28 },
  pear: { sx: 2.9, sz: 2.6, wind: 0.3 },
  peach: { sx: 2.8, sz: 2.5, wind: 0.3 },
  bamboo: { sx: 1.1, sz: 0.95, wind: 0.5 },
  mushroom: { sx: 0.78, sz: 0.68, wind: 0.25 },
};

/**
 * 每块作物田只用一个 InstancedMesh；一株/一簇植物在几何层合并。
 * 风动在材质顶点着色器里完成，不逐株更新 transform。
 */
export class FieldCrops {
  constructor(scene, { mobile = false } = {}) {
    this.scene = scene;
    this.mobile = mobile;
    this.density = mobile ? 0.58 : 1;
    this.group = new THREE.Group();
    this.group.name = 'field-crops';
    this.scene.add(this.group);
    this.crops = [];
    this.cropMeshes = [];
    this.highlights = [];
    this.highlightTexture = makeCanvasTexture(64, 64, (ctx, w, h) => {
      const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
      g.addColorStop(0, 'rgba(255,235,150,.95)');
      g.addColorStop(0.38, 'rgba(255,207,95,.45)');
      g.addColorStop(1, 'rgba(255,190,70,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    });
    this.highlightMaterial = new THREE.MeshBasicMaterial({
      color: '#ffe27a', transparent: true, opacity: 0.9, depthWrite: false,
      blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    });
    this.build();
  }

  build() {
    for (const crop of FIELD_CROPS) {
      const proto = buildCropGeometry(crop.id);
      if (!proto) continue;
      const cfg = PLANTING[crop.id] || { sx: 1, sz: 1, wind: 1 };
      const usableW = FIELD.plot.width - 1.2;
      const usableD = FIELD.plot.depth - 1.05;
      const densityFactor = 1 / Math.sqrt(this.density);
      const cols = Math.max(2, Math.floor(usableW / (cfg.sx * densityFactor)));
      const rows = Math.max(2, Math.floor(usableD / (cfg.sz * densityFactor)));
      const count = cols * rows;
      const mesh = new THREE.InstancedMesh(proto.geometry, proto.material, count);
      mesh.name = `crop-${crop.id}`;
      // 田里作物数量大，主渲染已经足够；不再让 40 种作物全部进入阴影 pass。
      mesh.castShadow = false;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;

      const rng = new SeededRandom(0x51a7 + crop.order * 7919);
      const dummy = new THREE.Object3D();
      const tint = new THREE.Color();
      let index = 0;
      const stepX = usableW / cols;
      const stepZ = usableD / rows;
      const x0 = crop.plotCenter.x - usableW / 2 + stepX / 2;
      const z0 = crop.plotCenter.z - usableD / 2 + stepZ / 2;
      const baseY = cfg.baseY ?? 0.02;
      const instanceMatrices = [];
      const positions = [];
      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          const x = x0 + c * stepX + rng.range(-0.08, 0.08);
          const z = z0 + r * stepZ + rng.range(-0.08, 0.08);
          const scale = rng.range(0.82, 1.16);
          dummy.position.set(x, baseY, z);
          dummy.rotation.set(0, rng.range(0, PI2), 0);
          dummy.scale.set(scale * rng.range(0.92, 1.08), scale * rng.range(0.9, 1.14), scale * rng.range(0.92, 1.08));
          dummy.updateMatrix();
          mesh.setMatrixAt(index, dummy.matrix);
          instanceMatrices.push(dummy.matrix.clone());
          positions.push(new THREE.Vector3(x, baseY + (proto.geometry.boundingSphere?.radius ?? 0.4) * 0.5, z));
          tint.setHSL(0, 0, 0.94 + rng.range(-0.04, 0.04));
          mesh.setColorAt(index, tint);
          index += 1;
        }
      }
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.computeBoundingSphere?.();
      mesh.userData.cropEntry = null;
      const entry = { crop, mesh, planting: cfg, count, instanceMatrices, positions, harvested: new Set(), highlighted: null };
      mesh.userData.cropEntry = entry;
      this.group.add(mesh);
      this.cropMeshes.push(mesh);
      this.crops.push(entry);
    }
  }

  /**
   * 从屏幕射线里挑一株作物。果实/植株都在同一个实例上，
   * 抓到哪一株，就只让那一株从田里消失。
   */
  pick(raycaster) {
    const hits = raycaster.intersectObjects(this.cropMeshes, false);
    for (const hit of hits) {
      const entry = hit.object.userData.cropEntry;
      if (!entry || hit.instanceId == null || entry.harvested.has(hit.instanceId)) continue;
      return { entry, instanceId: hit.instanceId, point: entry.positions[hit.instanceId]?.clone(), distance: hit.distance };
    }
    return null;
  }

  highlight(entry, instanceId, duration = 0.72) {
    if (!entry || entry.highlighted) return null;
    const matrix = entry.instanceMatrices[instanceId];
    if (!matrix) return null;
    const group = new THREE.Group();
    const overlay = new THREE.Mesh(entry.mesh.geometry, this.highlightMaterial.clone());
    overlay.matrixAutoUpdate = false;
    overlay.matrix.copy(matrix);
    overlay.renderOrder = 4;
    group.add(overlay);
    const position = entry.positions[instanceId];
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.2, 0.29, 18),
      new THREE.MeshBasicMaterial({ color: '#ffe09a', transparent: true, opacity: 0.72, side: THREE.DoubleSide, depthWrite: false }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(position.x, 0.065, position.z);
    group.add(ring);
    const light = new THREE.PointLight('#ffd36f', 2.8, 4.2, 2);
    light.position.set(position.x, 1.45, position.z);
    group.add(light);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: this.highlightTexture, color: '#ffe39a', transparent: true,
      opacity: 0.72, depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    glow.position.set(position.x, Math.max(0.7, position.y + 0.4), position.z);
    glow.scale.set(1.45, 1.45, 1);
    group.add(glow);
    group.userData = { life: duration, maxLife: duration, overlay, ring, light, glow };
    this.group.add(group);
    this.highlights.push(group);
    entry.highlighted = group;
    return group;
  }

  refreshHighlight(entry, instanceId, duration = 1.0) {
    if (!entry || entry.harvested.has(instanceId)) return null;
    if (entry.highlighted) {
      entry.highlighted.userData.life = duration;
      entry.highlighted.userData.maxLife = duration;
      return entry.highlighted;
    }
    return this.highlight(entry, instanceId, duration);
  }

  fadeHighlight(entry, duration = 0.16) {
    if (entry?.highlighted) {
      entry.highlighted.userData.life = Math.min(entry.highlighted.userData.life, duration);
      entry.highlighted.userData.maxLife = Math.max(entry.highlighted.userData.maxLife, duration);
    }
  }

  harvest(entry, instanceId) {
    if (!entry || entry.harvested.has(instanceId)) return false;
    const zero = new THREE.Matrix4().makeScale(0, 0, 0);
    entry.mesh.setMatrixAt(instanceId, zero);
    entry.mesh.instanceMatrix.needsUpdate = true;
    entry.harvested.add(instanceId);
    // 高亮残影保留完整时长，让“金色闪一下、作物随即不见”的反馈读得清。
    return true;
  }

  updateHighlights(dt) {
    for (let i = this.highlights.length - 1; i >= 0; i -= 1) {
      const group = this.highlights[i];
      group.userData.life -= dt;
      const t = Math.max(0, group.userData.life / group.userData.maxLife);
      group.userData.overlay.material.opacity = 0.16 + t * 0.56;
      group.userData.ring.material.opacity = 0.18 + t * 0.55;
      group.userData.ring.scale.setScalar(1 + (1 - t) * 0.25);
      group.userData.light.intensity = 1.8 + t * 1.8;
      group.userData.glow.material.opacity = 0.2 + t * 0.62;
      group.userData.glow.scale.setScalar(1.2 + (1 - t) * 0.55);
      if (group.userData.life <= 0) {
        group.traverse((obj) => {
          if (obj.isMesh) obj.material.dispose?.();
        });
        this.group.remove(group);
        this.highlights.splice(i, 1);
        for (const entry of this.crops) {
          if (entry.highlighted === group) entry.highlighted = null;
        }
      }
    }
  }

  update(time, dt = 0) {
    setFieldCropWind(time);
    this.updateHighlights(dt);
  }
}
