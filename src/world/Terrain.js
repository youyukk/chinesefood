import * as THREE from 'three';
import { LAYOUT } from './layout.js';
import {
  SeededRandom,
  PI2,
  createCausticTexture,
  createGroundTexture,
  createSandTexture,
  smoothstep,
} from '../utils.js';

export function bedHeightAt(x, z) {
  const r = Math.sqrt((x / LAYOUT.pond.rx) ** 2 + (z / LAYOUT.pond.rz) ** 2);
  const bowl = 1 - smoothstep(0.06, 1, Math.min(r, 1));
  return -2.18 - bowl * 1.18;
}

function createGroundRing() {
  const segments = 192;
  const rings = 30;
  const innerRx = LAYOUT.pond.rx + 0.2;
  const innerRz = LAYOUT.pond.rz + 0.2;
  const outerRx = 165;
  const outerRz = 130;
  const positions = [];
  const colors = [];
  const uvs = [];
  const indices = [];
  const rng = new SeededRandom(0x0f1e2d3c);

  for (let ri = 0; ri <= rings; ri += 1) {
    const t = Math.pow(ri / rings, 1.6);
    for (let si = 0; si < segments; si += 1) {
      const angle = (si / segments) * PI2;
      const jitter = nearEdgeNoise(angle, ri);
      const rx = innerRx + (outerRx - innerRx) * t;
      const rz = innerRz + (outerRz - innerRz) * t;
      const x = Math.cos(angle) * rx * jitter;
      const z = Math.sin(angle) * rz * jitter;

      const outerR = Math.sqrt((x / LAYOUT.outer.rx) ** 2 + (z / LAYOUT.outer.rz) ** 2);
      const hillRamp = smoothstep(1.0, 1.8, outerR);
      const hill =
        Math.sin(angle * 3.1 + 0.8) * 2.1 +
        Math.sin(x * 0.05 + z * 0.035) * 1.4 +
        Math.sin(angle * 8.2 - 1.6) * 0.7;
      const edgeRipple = ri < 3 ? Math.sin(angle * 12 + ri) * 0.012 : 0;
      const y = LAYOUT.walkY + hillRamp * (hill + 2.4) + edgeRipple;

      positions.push(x, y, z);
      uvs.push(x / 210 + 0.5, z / 210 + 0.5);

      const soil = smoothstep(0.0, 0.06, t) * 0.55 + rng.range(-0.08, 0.08);
      const top = smoothstep(0.4, 1.0, t);
      const base = new THREE.Color('#8d9a70');
      const moss = new THREE.Color('#667953');
      const sand = new THREE.Color('#a99f82');
      const color = base.clone().lerp(moss, top * 0.52 + rng.range(-0.05, 0.09));
      color.lerp(sand, Math.max(0, 0.34 - soil * 0.8));
      colors.push(color.r, color.g, color.b);
    }
  }

  for (let ri = 0; ri < rings; ri += 1) {
    for (let si = 0; si < segments; si += 1) {
      const a = ri * segments + si;
      const b = ri * segments + ((si + 1) % segments);
      const c = (ri + 1) * segments + si;
      const d = (ri + 1) * segments + ((si + 1) % segments);
      indices.push(a, b, c, b, d, c);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

function nearEdgeNoise(angle, ring) {
  if (ring >= 3) return 1;
  const a = 0.012 + ring * 0.005;
  return 1 + Math.sin(angle * 9.1) * a + Math.sin(angle * 17.3 + 1.2) * a * 0.55;
}

function createPondBedGeometry() {
  const segments = 128;
  const rings = 28;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let ri = 0; ri <= rings; ri += 1) {
    const t = ri / rings;
    for (let si = 0; si < segments; si += 1) {
      const angle = (si / segments) * PI2;
      const x = Math.cos(angle) * LAYOUT.pond.rx * t;
      const z = Math.sin(angle) * LAYOUT.pond.rz * t;
      positions.push(x, bedHeightAt(x, z), z);
      uvs.push(x / 55 + 0.5, z / 38 + 0.5);
    }
  }

  for (let ri = 0; ri < rings; ri += 1) {
    for (let si = 0; si < segments; si += 1) {
      const a = ri * segments + si;
      const b = ri * segments + ((si + 1) % segments);
      const c = (ri + 1) * segments + si;
      const d = (ri + 1) * segments + ((si + 1) % segments);
      indices.push(a, b, c, b, d, c);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function createBankRocks() {
  const rng = new SeededRandom(0xa12c9e5b);
  const geo = new THREE.DodecahedronGeometry(1, 0);
  const mat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.96,
    metalness: 0.02,
    flatShading: true,
  });
  const count = 220;
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();

  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * PI2 + rng.range(-0.025, 0.025);
    const outer = i % 4 === 0;
    const rx = LAYOUT.pond.rx + (outer ? 0.75 : 0.15) + rng.range(-0.18, 0.23);
    const rz = LAYOUT.pond.rz + (outer ? 0.75 : 0.15) + rng.range(-0.18, 0.23);
    const x = Math.cos(angle) * rx;
    const z = Math.sin(angle) * rz;
    dummy.position.set(x, LAYOUT.walkY - 0.22 + rng.range(-0.06, 0.02), z);
    dummy.rotation.set(rng.range(-0.6, 0.6), rng.range(0, PI2), rng.range(-0.4, 0.4));
    const size = rng.range(0.18, 0.56) * (i % 7 === 0 ? 1.45 : 1);
    dummy.scale.set(size * rng.range(0.9, 1.8), size * rng.range(0.55, 1.1), size * rng.range(0.9, 1.5));
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    const mossy = rng.next() > 0.55;
    color.set(mossy ? '#737c61' : '#939081').offsetHSL(rng.range(-0.025, 0.025), rng.range(-0.05, 0.03), rng.range(-0.08, 0.07));
    mesh.setColorAt(i, color);
  }
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.name = 'bank-rocks';
  return mesh;
}

function createStonePath() {
  const rng = new SeededRandom(0xc0ffee);
  const geo = new THREE.CylinderGeometry(0.48, 0.56, 0.06, 7);
  geo.rotateY(0.3);
  const mat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.93,
    metalness: 0.01,
    flatShading: true,
  });
  const count = 78;
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.receiveShadow = true;
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  let index = 0;

  // 一条沿塘的碎石路，不是硬铺装，走起来更像山野。
  for (let i = 0; i < 62; i += 1) {
    const angle = (i / 62) * PI2 + rng.range(-0.018, 0.018);
    const rx = LAYOUT.pond.rx + 2.8 + Math.sin(angle * 3.0) * 0.5 + rng.range(-0.22, 0.22);
    const rz = LAYOUT.pond.rz + 2.8 + Math.sin(angle * 2.7) * 0.4 + rng.range(-0.22, 0.22);
    const x = Math.cos(angle) * rx;
    const z = Math.sin(angle) * rz;
    dummy.position.set(x, LAYOUT.walkY + 0.018, z);
    dummy.rotation.set(0, rng.range(0, PI2), 0);
    dummy.scale.set(rng.range(0.55, 1.05), rng.range(0.6, 1.2), rng.range(0.55, 1));
    dummy.updateMatrix();
    mesh.setMatrixAt(index, dummy.matrix);
    color.set('#918f7f').offsetHSL(rng.range(-0.02, 0.02), rng.range(-0.04, 0.02), rng.range(-0.06, 0.08));
    mesh.setColorAt(index, color);
    index += 1;
  }

  // 南侧码头入口再加几块大石阶
  for (let i = 0; i < 16; i += 1) {
    const z = 29.2 + Math.floor(i / 4) * 0.9;
    const x = -3.6 + (i % 4) * 2.4 + rng.range(-0.25, 0.25);
    dummy.position.set(x, LAYOUT.walkY + 0.02, z);
    dummy.rotation.set(0, rng.range(-0.5, 0.5), 0);
    dummy.scale.set(rng.range(0.8, 1.25), rng.range(0.6, 1.2), rng.range(0.8, 1.25));
    dummy.updateMatrix();
    mesh.setMatrixAt(index, dummy.matrix);
    color.set('#939080').offsetHSL(0, rng.range(-0.02, 0.03), rng.range(-0.05, 0.06));
    mesh.setColorAt(index, color);
    index += 1;
  }

  mesh.count = index;
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.name = 'stone-path';
  return mesh;
}

