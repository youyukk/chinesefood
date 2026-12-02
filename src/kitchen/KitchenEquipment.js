import * as THREE from 'three';
import { KITCHEN } from './KitchenConfig.js';
import { PI2, makeCanvasTexture, createWoodTexture } from '../utils.js';

const woodMap = createWoodTexture();
const M = {
  wood: new THREE.MeshStandardMaterial({ color: '#7c5a3c', roughness: 0.9, map: woodMap }),
  woodDark: new THREE.MeshStandardMaterial({ color: '#4c3727', roughness: 0.94 }),
  woodLight: new THREE.MeshStandardMaterial({ color: '#b18c5f', roughness: 0.86 }),
  stone: new THREE.MeshStandardMaterial({ color: '#77786e', roughness: 0.72 }),
  stoneDark: new THREE.MeshStandardMaterial({ color: '#4c4d46', roughness: 0.8 }),
  steel: new THREE.MeshStandardMaterial({ color: '#aab4b4', roughness: 0.34, metalness: 0.82 }),
  steelDark: new THREE.MeshStandardMaterial({ color: '#5a6262', roughness: 0.42, metalness: 0.68 }),
  black: new THREE.MeshStandardMaterial({ color: '#171b1b', roughness: 0.52, metalness: 0.22 }),
  glass: new THREE.MeshPhysicalMaterial({ color: '#b9d2cd', roughness: 0.06, metalness: 0, transparent: true, opacity: 0.26, depthWrite: false }),
  ovenGlass: new THREE.MeshStandardMaterial({ color: '#18201f', roughness: 0.16, transparent: true, opacity: 0.78, emissive: '#6a2c12', emissiveIntensity: 0.22 }),
  ceramic: new THREE.MeshStandardMaterial({ color: '#e8e4d7', roughness: 0.36 }),
  blueCeramic: new THREE.MeshStandardMaterial({ color: '#345b78', roughness: 0.32 }),
  clay: new THREE.MeshStandardMaterial({ color: '#8d5740', roughness: 0.78 }),
  bamboo: new THREE.MeshStandardMaterial({ color: '#b49056', roughness: 0.86 }),
  bambooDark: new THREE.MeshStandardMaterial({ color: '#766039', roughness: 0.9 }),
  red: new THREE.MeshStandardMaterial({ color: '#a6382d', roughness: 0.72 }),
  brass: new THREE.MeshStandardMaterial({ color: '#b18a4e', roughness: 0.3, metalness: 0.72 }),
  enamel: new THREE.MeshStandardMaterial({ color: '#e6dfcb', roughness: 0.32 }),
  oil: new THREE.MeshPhysicalMaterial({ color: '#a9843a', roughness: 0.08, metalness: 0.1, transparent: true, opacity: 0.72 }),
  water: new THREE.MeshPhysicalMaterial({ color: '#5b817c', roughness: 0.1, transparent: true, opacity: 0.66, depthWrite: false }),
  rice: new THREE.MeshStandardMaterial({ color: '#f0e8d2', roughness: 0.9 }),
  cloth: new THREE.MeshStandardMaterial({ color: '#4d7065', roughness: 0.94, side: THREE.DoubleSide }),
  towel: new THREE.MeshStandardMaterial({ color: '#d4c6a8', roughness: 0.96, side: THREE.DoubleSide }),
};

