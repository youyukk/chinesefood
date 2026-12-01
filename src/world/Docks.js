import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { LAYOUT } from './layout.js';
import { createSoftGlowTexture, createWoodTexture, SeededRandom, cylinderBetween, PI2 } from '../utils.js';

const DECKS = [
  { id: 'south-end', x0: -4.4, x1: 4.4, z0: 6.8, z1: 12.8, longAxis: 'x' },
  { id: 'south-main', x0: -2.3, x1: 2.3, z0: 12.8, z1: 23.8, longAxis: 'x' },
  { id: 'south-entry', x0: -5.4, x1: 5.4, z0: 23.8, z1: 29.4, longAxis: 'x' },
  { id: 'north-end', x0: -4.4, x1: 4.4, z0: -12.8, z1: -6.8, longAxis: 'x' },
  { id: 'north-main', x0: -2.3, x1: 2.3, z0: -23.8, z1: -12.8, longAxis: 'x' },
  { id: 'north-entry', x0: -4.4, x1: 4.4, z0: -29.4, z1: -23.8, longAxis: 'x' },
  { id: 'east-main', x0: 10.8, x1: 27.2, z0: -2.3, z1: 2.3, longAxis: 'z' },
  { id: 'west-main', x0: -27.2, x1: -10.8, z0: -2.3, z1: 2.3, longAxis: 'z' },
];

function makeDeckInstances(material) {
  const rng = new SeededRandom(0xf15a1e);
  const planks = [];
  const gap = 0.03;
  for (const deck of DECKS) {
    const span = deck.longAxis === 'x' ? deck.x1 - deck.x0 : deck.z1 - deck.z0;
    const width = deck.longAxis === 'x' ? deck.z1 - deck.z0 : deck.x1 - deck.x0;
    const count = Math.floor(span / 0.32);
    const step = span / count;
    for (let i = 0; i < count; i += 1) {
      const offset = (i + 0.5) * step;
      let x;
      let z;
      let sx;
      let sz;
      if (deck.longAxis === 'x') {
        x = (deck.x0 + deck.x1) / 2;
        z = deck.z0 + offset;
        sx = width - 0.1;
        sz = step - gap;
      } else {
        x = deck.x0 + offset;
        z = (deck.z0 + deck.z1) / 2;
        sx = step - gap;
        sz = width - 0.1;
      }
      planks.push({
        x,
        z,
        sx,
        sz,
        tone: rng.range(0.78, 1.04),
        angle: rng.range(-0.006, 0.006),
        y: LAYOUT.walkY - 0.06 + rng.range(-0.014, 0.014),
      });
    }
  }

  const geometry = new THREE.BoxGeometry(1, 0.1, 1);
  const mesh = new THREE.InstancedMesh(geometry, material, planks.length);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();
  planks.forEach((p, i) => {
    dummy.position.set(p.x, p.y, p.z);
    dummy.rotation.set(0, p.angle, 0);
    dummy.scale.set(p.sx, 1, p.sz);
    dummy.updateMatrix();
    mesh.setMatrixAt(i, dummy.matrix);
    color.setRGB(0.9 * p.tone, 0.79 * p.tone, 0.62 * p.tone);
    mesh.setColorAt(i, color);
  });
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  mesh.name = 'dock-planks';
  return { mesh, planks };
}

