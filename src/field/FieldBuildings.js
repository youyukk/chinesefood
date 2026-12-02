import * as THREE from 'three';
import { FIELD, FIELD_CROPS } from './FieldConfig.js';
import { PI2, SeededRandom, createWoodTexture, makeCanvasTexture } from '../utils.js';

const woodTex = createWoodTexture();
const mats = {
  wood: new THREE.MeshStandardMaterial({ color: '#8a6845', roughness: 0.95, map: woodTex }),
  woodDark: new THREE.MeshStandardMaterial({ color: '#5f4933', roughness: 0.98 }),
  woodLight: new THREE.MeshStandardMaterial({ color: '#b08e61', roughness: 0.92 }),
  roof: new THREE.MeshStandardMaterial({ color: '#4d493a', roughness: 0.94 }),
  straw: new THREE.MeshStandardMaterial({ color: '#c8aa66', roughness: 0.98 }),
  strawLight: new THREE.MeshStandardMaterial({ color: '#dbc27d', roughness: 0.98 }),
  cloth: new THREE.MeshStandardMaterial({ color: '#8c4d3e', roughness: 0.92 }),
  clothBlue: new THREE.MeshStandardMaterial({ color: '#335d63', roughness: 0.9 }),
  earth: new THREE.MeshStandardMaterial({ color: '#887355', roughness: 1 }),
  water: new THREE.MeshPhysicalMaterial({ color: '#547b76', roughness: 0.2, metalness: 0.05, transparent: true, opacity: 0.76, depthWrite: false }),
  stone: new THREE.MeshStandardMaterial({ color: '#8f8b78', roughness: 0.96, flatShading: true }),
};

function box(parent, w, h, d, x, y, z, mat, rotation = null) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  if (rotation) mesh.rotation.set(rotation[0], rotation[1], rotation[2]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function cylinder(parent, rt, rb, h, x, y, z, mat, rotation = null, segments = 8) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, segments), mat);
  mesh.position.set(x, y, z);
  if (rotation) mesh.rotation.set(rotation[0], rotation[1], rotation[2]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function makeSignTexture(crop) {
  return makeCanvasTexture(512, 192, (ctx, w, h) => {
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#5a4530');
    bg.addColorStop(0.5, '#745a3b');
    bg.addColorStop(1, '#4c3b29');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = 'rgba(231,206,150,.6)';
    ctx.lineWidth = 5;
    ctx.strokeRect(10, 10, w - 20, h - 20);
    ctx.fillStyle = '#f0dfb9';
    ctx.font = '60px "Songti SC", "STSong", serif';
    ctx.textAlign = 'left';
    ctx.fillText(crop.label, 38, 94);
    ctx.font = '24px "PingFang SC", sans-serif';
    ctx.fillStyle = 'rgba(239,220,180,.68)';
    ctx.fillText(`${crop.epithet} · ${crop.group}`, 40, 143);
    ctx.textAlign = 'right';
    ctx.font = '18px "PingFang SC", sans-serif';
    ctx.fillStyle = 'rgba(238,219,177,.38)';
    ctx.fillText('田畴记', w - 32, h - 28);
  }, { anisotropy: 4 });
}

function createSigns() {
  const group = new THREE.Group();
  group.name = 'field-signs';
  const postGeo = new THREE.CylinderGeometry(0.065, 0.085, 1.7, 7);
  postGeo.translate(0, 0.85, 0);
  const postMat = mats.woodDark;
  const postMesh = new THREE.InstancedMesh(postGeo, postMat, FIELD_CROPS.length);
  const dummy = new THREE.Object3D();
  FIELD_CROPS.forEach((crop, i) => {
    dummy.position.set(crop.sign.x, 0, crop.sign.z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    postMesh.setMatrixAt(i, dummy.matrix);

    const boardMat = new THREE.MeshStandardMaterial({ map: makeSignTexture(crop), roughness: 0.88, metalness: 0, side: THREE.DoubleSide });
    const board = new THREE.Mesh(new THREE.PlaneGeometry(2.05, 0.77), boardMat);
    board.position.set(crop.sign.x, 1.34, crop.sign.z + 0.04);
    board.castShadow = true;
    board.receiveShadow = true;
    group.add(board);
    box(group, 2.25, 0.07, 0.08, crop.sign.x, 1.75, crop.sign.z - 0.02, mats.woodLight);
    box(group, 2.25, 0.07, 0.08, crop.sign.x, 0.92, crop.sign.z - 0.02, mats.woodLight);
  });
  postMesh.instanceMatrix.needsUpdate = true;
  postMesh.castShadow = true;
  postMesh.receiveShadow = true;
  group.add(postMesh);
  return group;
}

function createShed() {
  const group = new THREE.Group();
  group.name = 'field-shed';
  const { x, z, width, depth } = FIELD.shed;
  group.position.set(x, 0, z);
  // 后墙和两侧半墙，朝南敞开。
  box(group, width, 3.0, 0.22, 0, 1.5, -depth / 2, mats.woodDark);
  box(group, 0.22, 2.5, depth, -width / 2, 1.25, 0, mats.woodDark);
  box(group, 0.22, 2.5, depth, width / 2, 1.25, 0, mats.woodDark);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      cylinder(group, 0.12, 0.15, 3.3, sx * width * 0.46, 1.65, sz * depth * 0.45, mats.wood, null, 7);
    }
  }
  box(group, width + 1.4, 0.18, depth + 1.7, 0, 3.25, 0, mats.roof, [0.08, 0, 0]);
  box(group, width + 1.0, 0.16, 1.1, 0, 3.02, depth / 2 + 0.35, mats.woodLight, [0.32, 0, 0]);
  box(group, width - 0.8, 0.15, depth - 1.0, 0, 0.075, 0, mats.earth);

  // 棚内农具、谷袋和簸箕。
  for (let i = 0; i < 4; i += 1) {
    const bag = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), i % 2 ? mats.straw : mats.strawLight);
    bag.scale.set(0.35, 0.46, 0.3);
    bag.position.set(-width * 0.3 + i * 0.62, 0.48, -depth * 0.24);
    bag.castShadow = true;
    group.add(bag);
    cylinder(group, 0.1, 0.14, 0.16, -width * 0.3 + i * 0.62, 0.97, -depth * 0.24, mats.woodLight);
  }
  // 靠墙的竹筐
  for (const [bx, bz, r] of [[width * 0.32, -depth * 0.24, 0.34], [-width * 0.36, -depth * 0.05, 0.27]]) {
    const basket = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.72, 0.45, 10, 1, true), mats.woodLight);
    basket.position.set(bx, 0.23, bz);
    basket.castShadow = true;
    group.add(basket);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(r, 0.025, 4, 12), mats.woodDark);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(bx, 0.46, bz);
    group.add(rim);
  }
  return group;
}