function box(parent, w, h, d, x, y, z, mat, rot = null) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  if (rot) mesh.rotation.set(rot[0], rot[1], rot[2]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function cyl(parent, rt, rb, h, x, y, z, mat, rot = null, seg = 14) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
  mesh.position.set(x, y, z);
  if (rot) mesh.rotation.set(rot[0], rot[1], rot[2]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function sphere(parent, r, x, y, z, mat, scale = [1, 1, 1], seg = 10) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.max(4, seg - 2)), mat);
  mesh.position.set(x, y, z);
  mesh.scale.set(scale[0], scale[1], scale[2]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function torus(parent, r, tube, x, y, z, mat, rot = [Math.PI / 2, 0, 0], seg = 16) {
  const mesh = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 6, seg), mat);
  mesh.position.set(x, y, z);
  mesh.rotation.set(rot[0], rot[1], rot[2]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function wokGeometry() {
  const pts = [
    new THREE.Vector2(0.02, 0.0),
    new THREE.Vector2(0.1, 0.015),
    new THREE.Vector2(0.2, 0.055),
    new THREE.Vector2(0.29, 0.13),
    new THREE.Vector2(0.35, 0.24),
    new THREE.Vector2(0.38, 0.31),
  ];
  return new THREE.LatheGeometry(pts, 28);
}

function createCounterRun(parent, x, z, width, depth, facing = 'north') {
  const h = 0.84;
  box(parent, width, h, depth, x, h / 2 + 0.06, z, M.woodDark);
  box(parent, width + 0.08, 0.075, depth + 0.06, x, h + 0.12, z, M.stone);
  if (facing === 'north') {
    // 北墙台面：柜门朝南，正对在厨房里走动的人。
    const doorCount = Math.max(2, Math.round(width / 1.1));
    for (let i = 0; i < doorCount; i += 1) {
      const px = x - width / 2 + (i + 0.5) * (width / doorCount);
      const frontZ = z + depth / 2 + 0.012;
      box(parent, width / doorCount - 0.055, 0.62, 0.035, px, 0.48, frontZ, M.wood);
      box(parent, 0.12, 0.025, 0.035, px + 0.22, 0.56, frontZ + 0.03, M.brass);
    }
  } else {
    // 东、西两侧的窄长台面，柜门分别朝西、朝东。
    const doorCount = Math.max(2, Math.round(depth / 1.05));
    const frontX = facing === 'east' ? x - width / 2 - 0.012 : x + width / 2 + 0.012;
    for (let i = 0; i < doorCount; i += 1) {
      const pz = z - depth / 2 + (i + 0.5) * (depth / doorCount);
      box(parent, 0.035, 0.62, depth / doorCount - 0.055, frontX, 0.48, pz, M.wood);
      box(parent, 0.035, 0.025, 0.12, frontX + (facing === 'east' ? -0.03 : 0.03), 0.56, pz + 0.22, M.brass);
    }
  }
}

function createSinkArea(parent) {
  const x = -7.05;
  const z = -0.25;
  // 西侧台面
  createCounterRun(parent, x + 0.18, z, 1.0, 5.8, 'west');
  // 双水槽：做成一圈略高于台面的沿口和深色槽体，远看也能认出是洗菜池。
  for (const dz of [-0.38, 0.38]) {
    box(parent, 0.72, 0.045, 0.58, x - 0.16, 1.01, z + dz, M.steel);
    box(parent, 0.56, 0.012, 0.44, x - 0.16, 1.035, z + dz, M.steelDark);
    box(parent, 0.48, 0.008, 0.36, x - 0.16, 1.042, z + dz, M.water);
    torus(parent, 0.13, 0.012, x - 0.16, 1.04, z + dz, M.steel, [Math.PI / 2, 0, 0], 12);
  }
  // 水龙头
  cyl(parent, 0.025, 0.035, 0.42, x + 0.1, 1.15, z, M.brass, null, 8);
  torus(parent, 0.21, 0.026, x - 0.06, 1.35, z, M.brass, [0, 0, Math.PI / 2], 16);
  box(parent, 0.22, 0.025, 0.025, x - 0.06, 1.56, z, M.brass);
  for (const dz of [-0.28, 0.28]) {
    cyl(parent, 0.045, 0.045, 0.06, x + 0.13, 1.02, z + dz, M.steelDark, [Math.PI / 2, 0, 0], 8);
  }
  // 沥水篮
  const col = new THREE.Group();
  col.position.set(x + 0.16, 0.98, z + 1.35);
  const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.29, 12, 8, 0, PI2, Math.PI / 2, Math.PI / 2), M.steel);
  bowl.scale.y = 0.62;
  bowl.castShadow = true;
  col.add(bowl);
  for (let i = 0; i < 16; i += 1) {
    const a = (i / 16) * PI2;
    const hole = new THREE.Mesh(new THREE.CircleGeometry(0.017, 5), M.steelDark);
    hole.position.set(Math.cos(a) * 0.22, -0.15, Math.sin(a) * 0.22);
    hole.lookAt(col.localToWorld(new THREE.Vector3(0, 1, 0)));
    col.add(hole);
  }
  parent.add(col);
  // 洗菜篮里的青菜
  for (let i = 0; i < 5; i += 1) {
    const leaf = new THREE.Mesh(new THREE.SphereGeometry(0.13, 7, 5), new THREE.MeshStandardMaterial({ color: i % 2 ? '#5f8c48' : '#719653', roughness: 0.9 }));
    leaf.scale.set(1.1, 0.35, 0.8);
    leaf.position.set(x + 0.1 + Math.sin(i * 2.1) * 0.16, 0.9, z + 1.34 + Math.cos(i * 1.8) * 0.11);
    leaf.rotation.z = i * 0.7;
    parent.add(leaf);
  }
  // 洗碗布
  box(parent, 0.42, 0.025, 0.26, x - 0.02, 1.0, z + 0.9, M.towel, [0, 0.2, 0]);
}

