import * as THREE from 'three';
import { TREES } from './layout.js';
import { groundHeightAt } from './terrainMath.js';
import { PI2, SeededRandom } from '../utils.js';

/**
 * 环绕池塘的阔叶树林。
 * 树干、枝杈、树冠全部用 InstancedMesh 绘制，几棵到二十几棵都只占少量 draw call。
 */
export function createTrees() {
  const group = new THREE.Group();
  group.name = 'pond-trees';
  const rng = new SeededRandom(0x7a11ee);

  const trunkGeo = new THREE.CylinderGeometry(0.72, 1, 1, 7);
  trunkGeo.translate(0, 0.5, 0);
  const branchGeo = new THREE.CylinderGeometry(0.28, 1, 1, 6);
  branchGeo.translate(0, 0.5, 0);
  const canopyGeo = new THREE.IcosahedronGeometry(1, 1);

  const trunkMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.94,
    metalness: 0,
  });
  const branchMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.94,
    metalness: 0,
  });
  const canopyMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.9,
    metalness: 0,
    flatShading: true,
  });

  const trunks = [];
  const branches = [];
  const canopies = [];
  const trunkPalette = ['#69523c', '#735b43', '#5d4b37', '#7b6045'];
  const leafPalette = ['#3f7538', '#4e8842', '#61974b', '#74a451', '#87ae5a', '#5a8b47'];

  TREES.forEach((tree, ti) => {
    const baseY = groundHeightAt(tree.x, tree.z);
    const h = (4.6 + rng.range(0, 2.6)) * tree.s;
    const trunkRadius = (0.18 + rng.range(0, 0.1)) * tree.s;
    trunks.push({
      x: tree.x,
      y: baseY,
      z: tree.z,
      height: h,
      radius: trunkRadius,
      leanX: rng.range(-0.055, 0.055),
      leanZ: rng.range(-0.055, 0.055),
      color: rng.pick(trunkPalette),
    });

    // 两条较粗的侧枝，让树冠不是悬浮的球。
    for (let b = 0; b < 2; b += 1) {
      const a = rng.range(0, PI2);
      const start = h * rng.range(0.48, 0.65);
      branches.push({
        x: tree.x,
        y: baseY + start,
        z: tree.z,
        length: h * rng.range(0.22, 0.38),
        radius: trunkRadius * rng.range(0.35, 0.55),
        angleY: a,
        angleZ: rng.range(0.55, 1.0),
        color: rng.pick(trunkPalette),
      });
    }

    const blobs = 5 + Math.floor(rng.next() * 3);
    for (let b = 0; b < blobs; b += 1) {
      const a = (b / blobs) * PI2 + rng.range(-0.45, 0.45);
      const spread = b === 0 ? 0.12 : rng.range(0.28, 0.78);
      const distance = h * spread * rng.range(0.72, 1.0);
      const blobY = baseY + h * rng.range(b === 0 ? 0.78 : 0.6, 0.94);
      const radius = tree.s * rng.range(1.25, 2.15);
      canopies.push({
        x: tree.x + Math.cos(a) * distance,
        y: blobY,
        z: tree.z + Math.sin(a) * distance,
        radius,
        stretch: rng.range(0.7, 0.92),
        color: rng.pick(leafPalette),
        rotation: rng.range(0, PI2),
      });
    }
  });

  const dummy = new THREE.Object3D();
  const color = new THREE.Color();

  const trunkMesh = new THREE.InstancedMesh(trunkGeo, trunkMat, trunks.length);
  trunkMesh.castShadow = true;
  trunkMesh.receiveShadow = true;
  trunks.forEach((t, i) => {
    dummy.position.set(t.x, t.y, t.z);
    dummy.rotation.set(t.leanX, rng.range(0, PI2), t.leanZ);
    dummy.scale.set(t.radius, t.height, t.radius);
    dummy.updateMatrix();
    trunkMesh.setMatrixAt(i, dummy.matrix);
    trunkMesh.setColorAt(i, color.set(t.color));
  });
  trunkMesh.instanceMatrix.needsUpdate = true;
  if (trunkMesh.instanceColor) trunkMesh.instanceColor.needsUpdate = true;
  trunkMesh.frustumCulled = false;
  group.add(trunkMesh);

  const branchMesh = new THREE.InstancedMesh(branchGeo, branchMat, branches.length);
  branchMesh.castShadow = true;
  branchMesh.receiveShadow = true;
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
  branchMesh.frustumCulled = false;
  group.add(branchMesh);

  const canopyMesh = new THREE.InstancedMesh(canopyGeo, canopyMat, canopies.length);
  canopyMesh.castShadow = true;
  canopyMesh.receiveShadow = true;
  canopies.forEach((c, i) => {
    dummy.position.set(c.x, c.y, c.z);
    dummy.rotation.set(rng.range(0, 0.5), c.rotation, rng.range(0, 0.4));
    dummy.scale.set(c.radius * rng.range(0.9, 1.25), c.radius * c.stretch, c.radius * rng.range(0.9, 1.2));
    dummy.updateMatrix();
    canopyMesh.setMatrixAt(i, dummy.matrix);
    canopyMesh.setColorAt(i, color.set(c.color).offsetHSL(rng.range(-0.015, 0.015), rng.range(-0.03, 0.04), rng.range(-0.03, 0.04)));
  });
  canopyMesh.instanceMatrix.needsUpdate = true;
  if (canopyMesh.instanceColor) canopyMesh.instanceColor.needsUpdate = true;
  canopyMesh.frustumCulled = false;
  group.add(canopyMesh);

  return group;
}
