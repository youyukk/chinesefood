import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { LAYOUT, isInPond } from './layout.js';
import { groundHeightAt, pondBedHeightAt } from './terrainMath.js';
import { createTrees } from './Trees.js';
import {
  PI2,
  SeededRandom,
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
  const geo = makeClumpGeometry(5, 0.56, 0.05, 0.16, 0x111);
  const mat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.92,
    metalness: 0,
    side: THREE.DoubleSide,
  });
  addWind(mat, 0.075, 0.9);

  const count = 1180;
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.receiveShadow = true;
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  let placed = 0;
  let attempts = 0;
  while (placed < count && attempts < 8000) {
    attempts += 1;
    const angle = rng.range(0, PI2);
    const edgeR = 0.25 + Math.pow(rng.next(), 1.7) * 17;
    const x = Math.cos(angle) * (LAYOUT.pond.rx + edgeR);
    const z = Math.sin(angle) * (LAYOUT.pond.rz + edgeR);
    const outer = (x / LAYOUT.outer.rx) ** 2 + (z / LAYOUT.outer.rz) ** 2;
    if (outer > 1.03 || isInPond(x, z, 0.3)) continue;
    const scale = rng.range(0.62, 1.52);
    dummy.position.set(x, groundHeightAt(x, z) - 0.015, z);
    dummy.rotation.set(0, rng.range(0, PI2), 0);
    dummy.scale.set(scale * rng.range(0.8, 1.2), scale * rng.range(0.8, 1.3), scale);
    dummy.updateMatrix();
    mesh.setMatrixAt(placed, dummy.matrix);
    color.set(rng.next() > 0.82 ? '#a4b36f' : '#719956').offsetHSL(rng.range(-0.02, 0.025), rng.range(-0.04, 0.05), rng.range(-0.05, 0.09));
    mesh.setColorAt(placed, color);
    placed += 1;
  }
  mesh.count = placed;
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.name = 'shore-grass';
  return mesh;
}

function createMeadowTufts() {
  const rng = new SeededRandom(0x9a8b7c);
  const geo = makeClumpGeometry(9, 0.76, 0.06, 0.26, 0x333);
  const mat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.93,
    metalness: 0,
    side: THREE.DoubleSide,
  });
  addWind(mat, 0.085, 0.82);
  const count = 360;
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.receiveShadow = true;
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  let placed = 0;
  let attempts = 0;
  while (placed < count && attempts < 4000) {
    attempts += 1;
    const angle = rng.range(0, PI2);
    const edgeR = 0.15 + Math.pow(rng.next(), 1.7) * 7.5;
    const x = Math.cos(angle) * (LAYOUT.pond.rx + edgeR);
    const z = Math.sin(angle) * (LAYOUT.pond.rz + edgeR);
    if (isInPond(x, z, 0.25)) continue;
    if ((x / LAYOUT.outer.rx) ** 2 + (z / LAYOUT.outer.rz) ** 2 > 0.99) continue;
    // 起点脚边留一小块落脚的草地，不种过密的草。
    if (Math.hypot(x, z - 21.2) < 1.15) continue;
    const scale = rng.range(0.72, 1.5);
    dummy.position.set(x, groundHeightAt(x, z) - 0.015, z);
    dummy.rotation.set(0, rng.range(0, PI2), 0);
    dummy.scale.set(scale * rng.range(0.8, 1.15), scale * rng.range(0.78, 1.25), scale);
    dummy.updateMatrix();
    mesh.setMatrixAt(placed, dummy.matrix);
    color.set(rng.next() > 0.75 ? '#8da35e' : '#5e814e').offsetHSL(rng.range(-0.018, 0.022), rng.range(-0.04, 0.05), rng.range(-0.05, 0.06));
    mesh.setColorAt(placed, color);
    placed += 1;
  }
  mesh.count = placed;
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.name = 'meadow-tufts';
  return mesh;
}