function createStoveAndHood(parent) {
  // 北侧长台面
  createCounterRun(parent, 0, -5.62, 8.3, 0.72, 'north');
  // 灶台黑玻璃
  box(parent, 1.8, 0.045, 0.62, 0, 0.99, -5.62, M.black);
  for (const bx of [-0.44, 0.44]) {
    torus(parent, 0.16, 0.025, bx, 1.02, -5.62, M.steelDark, [Math.PI / 2, 0, 0], 16);
    torus(parent, 0.11, 0.018, bx, 1.035, -5.62, M.steel, [Math.PI / 2, 0, 0], 16);
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * PI2;
      box(parent, 0.05, 0.025, 0.2, bx + Math.cos(a) * 0.12, 1.04, -5.62 + Math.sin(a) * 0.12, M.steelDark, [0, -a, 0]);
    }
  }
  // 左边炒锅
  const wokGeo = wokGeometry();
  const wok = new THREE.Mesh(wokGeo, M.steelDark);
  wok.position.set(-0.44, 1.05, -5.62);
  wok.castShadow = true;
  wok.receiveShadow = true;
  parent.add(wok);
  torus(parent, 0.38, 0.022, -0.44, 1.36, -5.62, M.steel, [Math.PI / 2, 0, 0], 24);
  // 油/汤底
  const oil = new THREE.Mesh(new THREE.CircleGeometry(0.3, 20), M.oil);
  oil.rotation.x = -Math.PI / 2;
  oil.position.set(-0.44, 1.18, -5.62);
  parent.add(oil);
  for (const side of [-1, 1]) {
    cyl(parent, 0.038, 0.045, 0.26, -0.44 + side * 0.4, 1.33, -5.62, M.woodDark, [0, 0, Math.PI / 2], 8);
  }
  // 锅盖倚在墙边
  const lid = new THREE.Group();
  lid.position.set(0.05, 1.37, -5.82);
  lid.rotation.x = -0.45;
  const lidTop = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.32, 0.04, 20), M.woodDark);
  lidTop.castShadow = true;
  lid.add(lidTop);
  cyl(lid, 0.04, 0.04, 0.1, 0, 0.08, 0, M.woodLight, null, 8);
  parent.add(lid);
  // 右边汤锅
  cyl(parent, 0.28, 0.25, 0.28, 0.44, 1.17, -5.62, M.enamel, null, 18);
  torus(parent, 0.29, 0.018, 0.44, 1.31, -5.62, M.steel, [Math.PI / 2, 0, 0], 18);
  cyl(parent, 0.3, 0.3, 0.035, 0.44, 1.34, -5.62, M.steel, null, 18);
  cyl(parent, 0.04, 0.05, 0.08, 0.44, 1.39, -5.62, M.woodDark, null, 8);
  sphere(parent, 0.02, 0.44, 1.44, -5.62, M.brass, [1, 1, 1], 6);

  // 抽油烟机
  const hood = new THREE.Group();
  hood.position.set(0, 2.25, -5.65);
  const canopy = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 1.32, 0.62, 4), M.steel);
  canopy.rotation.y = Math.PI / 4;
  canopy.scale.z = 0.48;
  canopy.position.y = 0.05;
  canopy.castShadow = true;
  hood.add(canopy);
  box(hood, 0.86, 0.18, 0.62, 0, 0.4, 0, M.steelDark);
  box(hood, 0.38, 1.9, 0.34, 0, 1.3, -0.05, M.steel);
  box(hood, 1.55, 0.05, 0.55, 0, -0.27, 0, M.steelDark);
  for (let i = -2; i <= 2; i += 1) {
    box(hood, 0.2, 0.012, 0.46, i * 0.26, -0.24, 0, M.black);
  }
  // 烟机下的暖灯
  for (const lx of [-0.45, 0.45]) {
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 4), new THREE.MeshBasicMaterial({ color: '#ffd39a' }));
    lamp.position.set(lx, -0.28, 0.22);
    hood.add(lamp);
  }
  // 烟囱到顶
  box(hood, 0.55, 1.35, 0.45, 0, 2.35, -0.05, M.steel);
  parent.add(hood);

  // 灶台边的锅铲、汤勺、漏勺
  const rail = new THREE.Group();
  rail.position.set(2.45, 2.05, -5.95);
  box(rail, 1.8, 0.05, 0.05, 0, 0, 0, M.brass);
  const toolMats = [M.woodDark, M.steel, M.steelDark];
  for (let i = 0; i < 4; i += 1) {
    const tx = -0.65 + i * 0.43;
    box(rail, 0.035, 0.035, 0.035, tx, -0.02, 0, M.brass);
    cyl(rail, 0.018, 0.022, 0.62, tx, -0.34, 0.01, toolMats[i % 3], null, 6);
    if (i % 2 === 0) box(rail, 0.12, 0.24, 0.025, tx, -0.68, 0.01, toolMats[i % 3]);
    else torus(rail, 0.1, 0.018, tx, -0.67, 0.01, toolMats[i % 3], [0, 0, 0], 10);
  }
  box(rail, 0.9, 0.05, 0.05, 1.5, 2.1, 0, M.woodDark);
  for (let i = 0; i < 4; i += 1) {
    const tx = 1.25 + i * 0.18;
    cyl(rail, 0.025, 0.02, 0.5 + i * 0.08, tx, -0.16, 0, M.bamboo, [0, 0, 0.1 * (i - 1)], 5);
  }
  parent.add(rail);

  // 调味架
  const rack = new THREE.Group();
  rack.position.set(-3.15, 1.54, -5.9);
  box(rack, 2.1, 0.08, 0.38, 0, 0, 0, M.wood);
  box(rack, 2.1, 0.08, 0.38, 0, 0.55, 0, M.wood);
  for (let i = 0; i < 8; i += 1) {
    const bx = -0.86 + i * 0.24;
    const colors = ['#30251c', '#b07b2f', '#d5c49a', '#673c2c', '#8f332b', '#d8cfb1', '#3f5a38', '#9e5a36'];
    const h = 0.2 + (i % 3) * 0.05;
    cyl(rack, 0.055, 0.065, h, bx, 0.04 + h / 2, 0, new THREE.MeshStandardMaterial({ color: colors[i], roughness: 0.45 }), null, 8);
    cyl(rack, 0.035, 0.045, 0.05, bx, 0.04 + h + 0.02, 0, M.woodDark, null, 8);
  }
  parent.add(rack);

  // 蒸笼
  const steamer = new THREE.Group();
  steamer.position.set(1.9, 0.98, -5.62);
  for (let i = 0; i < 3; i += 1) {
    cyl(steamer, 0.28, 0.29, 0.16, 0, i * 0.16, 0, i % 2 ? M.bamboo : M.bambooDark, null, 14);
    torus(steamer, 0.285, 0.012, 0, i * 0.16 + 0.08, 0, M.woodDark, [Math.PI / 2, 0, 0], 14);
  }
  cyl(steamer, 0.3, 0.3, 0.04, 0, 0.52, 0, M.bamboo, null, 14);
  cyl(steamer, 0.06, 0.06, 0.06, 0, 0.56, 0, M.woodDark, null, 8);
  parent.add(steamer);

  // 高压锅
  const pc = new THREE.Group();
  pc.position.set(3.25, 0.94, -5.6);
  cyl(pc, 0.24, 0.26, 0.32, 0, 0.16, 0, M.steel, null, 16);
  cyl(pc, 0.245, 0.245, 0.04, 0, 0.34, 0, M.steelDark, null, 16);
  cyl(pc, 0.07, 0.07, 0.09, 0, 0.41, 0, M.brass, null, 8);
  box(pc, 0.27, 0.035, 0.04, 0, 0.36, 0.22, M.steel);
  for (const s of [-1, 1]) box(pc, 0.12, 0.035, 0.12, s * 0.26, 0.2, 0, M.steel);
  parent.add(pc);

  // 汤锅、砂锅
  const stock = new THREE.Group();
  stock.position.set(-1.9, 0.94, -5.6);
  cyl(stock, 0.3, 0.27, 0.34, 0, 0.17, 0, M.steel, null, 18);
  torus(stock, 0.3, 0.02, 0, 0.34, 0, M.steelDark, [Math.PI / 2, 0, 0], 18);
  cyl(stock, 0.31, 0.31, 0.03, 0, 0.36, 0, M.steel, null, 18);
  cyl(stock, 0.04, 0.05, 0.07, 0, 0.41, 0, M.woodDark, null, 8);
  parent.add(stock);

  const clay = new THREE.Group();
  clay.position.set(-4.75, 0.94, -5.1);
  cyl(clay, 0.37, 0.29, 0.2, 0, 0.1, 0, M.clay, null, 18);
  cyl(clay, 0.38, 0.38, 0.04, 0, 0.22, 0, M.clay, null, 18);
  torus(clay, 0.36, 0.022, 0, 0.22, 0, M.clay, [Math.PI / 2, 0, 0], 18);
  for (const s of [-1, 1]) box(clay, 0.14, 0.05, 0.18, s * 0.42, 0.18, 0, M.clay);
  cyl(clay, 0.035, 0.045, 0.06, 0, 0.27, 0, M.bambooDark, null, 8);
  parent.add(clay);

  // 灶火
  const fire = new THREE.Group();
  fire.visible = false;
  fire.position.set(-0.44, 1.02, -5.62);
  const flameMat = new THREE.MeshBasicMaterial({ color: '#ff9a3c', transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false });
  const flameMatBlue = new THREE.MeshBasicMaterial({ color: '#5ba7ff', transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false });
  for (let i = 0; i < 7; i += 1) {
    const a = (i / 7) * PI2;
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.3 + (i % 3) * 0.06, 6), i % 2 ? flameMat : flameMatBlue);
    flame.position.set(Math.cos(a) * 0.13, 0.1, Math.sin(a) * 0.13);
    flame.rotation.z = Math.sin(i) * 0.2;
    fire.add(flame);
  }
  parent.add(fire);

  // 蒸汽粒子
  const steamCount = 28;
  const positions = new Float32Array(steamCount * 3);
  for (let i = 0; i < steamCount; i += 1) {
    positions[i * 3] = -0.44 + (Math.random() - 0.5) * 0.55;
    positions[i * 3 + 1] = 1.35 + Math.random() * 0.8;
    positions[i * 3 + 2] = -5.62 + (Math.random() - 0.5) * 0.5;
  }
  const steamGeo = new THREE.BufferGeometry();
  steamGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const steamTex = makeCanvasTexture(64, 64, (ctx, w, h) => {
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,248,230,.8)');
    g.addColorStop(0.45, 'rgba(255,248,230,.2)');
    g.addColorStop(1, 'rgba(255,248,230,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  });
  const steam = new THREE.Points(steamGeo, new THREE.PointsMaterial({ map: steamTex, size: 0.34, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true }));
  steam.frustumCulled = false;
  parent.add(steam);

  return { fire, steam, hood, stock, clay, steamer, pc };
}

function createEastAppliances(parent) {
  // 东侧台面
  createCounterRun(parent, 6.98, -1.55, 1.04, 5.7, 'east');
  // 烤箱嵌在台面下
  const oven = new THREE.Group();
  oven.position.set(6.40, 0.55, -2.0);
  box(oven, 0.08, 0.63, 0.75, 0, 0, 0, M.steelDark);
  box(oven, 0.035, 0.5, 0.58, -0.06, 0, 0, M.ovenGlass);
  box(oven, 0.045, 0.055, 0.5, -0.09, 0.21, 0, M.steel);
  for (const z of [-0.25, 0.25]) cyl(oven, 0.035, 0.035, 0.05, -0.08, 0.32, z, M.brass, [Math.PI / 2, 0, 0], 8);
  parent.add(oven);
  // 烤箱上方的微波炉
  const micro = new THREE.Group();
  micro.position.set(6.8, 1.58, -0.75);
  box(micro, 0.52, 0.37, 0.7, 0, 0, 0, M.steelDark);
  box(micro, 0.03, 0.27, 0.46, -0.27, 0, -0.07, M.black);
  box(micro, 0.02, 0.22, 0.38, -0.29, 0, -0.07, M.glass);
  for (let i = 0; i < 3; i += 1) cyl(micro, 0.018, 0.018, 0.035, -0.29, 0.08 - i * 0.08, 0.25, M.steel, [0, 0, Math.PI / 2], 6);
  parent.add(micro);
  // 电饭煲
  const rice = new THREE.Group();
  rice.position.set(6.55, 0.93, -3.35);
  cyl(rice, 0.28, 0.31, 0.3, 0, 0.15, 0, M.enamel, null, 18);
  sphere(rice, 0.29, 0, 0.31, 0, M.steel, [1, 0.3, 1], 18);
  cyl(rice, 0.06, 0.06, 0.06, 0, 0.39, 0, M.steelDark, null, 8);
  box(rice, 0.32, 0.11, 0.03, 0, 0.16, 0.29, M.steelDark);
  parent.add(rice);
  // 冰箱
  const f = KITCHEN.fridge;
  const fridge = new THREE.Group();
  fridge.position.set(f.x, 0, f.z);
  box(fridge, f.depth, f.height, f.width, 0, f.height / 2, 0, M.enamel);
  box(fridge, 0.035, 1.0, f.width - 0.05, -f.depth / 2 - 0.01, 1.52, 0, M.steel);
  box(fridge, 0.035, 0.98, f.width - 0.05, -f.depth / 2 - 0.01, 0.52, 0, M.steel);
  box(fridge, 0.025, 0.07, 0.07, -f.depth / 2 - 0.04, 1.55, 0.33, M.brass);
  box(fridge, 0.025, 0.07, 0.07, -f.depth / 2 - 0.04, 0.95, 0.33, M.brass);
  // 冰箱贴和便签
  for (let i = 0; i < 7; i += 1) {
    const colors = ['#b84c37', '#d8b774', '#638c75', '#e3dfc8', '#7e6a9c'];
    box(fridge, 0.012, 0.06 + (i % 2) * 0.03, 0.06 + (i % 3) * 0.02, -f.depth / 2 - 0.03, 1.1 + (i % 4) * 0.22, -0.28 + (i % 3) * 0.22, new THREE.MeshStandardMaterial({ color: colors[i % colors.length], roughness: 0.7 }));
  }
  box(fridge, 0.01, 0.36, 0.24, -f.depth / 2 - 0.03, 1.5, -0.15, M.towel);
  parent.add(fridge);
  // 冰箱顶上的竹篮
  cyl(parent, 0.32, 0.25, 0.22, f.x, 2.26, f.z, M.bamboo, null, 12);
  torus(parent, 0.32, 0.02, f.x, 2.37, f.z, M.bambooDark, [Math.PI / 2, 0, 0], 12);
}

function createKettle(parent) {
  const group = new THREE.Group();
  group.position.set(-6.55, 0.94, -3.3);
  cyl(group, 0.18, 0.2, 0.34, 0, 0.2, 0, M.enamel, null, 16);
  cyl(group, 0.19, 0.19, 0.04, 0, 0.39, 0, M.steel, null, 16);
  const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.2, 8), M.steel);
  spout.position.set(0.21, 0.3, 0);
  spout.rotation.z = -0.75;
  group.add(spout);
  torus(group, 0.14, 0.025, 0, 0.31, 0, M.woodDark, [0, Math.PI / 2, 0], 14);
  box(group, 0.24, 0.06, 0.24, 0, 0.03, 0, M.steelDark);
  box(group, 0.06, 0.04, 0.06, 0.16, 0.04, 0, M.red);
  parent.add(group);
}