export function createTerrain() {
  const group = new THREE.Group();
  group.name = 'terrain';

  const groundTexture = createGroundTexture();
  const groundMaterial = new THREE.MeshStandardMaterial({
    map: groundTexture,
    vertexColors: true,
    color: '#d2d0b1',
    roughness: 0.98,
    metalness: 0,
  });
  const ground = new THREE.Mesh(createGroundRing(), groundMaterial);
  ground.receiveShadow = true;
  group.add(ground);

  const sandTexture = createSandTexture();
  const bedMaterial = new THREE.MeshStandardMaterial({
    map: sandTexture,
    color: '#7b7659',
    roughness: 1,
    metalness: 0,
  });
  const bedGeometry = createPondBedGeometry();
  const bed = new THREE.Mesh(bedGeometry, bedMaterial);
  bed.receiveShadow = true;
  group.add(bed);

  const causticGeometry = bedGeometry.clone();
  const causticTexture = createCausticTexture();
  const causticMaterial = new THREE.MeshBasicMaterial({
    map: causticTexture,
    transparent: true,
    opacity: 0.26,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    color: '#dce8ca',
  });
  const caustics = new THREE.Mesh(causticGeometry, causticMaterial);
  caustics.position.y = 0.035;
  caustics.renderOrder = 1;
  group.add(caustics);

  group.add(createBankRocks());
  group.add(createStonePath());

  return {
    group,
    bed,
    bedHeightAt,
    update(time) {
      causticTexture.offset.x = Math.sin(time * 0.012) * 0.08 + time * 0.004;
      causticTexture.offset.y = Math.cos(time * 0.01) * 0.06 + time * 0.003;
    },
  };
}