function addDockUnderstructure(group) {
  const beamMaterial = new THREE.MeshStandardMaterial({
    color: '#4a3627',
    roughness: 0.92,
    metalness: 0.01,
  });
  const postMaterial = new THREE.MeshStandardMaterial({
    color: '#5b4431',
    roughness: 0.9,
    metalness: 0.01,
  });
  const postGeometry = new THREE.CylinderGeometry(0.1, 0.14, 3.2, 7);
  postGeometry.translate(0, -1.6, 0);

  const posts = [];
  const addPost = (x, z, height = 3.2, top = LAYOUT.walkY + 0.04) => {
    const dummy = new THREE.Object3D();
    dummy.position.set(x, top, z);
    dummy.rotation.y = Math.random() * PI2;
    dummy.scale.set(1, height / 3.2, 1);
    dummy.updateMatrix();
    posts.push(dummy.matrix.clone());
  };

  for (const deck of DECKS) {
    const long = deck.longAxis === 'x' ? deck.z1 - deck.z0 : deck.x1 - deck.x0;
    const count = Math.max(2, Math.round(long / 3.2));
    for (let i = 0; i <= count; i += 1) {
      const t = i / count;
      if (deck.longAxis === 'x') {
        const z = deck.z0 + 0.25 + (deck.z1 - deck.z0 - 0.5) * t;
        addPost(deck.x0 + 0.18, z);
        addPost(deck.x1 - 0.18, z);
      } else {
        const x = deck.x0 + 0.25 + (deck.x1 - deck.x0 - 0.5) * t;
        addPost(x, deck.z0 + 0.18);
        addPost(x, deck.z1 - 0.18);
      }
    }

    // 甲板边缘的横梁
    const cx = (deck.x0 + deck.x1) / 2;
    const cz = (deck.z0 + deck.z1) / 2;
    const w = deck.x1 - deck.x0;
    const d = deck.z1 - deck.z0;
    const sideBeamGeo = new THREE.BoxGeometry(w + 0.18, 0.18, 0.18);
    const foreBeamGeo = new THREE.BoxGeometry(0.18, 0.18, d + 0.18);
    for (const side of [-1, 1]) {
      if (deck.longAxis === 'x') {
        const beam = new THREE.Mesh(sideBeamGeo, beamMaterial);
        beam.position.set(cx, LAYOUT.walkY - 0.13, cz + side * (d / 2 - 0.08));
        beam.castShadow = true;
        group.add(beam);
      } else {
        const beam = new THREE.Mesh(foreBeamGeo, beamMaterial);
        beam.position.set(cx + side * (w / 2 - 0.08), LAYOUT.walkY - 0.13, cz);
        beam.castShadow = true;
        group.add(beam);
      }
    }

    // 有些探入水里的桩，会在水面留下深色的倒影
    if (Math.abs(cz) < 20 && Math.abs(cx) < 20) {
      const shadow = new THREE.Mesh(
        new THREE.CircleGeometry(0.48, 12),
        new THREE.MeshBasicMaterial({ color: '#1d3832', transparent: true, opacity: 0.12, depthWrite: false }),
      );
      shadow.rotation.x = -Math.PI / 2;
      shadow.position.set(cx, 0.02, cz);
      shadow.scale.set(2.8, 1.3, 1);
      group.add(shadow);
    }
  }

  const inst = new THREE.InstancedMesh(postGeometry, postMaterial, posts.length);
  posts.forEach((matrix, i) => inst.setMatrixAt(i, matrix));
  inst.instanceMatrix.needsUpdate = true;
  inst.castShadow = true;
  inst.receiveShadow = true;
  group.add(inst);
}