function createIsland(parent) {
  const isl = KITCHEN.island;
  box(parent, isl.width, 0.78, isl.depth, isl.x, 0.48, isl.z, M.woodDark);
  box(parent, isl.width + 0.1, 0.075, isl.depth + 0.08, isl.x, 0.87, isl.z, M.stone);
  for (let i = 0; i < 3; i += 1) {
    const x = isl.x - 1.2 + i * 1.2;
    box(parent, 0.95, 0.52, 0.035, x, 0.4, isl.z - isl.depth / 2 - 0.02, M.wood);
    box(parent, 0.16, 0.025, 0.035, x + 0.25, 0.5, isl.z - isl.depth / 2 - 0.05, M.brass);
  }
  // 砧板与菜刀
  box(parent, 0.88, 0.06, 0.52, -0.95, 0.94, 0.18, M.woodLight);
  const blade = box(parent, 0.42, 0.18, 0.025, -0.95, 1.02, 0.15, M.steel, [0, 0.08, 0]);
  blade.rotation.x = Math.PI / 2;
  box(parent, 0.16, 0.05, 0.045, -0.72, 0.95, 0.15, M.woodDark);
  // 刀架
  const block = new THREE.Group();
  block.position.set(0.18, 0.9, 0.18);
  box(block, 0.28, 0.3, 0.22, 0, 0.15, 0, M.woodDark, [0.04, 0.05, 0]);
  for (let i = 0; i < 3; i += 1) {
    box(block, 0.04, 0.25, 0.035, -0.08 + i * 0.08, 0.32, 0, M.woodLight, [0.05, 0, 0]);
    cyl(block, 0.02, 0.02, 0.15, -0.08 + i * 0.08, 0.43, 0, M.steel, [0, 0, 0.12], 6);
  }
  parent.add(block);
  // 厨房秤
  box(parent, 0.28, 0.055, 0.24, 1.05, 0.93, 0.18, M.steelDark);
  box(parent, 0.22, 0.015, 0.18, 1.05, 0.965, 0.18, M.steel);
  box(parent, 0.12, 0.04, 0.045, 1.05, 0.955, 0.31, M.black);
  // 配菜小碗
  for (const [x, z, color] of [[-0.2, 0.55, '#d9c8a8'], [0.55, 0.55, '#5c7c51'], [1.5, 0.5, '#d6b07b']]) {
    cyl(parent, 0.13, 0.1, 0.09, x, 0.95, z, M.ceramic, null, 12);
    sphere(parent, 0.07, x, 0.99, z, new THREE.MeshStandardMaterial({ color, roughness: 0.9 }), [1, 0.4, 1], 8);
  }
  // 蒜、姜、葱
  for (let i = 0; i < 3; i += 1) {
    sphere(parent, 0.045, 0.55 + i * 0.07, 0.98, 0.42, new THREE.MeshStandardMaterial({ color: '#e4dcc4', roughness: 0.9 }), [1, 0.8, 1], 6);
  }
  for (let i = 0; i < 4; i += 1) {
    const g = cyl(parent, 0.015, 0.02, 0.28 + i * 0.05, 1.55 + i * 0.035, 1.0, 0.2, M.woodLight, [0.2, 0, -0.2 + i * 0.1], 5);
    g.rotation.z = 0.2;
  }
  // 抹布
  box(parent, 0.5, 0.02, 0.3, 0.4, 0.92, 0.55, M.towel, [0, 0.25, 0]);
}

