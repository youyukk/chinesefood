import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { LAYOUT, isInPond, isOnDock } from './layout.js';
import { bedHeightAt } from './Terrain.js';
import {
  PI2,
  SeededRandom,
  clamp,
  createSoftGlowTexture,
  makeCanvasTexture,
} from '../utils.js';

const windUniform = { value: 0 };

function addWind(material, amount = 0.09, speed = 1) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = windUniform;
    shader.uniforms.uWindAmount = { value: amount };
    shader.uniforms.uWindSpeed = { value: speed };
    shader.vertexShader = `uniform float uWindTime;\nuniform float uWindAmount;\nuniform float uWindSpeed;\n${shader.vertexShader}`;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      /* glsl */ `
        #include <begin_vertex>
        #ifdef USE_INSTANCING
          float windPhase = instanceMatrix[3].x * 0.33 + instanceMatrix[3].z * 0.21;
          float windSway = sin(uWindTime * uWindSpeed + windPhase) * 0.7 + sin(uWindTime * uWindSpeed * 1.73 + windPhase * 1.9) * 0.3;
          float windBend = pow(max(position.y, 0.0), 1.35);
          transformed.x += windSway * uWindAmount * windBend;
          transformed.z += cos(uWindTime * uWindSpeed * 0.73 + windPhase) * uWindAmount * 0.42 * windBend;
        #endif
      `,
    );
  };
  material.customProgramCacheKey = () => `wind-${amount}-${speed}`;
  return material;
}

function bladeGeometry(height, width, bend, segments = 4) {
  const positions = [];
  const uvs = [];
  const indices = [];
  for (let i = 0; i <= segments; i += 1) {
    const t = i / segments;
    const half = (width * (1 - t * 0.82)) / 2;
    const y = height * t;
    const z = bend * t * t;
    positions.push(-half, y, z, half, y, z);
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

function makeClumpGeometry(bladeCount, height, width, bend, seed) {
  const rng = new SeededRandom(seed);
  const geos = [];
  for (let i = 0; i < bladeCount; i += 1) {
    const g = bladeGeometry(height * rng.range(0.55, 1.1), width * rng.range(0.65, 1.15), bend * rng.range(0.4, 1.4), 4);
    g.rotateY(rng.range(0, PI2));
    g.translate(rng.range(-0.08, 0.08), 0, rng.range(-0.08, 0.08));
    geos.push(g);
  }
  return mergeGeometries(geos, false);
}

function createGrass() {
  const rng = new SeededRandom(0x6a55f00d);
  const geo = makeClumpGeometry(5, 0.46, 0.05, 0.16, 0x111);
  const mat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.92,
    metalness: 0,
    side: THREE.DoubleSide,
  });
  addWind(mat, 0.075, 0.9);

  const count = 540;
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.receiveShadow = true;
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  let placed = 0;
  let attempts = 0;
  while (placed < count && attempts < 5000) {
    attempts += 1;
    const angle = rng.range(0, PI2);
    const edgeR = LAYOUT.shoreMargin + 1.1 + Math.pow(rng.next(), 1.7) * 24;
    const x = Math.cos(angle) * (LAYOUT.pond.rx + edgeR);
    const z = Math.sin(angle) * (LAYOUT.pond.rz + edgeR);
    const outer = (x / LAYOUT.outer.rx) ** 2 + (z / LAYOUT.outer.rz) ** 2;
    if (outer > 1.08 || isOnDock(x, z, 0.4) || isInPond(x, z, 1.5)) continue;
    // 栈桥入口附近留一条通透的视线
    if (Math.abs(x) < 7 && z > 20) continue;
    const scale = rng.range(0.65, 1.45);
    dummy.position.set(x, LAYOUT.walkY - 0.01, z);
    dummy.rotation.set(0, rng.range(0, PI2), 0);
    dummy.scale.set(scale * rng.range(0.8, 1.2), scale * rng.range(0.8, 1.3), scale);
    dummy.updateMatrix();
    mesh.setMatrixAt(placed, dummy.matrix);
    color.set(rng.next() > 0.8 ? '#9ca477' : '#6e8053').offsetHSL(rng.range(-0.025, 0.03), rng.range(-0.06, 0.05), rng.range(-0.06, 0.08));
    mesh.setColorAt(placed, color);
    placed += 1;
  }
  mesh.count = placed;
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.name = 'shore-grass';
  return mesh;
}

