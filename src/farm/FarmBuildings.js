import * as THREE from 'three';
import { PI2, SeededRandom, createWoodTexture } from '../utils.js';
import { FARM } from './FarmConfig.js';

function material(color, options = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: 0.9, metalness: 0, ...options });
}

const woodTexture = createWoodTexture();
const mats = {
  barn: material('#8d4b38', { roughness: 0.96, map: woodTexture }),
  barnDark: material('#63362a', { roughness: 0.98 }),
  timber: material('#5d432f', { roughness: 0.98 }),
  timberLight: material('#8b6745', { roughness: 0.94 }),
  roof: material('#4a3d32', { roughness: 0.92, metalness: 0.02 }),
  roofLight: material('#665243', { roughness: 0.95 }),
  trim: material('#e6d9bb', { roughness: 0.82 }),
  stone: material('#8e8c7a', { roughness: 0.96, flatShading: true }),
  hay: material('#c3a45c', { roughness: 0.98 }),
  hayLight: material('#d3b76f', { roughness: 0.98 }),
  darkHole: material('#171b16', { roughness: 1 }),
  water: new THREE.MeshPhysicalMaterial({
    color: '#507f7e', roughness: 0.17, metalness: 0.05, transparent: true, opacity: 0.74,
    depthWrite: false, clearcoat: 0.6, clearcoatRoughness: 0.2,
  }),
};