function createTableAndCabinet(parent) {
  const t = KITCHEN.table;
  box(parent, t.width, 0.08, t.depth, t.x, 0.81, t.z, M.woodLight);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    box(parent, 0.1, 0.78, 0.1, t.x + sx * (t.width / 2 - 0.15), 0.4, t.z + sz * (t.depth / 2 - 0.15), M.woodDark);
  }
  // 桌上碗筷
  for (const [x, z, c] of [[t.x - 0.55, t.z - 0.18, '#e7e4d7'], [t.x, t.z + 0.22, '#dfe7e3'], [t.x + 0.6, t.z - 0.2, '#e9dfca']]) {
    cyl(parent, 0.16, 0.11, 0.085, x, 0.9, z, M.ceramic, null, 14);
    cyl(parent, 0.12, 0.1, 0.02, x, 0.86, z, new THREE.MeshStandardMaterial({ color: c, roughness: 0.4 }), null, 14);
    box(parent, 0.24, 0.012, 0.018, x + 0.12, 0.9, z + 0.12, M.woodDark, [0, 0.3, 0]);
  }
  // 一条长凳
  box(parent, 1.4, 0.1, 0.36, t.x, 0.44, t.z - 0.9, M.woodLight);
  for (const sx of [-1, 1]) box(parent, 0.1, 0.42, 0.3, t.x + sx * 0.58, 0.22, t.z - 0.9, M.woodDark);

  // 碗柜
  const cab = KITCHEN.dishCabinet;
  box(parent, cab.width, cab.height, cab.depth, cab.x, cab.height / 2 + 0.08, cab.z, M.woodDark);
  for (let i = 0; i < 3; i += 1) {
    box(parent, cab.width - 0.2, 0.045, cab.depth + 0.02, cab.x, 0.55 + i * 0.62, cab.z + cab.depth / 2 + 0.02, M.woodLight);
    for (let j = 0; j < 4; j += 1) {
      const px = cab.x - cab.width / 2 + 0.4 + j * 0.52;
      cyl(parent, 0.17, 0.13, 0.05, px, 0.6 + i * 0.62, cab.z + cab.depth / 2 + 0.08, i % 2 ? M.blueCeramic : M.ceramic, null, 14);
      if (j % 2 === 0) cyl(parent, 0.1, 0.08, 0.11, px + 0.22, 0.65 + i * 0.62, cab.z + cab.depth / 2 + 0.08, M.ceramic, null, 12);
    }
  }
  // 玻璃柜门
  box(parent, cab.width * 0.46, cab.height - 0.2, 0.02, cab.x - cab.width * 0.245, cab.height / 2 + 0.08, cab.z + cab.depth / 2 + 0.03, M.glass);
  box(parent, cab.width * 0.46, cab.height - 0.2, 0.02, cab.x + cab.width * 0.245, cab.height / 2 + 0.08, cab.z + cab.depth / 2 + 0.03, M.glass);
  box(parent, 0.04, cab.height - 0.2, 0.05, cab.x, cab.height / 2 + 0.08, cab.z + cab.depth / 2 + 0.02, M.woodLight);
  for (const sx of [-1, 1]) box(parent, 0.035, 0.2, 0.035, cab.x + sx * 0.08, cab.height * 0.52, cab.z + cab.depth / 2 + 0.08, M.brass);
}

