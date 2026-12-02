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
import { groundHeightAt, pondBedHeightAt } from './terrainMath.js';

function createGroundRing() {
  const segments = 200;
  const rings = 38;
  const innerRx = LAYOUT.pond.rx;
  const innerRz = LAYOUT.pond.rz;
  const outerRx = 168;
  const outerRz = 132;
  const positions = [];
  const colors = [];
  const uvs = [];
  const indices = [];
  const rng = new SeededRandom(0x0f1e2d3c);

  for (let ri = 0; ri <= rings; ri += 1) {
    const t = Math.pow(ri / rings, 1.72);
    for (let si = 0; si < segments; si += 1) {
      const angle = (si / segments) * PI2;
      const rx = innerRx + (outerRx - innerRx) * t;
      const rz = innerRz + (outerRz - innerRz) * t;
      const x = Math.cos(angle) * rx;
      const z = Math.sin(angle) * rz;

      const outerR = Math.sqrt((x / LAYOUT.outer.rx) ** 2 + (z / LAYOUT.outer.rz) ** 2);
      const hillRamp = smoothstep(1.0, 1.8, outerR);
      const hills =
        Math.sin(angle * 3.1 + 0.8) * 2.3 +
        Math.sin(x * 0.05 + z * 0.035) * 1.5 +
        Math.sin(angle * 8.2 - 1.6) * 0.7;
      const y = groundHeightAt(x, z) + hillRamp * (hills + 2.0);

      positions.push(x, y, z);
      uvs.push(x / 210 + 0.5, z / 210 + 0.5);

      const pondR = Math.sqrt((x / innerRx) ** 2 + (z / innerRz) ** 2);
      const shore = 1 - smoothstep(1.02, 1.2, pondR);
      const mossy = smoothstep(1.18, 1.7, pondR);
      const base = new THREE.Color('#b3c386');
      const grass = new THREE.Color('#7f9b66');
      const sand = new THREE.Color('#d1c399');
      const mud = new THREE.Color('#8f8b6c');
      const color = base.clone().lerp(grass, mossy * 0.58 + rng.range(-0.07, 0.1));
      color.lerp(sand, shore * 0.76);
      color.lerp(mud, Math.max(0, 0.16 - shore * 0.4));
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

function createPondBedGeometry() {
  const segments = 144;
  const rings = 32;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let ri = 0; ri <= rings; ri += 1) {
    const t = ri / rings;
    for (let si = 0; si < segments; si += 1) {
      const angle = (si / segments) * PI2;
      const x = Math.cos(angle) * LAYOUT.pond.rx * t;
      const z = Math.sin(angle) * LAYOUT.pond.rz * t;
      positions.push(x, pondBedHeightAt(x, z), z);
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
    roughness: 0.94,
    metalness: 0.02,
    flatShading: true,
  });
  const count = 185;
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();

  for (let i = 0; i < count; i += 1) {
    const angle = (i / count) * PI2 + rng.range(-0.045, 0.045);
    const radiusFactor = rng.next() < 0.25 ? rng.range(0.94, 0.99) : rng.range(1.005, 1.095);
    const x = Math.cos(angle) * LAYOUT.pond.rx * radiusFactor;
    const z = Math.sin(angle) * LAYOUT.pond.rz * radiusFactor;
    const size = rng.range(0.14, 0.48) * (i % 9 === 0 ? 1.8 : 1);
    const groundY = groundHeightAt(x, z);
    dummy.position.set(x, groundY + size * 0.2, z);
    dummy.rotation.set(rng.range(-0.4, 0.4), rng.range(0, PI2), rng.range(-0.3, 0.3));
    dummy.scale.set(
      size * rng.range(1.0, 1.9),
      size * rng.range(0.5, 1.05),
      size * rng.range(1.0, 1.7),
    );
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    color.set(rng.next() > 0.45 ? '#8f9580' : '#a3a48c').offsetHSL(rng.range(-0.025, 0.03), rng.range(-0.06, 0.03), rng.range(-0.05, 0.1));
    mesh.setColorAt(i, color);
  }
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.name = 'bank-rocks';
  return mesh;
}

export function createTerrain() {
  const group = new THREE.Group();
  group.name = 'terrain';

  const groundTexture = createGroundTexture();
  const groundMaterial = new THREE.MeshStandardMaterial({
    map: groundTexture,
    vertexColors: true,
    color: '#ffffff',
    roughness: 0.96,
    metalness: 0,
  });
  const ground = new THREE.Mesh(createGroundRing(), groundMaterial);
  ground.receiveShadow = true;
  ground.name = 'grassy-shore';
  group.add(ground);

  const sandTexture = createSandTexture();
  const bedMaterial = new THREE.MeshStandardMaterial({
    map: sandTexture,
    color: '#82846b',
    roughness: 1,
    metalness: 0,
  });
  const bedGeometry = createPondBedGeometry();
  const bed = new THREE.Mesh(bedGeometry, bedMaterial);
  bed.receiveShadow = true;
  bed.name = 'pond-bed';
  group.add(bed);

  const causticGeometry = bedGeometry.clone();
  const causticTexture = createCausticTexture();
  const causticMaterial = new THREE.MeshBasicMaterial({
    map: causticTexture,
    transparent: true,
    opacity: 0.06,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    color: '#e8f0d4',
  });
  const caustics = new THREE.Mesh(causticGeometry, causticMaterial);
  caustics.position.y = 0.025;
  caustics.renderOrder = 1;
  group.add(caustics);

  group.add(createBankRocks());

  return {
    group,
    bed,
    update(time) {
      causticTexture.offset.x = Math.sin(time * 0.012) * 0.08 + time * 0.004;
      causticTexture.offset.y = Math.cos(time * 0.01) * 0.06 + time * 0.003;
    },
  };
}