function createReeds() {
  const rng = new SeededRandom(0x7eed5);
  const geo = makeClumpGeometry(7, 1.35, 0.032, 0.28, 0x22);
  const mat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.94,
    metalness: 0,
    side: THREE.DoubleSide,
  });
  addWind(mat, 0.15, 0.7);
  const count = 175;
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.receiveShadow = true;
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  let placed = 0;
  let attempts = 0;
  while (placed < count && attempts < 5000) {
    attempts += 1;
    const angle = rng.range(0, PI2);
    const radiusFactor = rng.range(0.86, 1.02);
    const x = Math.cos(angle) * LAYOUT.pond.rx * radiusFactor;
    const z = Math.sin(angle) * LAYOUT.pond.rz * radiusFactor;
    if (isOnDock(x, z, 0.45)) continue;
    if (Math.abs(x) < 6 && z > 11) continue;
    dummy.position.set(x, LAYOUT.waterY - 0.16, z);
    dummy.rotation.set(0, rng.range(0, PI2), 0);
    const s = rng.range(0.42, 0.92);
    dummy.scale.set(s * rng.range(0.8, 1.1), s, s * rng.range(0.8, 1.1));
    dummy.updateMatrix();
    mesh.setMatrixAt(placed, dummy.matrix);
    color.set(rng.next() > 0.72 ? '#8f9069' : '#6f7b4b').offsetHSL(rng.range(-0.02, 0.025), rng.range(-0.03, 0.04), rng.range(-0.05, 0.07));
    mesh.setColorAt(placed, color);
    placed += 1;
  }
  mesh.count = placed;
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.name = 'reeds';

  // 穗子
  const headGeo = new THREE.CapsuleGeometry(0.027, 0.22, 2, 5);
  const headMat = new THREE.MeshStandardMaterial({ color: '#7d6b45', roughness: 1 });
  const headCount = 38;
  const heads = new THREE.InstancedMesh(headGeo, headMat, headCount);
  const headColor = new THREE.Color();
  for (let i = 0; i < headCount; i += 1) {
    const angle = rng.range(0, PI2);
    const x = Math.cos(angle) * LAYOUT.pond.rx * rng.range(0.88, 1.01);
    const z = Math.sin(angle) * LAYOUT.pond.rz * rng.range(0.88, 1.01);
    dummy.position.set(x, LAYOUT.waterY + rng.range(0.8, 1.35), z);
    dummy.rotation.set(rng.range(-0.25, 0.25), 0, rng.range(-0.3, 0.3));
    dummy.scale.set(1, rng.range(0.8, 1.4), 1);
    dummy.updateMatrix();
    heads.setMatrixAt(i, dummy.matrix);
    headColor.set('#8b774a').offsetHSL(0, 0, rng.range(-0.06, 0.07));
    heads.setColorAt(i, headColor);
  }
  heads.instanceMatrix.needsUpdate = true;
  if (heads.instanceColor) heads.instanceColor.needsUpdate = true;
  return new THREE.Group().add(mesh, heads);
}

function createLotusTexture() {
  return makeCanvasTexture(256, 256, (ctx, w, h) => {
    const grd = ctx.createRadialGradient(w / 2, h / 2, 8, w / 2, h / 2, w / 2);
    grd.addColorStop(0, '#8fa96e');
    grd.addColorStop(0.55, '#7f9a5e');
    grd.addColorStop(1, '#5e7849');
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, w, h);
    ctx.translate(w / 2, h / 2);
    for (let i = 0; i < 20; i += 1) {
      const angle = (i / 20) * PI2;
      ctx.strokeStyle = i % 2 ? 'rgba(220,222,174,.16)' : 'rgba(27,55,35,.18)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(Math.cos(angle) * 16, Math.sin(angle) * 16);
      ctx.lineTo(Math.cos(angle) * w * 0.46, Math.sin(angle) * w * 0.46);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(224,218,170,.17)';
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, PI2);
    ctx.fill();
  }, { wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping });
}