function createStorageAndClean(parent) {
  // 米桶
  const bin = new THREE.Group();
  bin.position.set(-6.35, 0.1, 3.0);
  cyl(bin, 0.4, 0.35, 0.72, 0, 0.36, 0, M.wood, null, 16);
  cyl(bin, 0.42, 0.42, 0.08, 0, 0.74, 0, M.woodDark, null, 16);
  sphere(bin, 0.32, 0, 0.72, 0, M.rice, [1, 0.1, 1], 12);
  cyl(bin, 0.13, 0.13, 0.55, 0.25, 0.85, 0.15, M.bamboo, [0, 0, 0.2], 8);
  parent.add(bin);
  // 垃圾桶（藏在水槽台下，但踢脚和盖可见）
  const trash = new THREE.Group();
  trash.position.set(-6.15, 0.08, -4.1);
  cyl(trash, 0.28, 0.24, 0.5, 0, 0.25, 0, M.steelDark, null, 14);
  cyl(trash, 0.3, 0.28, 0.06, 0, 0.53, 0, M.steel, null, 14);
  box(trash, 0.18, 0.025, 0.025, 0, 0.43, 0.3, M.steel);
  parent.add(trash);
  // 灭火器
  const ext = new THREE.Group();
  ext.position.set(-2.8, 0.05, 5.15);
  cyl(ext, 0.11, 0.12, 0.58, 0, 0.33, 0, M.red, null, 12);
  cyl(ext, 0.04, 0.04, 0.1, 0, 0.66, 0, M.black, null, 8);
  const hose = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.014, 4, 12, Math.PI * 1.2), M.black);
  hose.position.set(0.06, 0.52, 0);
  hose.rotation.z = -0.5;
  ext.add(hose);
  box(ext, 0.26, 0.03, 0.03, 0, 0.7, 0, M.steelDark);
  parent.add(ext);
}

