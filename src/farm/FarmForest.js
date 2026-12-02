import * as THREE from 'three';
import { FARM } from './FarmConfig.js';
import { PI2, SeededRandom } from '../utils.js';

function createTrees() {
  const rng = new SeededRandom(0x0f07e57);
  const trees = [];
  // 近林墙更密，外圈更高，形成没有山的天际线。
  for (let i = 0; i < 74; i += 1) {
    const a = (i / 74) * PI2 + rng.range(-0.035, 0.035);
    const r = rng.range(FARM.forestInner + 1.5, 52);
    trees.push({
      x: Math.cos(a) * r,
      z: Math.sin(a) * r,
      s: rng.range(0.9, 1.42),
    });
  }
  for (let i = 0; i < 46; i += 1) {
    const a = rng.range(0, PI2);
    const r = rng.range(50, FARM.forestOuter);
    trees.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, s: rng.range(1.1, 1.8) });
  }
  // 林缘几棵低矮的幼树，让边界不是一条整齐的树墙。
  for (let i = 0; i < 24; i += 1) {
    const a = rng.range(0, PI2);
    const r = rng.range(FARM.forestInner - 0.5, FARM.forestInner + 5);
    trees.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, s: rng.range(0.42, 0.78) });
  }

  const trunkGeo = new THREE.CylinderGeometry(0.7, 1, 1, 7);
  trunkGeo.translate(0, 0.5, 0);
  const branchGeo = new THREE.CylinderGeometry(0.24, 1, 1, 6);
  branchGeo.translate(0, 0.5, 0);
  const canopyGeo = new THREE.IcosahedronGeometry(1, 1);

  const trunkMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.96 });
  const canopyMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.93, flatShading: true });
  const trunkPalette = ['#5d4a36', '#6a543c', '#50412f', '#765c42'];
  const leafPalette = ['#2d5a33', '#386b3a', '#457a40', '#568a47', '#6a9852', '#3d6e3c', '#2d5330'];

  const trunks = [];
  const branches = [];
  const canopies = [];
  for (const tree of trees) {
    const h = (5.2 + rng.range(0, 4.1)) * tree.s;
    const radius = (0.19 + rng.range(0, 0.12)) * tree.s;
    trunks.push({
      x: tree.x, z: tree.z, height: h, radius,
      leanX: rng.range(-0.05, 0.05), leanZ: rng.range(-0.05, 0.05),
      color: rng.pick(trunkPalette),
    });
    const branchCount = 2 + Math.floor(rng.next() * 2);
    for (let b = 0; b < branchCount; b += 1) {
      branches.push({
        x: tree.x, y: h * rng.range(0.45, 0.68), z: tree.z,
        length: h * rng.range(0.18, 0.34),
        radius: radius * rng.range(0.32, 0.52),
        angleY: rng.range(0, PI2),
        angleZ: rng.range(0.56, 1.05),
        color: rng.pick(trunkPalette),
      });
    }
    const blobs = 5 + Math.floor(rng.next() * 4);
    for (let b = 0; b < blobs; b += 1) {
      const a = (b / blobs) * PI2 + rng.range(-0.48, 0.48);
      const spread = b === 0 ? 0.08 : rng.range(0.3, 0.82);
      const distance = h * spread * rng.range(0.72, 1.0);
      canopies.push({
        x: tree.x + Math.cos(a) * distance,
        y: h * rng.range(b === 0 ? 0.8 : 0.6, 0.96),
        z: tree.z + Math.sin(a) * distance,
        radius: tree.s * rng.range(1.35, 2.3),
        stretch: rng.range(0.7, 0.98),
        rotation: rng.range(0, PI2),
        color: rng.pick(leafPalette),
      });
    }
  }

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const group = new THREE.Group();
  group.name = 'farm-forest';
  const trunkMesh = new THREE.InstancedMesh(trunkGeo, trunkMat, trunks.length);
  trunks.forEach((t, i) => {
    dummy.position.set(t.x, 0, t.z);
    dummy.rotation.set(t.leanX, rng.range(0, PI2), t.leanZ);
    dummy.scale.set(t.radius, t.height, t.radius);
    dummy.updateMatrix();
    trunkMesh.setMatrixAt(i, dummy.matrix);
    trunkMesh.setColorAt(i, color.set(t.color));
  });
  trunkMesh.instanceMatrix.needsUpdate = true;
  if (trunkMesh.instanceColor) trunkMesh.instanceColor.needsUpdate = true;
  trunkMesh.castShadow = true;
  trunkMesh.receiveShadow = true;
  group.add(trunkMesh);

  const branchMesh = new THREE.InstancedMesh(branchGeo, trunkMat, branches.length);
  branches.forEach((b, i) => {
    dummy.position.set(b.x, b.y, b.z);
    dummy.rotation.set(0, b.angleY, b.angleZ);
    dummy.scale.set(b.radius, b.length, b.radius);
    dummy.updateMatrix();
    branchMesh.setMatrixAt(i, dummy.matrix);
    branchMesh.setColorAt(i, color.set(b.color));
  });
  branchMesh.instanceMatrix.needsUpdate = true;
  if (branchMesh.instanceColor) branchMesh.instanceColor.needsUpdate = true;
  branchMesh.castShadow = true;
  branchMesh.receiveShadow = true;
  group.add(branchMesh);

  const canopyMesh = new THREE.InstancedMesh(canopyGeo, canopyMat, canopies.length);
  canopies.forEach((c, i) => {
    dummy.position.set(c.x, c.y, c.z);
    dummy.rotation.set(rng.range(0, 0.5), c.rotation, rng.range(0, 0.4));
    dummy.scale.set(c.radius * rng.range(0.9, 1.25), c.radius * c.stretch, c.radius * rng.range(0.9, 1.25));
    dummy.updateMatrix();
    canopyMesh.setMatrixAt(i, dummy.matrix);
    canopyMesh.setColorAt(i, color.set(c.color).offsetHSL(rng.range(-0.012, 0.012), rng.range(-0.025, 0.03), rng.range(-0.03, 0.04)));
  });
  canopyMesh.instanceMatrix.needsUpdate = true;
  if (canopyMesh.instanceColor) canopyMesh.instanceColor.needsUpdate = true;
  canopyMesh.castShadow = true;
  canopyMesh.receiveShadow = true;
  group.add(canopyMesh);
  return group;
}