function box(parent, width, height, depth, x, y, z, mat, rotation = null) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(width, height, depth), mat);
  mesh.position.set(x, y, z);
  if (rotation) mesh.rotation.set(rotation[0], rotation[1], rotation[2]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function cylinder(parent, radiusTop, radiusBottom, height, x, y, z, mat, rotation = null, segments = 10) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments), mat);
  mesh.position.set(x, y, z);
  if (rotation) mesh.rotation.set(rotation[0], rotation[1], rotation[2]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function gableTriangle(width, height) {
  const shape = new THREE.Shape();
  shape.moveTo(-width / 2, 0);
  shape.lineTo(width / 2, 0);
  shape.lineTo(0, height);
  shape.closePath();
  return new THREE.ShapeGeometry(shape);
}

function createBarn() {
  const { x, z, width, depth, height } = FARM.barn;
  const group = new THREE.Group();
  group.name = 'barn';
  group.position.set(x, 0, z);

  box(group, width, height, depth, 0, height / 2, 0, mats.barn);
  // 深色木框与竖向板缝。
  for (let i = -3; i <= 3; i += 1) {
    box(group, 0.16, height * 0.9, depth + 0.05, i * 1.9, height * 0.46, 0.02, mats.barnDark);
  }
  box(group, width + 0.3, 0.32, depth + 0.3, 0, 0.16, 0, mats.stone);
  box(group, width + 0.4, 0.22, depth + 0.4, 0, height - 0.15, 0, mats.timber);

  // 双坡屋顶：脊线沿 z 轴。
  const roofAngle = 0.62;
  const slope = 7.8;
  const roofY = height + 1.0;
  box(group, slope, 0.26, depth + 1.3, -3.25, roofY + 0.65, 0, mats.roof, [0, 0, roofAngle]);
  box(group, slope, 0.26, depth + 1.3, 3.25, roofY + 0.65, 0, mats.roof, [0, 0, -roofAngle]);
  box(group, 0.32, 1.4, depth + 1.4, 0, height + 1.16, 0, mats.roofLight);

  const frontGable = new THREE.Mesh(gableTriangle(width, 2.35), mats.barnDark);
  frontGable.position.set(0, height, depth / 2 + 0.07);
  group.add(frontGable);
  const backGable = new THREE.Mesh(gableTriangle(width, 2.35), mats.barnDark);
  backGable.position.set(0, height, -depth / 2 - 0.07);
  backGable.rotation.y = Math.PI;
  group.add(backGable);

  // 大门、门框和斜撑。
  box(group, 4.2, 3.55, 0.16, 0, 1.8, depth / 2 + 0.08, mats.timber);
  box(group, 3.55, 3.05, 0.12, 0, 1.55, depth / 2 + 0.17, mats.barnDark);
  box(group, 0.22, 3.55, 0.28, -2.2, 1.8, depth / 2 + 0.12, mats.trim);
  box(group, 0.22, 3.55, 0.28, 2.2, 1.8, depth / 2 + 0.12, mats.trim);
  box(group, 4.55, 0.22, 0.3, 0, 3.63, depth / 2 + 0.12, mats.trim);
  for (const side of [-1, 1]) {
    box(group, 0.16, 3.75, 0.05, side * 1.12, 1.85, depth / 2 + 0.23, mats.timberLight, [0, 0, side * 0.62]);
  }

  // 山墙窗与侧窗。
  box(group, 1.2, 0.9, 0.14, 0, height + 0.76, depth / 2 + 0.2, mats.darkHole);
  box(group, 1.48, 1.15, 0.12, 0, height + 0.76, depth / 2 + 0.25, mats.trim);
  for (const side of [-1, 1]) {
    box(group, 0.14, 1.0, 1.35, side * (width / 2 + 0.02), 3.0, -0.8, mats.darkHole);
    box(group, 0.1, 1.24, 1.58, side * (width / 2 + 0.08), 3.0, -0.8, mats.trim);
  }

  // 屋顶鸽楼：这是农场的视觉地标，也是鸽子栖居的地方。
  const loftY = height + 3.05;
  box(group, 2.4, 1.5, 2.2, 0, loftY, -0.15, mats.timber);
  const loftRoof = new THREE.Mesh(new THREE.ConeGeometry(1.85, 0.88, 4), mats.roof);
  loftRoof.position.set(0, loftY + 0.95, -0.15);
  loftRoof.rotation.y = Math.PI / 4;
  loftRoof.castShadow = true;
  loftRoof.receiveShadow = true;
  group.add(loftRoof);
  cylinder(group, 0.02, 0.02, 0.26, 0, loftY + 1.5, -0.15, mats.trim, [0, 0, 0], 5);
  for (let i = -1; i <= 1; i += 1) {
    cylinder(group, 0.25, 0.25, 0.08, i * 0.58, loftY + 0.2, 0.99, mats.darkHole, [Math.PI / 2, 0, 0], 12);
  }
  // 鸽楼下的承托斜木。
  for (const side of [-1, 1]) {
    box(group, 0.18, 1.7, 0.2, side * 0.95, height + 2.0, 0.95, mats.timber, [0.25, 0, 0]);
  }

  return group;
}

function createCoop() {
  const { x, z, width, depth, height } = FARM.coop;
  const group = new THREE.Group();
  group.name = 'chicken-coop';
  group.position.set(x, 0, z);
  box(group, width, height - 0.35, depth, 0, (height - 0.35) / 2, 0, mats.timber);
  for (let i = -1; i <= 1; i += 1) {
    box(group, 0.12, height - 0.55, depth + 0.04, i * 1.45, (height - 0.4) / 2, 0.01, mats.timberLight);
  }
  // 单坡屋顶
  box(group, width + 0.7, 0.15, depth + 0.9, 0, height - 0.12, 0, mats.roof, [0.28, 0, 0]);
  box(group, width + 0.2, 0.2, 0.22, 0, height - 0.55, depth / 2 + 0.05, mats.timberLight);
  // 小鸡门与坡道
  box(group, 1.05, 1.25, 0.12, 0.6, 0.65, depth / 2 + 0.08, mats.darkHole);
  box(group, 1.2, 0.12, 2.0, 0.6, 0.46, depth / 2 + 0.74, mats.timberLight, [-0.24, 0, 0]);
  // 侧面的产蛋箱
  box(group, 1.35, 0.75, 1.0, -width / 2 - 0.2, 0.65, 0.2, mats.timberLight);
  box(group, 1.0, 0.08, 0.65, -width / 2 - 0.2, 1.03, 0.2, mats.hay);
  // 屋前栖架
  for (let i = -1; i <= 1; i += 1) {
    cylinder(group, 0.06, 0.07, 2.4, i * 1.2, 0.95, depth / 2 + 0.45, mats.timberLight, [0, 0, Math.PI / 2]);
    cylinder(group, 0.06, 0.07, 1.2, i * 1.2 - 0.8, 0.55, depth / 2 + 0.45, mats.timberLight);
  }
  return group;
}

function addFence(group, pasture, gateAngle) {
  const { x, z, rx, rz } = pasture;
  const segments = 18;
  const postGeo = new THREE.CylinderGeometry(0.08, 0.1, 1.02, 6);
  postGeo.translate(0, 0.51, 0);
  const railGeo = new THREE.BoxGeometry(1, 0.1, 0.1);
  railGeo.translate(0.5, 0, 0);
  const postMat = material('#6c543d', { roughness: 0.98 });
  const railMat = material('#826648', { roughness: 0.95 });
  const posts = new THREE.InstancedMesh(postGeo, postMat, segments + 1);
  const rails = new THREE.InstancedMesh(railGeo, railMat, (segments - 1) * 2);
  const dummy = new THREE.Object3D();
  const points = [];
  for (let i = 0; i <= segments; i += 1) {
    const a = (i / segments) * PI2;
    points.push({ x: x + Math.cos(a) * rx, z: z + Math.sin(a) * rz, a });
  }
  let railIndex = 0;
  for (let i = 0; i <= segments; i += 1) {
    dummy.position.set(points[i].x, 0, points[i].z);
    dummy.rotation.set(0, points[i].a, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    posts.setMatrixAt(i, dummy.matrix);
    if (i < segments) {
      // 留一个朝向农场中心的门。
      let gateDelta = Math.abs(((points[i].a - gateAngle + Math.PI * 3) % PI2) - Math.PI);
      if (gateDelta < 0.3) continue;
      const next = points[i + 1];
      const mx = (points[i].x + next.x) / 2;
      const mz = (points[i].z + next.z) / 2;
      const len = Math.hypot(next.x - points[i].x, next.z - points[i].z);
      const angle = Math.atan2(next.z - points[i].z, next.x - points[i].x);
      for (const h of [0.42, 0.78]) {
        dummy.position.set(mx, h, mz);
        dummy.rotation.set(0, -angle, 0);
        dummy.scale.set(len, 1, 1);
        dummy.updateMatrix();
        rails.setMatrixAt(railIndex, dummy.matrix);
        railIndex += 1;
      }
    }
  }
  rails.count = railIndex;
  posts.instanceMatrix.needsUpdate = true;
  rails.instanceMatrix.needsUpdate = true;
  posts.castShadow = true;
  rails.castShadow = true;
  posts.receiveShadow = true;
  rails.receiveShadow = true;
  group.add(posts, rails);
}

function createFences() {
  const group = new THREE.Group();
  group.name = 'pasture-fences';
  addFence(group, FARM.pastures.cows, Math.PI);
  addFence(group, FARM.pastures.sheep, 0);
  addFence(group, FARM.pastures.pigs, 0);
  return group;
}

function createHayBales() {
  const group = new THREE.Group();
  group.name = 'hay-bales';
  const rng = new SeededRandom(0x4a7b);
  const positions = [
    [-19.5, 2.8, 0.2, 1.3, 0.9],
    [-18.5, 4.1, 0.5, 1.2, 0.8],
    [22.5, -16.5, 0.3, 1.4, 1.0],
    [23.6, -15.3, 1.2, 1.2, 0.8],
    [-8.8, -20.4, 1.5, 1.0, 0.7],
  ];
  positions.forEach(([x, z, rot, s, h], i) => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.55 * s, 0.62 * s, 1.0 * h, 12), i % 2 ? mats.hayLight : mats.hay);
    mesh.rotation.set(Math.PI / 2, rot, 0);
    mesh.position.set(x, 0.55 * h, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
    // 干草绳
    for (const off of [-0.25, 0.25]) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.58 * s, 0.025, 4, 14), mats.timberLight);
      band.rotation.set(0, 0, Math.PI / 2);
      band.position.set(x, 0.55 * h, z + off * s);
      band.scale.set(1, 1, 1);
      group.add(band);
    }
  });
  return group;
}

