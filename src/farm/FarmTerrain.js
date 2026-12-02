import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { FARM } from './FarmConfig.js';
import { PI2, SeededRandom, createGroundTexture, makeCanvasTexture } from '../utils.js';

const windUniform = { value: 0 };

function addWind(material, amount = 0.07, speed = 0.9) {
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
          float windPhase = instanceMatrix[3].x * 0.31 + instanceMatrix[3].z * 0.23;
          float sway = sin(uWindTime * uWindSpeed + windPhase) * 0.7 + sin(uWindTime * uWindSpeed * 1.7 + windPhase * 1.8) * 0.3;
          float bend = pow(max(position.y, 0.0), 1.35);
          transformed.x += sway * uWindAmount * bend;
          transformed.z += cos(uWindTime * uWindSpeed * 0.72 + windPhase) * uWindAmount * 0.4 * bend;
        #endif
      `,
    );
  };
  material.customProgramCacheKey = () => `farm-wind-${amount}-${speed}`;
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
    const g = bladeGeometry(height * rng.range(0.6, 1.15), width * rng.range(0.7, 1.2), bend * rng.range(0.4, 1.3), 4);
    g.rotateY(rng.range(0, PI2));
    g.translate(rng.range(-0.09, 0.09), 0, rng.range(-0.09, 0.09));
    geos.push(g);
  }
  return mergeGeometries(geos, false);
}

function createDirtTexture() {
  return makeCanvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#a99670';
    ctx.fillRect(0, 0, w, h);
    const rng = new SeededRandom(0xd1177);
    for (let i = 0; i < 6500; i += 1) {
      const x = rng.range(0, w);
      const y = rng.range(0, h);
      const r = rng.range(0.4, 3.2);
      const light = rng.next() > 0.5;
      ctx.fillStyle = light
        ? `rgba(228,213,179,${rng.range(0.02, 0.11)})`
        : `rgba(68,56,39,${rng.range(0.02, 0.11)})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, PI2);
      ctx.fill();
    }
    // 车辙、脚印和几颗小石子
    for (let i = 0; i < 15; i += 1) {
      const x = rng.range(0, w);
      ctx.strokeStyle = `rgba(75,61,43,${rng.range(0.05, 0.12)})`;
      ctx.lineWidth = rng.range(1, 3);
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.bezierCurveTo(x + rng.range(-22, 22), h * 0.3, x + rng.range(-26, 26), h * 0.7, x + rng.range(-15, 15), h);
      ctx.stroke();
    }
    for (let i = 0; i < 60; i += 1) {
      const x = rng.range(0, w);
      const y = rng.range(0, h);
      ctx.fillStyle = `rgba(68,64,52,${rng.range(0.08, 0.2)})`;
      ctx.beginPath();
      ctx.ellipse(x, y, rng.range(1, 4), rng.range(0.8, 2.4), rng.range(0, PI2), 0, PI2);
      ctx.fill();
    }
  }, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, repeat: [1, 1], anisotropy: 8 });
}