function createBridge() {
  const group = new THREE.Group();
  group.name = 'field-bridge';
  const z = FIELD.canal.z;
  const width = FIELD.canal.bridgeWidth + 0.8;
  for (let i = 0; i < 11; i += 1) {
    const pz = z - 2.7 + i * 0.54;
    box(group, width, 0.12, 0.45, 0, 0.19, pz, i % 3 === 0 ? mats.woodLight : mats.wood);
  }
  for (const sx of [-1, 1]) {
    box(group, 0.12, 0.5, 6.0, sx * width * 0.48, 0.5, z, mats.woodDark);
    for (const zz of [-2.6, 0, 2.6]) {
      cylinder(group, 0.08, 0.11, 1.1, sx * width * 0.48, 0.62, z + zz, mats.wood, null, 6);
    }
  }
  // 桥头两个石墩
  for (const sx of [-1, 1]) {
    box(group, 0.45, 0.5, 0.7, sx * width * 0.5, 0.25, z - 2.7, mats.stone);
    box(group, 0.45, 0.5, 0.7, sx * width * 0.5, 0.25, z + 2.7, mats.stone);
  }
  return group;
}

function createWaterwheel() {
  const group = new THREE.Group();
  group.name = 'field-waterwheel';
  const { x, z } = FIELD.waterwheel;
  group.position.set(x, 0, z);
  // 支架
  for (const sx of [-1, 1]) {
    box(group, 0.16, 2.2, 0.18, sx * 0.95, 1.1, 0.3, mats.woodDark, [0, 0, sx * 0.18]);
    box(group, 0.16, 0.18, 1.7, sx * 0.95, 2.15, 0, mats.woodDark);
  }
  const wheel = new THREE.Group();
  wheel.position.set(0, 1.35, 0);
  wheel.rotation.y = Math.PI / 2;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.07, 6, 24), mats.wood);
  ring.castShadow = true;
  wheel.add(ring);
  for (let i = 0; i < 10; i += 1) {
    const a = (i / 10) * PI2;
    const paddle = box(wheel, 0.3, 0.62, 0.05, Math.cos(a) * 0.82, Math.sin(a) * 0.82, 0, mats.woodLight, [0, 0, a]);
    paddle.castShadow = true;
    const spoke = cylinder(wheel, 0.025, 0.025, 1.0, Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0, mats.woodDark, [0, 0, a - Math.PI / 2], 5);
    spoke.castShadow = true;
  }
  wheel.add(new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.55, 8), mats.woodDark));
  group.add(wheel);
  // 引水木槽
  box(group, 2.6, 0.15, 0.45, -0.8, 2.05, 0, mats.woodLight, [0, 0, 0]);
  return { group, wheel };
}