function createForestWall() {
  const group = new THREE.Group();
  group.name = 'farm-forest-wall';
  const layers = [
    { radius: 76, base: 7.5, variance: 4.2, seed: 1.7, bottom: '#283f2c', top: '#4d6c4d', opacity: 1 },
    { radius: 108, base: 11, variance: 6.2, seed: 4.2, bottom: '#506c5a', top: '#7e9881', opacity: 0.62 },
  ];
  for (const layer of layers) {
    const segments = 128;
    const positions = [];
    const colors = [];
    const indices = [];
    const cBottom = new THREE.Color(layer.bottom);
    const cTop = new THREE.Color(layer.top);
    for (let i = 0; i <= segments; i += 1) {
      const a = (i / segments) * Math.PI * 2;
      const h = layer.base
        + Math.sin(a * 5.1 + layer.seed) * layer.variance
        + Math.sin(a * 13.7 + layer.seed * 2.2) * layer.variance * 0.32
        + Math.sin(a * 23.1 + layer.seed * 4.1) * layer.variance * 0.12;
      const x = Math.cos(a) * layer.radius;
      const z = Math.sin(a) * layer.radius;
      positions.push(x, -1.2, z);
      colors.push(cBottom.r, cBottom.g, cBottom.b);
      positions.push(x, Math.max(3.2, h), z);
      colors.push(cTop.r, cTop.g, cTop.b);
      if (i < segments) {
        const k = i * 2;
        indices.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const mat = new THREE.MeshBasicMaterial({
      vertexColors: true,
      side: THREE.DoubleSide,
      transparent: layer.opacity < 1,
      opacity: layer.opacity,
      fog: true,
      depthWrite: true,
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.renderOrder = -5;
    group.add(mesh);
  }
  return group;
}

function createUnderstory() {
  const rng = new SeededRandom(0xa11ce);
  const group = new THREE.Group();
  group.name = 'farm-understory';

  const bushGeo = new THREE.IcosahedronGeometry(1, 1);
  const bushMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.95, flatShading: true });
  const bushes = new THREE.InstancedMesh(bushGeo, bushMat, 72);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  for (let i = 0; i < 72; i += 1) {
    const a = rng.range(0, PI2);
    const r = rng.range(FARM.forestInner - 1.8, FARM.forestInner + 15);
    dummy.position.set(Math.cos(a) * r, rng.range(0.2, 0.5), Math.sin(a) * r);
    dummy.rotation.set(rng.range(0, 0.5), rng.range(0, PI2), rng.range(0, 0.3));
    dummy.scale.set(rng.range(0.45, 1.15), rng.range(0.32, 0.8), rng.range(0.45, 1.2));
    dummy.updateMatrix();
    bushes.setMatrixAt(i, dummy.matrix);
    color.set(rng.pick(['#3e6a36', '#4f7b3e', '#608c48', '#376035'])).offsetHSL(rng.range(-0.02, 0.02), rng.range(-0.03, 0.04), rng.range(-0.04, 0.04));
    bushes.setColorAt(i, color);
  }
  bushes.instanceMatrix.needsUpdate = true;
  if (bushes.instanceColor) bushes.instanceColor.needsUpdate = true;
  bushes.castShadow = true;
  bushes.receiveShadow = true;
  group.add(bushes);

  // 蕨类和低矮阔叶草，补足林缘的层次。
  const fernGeo = new THREE.ConeGeometry(0.08, 0.8, 4, 1, true);
  fernGeo.translate(0, 0.4, 0);
  const fernMat = new THREE.MeshStandardMaterial({ color: '#6e8b4d', roughness: 0.95, side: THREE.DoubleSide });
  const ferns = new THREE.InstancedMesh(fernGeo, fernMat, 120);
  for (let i = 0; i < 120; i += 1) {
    const a = rng.range(0, PI2);
    const r = rng.range(FARM.forestInner - 1.2, FARM.forestInner + 10);
    dummy.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
    dummy.rotation.set(rng.range(-0.2, 0.2), rng.range(0, PI2), rng.range(-0.25, 0.25));
    dummy.scale.set(rng.range(0.7, 1.4), rng.range(0.7, 1.6), rng.range(0.7, 1.4));
    dummy.updateMatrix();
    ferns.setMatrixAt(i, dummy.matrix);
  }
  ferns.instanceMatrix.needsUpdate = true;
  ferns.castShadow = true;
  group.add(ferns);

  // 倒木与苔石。
  const logMat = new THREE.MeshStandardMaterial({ color: '#6c5941', roughness: 0.98, flatShading: true });
  const logGeo = new THREE.CylinderGeometry(0.24, 0.32, 1, 7);
  const logs = new THREE.InstancedMesh(logGeo, logMat, 8);
  for (let i = 0; i < 8; i += 1) {
    const a = rng.range(0, PI2);
    const r = rng.range(FARM.forestInner - 0.5, FARM.forestInner + 9);
    dummy.position.set(Math.cos(a) * r, 0.24, Math.sin(a) * r);
    dummy.rotation.set(Math.PI / 2, rng.range(0, PI2), rng.range(-0.2, 0.2));
    dummy.scale.set(rng.range(0.8, 1.6), rng.range(2.2, 5.2), rng.range(0.8, 1.6));
    dummy.updateMatrix();
    logs.setMatrixAt(i, dummy.matrix);
  }
  logs.instanceMatrix.needsUpdate = true;
  logs.castShadow = true;
  logs.receiveShadow = true;
  group.add(logs);

  return group;
}

export function createFarmForest() {
  const group = new THREE.Group();
  group.add(createForestWall());
  group.add(createTrees());
  group.add(createUnderstory());
  return group;
}