function createDecor(parent) {

  // 北墙吊柜，给高梁顶下一点储物空间。
  for (const [x, width] of [[-3.15, 2.15], [3.15, 2.15]]) {
    box(parent, width, 0.95, 0.34, x, 2.82, -5.0 - 0.83, M.wood);
    for (const side of [-1, 1]) {
      box(parent, width * 0.48, 0.82, 0.03, x + side * width * 0.245, 2.82, -5.92 + 0.18, M.woodLight);
      box(parent, 0.045, 0.18, 0.04, x + side * 0.08, 2.76, -5.92 + 0.2, M.brass);
    }
    box(parent, width + 0.12, 0.08, 0.42, x, 2.31, -5.58, M.woodDark);
    // 敞开的格子里放几只陶罐
    for (let i = 0; i < 3; i += 1) {
      cyl(parent, 0.07, 0.09, 0.17, x - 0.55 + i * 0.5, 2.4, -5.47, i % 2 ? M.blueCeramic : M.clay, null, 8);
    }
  }
  // 东墙吊柜
  for (const z of [-3.2, -0.15]) {
    box(parent, 0.34, 0.9, 1.15, 7.7, 2.7, z, M.wood);
    box(parent, 0.03, 0.78, 1.03, 7.5, 2.7, z, M.woodLight);
    box(parent, 0.04, 0.15, 0.05, 7.47, 2.64, z + 0.2, M.brass);
  }
  // 南墙的表与挂篮
  const clock = new THREE.Group();
  clock.position.set(3.1, 2.9, 5.88);
  cyl(clock, 0.28, 0.28, 0.04, 0, 0, 0, M.woodDark, [Math.PI / 2, 0, 0], 20);
  cyl(clock, 0.22, 0.22, 0.02, 0, 0, -0.025, M.cream || M.ceramic, [Math.PI / 2, 0, 0], 20);
  box(clock, 0.02, 0.15, 0.01, 0, 0.05, -0.04, M.black);
  box(clock, 0.13, 0.014, 0.01, 0.04, 0.01, -0.04, M.black, [0, 0, -0.35]);
  parent.add(clock);
  // 南墙挂钩与竹篮
  box(parent, 1.4, 0.06, 0.05, 3.2, 2.2, 5.9, M.woodDark);
  for (let i = 0; i < 3; i += 1) {
    cyl(parent, 0.16, 0.12, 0.18, 2.7 + i * 0.45, 2.0 - i * 0.02, 5.7, M.bamboo, null, 10);
    torus(parent, 0.17, 0.018, 2.7 + i * 0.45, 2.09 - i * 0.02, 5.7, M.bambooDark, [Math.PI / 2, 0, 0], 10);
  }
  // 窗台边的绿植与陶罐
  for (let i = 0; i < 3; i += 1) {
    cyl(parent, 0.07, 0.09, 0.16, -7.55, 1.18, 1.6 + i * 0.32, M.ceramic, null, 8);
    sphere(parent, 0.12, -7.55, 1.32, 1.6 + i * 0.32, new THREE.MeshStandardMaterial({ color: i % 2 ? '#567d45' : '#6b8e50', roughness: 0.9 }), [1.1, 0.6, 1.0], 7);
  }
  // 墙上围裙与毛巾
  const apron = box(parent, 0.52, 0.85, 0.02, -4.1, 1.75, -5.88, M.cloth);
  apron.rotation.z = 0.02;
  box(parent, 0.18, 0.3, 0.03, -4.1, 2.28, -5.88, M.cloth, [0, 0, 0.1]);
  box(parent, 0.8, 0.075, 0.04, 4.15, 2.05, -5.86, M.brass);
  for (let i = 0; i < 3; i += 1) {
    box(parent, 0.24, 0.42, 0.02, 3.9 + i * 0.24, 1.8, -5.87, M.towel, [0, 0, (i - 1) * 0.06]);
  }
  // 窗边的蒜串、辣椒串、竹篮
  const garlicMat = new THREE.MeshStandardMaterial({ color: '#e4dac1', roughness: 0.9 });
  for (let i = 0; i < 9; i += 1) {
    sphere(parent, 0.055, -6.55 + Math.sin(i * 0.4) * 0.08, 2.8 - i * 0.17, -5.5, garlicMat, [1, 0.8, 1], 6);
  }
  for (let i = 0; i < 7; i += 1) {
    const a = i * 0.4;
    const chili = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.14, 5), M.red);
    chili.position.set(6.55 + Math.cos(a) * 0.07, 2.7 - i * 0.16, -5.5 + Math.sin(a) * 0.07);
    chili.rotation.z = Math.PI;
    parent.add(chili);
  }
  for (let i = 0; i < 3; i += 1) {
    cyl(parent, 0.2, 0.15, 0.18, -6.5 + i * 0.45, 3.3, -5.3, M.bamboo, null, 10);
  }
  // 窗台陶罐
  for (let i = 0; i < 3; i += 1) {
    cyl(parent, 0.08, 0.11, 0.2 + i * 0.04, -7.55, 1.18 + i * 0.02, -1.8 + i * 0.58, M.blueCeramic, null, 10);
  }
  // 调料小罐在灶台上
  for (let i = 0; i < 3; i += 1) {
    cyl(parent, 0.055, 0.06, 0.13, 3.9 + i * 0.15, 1.04, -5.62, i === 0 ? M.ceramic : i === 1 ? M.blueCeramic : M.clay, null, 8);
  }
  // 水槽上方的沥水架
  box(parent, 0.56, 0.05, 1.65, -7.28, 2.25, -0.25, M.steelDark);
  for (let i = 0; i < 3; i += 1) {
    cyl(parent, 0.14, 0.12, 0.045, -7.28, 2.3, -0.8 + i * 0.4, M.ceramic, null, 12);
  }
  // 门边小挂钩上的钥匙/布
  box(parent, 0.18, 0.32, 0.02, 1.9, 1.7, 5.95, M.towel);
}