function createScarecrow() {
  const group = new THREE.Group();
  group.name = 'scarecrow';
  const { x, z } = FIELD.scarecrow;
  group.position.set(x, 0, z);
  cylinder(group, 0.08, 0.12, 2.8, 0, 1.4, 0, mats.woodDark, null, 7);
  box(group, 2.1, 0.1, 0.1, 0, 2.15, 0, mats.woodDark);
  // 衣服与头
  box(group, 0.82, 1.35, 0.14, 0, 1.45, 0, mats.cloth);
  box(group, 0.95, 0.16, 0.2, 0, 1.95, 0, mats.clothBlue);
  for (const sx of [-1, 1]) {
    box(group, 0.7, 0.16, 0.18, sx * 0.7, 2.14, 0, mats.cloth);
    for (let i = 0; i < 4; i += 1) {
      cylinder(group, 0.012, 0.02, 0.38, sx * 1.1, 1.95 - i * 0.08, 0.08 + i * 0.02, mats.straw, [0.3, 0, sx * 0.5], 4);
    }
  }
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 6), mats.straw);
  head.position.set(0, 2.55, 0);
  head.castShadow = true;
  group.add(head);
  const hat = new THREE.Mesh(new THREE.ConeGeometry(0.45, 0.3, 8), mats.straw);
  hat.position.set(0, 2.77, 0);
  hat.castShadow = true;
  group.add(hat);
  // 草帽带
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.025, 4, 12), mats.clothBlue);
  band.rotation.x = Math.PI / 2;
  band.position.set(0, 2.65, 0);
  group.add(band);
  for (const sx of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.035, 5, 4), new THREE.MeshStandardMaterial({ color: '#24201a', roughness: 1 }));
    eye.position.set(sx * 0.08, 2.57, 0.22);
    group.add(eye);
  }
  return group;
}

function createYardProps() {
  const group = new THREE.Group();
  group.name = 'field-yard-props';
  // 打谷场草垛
  for (const [x, z, s, ry] of [[17, 37.4, 1.0, 0.4], [20, 38.2, 0.78, 1.2], [-11, 38.4, 0.86, 0.2]]) {
    const bale = new THREE.Mesh(new THREE.CylinderGeometry(0.72 * s, 0.82 * s, 1.2 * s, 10), s > 0.9 ? mats.straw : mats.strawLight);
    bale.rotation.set(Math.PI / 2, ry, 0);
    bale.position.set(x, 0.7 * s, z);
    bale.castShadow = true;
    bale.receiveShadow = true;
    group.add(bale);
  }
  // 谷筛、陶罐和扁担
  const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.45, 0.28, 14, 1, true), mats.woodLight);
  basket.position.set(6.8, 0.16, 35.5);
  basket.rotation.z = 0.08;
  basket.castShadow = true;
  group.add(basket);
  const basketRim = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.035, 4, 16), mats.woodDark);
  basketRim.rotation.x = Math.PI / 2;
  basketRim.position.set(6.8, 0.3, 35.5);
  group.add(basketRim);

  for (const [x, z, s, color] of [[-27.8, 33.2, 0.55, mats.clothBlue], [-27.2, 32.8, 0.4, mats.woodLight], [-28.4, 32.7, 0.34, mats.cloth]]) {
    cylinder(group, 0.3 * s, 0.38 * s, 0.7 * s, x, 0.4 * s, z, color, null, 10);
    cylinder(group, 0.2 * s, 0.26 * s, 0.08, x, 0.78 * s, z, mats.woodDark, null, 10);
  }
  // 田头石墩和一条长凳
  for (const [x, z] of [[-8, 36.8], [25.2, 33.7]]) {
    const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42, 0), mats.stone);
    stone.position.set(x, 0.26, z);
    stone.scale.set(1.1, 0.55, 0.9);
    stone.castShadow = true;
    stone.receiveShadow = true;
    group.add(stone);
  }
  box(group, 2.4, 0.12, 0.4, 30.6, 0.52, 36.3, mats.woodLight);
  for (const sx of [-1, 1]) box(group, 0.12, 0.45, 0.36, 30.6 + sx * 0.9, 0.27, 36.3, mats.woodDark);
  return group;
}

export function createFieldBuildings() {
  const group = new THREE.Group();
  group.name = 'field-buildings';
  group.add(createSigns());
  group.add(createShed());
  group.add(createBridge());
  group.add(createScarecrow());
  group.add(createYardProps());
  const waterwheel = createWaterwheel();
  group.add(waterwheel.group);
  return {
    group,
    update(time) {
      waterwheel.wheel.rotation.z = time * 0.22;
    },
  };
}