function pathRibbon(points, width, color) {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, 0, z)));
  const segments = Math.max(18, points.length * 18);
  const verts = [];
  const uvs = [];
  const indices = [];
  for (let i = 0; i <= segments; i += 1) {
    const t = i / segments;
    const p = curve.getPoint(t);
    const tangent = curve.getTangent(t);
    const nx = -tangent.z;
    const nz = tangent.x;
    const wobble = Math.sin(t * 19.7) * 0.34 + Math.sin(t * 7.1 + 1.8) * 0.2;
    const half = width * 0.5 + wobble;
    verts.push(p.x + nx * half, 0.018, p.z + nz * half);
    verts.push(p.x - nx * half, 0.018, p.z - nz * half);
    uvs.push(0, t * 14, 1, t * 14);
    if (i < segments) {
      const k = i * 2;
      indices.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness: 1,
    metalness: 0,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  return mesh;
}

function createPond() {
  const group = new THREE.Group();
  group.name = 'farm-pond';
  const { x, z, rx, rz } = FARM.pond;

  const mud = new THREE.Mesh(
    new THREE.CircleGeometry(1, 64),
    new THREE.MeshStandardMaterial({ color: '#596251', roughness: 0.98 }),
  );
  mud.rotation.x = -Math.PI / 2;
  mud.scale.set(rx + 0.7, rz + 0.7, 1);
  mud.position.set(x, 0.012, z);
  mud.receiveShadow = true;
  group.add(mud);

  const waterMat = new THREE.MeshPhysicalMaterial({
    color: '#4d7f7b',
    roughness: 0.16,
    metalness: 0.06,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    envMapIntensity: 1.1,
    clearcoat: 0.7,
    clearcoatRoughness: 0.16,
  });
  const water = new THREE.Mesh(new THREE.CircleGeometry(1, 64), waterMat);
  water.rotation.x = -Math.PI / 2;
  water.scale.set(rx, rz, 1);
  water.position.set(x, 0.055, z);
  water.receiveShadow = false;
  group.add(water);

  // 几圈缓慢移动的涟漪，让池塘不是一块静止的玻璃。
  const rippleGroup = new THREE.Group();
  const rippleMat = new THREE.MeshBasicMaterial({
    color: '#d7e5cc',
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  for (let i = 0; i < 4; i += 1) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.96, 1, 48), rippleMat.clone());
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(x + Math.sin(i * 2.1) * 2.1, 0.065, z + Math.cos(i * 1.7) * 1.4);
    ring.scale.setScalar(0.4 + i * 0.24);
    rippleGroup.add(ring);
  }
  group.add(rippleGroup);

  // 岸边的芦苇与香蒲
  const rng = new SeededRandom(0x77aa5);
  const reedGeo = makeClumpGeometry(6, 1.15, 0.035, 0.22, 0x919);
  const reedMat = new THREE.MeshStandardMaterial({ color: '#77825a', roughness: 0.95, side: THREE.DoubleSide });
  addWind(reedMat, 0.12, 0.66);
  const reeds = new THREE.InstancedMesh(reedGeo, reedMat, 64);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  for (let i = 0; i < 64; i += 1) {
    const a = rng.range(0, PI2);
    const edge = rng.range(0.96, 1.16);
    const px = x + Math.cos(a) * rx * edge;
    const pz = z + Math.sin(a) * rz * edge;
    dummy.position.set(px, 0, pz);
    dummy.rotation.set(0, rng.range(0, PI2), 0);
    const s = rng.range(0.52, 1.0);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    reeds.setMatrixAt(i, dummy.matrix);
    color.set('#76845a').offsetHSL(rng.range(-0.02, 0.02), rng.range(-0.04, 0.05), rng.range(-0.05, 0.06));
    reeds.setColorAt(i, color);
  }
  reeds.instanceMatrix.needsUpdate = true;
  if (reeds.instanceColor) reeds.instanceColor.needsUpdate = true;
  group.add(reeds);

  const lilyGeo = new THREE.CircleGeometry(0.34, 12, 0.32, Math.PI * 1.75);
  const lilyMat = new THREE.MeshStandardMaterial({ color: '#4d7440', roughness: 0.86, side: THREE.DoubleSide });
  const lilies = new THREE.InstancedMesh(lilyGeo, lilyMat, 14);
  for (let i = 0; i < 14; i += 1) {
    const a = rng.range(0, PI2);
    const r = rng.range(0.2, 0.82);
    dummy.position.set(x + Math.cos(a) * rx * r, 0.07, z + Math.sin(a) * rz * r);
    dummy.rotation.set(-Math.PI / 2, rng.range(0, PI2), 0);
    dummy.scale.setScalar(rng.range(0.7, 1.35));
    dummy.updateMatrix();
    lilies.setMatrixAt(i, dummy.matrix);
  }
  lilies.instanceMatrix.needsUpdate = true;
  lilies.receiveShadow = true;
  group.add(lilies);

  return {
    group,
    update(time) {
      waterMat.envMapIntensity = 1.0 + Math.sin(time * 0.4) * 0.08;
      rippleGroup.children.forEach((ring, i) => {
        const t = (time * (0.045 + i * 0.008) + i * 0.27) % 1;
        ring.scale.setScalar(0.35 + t * 2.2);
        ring.material.opacity = (1 - t) * 0.18;
      });
    },
  };
}

