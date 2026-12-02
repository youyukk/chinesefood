import * as THREE from 'three';
import { FIELD, FIELD_CROPS } from './FieldConfig.js';
import { buildCropGeometry, setFieldCropWind } from './FieldCropModels.js';
import { SeededRandom, PI2 } from '../utils.js';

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
};

/**
 * 每块作物田只用一个 InstancedMesh；一株/一簇植物在几何层合并。
 * 风动在材质顶点着色器里完成，不逐株更新 transform。
 */
export class FieldCrops {
  constructor(scene, { mobile = false } = {}) {
    this.scene = scene;
    this.mobile = mobile;
    this.density = mobile ? 0.64 : 1;
    this.group = new THREE.Group();
    this.group.name = 'field-crops';
    this.scene.add(this.group);
    this.crops = [];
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
      mesh.castShadow = true;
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
      for (let r = 0; r < rows; r += 1) {
        for (let c = 0; c < cols; c += 1) {
          const x = x0 + c * stepX + rng.range(-0.08, 0.08);
          const z = z0 + r * stepZ + rng.range(-0.08, 0.08);
          const scale = rng.range(0.82, 1.16) * (crop.id === 'corn' || crop.id === 'sugarcane' ? 1 : 1);
          dummy.position.set(x, baseY, z);
          dummy.rotation.set(0, rng.range(0, PI2), 0);
          dummy.scale.set(scale * rng.range(0.92, 1.08), scale * rng.range(0.9, 1.14), scale * rng.range(0.92, 1.08));
          dummy.updateMatrix();
          mesh.setMatrixAt(index, dummy.matrix);
          tint.setHSL(0, 0, 0.94 + rng.range(-0.04, 0.04));
          mesh.setColorAt(index, tint);
          index += 1;
        }
      }
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.computeBoundingSphere?.();
      this.group.add(mesh);
      this.crops.push({ crop, mesh, planting: cfg, count });
    }
  }

  update(time) {
    setFieldCropWind(time);
  }
}