function createLotus() {
  const group = new THREE.Group();
  group.name = 'lotus';
  const rng = new SeededRandom(0x10a7);

  const padShape = new THREE.Shape();
  const notch = 0.2;
  padShape.moveTo(0, 0);
  padShape.absarc(0, 0, 1, notch, Math.PI * 2 - notch, false);
  padShape.lineTo(0, 0);
  const padGeo = new THREE.ShapeGeometry(padShape, 24);
  padGeo.rotateX(-Math.PI / 2);
  const padMat = new THREE.MeshStandardMaterial({
    map: createLotusTexture(),
    color: '#d0d9aa',
    roughness: 0.82,
    side: THREE.DoubleSide,
  });
  const padCount = 56;
  const pads = new THREE.InstancedMesh(padGeo, padMat, padCount);
  pads.receiveShadow = true;
  const dummy = new THREE.Object3D();
  for (let i = 0; i < padCount; i += 1) {
    let x;
    let z;
    let guard = 0;
    do {
      const angle = rng.range(0, PI2);
      const r = rng.range(0.62, 0.94);
      x = Math.cos(angle) * LAYOUT.pond.rx * r;
      z = Math.sin(angle) * LAYOUT.pond.rz * r;
      guard += 1;
    } while (isOnDock(x, z, 0.8) && guard < 30);
    dummy.position.set(x, LAYOUT.waterY + 0.035 + rng.range(0, 0.02), z);
    dummy.rotation.set(0, rng.range(0, PI2), 0);
    const scale = rng.range(0.35, 0.85);
    dummy.scale.set(scale * rng.range(0.9, 1.2), 1, scale * rng.range(0.8, 1.1));
    dummy.updateMatrix();
    pads.setMatrixAt(i, dummy.matrix);
  }
  pads.instanceMatrix.needsUpdate = true;
  group.add(pads);

  const petalShape = new THREE.Shape();
  petalShape.moveTo(0, 0);
  petalShape.bezierCurveTo(-0.22, 0.2, -0.2, 0.56, 0, 0.78);
  petalShape.bezierCurveTo(0.2, 0.56, 0.22, 0.2, 0, 0);
  const petalGeo = new THREE.ShapeGeometry(petalShape, 8);
  const petalMat = new THREE.MeshStandardMaterial({
    color: '#f0d4cb',
    roughness: 0.65,
    metalness: 0,
    emissive: new THREE.Color('#71322e'),
    emissiveIntensity: 0.06,
    transparent: true,
    opacity: 0.94,
    side: THREE.DoubleSide,
  });
  const centerMat = new THREE.MeshStandardMaterial({ color: '#c9aa58', roughness: 0.65 });
  const stemMat = new THREE.MeshStandardMaterial({ color: '#526a41', roughness: 0.95 });
  const flowers = [];
  const flowerPositions = [
    [-18.5, 6.0], [13.4, -7.2], [-9.8, -9.4], [21.0, 2.2], [0.8, -12.8],
  ];
  const centerGeo = new THREE.SphereGeometry(0.09, 8, 6);
  const stemGeo = new THREE.CylinderGeometry(0.018, 0.025, 0.62, 5);
  const petalMatrix = new THREE.Matrix4();
  const petalQuat = new THREE.Quaternion();
  const petalEuler = new THREE.Euler();
  const petalPosition = new THREE.Vector3();
  const petalScale = new THREE.Vector3();
  for (let fi = 0; fi < flowerPositions.length; fi += 1) {
    const [x, z] = flowerPositions[fi];
    const flower = new THREE.Group();
    const stem = new THREE.Mesh(stemGeo, stemMat);
    stem.position.y = -0.31;
    flower.add(stem);
    const mergedPetals = [];
    for (let ring = 0; ring < 2; ring += 1) {
      const petals = ring === 0 ? 10 : 6;
      for (let i = 0; i < petals; i += 1) {
        const a = (i / petals) * PI2 + (ring * 0.38);
        const tilt = ring === 0 ? -0.62 : -0.3;
        petalPosition.set(0, ring ? 0.08 : 0.02, 0);
        petalEuler.set(tilt, a, 0, 'YXZ');
        petalQuat.setFromEuler(petalEuler);
        petalScale.setScalar(ring ? 0.72 : 1);
        petalMatrix.compose(petalPosition, petalQuat, petalScale);
        mergedPetals.push(petalGeo.clone().applyMatrix4(petalMatrix));
      }
    }
    const petalMesh = new THREE.Mesh(mergeGeometries(mergedPetals, false), petalMat);
    flower.add(petalMesh);
    const center = new THREE.Mesh(centerGeo, centerMat);
    center.position.y = 0.2;
    flower.add(center);
    flower.position.set(x, LAYOUT.waterY + 0.27, z);
    flower.rotation.y = rng.range(0, PI2);
    flower.userData.phase = fi * 1.4;
    flower.scale.setScalar(rng.range(0.65, 0.9));
    group.add(flower);
    flowers.push(flower);
  }

  return { group, flowers };
}

