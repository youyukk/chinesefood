import * as THREE from 'three';
import { FIELD } from './FieldConfig.js';
import { PI2, SeededRandom } from '../utils.js';

function createTreeBelt() {
  const rng = new SeededRandom(0xf13d7);
  const trees = [];
  // 三面防风林，南面留出入口和开阔远景；林带不密，农田仍有天光。
  for (let i = 0; i < 30; i += 1) {
    const t = i / 30;
    trees.push({ x: -64 + t * 128, z: -55 + rng.range(-3, 5), s: rng.range(0.9, 1.55) });
    trees.push({ x: -64 + t * 128 + rng.range(-2, 2), z: 50 + rng.range(-2, 5), s: rng.range(0.65, 1.15) });
  }
  for (let i = 0; i < 18; i += 1) {
    const t = i / 18;
    trees.push({ x: -62 + rng.range(-4, 4), z: -50 + t * 98, s: rng.range(0.85, 1.4) });
    trees.push({ x: 62 + rng.range(-4, 4), z: -50 + t * 98, s: rng.range(0.85, 1.45) });
  }
  // 远处零星的树，增加田畴的深度。
  for (let i = 0; i < 16; i += 1) {
    const a = rng.range(0, PI2);
    const r = rng.range(72, 100);
    trees.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, s: rng.range(0.9, 1.6) });
  }

  const trunkGeo = new THREE.CylinderGeometry(0.65, 1, 1, 7);
  trunkGeo.translate(0, 0.5, 0);
  const branchGeo = new THREE.CylinderGeometry(0.25, 1, 1, 6);
  branchGeo.translate(0, 0.5, 0);
  const canopyGeo = new THREE.IcosahedronGeometry(1, 1);
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.96 });
  const canopyMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.94, flatShading: true });
  const trunkPalette = ['#62503b', '#755b41', '#554631', '#806447'];
  const leafPalette = ['#416d3b', '#4f7c42', '#5b8947', '#6d9750', '#7fa35a', '#4d713b'];

  const trunks = [];
  const branches = [];
  const canopies = [];
  for (const tree of trees) {
    const h = (5.0 + rng.range(0, 4.2)) * tree.s;
    const radius = (0.18 + rng.range(0, 0.12)) * tree.s;
    trunks.push({ x: tree.x, z: tree.z, h, radius, leanX: rng.range(-0.04, 0.04), leanZ: rng.range(-0.04, 0.04), color: rng.pick(trunkPalette) });
    for (let b = 0; b < 2; b += 1) {
      branches.push({
        x: tree.x, y: h * rng.range(0.48, 0.68), z: tree.z,
        length: h * rng.range(0.2, 0.36), radius: radius * rng.range(0.3, 0.5),
        angleY: rng.range(0, PI2), angleZ: rng.range(0.55, 1.0), color: rng.pick(trunkPalette),
      });
    }
    const blobs = 5 + Math.floor(rng.next() * 3);
    for (let b = 0; b < blobs; b += 1) {
      const a = (b / blobs) * PI2 + rng.range(-0.4, 0.4);
      const distance = h * (b === 0 ? 0.08 : rng.range(0.3, 0.8)) * rng.range(0.7, 1.0);
      canopies.push({
        x: tree.x + Math.cos(a) * distance, y: h * rng.range(b === 0 ? 0.8 : 0.62, 0.96),
        z: tree.z + Math.sin(a) * distance, radius: tree.s * rng.range(1.2, 2.2),
        stretch: rng.range(0.7, 0.95), color: rng.pick(leafPalette),
      });
    }
  }

  const group = new THREE.Group();
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const trunkMesh = new THREE.InstancedMesh(trunkGeo, trunkMat, trunks.length);
  trunks.forEach((t, i) => {
    dummy.position.set(t.x, 0, t.z);
    dummy.rotation.set(t.leanX, rng.range(0, PI2), t.leanZ);
    dummy.scale.set(t.radius, t.h, t.radius);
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
  group.add(branchMesh);

  const canopyMesh = new THREE.InstancedMesh(canopyGeo, canopyMat, canopies.length);
  canopies.forEach((c, i) => {
    dummy.position.set(c.x, c.y, c.z);
    dummy.rotation.set(rng.range(0, 0.5), rng.range(0, PI2), rng.range(0, 0.35));
    dummy.scale.set(c.radius * rng.range(0.9, 1.2), c.radius * c.stretch, c.radius * rng.range(0.9, 1.2));
    dummy.updateMatrix();
    canopyMesh.setMatrixAt(i, dummy.matrix);
    canopyMesh.setColorAt(i, color.set(c.color).offsetHSL(rng.range(-0.01, 0.01), rng.range(-0.02, 0.03), rng.range(-0.03, 0.04)));
  });
  canopyMesh.instanceMatrix.needsUpdate = true;
  if (canopyMesh.instanceColor) canopyMesh.instanceColor.needsUpdate = true;
  canopyMesh.castShadow = true;
  canopyMesh.receiveShadow = true;
  group.add(canopyMesh);
  return group;
}

function createHedgerows() {
  const rng = new SeededRandom(0x4ed6e);
  const group = new THREE.Group();
  const geo = new THREE.IcosahedronGeometry(1, 1);
  const mat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.95, flatShading: true });
  const bushes = new THREE.InstancedMesh(geo, mat, 96);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  for (let i = 0; i < 96; i += 1) {
    const side = i % 4;
    const t = rng.range(0, 1);
    let x;
    let z;
    if (side === 0) { x = -53 + t * 106; z = -43; }
    else if (side === 1) { x = -53 + t * 106; z = 43; }
    else if (side === 2) { x = -53; z = -43 + t * 86; }
    else { x = 53; z = -43 + t * 86; }
    dummy.position.set(x + rng.range(-1.4, 1.4), rng.range(0.18, 0.45), z + rng.range(-1.4, 1.4));
    dummy.rotation.set(rng.range(0, 0.4), rng.range(0, PI2), rng.range(0, 0.25));
    dummy.scale.set(rng.range(0.45, 1.1), rng.range(0.3, 0.75), rng.range(0.45, 1.15));
    dummy.updateMatrix();
    bushes.setMatrixAt(i, dummy.matrix);
    color.set(rng.pick(['#496e3c', '#587b44', '#63864b', '#3f6338'])).offsetHSL(rng.range(-0.015, 0.015), rng.range(-0.03, 0.03), rng.range(-0.04, 0.04));
    bushes.setColorAt(i, color);
  }
  bushes.instanceMatrix.needsUpdate = true;
  if (bushes.instanceColor) bushes.instanceColor.needsUpdate = true;
  bushes.castShadow = true;
  bushes.receiveShadow = true;
  group.add(bushes);
  return group;
}

export function createFieldForest() {
  const group = new THREE.Group();
  group.name = 'field-forest';
  // 田畴不需要假山；远景只留树带与开阔天光。
  group.add(createTreeBelt());
  group.add(createHedgerows());
  return group;
}