function createRocks() {
  const rng = new SeededRandom(0x22f11);
  const geo = new THREE.DodecahedronGeometry(1, 0);
  const mat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.92, flatShading: true });
  const count = 26;
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  for (let i = 0; i < count; i += 1) {
    let x;
    let z;
    if (i < 11) {
      const a = rng.range(0, PI2);
      x = FARM.pond.x + Math.cos(a) * FARM.pond.rx * rng.range(0.94, 1.2);
      z = FARM.pond.z + Math.sin(a) * FARM.pond.rz * rng.range(0.94, 1.2);
    } else {
      const a = rng.range(0, PI2);
      const r = rng.range(FARM.forestInner - 3, FARM.forestInner + 8);
      x = Math.cos(a) * r;
      z = Math.sin(a) * r;
    }
    dummy.position.set(x, 0.08, z);
    dummy.rotation.set(rng.range(0, 0.7), rng.range(0, PI2), rng.range(0, 0.4));
    dummy.scale.set(rng.range(0.3, 1.0), rng.range(0.2, 0.7), rng.range(0.35, 1.05));
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    color.set('#8c8f7c').offsetHSL(rng.range(-0.02, 0.02), rng.range(-0.02, 0.03), rng.range(-0.08, 0.07));
    mesh.setColorAt(i, color);
  }
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function createFarmTerrain() {
  const group = new THREE.Group();
  group.name = 'farm-terrain';

  const groundTex = createGroundTexture();
  groundTex.repeat.set(22, 22);
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(150, 150, 1, 1),
    new THREE.MeshStandardMaterial({ map: groundTex, color: '#aab88d', roughness: 1, metalness: 0 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = 0;
  ground.receiveShadow = true;
  group.add(ground);

  // 林地颜色更深的一圈，把空地和密林分开。
  const forestFloor = new THREE.Mesh(
    new THREE.RingGeometry(FARM.forestInner - 2, 82, 96, 1),
    new THREE.MeshStandardMaterial({ color: '#586747', roughness: 1, side: THREE.DoubleSide }),
  );
  forestFloor.rotation.x = -Math.PI / 2;
  forestFloor.position.y = 0.006;
  forestFloor.receiveShadow = true;
  group.add(forestFloor);

  const dirtTexture = createDirtTexture();
  const pathMat = new THREE.MeshStandardMaterial({
    map: dirtTexture,
    color: '#e8d8b3',
    roughness: 0.98,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const paths = new THREE.Group();
  paths.add(pathRibbon([[0, 35], [0, 24], [-0.4, 14], [0, 2], [0, -18]], 3.6, '#a2946f'));
  paths.add(pathRibbon([[0, 6], [6, 4], [10, 1], [13, -2]], 2.2, '#9e906d'));
  paths.add(pathRibbon([[0, 4], [-5, 2], [-10, 0], [-14, -3]], 2.2, '#9e906d'));
  paths.add(pathRibbon([[0, 14], [6, 15], [11, 16], [14, 18]], 2.2, '#9e906d'));
  paths.add(pathRibbon([[0, 14], [7, 11], [14, 12], [17, 14]], 1.8, '#9e906d'));
  paths.add(pathRibbon([[-5, 26], [-10, 23], [-16, 24], [-22, 25]], 1.8, '#978b6b'));
  paths.children.forEach((path) => {
    path.material = pathMat;
    group.add(path);
  });

  const pond = createPond();
  group.add(pond.group);
  group.add(createRocks());

  // 草地：避开道路、池塘和建筑。
  const rng = new SeededRandom(0x51c0ffee);
  const grassGeo = makeClumpGeometry(7, 0.66, 0.04, 0.2, 0x444);
  const grassMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.94, side: THREE.DoubleSide });
  addWind(grassMat, 0.08, 0.85);
  const grass = new THREE.InstancedMesh(grassGeo, grassMat, 1500);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  let placed = 0;
  let attempts = 0;
  while (placed < 1500 && attempts < 12000) {
    attempts += 1;
    const a = rng.range(0, PI2);
    const r = Math.sqrt(rng.next()) * (FARM.walkRadius + 1);
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (Math.abs(x) < 2.7 && z > -18 && z < 35) continue;
    if ((x - 0) ** 2 / 8.8 ** 2 + (z + 25) ** 2 / 6 ** 2 < 1) continue;
    if ((x - -12.5) ** 2 / 5 ** 2 + (z + 18.5) ** 2 / 4.5 ** 2 < 1) continue;
    const pondDx = (x - FARM.pond.x) / (FARM.pond.rx + 0.8);
    const pondDz = (z - FARM.pond.z) / (FARM.pond.rz + 0.8);
    if (pondDx * pondDx + pondDz * pondDz < 1) continue;
    if (Math.hypot(x, z - 30) < 1.5) continue;
    const scale = rng.range(0.55, 1.25);
    dummy.position.set(x, 0.005, z);
    dummy.rotation.set(0, rng.range(0, PI2), 0);
    dummy.scale.set(scale * rng.range(0.8, 1.2), scale * rng.range(0.8, 1.25), scale);
    dummy.updateMatrix();
    grass.setMatrixAt(placed, dummy.matrix);
    color.set(rng.next() > 0.8 ? '#9eaa72' : '#648653').offsetHSL(rng.range(-0.02, 0.02), rng.range(-0.04, 0.05), rng.range(-0.05, 0.08));
    grass.setColorAt(placed, color);
    placed += 1;
  }
  grass.count = placed;
  grass.instanceMatrix.needsUpdate = true;
  if (grass.instanceColor) grass.instanceColor.needsUpdate = true;
  group.add(grass);

  // 野花：农场比鱼塘更有人烟，散一些白的、黄的、紫的小花。
  const petalGeo = new THREE.CircleGeometry(0.045, 5);
  const flowerMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.8, side: THREE.DoubleSide });
  const flowers = new THREE.InstancedMesh(petalGeo, flowerMat, 220);
  const flowerColors = ['#f4eab9', '#e5d67a', '#d9d4e1', '#f2f0e7', '#d6a8a1'];
  for (let i = 0; i < 220; i += 1) {
    const a = rng.range(0, PI2);
    const r = Math.sqrt(rng.next()) * (FARM.walkRadius - 1);
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    dummy.position.set(x, rng.range(0.16, 0.42), z);
    dummy.rotation.set(-Math.PI / 2 + rng.range(-0.2, 0.2), rng.range(0, PI2), 0);
    dummy.scale.setScalar(rng.range(0.7, 1.8));
    dummy.updateMatrix();
    flowers.setMatrixAt(i, dummy.matrix);
    color.set(rng.pick(flowerColors));
    flowers.setColorAt(i, color);
  }
  flowers.instanceMatrix.needsUpdate = true;
  if (flowers.instanceColor) flowers.instanceColor.needsUpdate = true;
  group.add(flowers);

  return {
    group,
    water: pond,
    update(time) {
      windUniform.value = time;
      pond.update(time);
    },
  };
}