function createUnderwaterPlants() {
  const rng = new SeededRandom(0x5ea0eed);
  const geo = makeClumpGeometry(7, 1.25, 0.055, 0.24, 0x77);
  const mat = new THREE.MeshStandardMaterial({
    color: '#8ba078',
    roughness: 1,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.82,
  });
  addWind(mat, 0.08, 0.45);
  const count = 160;
  const inst = new THREE.InstancedMesh(geo, mat, count);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  for (let i = 0; i < count; i += 1) {
    const angle = rng.range(0, PI2);
    const r = rng.range(0.55, 0.92);
    const x = Math.cos(angle) * LAYOUT.pond.rx * r;
    const z = Math.sin(angle) * LAYOUT.pond.rz * r;
    dummy.position.set(x, bedHeightAt(x, z) + 0.03, z);
    dummy.rotation.set(0, rng.range(0, PI2), 0);
    const s = rng.range(0.4, 1.1);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
    color.set(rng.next() > 0.5 ? '#607b58' : '#8a9565').offsetHSL(0, 0, rng.range(-0.05, 0.05));
    inst.setColorAt(i, color);
  }
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  inst.name = 'underwater-weeds';
  return inst;
}

function createBamboo() {
  const group = new THREE.Group();
  group.name = 'bamboo-grove';
  const rng = new SeededRandom(0xbaab00);
  const stalkGeo = new THREE.CylinderGeometry(0.62, 1, 1, 7, 1);
  stalkGeo.translate(0, 0.5, 0);
  const stalkMat = new THREE.MeshStandardMaterial({ color: '#667643', roughness: 0.82 });
  const nodeMat = new THREE.MeshStandardMaterial({ color: '#58663b', roughness: 0.9 });
  const leafMat = new THREE.MeshStandardMaterial({ color: '#556e43', roughness: 0.9, side: THREE.DoubleSide });

  const clusters = [
    { x: -35, z: 27, r: 5.5, n: 8 },
    { x: -39, z: -7, r: 6, n: 9 },
    { x: -30, z: -29, r: 5.5, n: 7 },
  ];
  const stalks = [];
  for (const cluster of clusters) {
    for (let i = 0; i < cluster.n; i += 1) {
      const angle = rng.range(0, PI2);
      const dist = Math.sqrt(rng.next()) * cluster.r;
      let x = cluster.x + Math.cos(angle) * dist;
      let z = cluster.z + Math.sin(angle) * dist;
      if (isInPond(x, z, 1)) {
        x = cluster.x + Math.cos(angle) * (dist + 5);
        z = cluster.z + Math.sin(angle) * (dist + 5);
      }
      const height = rng.range(4.5, 8.5);
      const radius = rng.range(0.055, 0.11);
      stalks.push({ x, z, height, radius, leanX: rng.range(-0.08, 0.08), leanZ: rng.range(-0.08, 0.08), phase: rng.next() });
    }
  }

  const stalksMesh = new THREE.InstancedMesh(stalkGeo, stalkMat, stalks.length);
  stalksMesh.castShadow = true;
  stalksMesh.receiveShadow = true;
  const dummy = new THREE.Object3D();
  const leaves = [];

  for (let i = 0; i < stalks.length; i += 1) {
    const s = stalks[i];
    dummy.position.set(s.x, LAYOUT.walkY, s.z);
    dummy.rotation.set(s.leanX, 0, s.leanZ);
    dummy.scale.set(s.radius, s.height, s.radius);
    dummy.updateMatrix();
    stalksMesh.setMatrixAt(i, dummy.matrix);

    const topX = s.x + Math.sin(s.leanZ) * s.height;
    const topZ = s.z - Math.sin(s.leanX) * s.height;
    const leafCount = 24;
    for (let j = 0; j < leafCount; j += 1) {
      const h = s.height * rng.range(0.52, 0.98);
      const a = rng.range(0, PI2);
      const r = rng.range(0.25, 1.7) * (1 - h / s.height * 0.4);
      leaves.push({
        x: s.x + Math.sin(s.leanZ) * h + Math.cos(a) * r,
        y: LAYOUT.walkY + h + rng.range(-0.25, 0.6),
        z: s.z - Math.sin(s.leanX) * h + Math.sin(a) * r,
        angle: rng.range(0, PI2),
        tilt: rng.range(-1.15, 1.15),
        scale: rng.range(0.5, 1.0),
      });
    }
  }
  stalksMesh.instanceMatrix.needsUpdate = true;
  group.add(stalksMesh);

  // 竹节
  const nodeGeo = new THREE.TorusGeometry(1, 0.09, 4, 7);
  nodeGeo.rotateX(Math.PI / 2);
  const nodes = [];
  for (const s of stalks) {
    const levels = 3;
    for (let j = 1; j <= levels; j += 1) {
      const h = (s.height * j) / (levels + 1);
      nodes.push({
        x: s.x + Math.sin(s.leanZ) * h,
        y: LAYOUT.walkY + h,
        z: s.z - Math.sin(s.leanX) * h,
        scale: s.radius * 1.1,
      });
    }
  }
  const nodeMesh = new THREE.InstancedMesh(nodeGeo, nodeMat, nodes.length);
  nodes.forEach((n, i) => {
    dummy.position.set(n.x, n.y, n.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(n.scale, n.scale, n.scale);
    dummy.updateMatrix();
    nodeMesh.setMatrixAt(i, dummy.matrix);
  });
  nodeMesh.instanceMatrix.needsUpdate = true;
  group.add(nodeMesh);

  const leafShape = new THREE.Shape();
  leafShape.moveTo(0, 0);
  leafShape.quadraticCurveTo(0.14, 0.24, 0, 0.78);
  leafShape.quadraticCurveTo(-0.14, 0.24, 0, 0);
  const leafGeo = new THREE.ShapeGeometry(leafShape);
  const leafMesh = new THREE.InstancedMesh(leafGeo, leafMat, leaves.length);
  const color = new THREE.Color();
  leaves.forEach((l, i) => {
    dummy.position.set(l.x, l.y, l.z);
    dummy.rotation.set(l.tilt, l.angle, rng.range(-0.3, 0.3));
    dummy.scale.setScalar(l.scale);
    dummy.updateMatrix();
    leafMesh.setMatrixAt(i, dummy.matrix);
    color.set(rng.next() > 0.7 ? '#8fa05d' : '#586d43').offsetHSL(0, 0, rng.range(-0.04, 0.06));
    leafMesh.setColorAt(i, color);
  });
  leafMesh.instanceMatrix.needsUpdate = true;
  if (leafMesh.instanceColor) leafMesh.instanceColor.needsUpdate = true;
  leafMesh.castShadow = true;
  group.add(leafMesh);

  return group;
}

function createWillow() {
  const group = new THREE.Group();
  group.name = 'willow';
  const rng = new SeededRandom(0x1110);
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#514d3c', roughness: 0.96 });
  const leafMat = new THREE.MeshStandardMaterial({ color: '#72874f', roughness: 0.9, side: THREE.DoubleSide });

  const base = new THREE.Vector3(33, LAYOUT.walkY, 15);
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.52, 4.2, 8), trunkMat);
  trunk.position.set(base.x, base.y + 2.1, base.z);
  trunk.rotation.z = -0.12;
  trunk.castShadow = true;
  group.add(trunk);

  const branches = [];
  const branchTips = [];
  const willowLeaves = [];
  const strandPositions = [];
  for (let i = 0; i < 8; i += 1) {
    const angle = (i / 8) * PI2 + rng.range(-0.22, 0.22);
    const start = new THREE.Vector3(base.x + Math.cos(angle) * 0.05, base.y + rng.range(2.1, 3.7), base.z + Math.sin(angle) * 0.05);
    const end = new THREE.Vector3(
      base.x + Math.cos(angle) * rng.range(1.4, 3.0),
      base.y + rng.range(3.6, 5.1),
      base.z + Math.sin(angle) * rng.range(1.4, 3.0),
    );
    const mid = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
    mid.y += 0.5;
    const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
    const branch = new THREE.Mesh(new THREE.TubeGeometry(curve, 6, 0.075, 5, false), trunkMat);
    branch.castShadow = true;
    group.add(branch);
    branches.push(branch);
    branchTips.push(end);

    // 一条垂落的水柳帘
    for (let j = 0; j < 4; j += 1) {
      const startPoint = end.clone().add(new THREE.Vector3(rng.range(-0.7, 0.7), rng.range(-0.35, 0.2), rng.range(-0.7, 0.7)));
      const midPoint = new THREE.Vector3(
        startPoint.x + rng.range(-0.4, 0.4),
        startPoint.y - rng.range(0.8, 1.4),
        startPoint.z + rng.range(-0.4, 0.4),
      );
      const endPoint = new THREE.Vector3(
        startPoint.x + rng.range(-0.5, 0.5),
        startPoint.y - rng.range(2.3, 4.1),
        startPoint.z + rng.range(-0.5, 0.5),
      );
      const strand = new THREE.QuadraticBezierCurve3(startPoint, midPoint, endPoint);
      const strandPoints = strand.getPoints(10);
      for (let k = 0; k < strandPoints.length - 1; k += 1) {
        const p0 = strandPoints[k];
        const p1 = strandPoints[k + 1];
        strandPositions.push(p0.x, p0.y, p0.z, p1.x, p1.y, p1.z);
      }
      for (let k = 0; k < 5; k += 1) {
        const p = strand.getPoint(0.25 + k * 0.17);
        willowLeaves.push({
          x: p.x,
          y: p.y,
          z: p.z,
          rx: rng.range(-0.4, 0.4),
          ry: rng.range(0, PI2),
          rz: rng.range(0.2, 0.7),
          scale: rng.range(0.7, 1.15),
        });
      }
    }
  }

  // 全部垂叶合并成一个实例网格，保持画面轻盈而 draw call 可控。
  const leafGeo = new THREE.PlaneGeometry(0.075, 0.42);
  const leavesMesh = new THREE.InstancedMesh(leafGeo, leafMat, willowLeaves.length);
  const dummy = new THREE.Object3D();
  const leafColor = new THREE.Color();
  willowLeaves.forEach((leaf, i) => {
    dummy.position.set(leaf.x, leaf.y, leaf.z);
    dummy.rotation.set(leaf.rx, leaf.ry, leaf.rz);
    dummy.scale.setScalar(leaf.scale);
    dummy.updateMatrix();
    leavesMesh.setMatrixAt(i, dummy.matrix);
    leafColor.set(rng.next() > 0.65 ? '#829456' : '#637a4a').offsetHSL(0, 0, rng.range(-0.04, 0.05));
    leavesMesh.setColorAt(i, leafColor);
  });
  leavesMesh.instanceMatrix.needsUpdate = true;
  if (leavesMesh.instanceColor) leavesMesh.instanceColor.needsUpdate = true;
  group.add(leavesMesh);

  const strandGeo = new THREE.BufferGeometry();
  strandGeo.setAttribute('position', new THREE.Float32BufferAttribute(strandPositions, 3));
  group.add(new THREE.LineSegments(strandGeo, new THREE.LineBasicMaterial({
    color: '#657a45',
    transparent: true,
    opacity: 0.62,
  })));

  // 树冠的几团叶色，避免只有枝条显得空
  const canopyMat = new THREE.MeshStandardMaterial({ color: '#556b42', roughness: 0.94, flatShading: true });
  const canopyGeo = new THREE.IcosahedronGeometry(1, 0);
  const canopy = new THREE.InstancedMesh(canopyGeo, canopyMat, 8);
  canopy.castShadow = true;
  for (let i = 0; i < 8; i += 1) {
    const scale = rng.range(0.55, 1.05);
    dummy.position.set(
      base.x + rng.range(-1.8, 1.8),
      base.y + rng.range(4.0, 5.5),
      base.z + rng.range(-1.8, 1.8),
    );
    dummy.rotation.set(rng.range(0, PI2), rng.range(0, PI2), 0);
    dummy.scale.set(scale, scale * 0.65, scale);
    dummy.updateMatrix();
    canopy.setMatrixAt(i, dummy.matrix);
  }
  canopy.instanceMatrix.needsUpdate = true;
  group.add(canopy);

  group.userData.sway = (time) => {
    group.rotation.z = Math.sin(time * 0.4) * 0.004;
  };
  return group;
}