export function createKitchenEquipment() {
  const group = new THREE.Group();
  group.name = 'kitchen-equipment';
  const stoveParts = createStoveAndHood(group);
  stoveParts.fire.name = 'stove-fire';
  stoveParts.steam.name = 'stove-steam';
  createSinkArea(group);
  createEastAppliances(group);
  createKettle(group);
  createIsland(group);
  createTableAndCabinet(group);
  createStorageAndClean(group);
  createDecor(group);

  const state = { stoveOn: false };
  const fireBase = stoveParts.fire.children.map((child) => ({ child, scale: child.scale.clone(), phase: Math.random() * 6.28 }));
  const steamArray = stoveParts.steam.geometry.attributes.position.array;
  const steamSeed = Array.from({ length: stoveParts.steam.geometry.attributes.position.count }, () => Math.random());
  const setStove = (on) => {
    state.stoveOn = Boolean(on);
    stoveParts.fire.visible = state.stoveOn;
    stoveParts.steam.material.opacity = state.stoveOn ? 0.48 : 0;
  };
  const update = (dt, time) => {
    if (state.stoveOn) {
      for (const flame of fireBase) {
        const flicker = 0.82 + Math.sin(time * 9 + flame.phase) * 0.16 + Math.sin(time * 17 + flame.phase * 1.7) * 0.08;
        flame.child.scale.set(flame.scale.x, flame.scale.y * flicker, flame.scale.z);
        flame.child.rotation.y = time * 2.3 + flame.phase;
      }
      const count = stoveParts.steam.geometry.attributes.position.count;
      for (let i = 0; i < count; i += 1) {
        const yIndex = i * 3 + 1;
        steamArray[yIndex] += dt * (0.22 + steamSeed[i] * 0.18);
        if (steamArray[yIndex] > 2.35) {
          steamArray[yIndex] = 1.36;
          steamArray[i * 3] = -0.44 + (Math.random() - 0.5) * 0.55;
          steamArray[i * 3 + 2] = -5.62 + (Math.random() - 0.5) * 0.5;
        }
      }
      stoveParts.steam.geometry.attributes.position.needsUpdate = true;
    }
  };
  return { group, setStove, isStoveOn: () => state.stoveOn, update, fire: stoveParts.fire, steam: stoveParts.steam };
}