function addRailings(group) {
  const railData = [
    { x0: -2.34, z0: 12.8, x1: -2.34, z1: 23.8, axis: 'z' },
    { x0: 2.34, z0: 12.8, x1: 2.34, z1: 23.8, axis: 'z' },
    { x0: -4.46, z0: 6.8, x1: -4.46, z1: 12.8, axis: 'z' },
    { x0: 4.46, z0: 6.8, x1: 4.46, z1: 12.8, axis: 'z' },
    { x0: -2.34, z0: -23.8, x1: -2.34, z1: -12.8, axis: 'z' },
    { x0: 2.34, z0: -23.8, x1: 2.34, z1: -12.8, axis: 'z' },
    { x0: -4.46, z0: -12.8, x1: -4.46, z1: -6.8, axis: 'z' },
    { x0: 4.46, z0: -12.8, x1: 4.46, z1: -6.8, axis: 'z' },
    { x0: 10.8, z0: -2.34, x1: 27.2, z1: -2.34, axis: 'x' },
    { x0: 10.8, z0: 2.34, x1: 27.2, z1: 2.34, axis: 'x' },
    { x0: -27.2, z0: -2.34, x1: -10.8, z1: -2.34, axis: 'x' },
    { x0: -27.2, z0: 2.34, x1: -10.8, z1: 2.34, axis: 'x' },
  ];

  const postMat = new THREE.MeshStandardMaterial({ color: '#6b5137', roughness: 0.9 });
  const postGeo = new THREE.CylinderGeometry(0.055, 0.075, 1.02, 6);
  const postPositions = [];
  const ropeGeos = [];
  const railGeos = [];
  const rng = new SeededRandom(0xa11ce);

  for (const side of railData) {
    const length = side.axis === 'z' ? side.z1 - side.z0 : side.x1 - side.x0;
    const count = Math.max(2, Math.round(length / 3.1));
    const points = [];
    for (let i = 0; i <= count; i += 1) {
      const t = i / count;
      const x = side.axis === 'z' ? side.x0 : side.x0 + (side.x1 - side.x0) * t;
      const z = side.axis === 'z' ? side.z0 + (side.z1 - side.z0) * t : side.z0;
      points.push(new THREE.Vector3(x, LAYOUT.walkY, z));
      postPositions.push({ x, z, lean: rng.range(-0.025, 0.025) });
    }

    for (let i = 0; i < points.length - 1; i += 1) {
      const a = points[i];
      const b = points[i + 1];
      const topA = new THREE.Vector3(a.x, LAYOUT.walkY + 0.94, a.z);
      const topB = new THREE.Vector3(b.x, LAYOUT.walkY + 0.94, b.z);

      // 一道细竹扶手
      const rail = cylinderBetween(topA, topB, 0.028, postMat, 5);
      rail.castShadow = true;
      rail.geometry.applyMatrix4(rail.matrix);
      railGeos.push(rail.geometry);

      // 两根微微下垂的麻绳
      for (const height of [0.74, 0.52]) {
        const mid = new THREE.Vector3().addVectors(a, b).multiplyScalar(0.5);
        mid.y = LAYOUT.walkY + height - 0.08;
        const start = new THREE.Vector3(a.x, LAYOUT.walkY + height, a.z);
        const end = new THREE.Vector3(b.x, LAYOUT.walkY + height, b.z);
        const curve = new THREE.QuadraticBezierCurve3(start, mid, end);
        const tube = new THREE.TubeGeometry(curve, 7, 0.012, 4, false);
        ropeGeos.push(tube);
      }
    }
  }

  const inst = new THREE.InstancedMesh(postGeo, postMat, postPositions.length);
  const dummy = new THREE.Object3D();
  postPositions.forEach((p, i) => {
    dummy.position.set(p.x, LAYOUT.walkY + 0.5, p.z);
    dummy.rotation.set(p.lean, 0, p.lean * 0.8);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);
  });
  inst.instanceMatrix.needsUpdate = true;
  inst.castShadow = true;
  inst.name = 'railing-posts';
  group.add(inst);

  if (railGeos.length) {
    const merged = mergeGeometries(railGeos, false);
    const rails = new THREE.Mesh(merged, new THREE.MeshStandardMaterial({ color: '#6f5538', roughness: 0.88 }));
    rails.castShadow = true;
    group.add(rails);
  }
  if (ropeGeos.length) {
    const merged = mergeGeometries(ropeGeos, false);
    const ropes = new THREE.Mesh(merged, new THREE.MeshStandardMaterial({ color: '#b29b6d', roughness: 1 }));
    ropes.castShadow = true;
    group.add(ropes);
  }
}