function createBoulders() {
  const rng = new SeededRandom(0xb01d);
  const group = new THREE.Group();
  const geo = new THREE.DodecahedronGeometry(1, 0);
  const mat = new THREE.MeshStandardMaterial({ color: '#787e6e', roughness: 0.95, flatShading: true });
  const mossMat = new THREE.MeshStandardMaterial({ color: '#586a43', roughness: 1, flatShading: true });
  const locations = [
    [-9.2, 4.4, 0.9], [5.3, 4.2, 1.2], [-13.2, 8.8, 0.75], [12.3, 6.2, 1.4],
    [-4.5, -8.9, 1.4], [14.8, -4.1, 1.0], [-17.2, -5.6, 1.2], [8.8, -11.4, 0.8],
    [22.2, 10.4, 1.7], [-22.9, 11.6, 2.1], [27, 22, 2.5], [-30, 16, 1.8],
  ];
  for (const [x, z, scale] of locations) {
    const inside = isInPond(x, z);
    const y = inside ? LAYOUT.waterY - 0.14 - rng.range(0.15, 0.5) : LAYOUT.walkY + 0.16;
    const rock = new THREE.Mesh(geo, mat);
    rock.position.set(x, y, z);
    const rockScale = scale * 0.72;
    rock.scale.set(rockScale * rng.range(0.8, 1.35), rockScale * rng.range(0.5, 1.0), rockScale * rng.range(0.8, 1.35));
    rock.rotation.set(rng.range(-0.2, 0.2), rng.range(0, PI2), rng.range(-0.3, 0.3));
    rock.castShadow = true;
    rock.receiveShadow = true;
    group.add(rock);

    const moss = new THREE.Mesh(geo, mossMat);
    moss.position.copy(rock.position);
    moss.position.y += rock.scale.y * 0.6;
    moss.scale.set(rock.scale.x * 0.55, 0.045, rock.scale.z * 0.5);
    moss.rotation.copy(rock.rotation);
    group.add(moss);
  }
  return group;
}

