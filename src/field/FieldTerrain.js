import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { FIELD, FIELD_CROPS } from './FieldConfig.js';
import { PI2, SeededRandom, makeCanvasTexture } from '../utils.js';

const WIND = { value: 0 };

function addWind(material, amount = 0.05) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = WIND;
    shader.uniforms.uWindAmount = { value: amount };
    shader.vertexShader = `uniform float uWindTime;\nuniform float uWindAmount;\n${shader.vertexShader}`;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      /* glsl */ `
        #include <begin_vertex>
        #ifdef USE_INSTANCING
          float p = instanceMatrix[3].x * 0.37 + instanceMatrix[3].z * 0.23;
          transformed.x += sin(uWindTime * 0.85 + p) * uWindAmount * max(position.y, 0.0);
          transformed.z += cos(uWindTime * 0.63 + p) * uWindAmount * 0.35 * max(position.y, 0.0);
        #endif
      `,
    );
  };
  material.customProgramCacheKey = () => `field-terrain-wind-${amount}`;
  return material;
}

function bladeGeometry(height, width, bend, segments = 4) {
  const positions = [];
  const uvs = [];
  const indices = [];
  for (let i = 0; i <= segments; i += 1) {
    const t = i / segments;
    const half = (width * (1 - t * 0.85)) / 2;
    positions.push(-half, height * t, bend * t * t, half, height * t, bend * t * t);
    uvs.push(0, t, 1, t);
    if (i < segments) {
      const k = i * 2;
      indices.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function clumpGeometry(height, width, bend, seed) {
  const rng = new SeededRandom(seed);
  const geos = [];
  for (let i = 0; i < 5; i += 1) {
    const g = bladeGeometry(height * rng.range(0.65, 1.2), width * rng.range(0.75, 1.2), bend * rng.range(0.4, 1.4));
    g.rotateY(rng.range(0, PI2));
    g.translate(rng.range(-0.09, 0.09), 0, rng.range(-0.09, 0.09));
    geos.push(g);
  }
  return mergeGeometries(geos, false);
}

const MAP_W = 140;
const MAP_D = 110;
const MAP_RANGE_X = 70;
const MAP_RANGE_Z = 55;

function createFieldTexture() {
  return makeCanvasTexture(2048, 1536, (ctx, w, h) => {
    const sx = w / MAP_W;
    const sz = h / MAP_D;
    const px = (x) => (x + MAP_RANGE_X) * sx;
    const pz = (z) => (z + MAP_RANGE_Z) * sz;
    const rng = new SeededRandom(0xf13d5);

    // 外围田块：色带、树篱和远处农地，让地图有更大的世界。
    ctx.fillStyle = '#7f8d64';
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 46; i += 1) {
      const x = rng.range(-75, 70);
      const z = rng.range(-58, 58);
      const ww = rng.range(8, 26);
      const hh = rng.range(5, 17);
      const colors = ['#a99d5c', '#8a9d5e', '#758a5e', '#b0a16a', '#6f815b', '#9b8a55'];
      ctx.fillStyle = colors[Math.floor(rng.next() * colors.length)];
      ctx.globalAlpha = rng.range(0.25, 0.7);
      ctx.fillRect(px(x), pz(z), ww * sx, hh * sz);
      ctx.globalAlpha = 1;
    }

    // 主田范围草地底层
    ctx.fillStyle = '#6d8259';
    ctx.fillRect(px(-FIELD.bounds.x - 2), pz(-FIELD.bounds.z - 2), (FIELD.bounds.x + 2) * 2 * sx, (FIELD.bounds.z + 2) * 2 * sz);
    for (let i = 0; i < 4500; i += 1) {
      const x = rng.range(-56, 56);
      const z = rng.range(-44, 44);
      ctx.fillStyle = rng.next() > 0.5 ? 'rgba(53,72,44,.08)' : 'rgba(222,205,145,.06)';
      ctx.beginPath();
      ctx.arc(px(x), pz(z), rng.range(0.8, 4.4), 0, PI2);
      ctx.fill();
    }

    const drawHorizontalPath = (centerZ, width) => {
      ctx.strokeStyle = '#b4a17b';
      ctx.lineWidth = width * sz;
      ctx.lineCap = 'butt';
      ctx.beginPath();
      ctx.moveTo(px(-54), pz(centerZ));
      ctx.lineTo(px(54), pz(centerZ));
      ctx.stroke();
      // 车辙和碎石
      ctx.strokeStyle = 'rgba(93,74,51,.28)';
      ctx.lineWidth = 1.5;
      for (const offset of [-width * 0.18, width * 0.18]) {
        ctx.beginPath();
        ctx.moveTo(px(-54), pz(centerZ + offset));
        ctx.lineTo(px(54), pz(centerZ + offset));
        ctx.stroke();
      }
    };
    const drawVerticalPath = (centerX, width, z1 = 24, z2 = -39) => {
      ctx.strokeStyle = '#b4a17b';
      ctx.lineWidth = width * sx;
      ctx.beginPath();
      ctx.moveTo(px(centerX), pz(z1));
      ctx.lineTo(px(centerX), pz(z2));
      ctx.stroke();
      ctx.strokeStyle = 'rgba(93,74,51,.24)';
      ctx.lineWidth = 1.5;
      for (const offset of [-width * 0.18, width * 0.18]) {
        ctx.beginPath();
        ctx.moveTo(px(centerX + offset), pz(z1));
        ctx.lineTo(px(centerX + offset), pz(z2));
        ctx.stroke();
      }
    };

    // 田埂路：五排田垄之间留出横路，中央一条主路，东西各有支路。
    for (const z of [-29, -15, -1, 13, 26]) drawHorizontalPath(z, 3.2);
    for (const x of [-39, -26, -13, 0, 13, 26, 39]) drawVerticalPath(x, 1.9, 27, -41);

    // 南岸打谷场和农具棚前的空地
    ctx.fillStyle = '#9c8a67';
    ctx.fillRect(px(-43), pz(33), 22 * sx, 8 * sz);
    ctx.fillRect(px(-7), pz(33), 27 * sx, 7 * sz);

    // 灌溉渠的土床
    ctx.fillStyle = '#524d3e';
    ctx.fillRect(px(-54), pz(29.2), 108 * sx, 3.6 * sz);
    ctx.strokeStyle = '#8c7959';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(px(-54), pz(29.1));
    ctx.lineTo(px(54), pz(29.1));
    ctx.moveTo(px(-54), pz(32.9));
    ctx.lineTo(px(54), pz(32.9));
    ctx.stroke();

    // 每块田的土壤和垄沟。作物本体由 FieldCrops 单独实例化。
    for (const crop of FIELD_CROPS) {
      const { x, z } = crop.plotCenter;
      const x0 = px(x - FIELD.plot.width / 2);
      const z0 = pz(z - FIELD.plot.depth / 2);
      const ww = FIELD.plot.width * sx;
      const hh = FIELD.plot.depth * sz;
      const isRice = crop.id === 'rice';
      ctx.fillStyle = isRice ? '#4a5148' : crop.group === '谷物' || crop.group === '油料' || crop.group === '糖料' ? '#735c42' : '#66533e';
      ctx.fillRect(x0, z0, ww, hh);
      ctx.strokeStyle = isRice ? '#6f7358' : '#8b7150';
      ctx.lineWidth = 3;
      ctx.strokeRect(x0 + 1.5, z0 + 1.5, ww - 3, hh - 3);

      // 垄沟方向沿 z，密集的横线让田块看起来被整过。
      ctx.strokeStyle = isRice ? 'rgba(28,40,29,.28)' : 'rgba(36,28,20,.25)';
      ctx.lineWidth = 1.2;
      for (let row = 0; row < 18; row += 1) {
        const t = (row + 0.5) / 18;
        ctx.beginPath();
        ctx.moveTo(x0 + 5, z0 + hh * t);
        ctx.lineTo(x0 + ww - 5, z0 + hh * t);
        ctx.stroke();
      }
      if (isRice) {
        ctx.fillStyle = 'rgba(58,93,85,.28)';
        ctx.fillRect(x0 + 8, z0 + 8, ww - 16, hh - 16);
      }
    }

    // 路边和地头的碎草与落穗
    for (let i = 0; i < 1800; i += 1) {
      const x = rng.range(-54, 54);
      const z = rng.range(-42, 42);
      const inPlot = FIELD_CROPS.some((crop) => Math.abs(x - crop.plotCenter.x) < 6.0 && Math.abs(z - crop.plotCenter.z) < 5.4);
      if (inPlot) continue;
      ctx.fillStyle = rng.next() > 0.55 ? 'rgba(53,70,42,.16)' : 'rgba(215,195,135,.12)';
      ctx.beginPath();
      ctx.ellipse(px(x), pz(z), rng.range(0.7, 2.5), rng.range(0.5, 1.7), rng.range(0, PI2), 0, PI2);
      ctx.fill();
    }

    // 田埂边缘的暗线
    ctx.strokeStyle = 'rgba(43,54,36,.28)';
    ctx.lineWidth = 3;
    for (const x of [-51, 51]) {
      ctx.beginPath();
      ctx.moveTo(px(x), pz(-42));
      ctx.lineTo(px(x), pz(42));
      ctx.stroke();
    }
  }, { anisotropy: 8 });
}

function createGrass() {
  const rng = new SeededRandom(0x5ea5f);
  const geo = clumpGeometry(0.55, 0.04, 0.16, 0xabc);
  const mat = new THREE.MeshStandardMaterial({ color: '#7b905c', roughness: 0.96, side: THREE.DoubleSide });
  addWind(mat, 0.06);
  const mesh = new THREE.InstancedMesh(geo, mat, 520);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  let placed = 0;
  let attempts = 0;
  while (placed < 520 && attempts < 5000) {
    attempts += 1;
    const x = rng.range(-52, 52);
    const z = rng.range(-41, 41);
    if (FIELD_CROPS.some((crop) => Math.abs(x - crop.plotCenter.x) < 6.1 && Math.abs(z - crop.plotCenter.z) < 5.5)) continue;
    if (Math.abs(z - FIELD.canal.z) < 2.6) continue;
    if (Math.abs(x) < 1.5 && z > -34 && z < 39) continue;
    dummy.position.set(x, 0, z);
    dummy.rotation.set(0, rng.range(0, PI2), 0);
    const s = rng.range(0.55, 1.2);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    mesh.setMatrixAt(placed, dummy.matrix);
    color.set('#78905c').offsetHSL(rng.range(-0.02, 0.02), rng.range(-0.04, 0.05), rng.range(-0.05, 0.07));
    mesh.setColorAt(placed, color);
    placed += 1;
  }
  mesh.count = placed;
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.receiveShadow = true;
  return mesh;
}

function createPlotBunds() {
  const plots = FIELD_CROPS;
  const geo = new THREE.BoxGeometry(1, 0.16, 0.28);
  const mat = new THREE.MeshStandardMaterial({ color: '#7a674b', roughness: 0.98 });
  const mesh = new THREE.InstancedMesh(geo, mat, plots.length * 4);
  const dummy = new THREE.Object3D();
  let i = 0;
  for (const crop of plots) {
    const { x, z } = crop.plotCenter;
    const w = FIELD.plot.width;
    const d = FIELD.plot.depth;
    for (const [cx, cz, sx, sz, ry] of [
      [x, z - d / 2, w, 1, 0],
      [x, z + d / 2, w, 1, 0],
      [x - w / 2, z, d, 1, Math.PI / 2],
      [x + w / 2, z, d, 1, Math.PI / 2],
    ]) {
      dummy.position.set(cx, 0.08, cz);
      dummy.rotation.set(0, ry, 0);
      dummy.scale.set(sx, 1, sz);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      i += 1;
    }
  }
  mesh.instanceMatrix.needsUpdate = true;
  mesh.receiveShadow = true;
  return mesh;
}

function createWater() {
  const group = new THREE.Group();
  group.name = 'field-water';
  const material = new THREE.MeshPhysicalMaterial({
    color: '#567f7a',
    roughness: 0.18,
    metalness: 0.04,
    transparent: true,
    opacity: 0.76,
    depthWrite: false,
    clearcoat: 0.55,
    clearcoatRoughness: 0.2,
  });
  const rippleMaterials = [];
  const makeRipple = (x, z, rx, rz, amount, seed) => {
    const mat = new THREE.MeshBasicMaterial({ color: '#e3ecd0', transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide });
    rippleMaterials.push({ mat, seed, amount, rx, rz });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.94, 1, 40), mat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x, 0.08, z);
    group.add(ring);
  };
  // 水稻田水面
  const rice = FIELD_CROPS.find((crop) => crop.id === 'rice');
  const paddy = new THREE.Mesh(new THREE.PlaneGeometry(FIELD.plot.width - 1.2, FIELD.plot.depth - 1.1), material);
  paddy.rotation.x = -Math.PI / 2;
  paddy.position.set(rice.plotCenter.x, 0.055, rice.plotCenter.z);
  group.add(paddy);
  for (let i = 0; i < 4; i += 1) makeRipple(rice.plotCenter.x + Math.cos(i * 1.7) * 2, rice.plotCenter.z + Math.sin(i * 1.3) * 1.5, 1, 1, 0.6, i);

  // 灌溉渠水面
  const canal = new THREE.Mesh(new THREE.PlaneGeometry(FIELD.canal.length, FIELD.canal.width), material.clone());
  canal.rotation.x = -Math.PI / 2;
  canal.position.set(0, 0.045, FIELD.canal.z);
  group.add(canal);

  return {
    group,
    update(time) {
      for (const ripple of rippleMaterials) {
        const t = (time * 0.12 + ripple.seed * 0.23) % 1;
        ripple.mat.opacity = (1 - t) * 0.17;
        const child = group.children.find((c) => c.material === ripple.mat);
        if (child) child.scale.setScalar(0.4 + t * 2.4);
      }
      material.envMapIntensity = 0.9 + Math.sin(time * 0.3) * 0.06;
      canal.material.envMapIntensity = 0.9 + Math.sin(time * 0.23) * 0.05;
    },
  };
}

export function createFieldTerrain() {
  const group = new THREE.Group();
  group.name = 'field-terrain';
  const texture = createFieldTexture();
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(MAP_W, MAP_D),
    new THREE.MeshStandardMaterial({ map: texture, color: '#dfe4c7', roughness: 1, metalness: 0 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  group.add(ground);

  group.add(createPlotBunds());
  group.add(createGrass());
  const water = createWater();
  group.add(water.group);

  return {
    group,
    water,
    update(time) {
      WIND.value = time;
      water.update(time);
    },
  };
}