function makeLantern(scale = 1) {
  const group = new THREE.Group();
  const paperMat = new THREE.MeshStandardMaterial({
    color: '#c45137',
    emissive: new THREE.Color('#8b2818'),
    emissiveIntensity: 0.65,
    roughness: 0.72,
    metalness: 0,
  });
  const bambooMat = new THREE.MeshStandardMaterial({ color: '#4d3a28', roughness: 0.91 });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#c49c59', roughness: 0.5, metalness: 0.45 });

  const paper = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.2, 0.5, 12, 1, true), paperMat);
  paper.castShadow = true;
  group.add(paper);

  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.16, 0.055, 12), bambooMat);
  top.position.y = 0.27;
  group.add(top);
  const bottom = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.1, 0.055, 12), bambooMat);
  bottom.position.y = -0.27;
  group.add(bottom);

  for (const x of [-0.13, 0.13]) {
    const rib = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.48, 3), bambooMat);
    rib.position.set(x, 0, 0);
    group.add(rib);
  }

  const tassel = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.18, 4), goldMat);
  tassel.position.y = -0.38;
  group.add(tassel);
  for (let i = 0; i < 5; i += 1) {
    const thread = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.006, 0.1, 3), goldMat);
    thread.position.set((i - 2) * 0.018, -0.48, 0.01);
    thread.rotation.z = (i - 2) * 0.03;
    group.add(thread);
  }

  const glowTexture = createSoftGlowTexture([255, 173, 108]);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTexture,
    color: '#ffc787',
    transparent: true,
    opacity: 0.48,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  }));
  glow.scale.set(1.5, 1.5, 1);
  group.add(glow);

  group.scale.setScalar(scale);
  return group;
}

export function createDocks() {
  const group = new THREE.Group();
  group.name = 'docks';

  const woodTexture = createWoodTexture();
  const plankMat = new THREE.MeshStandardMaterial({
    map: woodTexture,
    color: '#d0b18a',
    roughness: 0.9,
    metalness: 0,
  });
  const { mesh } = makeDeckInstances(plankMat);
  group.add(mesh);

  addDockUnderstructure(group);
  addRailings(group);

  const lanternPoles = [
    { x: -2.65, z: 18.3, side: 1 },
    { x: 2.65, z: 12.0, side: -1 },
    { x: -2.65, z: -9.8, side: 1 },
    { x: 2.65, z: -20.0, side: -1 },
  ];
  const lanterns = [];
  const postMat = new THREE.MeshStandardMaterial({ color: '#59442f', roughness: 0.9 });
  const bambooMat = new THREE.MeshStandardMaterial({ color: '#72623c', roughness: 0.88 });
  const glowTexture = createSoftGlowTexture([255, 195, 123]);

  for (const data of lanternPoles) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.09, 2.18, 7), postMat);
    pole.position.set(data.x, LAYOUT.walkY + 1.09, data.z);
    pole.castShadow = true;
    group.add(pole);

    const armEnd = new THREE.Vector3(data.x + data.side * 0.52, LAYOUT.walkY + 2.13, data.z);
    const armStart = new THREE.Vector3(data.x, LAYOUT.walkY + 2.08, data.z);
    const arm = cylinderBetween(armStart, armEnd, 0.028, bambooMat, 5);
    group.add(arm);

    const hanger = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.23, 3), bambooMat);
    hanger.position.set(armEnd.x, armEnd.y - 0.12, armEnd.z);
    group.add(hanger);

    const lantern = makeLantern(1);
    lantern.position.set(armEnd.x, armEnd.y - 0.52, armEnd.z);
    lantern.userData.phase = Math.random() * PI2;
    group.add(lantern);
    lanterns.push(lantern);

    const aura = new THREE.Sprite(new THREE.SpriteMaterial({
      map: glowTexture,
      color: '#ffbd79',
      transparent: true,
      opacity: 0.13,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    aura.scale.set(3.5, 3.5, 1);
    aura.position.set(armEnd.x, armEnd.y - 0.4, armEnd.z);
    group.add(aura);
  }

  // 两个真正发光的小点，只负责把木栈桥照暖，不追求物理正确。
  const lightA = new THREE.PointLight('#ffb374', 4.2, 8, 2);
  lightA.position.set(-4.7, LAYOUT.walkY + 1.6, 7.0);
  group.add(lightA);
  const lightB = new THREE.PointLight('#ffaf72', 3.2, 7, 2);
  lightB.position.set(2.65, LAYOUT.walkY + 1.55, 12.0);
  group.add(lightB);

  return {
    group,
    lanterns,
    update(time) {
      lanterns.forEach((lantern, i) => {
        lantern.rotation.z = Math.sin(time * 0.6 + i * 1.7) * 0.035;
        lantern.rotation.x = Math.cos(time * 0.45 + i) * 0.02;
      });
    },
  };
}