function createTrough(x, z, width, depth, rotation = 0) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);
  group.rotation.y = rotation;
  box(group, width, 0.42, depth, 0, 0.21, 0, mats.timber);
  box(group, width + 0.2, 0.12, depth + 0.2, 0, 0.46, 0, mats.timberLight);
  box(group, width - 0.4, 0.05, depth - 0.4, 0, 0.42, 0, mats.water);
  // 水槽的水面
  const water = new THREE.Mesh(new THREE.PlaneGeometry(width - 0.42, depth - 0.42), mats.water);
  water.rotation.x = -Math.PI / 2;
  water.position.y = 0.54;
  group.add(water);
  return group;
}

function createProps() {
  const group = new THREE.Group();
  group.name = 'farm-props';
  // 牛栏外的水槽、猪食槽
  group.add(createTrough(8.3, -1.2, 2.0, 0.8, 0.2));
  const pigTrough = createTrough(-19.2, 7.7, 2.2, 0.9, -0.15);
  pigTrough.position.y = 0.01;
  group.add(pigTrough);
  // 鸡舍前的水盆
  const chickenWater = createTrough(-9.6, -15.8, 1.3, 0.6, 0.4);
  group.add(chickenWater);

  // 石磨 / 木墩
  const stumpMat = material('#70573e', { roughness: 0.98 });
  for (const [x, z, s] of [[-6.7, -21.2, 0.7], [7.2, -18.6, 0.55], [19.6, 10.0, 0.62]]) {
    cylinder(group, 0.46 * s, 0.54 * s, 0.75 * s, x, 0.37 * s, z, stumpMat, null, 9);
    cylinder(group, 0.47 * s, 0.47 * s, 0.06, x, 0.78 * s, z, material('#c5b28e'), null, 9);
  }

  // 静置的牛奶罐
  for (const [x, z] of [[5.6, -20.2], [6.2, -20.4]]) {
    cylinder(group, 0.16, 0.2, 0.54, x, 0.27, z, material('#b9c3bb', { metalness: 0.55, roughness: 0.35 }), null, 12);
    cylinder(group, 0.12, 0.15, 0.14, x, 0.58, z, material('#8a9d94', { metalness: 0.6, roughness: 0.3 }), null, 12);
  }

  // 一根立在谷仓边上的旧木杆，顶部给鸽子停。
  cylinder(group, 0.07, 0.1, 4.4, -6.4, 2.2, -19.8, mats.timber, null, 7);
  box(group, 1.8, 0.12, 0.12, -6.4, 4.12, -19.8, mats.timberLight);
  return group;
}

export function createFarmBuildings() {
  const group = new THREE.Group();
  group.name = 'farm-buildings';
  group.add(createBarn());
  group.add(createCoop());
  group.add(createFences());
  group.add(createHayBales());
  group.add(createProps());
  return group;
}