function createShrubs() {
  const rng = new SeededRandom(0x5b4b);
  const group = new THREE.Group();
  const leafMat = new THREE.MeshStandardMaterial({ color: '#576a43', roughness: 0.95, flatShading: true });
  const flowerMat = new THREE.MeshStandardMaterial({ color: '#c98a82', roughness: 0.8, flatShading: true });
  const locations = [
    [-8.5, 32], [9.5, 32], [-28, 22], [31, 31], [-38, -18], [22, 35], [-20, -34],
  ];
  for (const [x, z] of locations) {
    const shrub = new THREE.Group();
    for (let i = 0; i < 6; i += 1) {
      const lobe = new THREE.Mesh(new THREE.IcosahedronGeometry(rng.range(0.36, 0.7), 0), leafMat);
      lobe.position.set(rng.range(-0.55, 0.55), rng.range(0.2, 0.85), rng.range(-0.45, 0.45));
      lobe.scale.set(1.2, 0.8, 1);
      shrub.add(lobe);
    }
    for (let i = 0; i < 7; i += 1) {
      const flower = new THREE.Mesh(new THREE.IcosahedronGeometry(0.09, 0), flowerMat);
      flower.position.set(rng.range(-0.7, 0.7), rng.range(0.65, 1.25), rng.range(-0.55, 0.55));
      shrub.add(flower);
    }
    shrub.position.set(x, LAYOUT.walkY + 0.2, z);
    shrub.rotation.y = rng.range(0, PI2);
    group.add(shrub);
  }
  return group;
}

export function createFlora() {
  const group = new THREE.Group();
  group.name = 'flora';

  group.add(createGrass());
  group.add(createReeds());
  const lotus = createLotus();
  group.add(lotus.group);
  group.add(createUnderwaterPlants());
  group.add(createBamboo());
  const willow = createWillow();
  group.add(willow);
  group.add(createBoulders());
  group.add(createShrubs());

  return {
    group,
    willow,
    update(time) {
      windUniform.value = time;
      willow.userData.sway(time);
      lotus.flowers.forEach((flower, i) => {
        flower.position.y = LAYOUT.waterY + 0.27 + Math.sin(time * 1.1 + flower.userData.phase) * 0.012;
        flower.rotation.y += 0.0004 * (i % 2 ? 1 : -1);
      });
    },
  };
}