function createReeds() {
  const rng = new SeededRandom(0x7eed5);
  const geo = makeClumpGeometry(6, 1.2, 0.034, 0.25, 0x22);
  const mat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    roughness: 0.94,
    metalness: 0,
    side: THREE.DoubleSide,
  });
  addWind(mat, 0.15, 0.7);
  const count = 130;
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.receiveShadow = true;
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  let placed = 0;
  let attempts = 0;
  while (placed < count && attempts < 5000) {
    attempts += 1;
    const angle = rng.range(0, PI2);
    const radiusFactor = rng.range(0.86, 1.015);
    const x = Math.cos(angle) * LAYOUT.pond.rx * radiusFactor;
    const z = Math.sin(angle) * LAYOUT.pond.rz * radiusFactor;
    dummy.position.set(x, groundHeightAt(x, z) - 0.02, z);
    dummy.rotation.set(0, rng.range(0, PI2), 0);
    const s = rng.range(0.4, 0.88);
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
    dummy.position.set(x, groundHeightAt(x, z) + rng.range(0.72, 1.16), z);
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
  const padCount = 64;
  const pads = new THREE.InstancedMesh(padGeo, padMat, padCount);
  pads.receiveShadow = true;
  const dummy = new THREE.Object3D();
  for (let i = 0; i < padCount; i += 1) {
    const angle = rng.range(0, PI2);
    const r = rng.range(0.55, 0.94);
    const x = Math.cos(angle) * LAYOUT.pond.rx * r;
    const z = Math.sin(angle) * LAYOUT.pond.rz * r;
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
  const geo = makeClumpGeometry(6, 0.82, 0.05, 0.2, 0x77);
  const mat = new THREE.MeshStandardMaterial({
    color: '#8ba078',
    roughness: 1,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.82,
  });
  addWind(mat, 0.08, 0.45);
  const count = 130;
  const inst = new THREE.InstancedMesh(geo, mat, count);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  for (let i = 0; i < count; i += 1) {
    const angle = rng.range(0, PI2);
    const r = rng.range(0.55, 0.92);
    const x = Math.cos(angle) * LAYOUT.pond.rx * r;
    const z = Math.sin(angle) * LAYOUT.pond.rz * r;
    dummy.position.set(x, pondBedHeightAt(x, z) + 0.03, z);
    dummy.rotation.set(0, rng.range(0, PI2), 0);
    const s = rng.range(0.35, 0.9);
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
    const baseY = inside ? pondBedHeightAt(x, z) : groundHeightAt(x, z);
    const y = baseY + (inside ? scale * 0.08 : 0.14);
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
    [-8.5, 32], [9.5, 32], [-28, 22], [30, 29], [-37, -18], [22, 33], [-20, -33],
    [10, 24], [-19, 18], [31, 6], [-30, 2],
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
    shrub.position.set(x, groundHeightAt(x, z) + 0.16, z);
    shrub.rotation.y = rng.range(0, PI2);
    group.add(shrub);
  }
  return group;
}

function createWildflowers() {
  const rng = new SeededRandom(0xf10a3);
  const stemGeo = new THREE.CylinderGeometry(0.006, 0.01, 0.3, 4);
  stemGeo.translate(0, 0.15, 0);
  const headGeo = new THREE.IcosahedronGeometry(0.06, 0);
  const stemMat = new THREE.MeshStandardMaterial({ color: '#668952', roughness: 1 });
  const headMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.8 });
  const count = 190;
  const stems = new THREE.InstancedMesh(stemGeo, stemMat, count);
  const heads = new THREE.InstancedMesh(headGeo, headMat, count);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  const palette = ['#fff7d8', '#f1d26a', '#f2b8b0', '#e8e2be', '#f8e194'];
  let placed = 0;
  let attempts = 0;
  while (placed < count && attempts < 5000) {
    attempts += 1;
    const angle = rng.range(0, PI2);
    const edge = 0.45 + Math.pow(rng.next(), 1.4) * 14;
    const x = Math.cos(angle) * (LAYOUT.pond.rx + edge);
    const z = Math.sin(angle) * (LAYOUT.pond.rz + edge);
    if (isInPond(x, z, 0.4)) continue;
    if ((x / LAYOUT.outer.rx) ** 2 + (z / LAYOUT.outer.rz) ** 2 > 0.98) continue;
    const y = groundHeightAt(x, z) + 0.01;
    const h = rng.range(0.8, 1.35);
    dummy.position.set(x, y, z);
    dummy.rotation.set(rng.range(-0.16, 0.16), rng.range(0, PI2), rng.range(-0.16, 0.16));
    dummy.scale.set(1, h, 1);
    dummy.updateMatrix();
    stems.setMatrixAt(placed, dummy.matrix);
    dummy.position.set(x, y + 0.3 * h, z);
    dummy.rotation.set(rng.range(0, PI2), rng.range(0, PI2), 0);
    dummy.scale.setScalar(rng.range(0.7, 1.35));
    dummy.updateMatrix();
    heads.setMatrixAt(placed, dummy.matrix);
    heads.setColorAt(placed, color.set(rng.pick(palette)));
    placed += 1;
  }
  stems.count = placed;
  heads.count = placed;
  stems.instanceMatrix.needsUpdate = true;
  heads.instanceMatrix.needsUpdate = true;
  if (heads.instanceColor) heads.instanceColor.needsUpdate = true;
  const group = new THREE.Group();
  group.name = 'wildflowers';
  group.add(stems, heads);
  return group;
}

export function createFlora() {
  const group = new THREE.Group();
  group.name = 'flora';

  group.add(createGrass());
  group.add(createMeadowTufts());
  group.add(createWildflowers());
  group.add(createReeds());
  const lotus = createLotus();
  group.add(lotus.group);
  group.add(createUnderwaterPlants());
  group.add(createTrees());
  group.add(createBoulders());
  group.add(createShrubs());

  return {
    group,
    update(time) {
      windUniform.value = time;
      lotus.flowers.forEach((flower, i) => {
        flower.position.y = LAYOUT.waterY + 0.27 + Math.sin(time * 1.1 + flower.userData.phase) * 0.012;
        flower.rotation.y += 0.0004 * (i % 2 ? 1 : -1);
      });
    },
  };
}
