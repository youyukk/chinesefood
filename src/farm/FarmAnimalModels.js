import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * 农场的九种动物全部由基础几何拼成，统一使用顶点色 + flat shading。
 * 每种动物拆成“身体 / 头 / 腿 / 尾”等小组，便于做廉价但有效的行走、啄食、反刍和跳跃动画。
 */
export const ANIMAL_MATERIAL = new THREE.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.82,
  metalness: 0,
  flatShading: true,
});

const _matrix = new THREE.Matrix4();
const _quat = new THREE.Quaternion();
const _euler = new THREE.Euler();

function tint(geometry, color) {
  const count = geometry.attributes.position.count;
  const array = new Float32Array(count * 3);
  const c = new THREE.Color(color);
  for (let i = 0; i < count; i += 1) {
    array[i * 3] = c.r;
    array[i * 3 + 1] = c.g;
    array[i * 3 + 2] = c.b;
  }
  geometry.setAttribute('color', new THREE.BufferAttribute(array, 3));
  return geometry;
}

function place(geometry, { position = [0, 0, 0], rotation = [0, 0, 0], scale = [1, 1, 1] } = {}) {
  _euler.set(rotation[0], rotation[1], rotation[2]);
  _quat.setFromEuler(_euler);
  _matrix.compose(
    new THREE.Vector3(position[0], position[1], position[2]),
    _quat,
    new THREE.Vector3(scale[0], scale[1], scale[2]),
  );
  geometry.applyMatrix4(_matrix);
  return geometry;
}

function sphere(color, position, scale, rotation = [0, 0, 0]) {
  const geo = new THREE.SphereGeometry(1, 10, 8);
  tint(geo, color);
  return place(geo, { position, scale, rotation });
}

function box(color, position, scale, rotation = [0, 0, 0]) {
  const geo = new THREE.BoxGeometry(1, 1, 1);
  tint(geo, color);
  return place(geo, { position, scale, rotation });
}

function cylinder(color, position, radiusTop, radiusBottom, height, rotation = [0, 0, 0], segments = 8) {
  const geo = new THREE.CylinderGeometry(radiusTop, radiusBottom, height, segments);
  tint(geo, color);
  return place(geo, { position, rotation });
}

function cone(color, position, radius, height, rotation = [0, 0, 0], segments = 7) {
  const geo = new THREE.ConeGeometry(radius, height, segments);
  tint(geo, color);
  return place(geo, { position, rotation });
}

function capsule(color, position, radius, length, rotation = [0, 0, 0]) {
  const geo = new THREE.CapsuleGeometry(radius, length, 3, 6);
  tint(geo, color);
  return place(geo, { position, rotation });
}

function torus(color, position, radius, tube, rotation = [0, 0, 0]) {
  const geo = new THREE.TorusGeometry(radius, tube, 5, 10);
  tint(geo, color);
  return place(geo, { position, rotation });
}

function meshOf(parts) {
  const merged = mergeGeometries(parts, false);
  const mesh = new THREE.Mesh(merged, ANIMAL_MATERIAL);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function legMesh(side, length, thickness, color, hoofColor, footColor, footWidth = 0.12) {
  const group = new THREE.Group();
  const leg = new THREE.Mesh(
    mergeGeometries([
      cylinder(color, [0, -length / 2, 0], thickness * 0.8, thickness, length, [0, 0, 0], 7),
      sphere(hoofColor, [0, -length, 0], [thickness * 1.08, thickness * 0.7, thickness * 1.05]),
    ], false),
    ANIMAL_MATERIAL,
  );
  leg.castShadow = true;
  group.add(leg);
  if (footColor) {
    const foot = new THREE.Mesh(
      mergeGeometries([
        sphere(footColor, [0.02, -length - 0.015, 0], [footWidth, 0.025, footWidth * 0.72]),
        box(footColor, [footWidth * 0.65, -length - 0.01, 0], [footWidth * 0.8, 0.035, footWidth * 0.5], [0, 0, -0.07]),
      ], false),
      ANIMAL_MATERIAL,
    );
    foot.castShadow = true;
    group.add(foot);
  }
  group.userData.side = side;
  return group;
}

/* ---------------------------------- 鸡 ---------------------------------- */

export function createChicken(variant = 'hen-white') {
  const isRooster = variant === 'rooster';
  const palettes = {
    'hen-white': { body: '#e7dec8', wing: '#d6cbb1', tail: '#c9bda2', comb: '#b64330', wattle: '#c85d48', beak: '#d5a64b', leg: '#c58b42', eye: '#1e1c17' },
    'hen-brown': { body: '#a66e46', wing: '#8e5b38', tail: '#70452c', comb: '#b33c2c', wattle: '#c15c47', beak: '#d2a14d', leg: '#b47a36', eye: '#1e1c17' },
    rooster: { body: '#783a2c', wing: '#5d3028', tail: '#26392f', comb: '#c6422d', wattle: '#d05b44', beak: '#d7a842', leg: '#b3823e', eye: '#1c1a15' },
  };
  const pal = palettes[variant] || palettes['hen-white'];
  const scale = isRooster ? 1.12 : 1;
  const root = new THREE.Group();
  const visual = new THREE.Group();
  root.add(visual);
  const bodyY = 0.48 * scale;

  const bodyParts = [
    sphere(pal.body, [0, bodyY, 0], [0.33 * scale, 0.27 * scale, 0.24 * scale]),
    sphere(pal.body, [0.2 * scale, bodyY + 0.14 * scale, 0], [0.2 * scale, 0.21 * scale, 0.19 * scale]),
    // 翅膀
    sphere(pal.wing, [-0.01, bodyY + 0.01, 0.225 * scale], [0.22 * scale, 0.17 * scale, 0.045 * scale], [0, 0, -0.12]),
    sphere(pal.wing, [-0.01, bodyY + 0.01, -0.225 * scale], [0.22 * scale, 0.17 * scale, 0.045 * scale], [0, 0, -0.12]),
    // 尾羽
    cone(pal.tail, [-0.31 * scale, bodyY + 0.21 * scale, 0], 0.107 * scale, 0.44 * scale, [0, 0, 0.64]),
    cone(pal.tail, [-0.33 * scale, bodyY + 0.24 * scale, 0.06 * scale], 0.08 * scale, 0.34 * scale, [0, 0.18, 0.82]),
    cone(pal.tail, [-0.33 * scale, bodyY + 0.19 * scale, -0.06 * scale], 0.075 * scale, 0.32 * scale, [0, -0.18, 0.82]),
    // 胸前的浅色羽毛
    sphere(pal.wing, [0.21 * scale, bodyY - 0.03 * scale, 0], [0.17 * scale, 0.18 * scale, 0.17 * scale]),
  ];
  visual.add(meshOf(bodyParts));

  // 头、冠、喙、肉垂
  const head = new THREE.Group();
  head.position.set(0.28 * scale, 0.73 * scale, 0);
  const headParts = [
    sphere(pal.body, [0.04, 0.01, 0], [0.135 * scale, 0.14 * scale, 0.13 * scale]),
    cone(pal.beak, [0.17 * scale, -0.01, 0], 0.055 * scale, 0.17 * scale, [0, 0, -Math.PI / 2]),
    sphere(pal.comb, [0.01, 0.14 * scale, 0], [0.06 * scale, 0.1 * scale, 0.035 * scale]),
    sphere(pal.comb, [0.075, 0.145 * scale, 0], [0.05 * scale, 0.11 * scale, 0.032 * scale]),
    sphere(pal.comb, [-0.045, 0.14 * scale, 0], [0.045 * scale, 0.085 * scale, 0.03 * scale]),
    sphere(pal.wattle, [0.13 * scale, -0.105 * scale, 0], [0.04 * scale, 0.075 * scale, 0.025 * scale]),
    sphere('#f2ead8', [0.1 * scale, 0.03 * scale, 0.1 * scale], [0.038 * scale, 0.035 * scale, 0.02 * scale]),
    sphere('#f2ead8', [0.1 * scale, 0.03 * scale, -0.1 * scale], [0.038 * scale, 0.035 * scale, 0.02 * scale]),
    sphere(pal.eye, [0.117 * scale, 0.035 * scale, 0.11 * scale], [0.018 * scale, 0.018 * scale, 0.015 * scale]),
    sphere(pal.eye, [0.117 * scale, 0.035 * scale, -0.11 * scale], [0.018 * scale, 0.018 * scale, 0.015 * scale]),
  ];
  head.add(meshOf(headParts));
  visual.add(head);

  // 颈
  visual.add(meshOf([
    cylinder(pal.body, [0.25 * scale, 0.6 * scale, 0], 0.095 * scale, 0.13 * scale, 0.3 * scale, [0, 0, -0.2], 7),
  ]));

  const legs = [
    legMesh(1, 0.26 * scale, 0.025 * scale, pal.leg, '#9a622e', pal.leg, 0.075 * scale),
    legMesh(-1, 0.26 * scale, 0.025 * scale, pal.leg, '#9a622e', pal.leg, 0.075 * scale),
  ];
  legs[0].position.set(0.04 * scale, 0.27 * scale, 0.11 * scale);
  legs[1].position.set(0.04 * scale, 0.27 * scale, -0.11 * scale);
  visual.add(...legs);

  root.userData.species = 'chicken';
  return { root, visual, head, legs, tail: null, wings: [], height: 0.9 * scale };
}

/* ---------------------------------- 鸭 ---------------------------------- */

export function createDuck(variant = 'white') {
  const palettes = {
    white: { body: '#e9e3cd', wing: '#d7cfb6', head: '#e9e3cd', bill: '#d4a545', leg: '#c8893f', tail: '#ded6bf', eye: '#1d1b17' },
    mallard: { body: '#8d7553', wing: '#745c42', head: '#31593e', bill: '#d6aa4c', leg: '#c6863c', tail: '#efe5cf', eye: '#1d1b17' },
    gray: { body: '#b9b49e', wing: '#a49f89', head: '#c2bca6', bill: '#ba8d45', leg: '#bd7f3b', tail: '#c7c1ab', eye: '#1d1b17' },
  };
  const pal = palettes[variant] || palettes.white;
  const root = new THREE.Group();
  const visual = new THREE.Group();
  root.add(visual);
  visual.add(meshOf([
    sphere(pal.body, [0, 0.34, 0], [0.38, 0.23, 0.25]),
    sphere(pal.body, [0.21, 0.44, 0], [0.24, 0.2, 0.22]),
    sphere(pal.wing, [-0.015, 0.36, 0.235], [0.24, 0.16, 0.04], [0, 0, -0.09]),
    sphere(pal.wing, [-0.015, 0.36, -0.235], [0.24, 0.16, 0.04], [0, 0, -0.09]),
    cone(pal.tail, [-0.34, 0.43, 0], 0.13, 0.25, [0, 0, 0.9]),
    sphere(pal.body, [0.18, 0.3, 0], [0.19, 0.17, 0.2]),
    // 颈部白环，增加鸭的辨识度
    torus(pal.tail, [0.3, 0.54, 0], 0.091, 0.014, [0, 0.05, 0]),
  ]));

  const head = new THREE.Group();
  head.position.set(0.32, 0.55, 0);
  head.add(meshOf([
    sphere(pal.head, [0.03, 0.02, 0], [0.135, 0.135, 0.13]),
    box(pal.bill, [0.2, -0.005, 0], [0.22, 0.06, 0.13]),
    sphere('#f5eee0', [0.08, 0.04, 0.1], [0.035, 0.032, 0.02]),
    sphere('#f5eee0', [0.08, 0.04, -0.1], [0.035, 0.032, 0.02]),
    sphere(pal.eye, [0.09, 0.045, 0.11], [0.016, 0.016, 0.014]),
    sphere(pal.eye, [0.09, 0.045, -0.11], [0.016, 0.016, 0.014]),
  ]));
  visual.add(head);

  const legs = [
    legMesh(1, 0.17, 0.018, pal.leg, '#a56b31', pal.leg, 0.09),
    legMesh(-1, 0.17, 0.018, pal.leg, '#a56b31', pal.leg, 0.09),
  ];
  legs[0].position.set(0.03, 0.22, 0.11);
  legs[1].position.set(0.03, 0.22, -0.11);
  visual.add(...legs);
  return { root, visual, head, legs, tail: null, height: 0.62 };
}

/* ---------------------------------- 鹅 ---------------------------------- */

export function createGoose(variant = 'white') {
  const pal = variant === 'gray'
    ? { body: '#a3a798', wing: '#898d80', head: '#b3b6a4', bill: '#c1803a', leg: '#b17637', tail: '#e3ddc9' }
    : { body: '#e9e5d5', wing: '#d4d0be', head: '#eeeadd', bill: '#c47b34', leg: '#b57839', tail: '#ded8c6' };
  const root = new THREE.Group();
  const visual = new THREE.Group();
  root.add(visual);
  visual.add(meshOf([
    sphere(pal.body, [0, 0.55, 0], [0.5, 0.3, 0.26]),
    sphere(pal.body, [0.3, 0.66, 0], [0.27, 0.25, 0.24]),
    sphere(pal.wing, [-0.01, 0.59, 0.24], [0.32, 0.23, 0.045], [0, 0, -0.09]),
    sphere(pal.wing, [-0.01, 0.59, -0.24], [0.32, 0.23, 0.045], [0, 0, -0.09]),
    cone(pal.tail, [-0.4, 0.72, 0], 0.14, 0.28, [0, 0, 0.86]),
    sphere(pal.body, [0.3, 0.53, 0], [0.19, 0.21, 0.2]),
  ]));

  const head = new THREE.Group();
  head.position.set(0.38, 0.88, 0);
  head.add(meshOf([
    sphere(pal.head, [0.02, 0.01, 0], [0.125, 0.13, 0.115]),
    // 雁形长喙
    box(pal.bill, [0.19, -0.005, 0], [0.25, 0.055, 0.1]),
    sphere(pal.head, [-0.02, 0.13, 0], [0.04, 0.08, 0.035]),
    sphere('#f7f0e0', [0.075, 0.035, 0.09], [0.03, 0.028, 0.018]),
    sphere('#f7f0e0', [0.075, 0.035, -0.09], [0.03, 0.028, 0.018]),
    sphere('#1b1b16', [0.088, 0.038, 0.095], [0.014, 0.014, 0.012]),
    sphere('#1b1b16', [0.088, 0.038, -0.095], [0.014, 0.014, 0.012]),
  ]));
  visual.add(head);
  visual.add(meshOf([
    cylinder(pal.body, [0.32, 0.74, 0], 0.075, 0.13, 0.43, [0, 0, -0.1], 7),
  ]));

  const legs = [
    legMesh(1, 0.24, 0.024, pal.leg, '#925f2c', pal.leg, 0.09),
    legMesh(-1, 0.24, 0.024, pal.leg, '#925f2c', pal.leg, 0.09),
  ];
  legs[0].position.set(0.04, 0.28, 0.11);
  legs[1].position.set(0.04, 0.28, -0.11);
  visual.add(...legs);
  return { root, visual, head, legs, tail: null, height: 1.06 };
}

/* --------------------------------- 鸽子 --------------------------------- */

export function createPigeon(variant = 'blue') {
  const palettes = {
    blue: { body: '#8d9aaa', wing: '#758497', head: '#6d7d95', tail: '#6d7b8c', leg: '#b56f58', beak: '#59544d' },
    white: { body: '#e9e5d8', wing: '#d8d2c2', head: '#eee9dd', tail: '#dcd6c6', leg: '#b77862', beak: '#8c7c67' },
    brown: { body: '#967464', wing: '#7b5d4d', head: '#846758', tail: '#6e5345', leg: '#b07058', beak: '#5d4b40' },
  };
  const pal = palettes[variant] || palettes.blue;
  const root = new THREE.Group();
  const visual = new THREE.Group();
  root.add(visual);
  visual.add(meshOf([
    sphere(pal.body, [0, 0.24, 0], [0.23, 0.15, 0.14]),
    sphere(pal.body, [0.15, 0.27, 0], [0.14, 0.13, 0.13]),
    sphere(pal.wing, [-0.01, 0.25, 0.135], [0.18, 0.1, 0.025], [0, 0, -0.1]),
    sphere(pal.wing, [-0.01, 0.25, -0.135], [0.18, 0.1, 0.025], [0, 0, -0.1]),
    cone(pal.tail, [-0.25, 0.26, 0], 0.1, 0.24, [0, 0, 0.9]),
    sphere(pal.body, [0.02, 0.22, 0], [0.16, 0.12, 0.13]),
  ]));

  const head = new THREE.Group();
  head.position.set(0.22, 0.38, 0);
  head.add(meshOf([
    sphere(pal.head, [0.01, 0.01, 0], [0.095, 0.1, 0.09]),
    cone(pal.beak, [0.11, -0.01, 0], 0.028, 0.075, [0, 0, -Math.PI / 2]),
    sphere('#f2ebdb', [0.055, 0.028, 0.06], [0.021, 0.021, 0.014]),
    sphere('#f2ebdb', [0.055, 0.028, -0.06], [0.021, 0.021, 0.014]),
    sphere('#171714', [0.063, 0.032, 0.066], [0.011, 0.011, 0.009]),
    sphere('#171714', [0.063, 0.032, -0.066], [0.011, 0.011, 0.009]),
    sphere('#79918f', [0.01, 0.03, 0.045], [0.035, 0.045, 0.015]),
    sphere('#79918f', [0.01, 0.03, -0.045], [0.035, 0.045, 0.015]),
  ]));
  visual.add(head);

  const legs = [
    legMesh(1, 0.1, 0.01, pal.leg, '#94543d', pal.leg, 0.045),
    legMesh(-1, 0.1, 0.01, pal.leg, '#94543d', pal.leg, 0.045),
  ];
  legs[0].position.set(0.02, 0.15, 0.07);
  legs[1].position.set(0.02, 0.15, -0.07);
  visual.add(...legs);
  return { root, visual, head, legs, tail: null, height: 0.42 };
}

/* ---------------------------------- 牛 ---------------------------------- */

export function createCow(variant = 'holstein') {
  const palettes = {
    holstein: { body: '#e3ddd0', patch: '#2e3333', head: '#dcd4c5', snout: '#b88f84', horn: '#c8b792', leg: '#d7cec0', hoof: '#4c463c' },
    brown: { body: '#9a7052', patch: '#684833', head: '#8e6448', snout: '#b8897c', horn: '#cdbb94', leg: '#8b6247', hoof: '#4d4034' },
    dark: { body: '#5b5b53', patch: '#343532', head: '#66645a', snout: '#b3877d', horn: '#c7b792', leg: '#55544d', hoof: '#37342d' },
  };
  const pal = palettes[variant] || palettes.holstein;
  const root = new THREE.Group();
  const visual = new THREE.Group();
  root.add(visual);
  const body = [
    sphere(pal.body, [0, 1.03, 0], [0.94, 0.56, 0.48]),
    sphere(pal.body, [0.58, 1.08, 0], [0.46, 0.49, 0.44]),
    sphere(pal.body, [-0.58, 1.08, 0], [0.48, 0.5, 0.45]),
    sphere(pal.body, [0.68, 0.87, 0], [0.3, 0.28, 0.35]),
    // 斑纹
    sphere(pal.patch, [0.12, 1.12, 0.465], [0.31, 0.28, 0.018], [0.1, 0, 0.2]),
    sphere(pal.patch, [-0.38, 1.05, 0.468], [0.37, 0.3, 0.018], [-0.08, 0, 0.3]),
    sphere(pal.patch, [0.38, 1.22, -0.462], [0.27, 0.22, 0.018], [0.05, 0, 0.16]),
    sphere(pal.patch, [-0.15, 0.89, -0.46], [0.25, 0.22, 0.018]),
    // 乳房
    sphere('#d2a18e', [-0.35, 0.61, 0], [0.24, 0.18, 0.2]),
    sphere('#b77f70', [-0.5, 0.54, 0.11], [0.045, 0.06, 0.045]),
    sphere('#b77f70', [-0.5, 0.54, -0.11], [0.045, 0.06, 0.045]),
  ];
  visual.add(meshOf(body));

  const head = new THREE.Group();
  head.position.set(0.98, 1.13, 0);
  head.add(meshOf([
    sphere(pal.head, [0.02, 0, 0], [0.29, 0.25, 0.24]),
    sphere(pal.snout, [0.25, -0.07, 0], [0.18, 0.14, 0.17]),
    sphere('#8b6d62', [0.36, 0.01, 0.13], [0.04, 0.025, 0.05]),
    sphere('#8b6d62', [0.36, 0.01, -0.13], [0.04, 0.025, 0.05]),
    sphere(pal.head, [0.02, 0.1, 0.25], [0.02, 0.11, 0.07], [0.5, 0, 0]),
    sphere(pal.head, [0.02, 0.1, -0.25], [0.02, 0.11, 0.07], [-0.5, 0, 0]),
    // 牛角
    cone(pal.horn, [0.02, 0.22, 0.15], 0.055, 0.26, [0.25, 0.15, -0.25]),
    cone(pal.horn, [0.02, 0.22, -0.15], 0.055, 0.26, [-0.25, -0.15, -0.25]),
    // 眼
    sphere('#1c1b17', [0.14, 0.08, 0.22], [0.026, 0.026, 0.02]),
    sphere('#1c1b17', [0.14, 0.08, -0.22], [0.026, 0.026, 0.02]),
    sphere('#e9e0cf', [0.18, 0.105, 0.225], [0.012, 0.012, 0.008]),
    sphere('#e9e0cf', [0.18, 0.105, -0.225], [0.012, 0.012, 0.008]),
  ]));
  visual.add(head);

  const legs = [];
  for (const [x, z] of [[0.58, 0.32], [0.58, -0.32], [-0.54, 0.32], [-0.54, -0.32]]) {
    const leg = legMesh(1, 0.58, 0.09, pal.leg, pal.hoof, null);
    leg.position.set(x, 0.65, z);
    legs.push(leg);
  }
  visual.add(...legs);

  const tail = new THREE.Group();
  tail.position.set(-0.91, 1.18, 0);
  tail.add(meshOf([
    cylinder(pal.body, [0, -0.25, 0], 0.028, 0.045, 0.55, [0, 0, 0.1], 6),
    sphere(pal.patch, [0, -0.55, 0], [0.055, 0.12, 0.055]),
  ]));
  visual.add(tail);
  return { root, visual, head, legs, tail, height: 1.8 };
}

/* ---------------------------------- 羊 ---------------------------------- */

export function createSheep(variant = 'white') {
  const palettes = {
    white: { wool: '#e0dac8', woolShade: '#cec6b1', face: '#4a443b', leg: '#4b4439', horn: '#a08b67' },
    gray: { wool: '#b8b5a7', woolShade: '#a39f91', face: '#4b463e', leg: '#4c463d', horn: '#9a8769' },
    lamb: { wool: '#eee9da', woolShade: '#ded6c3', face: '#5b5247', leg: '#5c5145', horn: '#b09a72' },
  };
  const pal = palettes[variant] || palettes.white;
  const isLamb = variant === 'lamb';
  const scale = isLamb ? 0.74 : 1;
  const root = new THREE.Group();
  const visual = new THREE.Group();
  root.add(visual);
  const body = [
    sphere(pal.wool, [0, 0.73 * scale, 0], [0.55 * scale, 0.38 * scale, 0.36 * scale]),
    sphere(pal.wool, [0.2 * scale, 0.78 * scale, 0.12 * scale], [0.36 * scale, 0.32 * scale, 0.3 * scale]),
    sphere(pal.wool, [-0.22 * scale, 0.81 * scale, -0.1 * scale], [0.34 * scale, 0.3 * scale, 0.3 * scale]),
    sphere(pal.woolShade, [0.1 * scale, 0.85 * scale, -0.16 * scale], [0.28 * scale, 0.24 * scale, 0.24 * scale]),
    sphere(pal.woolShade, [-0.06 * scale, 0.94 * scale, 0.13 * scale], [0.27 * scale, 0.2 * scale, 0.25 * scale]),
  ];
  // 蓬松羊毛：周身的小球
  for (let i = 0; i < 9; i += 1) {
    const a = (i / 9) * Math.PI * 2;
    body.push(sphere(pal.woolShade, [Math.cos(a) * 0.42 * scale, 0.73 * scale + Math.sin(a) * 0.28 * scale, Math.sin(a * 1.7) * 0.28 * scale], [0.18 * scale, 0.17 * scale, 0.18 * scale]));
  }
  visual.add(meshOf(body));

  const head = new THREE.Group();
  head.position.set(0.5 * scale, 0.79 * scale, 0);
  head.add(meshOf([
    sphere(pal.face, [0.02, 0, 0], [0.22 * scale, 0.2 * scale, 0.17 * scale]),
    sphere(pal.face, [0.18 * scale, -0.03 * scale, 0], [0.12 * scale, 0.1 * scale, 0.13 * scale]),
    sphere(pal.face, [0.02, 0.05, 0.19 * scale], [0.02 * scale, 0.1 * scale, 0.05 * scale], [0.6, 0, 0]),
    sphere(pal.face, [0.02, 0.05, -0.19 * scale], [0.02 * scale, 0.1 * scale, 0.05 * scale], [-0.6, 0, 0]),
    sphere('#1d1b17', [0.1 * scale, 0.04 * scale, 0.16 * scale], [0.025 * scale, 0.022 * scale, 0.016 * scale]),
    sphere('#1d1b17', [0.1 * scale, 0.04 * scale, -0.16 * scale], [0.025 * scale, 0.022 * scale, 0.016 * scale]),
    sphere('#cbbfaa', [0.02 * scale, 0.23 * scale, 0], [0.24 * scale, 0.13 * scale, 0.22 * scale]),
  ]));
  visual.add(head);

  const legs = [];
  for (const [x, z] of [[0.3 * scale, 0.18 * scale], [0.3 * scale, -0.18 * scale], [-0.3 * scale, 0.18 * scale], [-0.3 * scale, -0.18 * scale]]) {
    const leg = legMesh(1, 0.37 * scale, 0.055 * scale, pal.leg, '#2d2a25', null);
    leg.position.set(x, 0.38 * scale, z);
    legs.push(leg);
  }
  visual.add(...legs);

  const tail = new THREE.Group();
  tail.position.set(-0.52 * scale, 0.8 * scale, 0);
  tail.add(meshOf([sphere(pal.wool, [0, -0.08, 0], [0.1 * scale, 0.13 * scale, 0.1 * scale])]));
  visual.add(tail);
  return { root, visual, head, legs, tail, height: 1.08 * scale };
}

/* ---------------------------------- 猪 ---------------------------------- */

export function createPig(variant = 'pink') {
  const palettes = {
    pink: { body: '#cf9e94', patch: '#b57f77', head: '#d2a69b', snout: '#d7a39a', leg: '#c08e83', hoof: '#6d554b' },
    spotted: { body: '#d9b4a5', patch: '#6d5a50', head: '#d5ab9a', snout: '#d8a196', leg: '#c99d8b', hoof: '#5f4a40' },
    dark: { body: '#6e5b50', patch: '#4f4038', head: '#78645a', snout: '#b08b80', leg: '#604f44', hoof: '#3f322b' },
  };
  const pal = palettes[variant] || palettes.pink;
  const root = new THREE.Group();
  const visual = new THREE.Group();
  root.add(visual);
  visual.add(meshOf([
    sphere(pal.body, [0, 0.5, 0], [0.7, 0.4, 0.4]),
    sphere(pal.body, [0.42, 0.54, 0], [0.34, 0.32, 0.34]),
    sphere(pal.body, [-0.48, 0.52, 0], [0.34, 0.31, 0.33]),
    sphere(pal.patch, [-0.15, 0.56, 0.385], [0.24, 0.15, 0.02]),
    sphere(pal.patch, [0.18, 0.65, -0.385], [0.17, 0.12, 0.02]),
    // 背脊
    sphere(pal.patch, [0, 0.88, 0], [0.34, 0.04, 0.12]),
    // 卷尾
    torus(pal.body, [-0.61, 0.66, 0], 0.09, 0.025, [0, Math.PI / 2, 0.35]),
  ]));

  const head = new THREE.Group();
  head.position.set(0.62, 0.54, 0);
  head.add(meshOf([
    sphere(pal.head, [0.03, 0, 0], [0.26, 0.21, 0.21]),
    sphere(pal.snout, [0.24, -0.04, 0], [0.13, 0.1, 0.12]),
    sphere('#5d403a', [0.33, -0.03, 0.045], [0.025, 0.018, 0.018]),
    sphere('#5d403a', [0.33, -0.03, -0.045], [0.025, 0.018, 0.018]),
    sphere(pal.head, [0.01, 0.15, 0.16], [0.12, 0.15, 0.03], [0.15, 0.3, -0.2]),
    sphere(pal.head, [0.01, 0.15, -0.16], [0.12, 0.15, 0.03], [-0.15, -0.3, -0.2]),
    sphere('#1c1a17', [0.12, 0.06, 0.18], [0.025, 0.025, 0.018]),
    sphere('#1c1a17', [0.12, 0.06, -0.18], [0.025, 0.025, 0.018]),
  ]));
  visual.add(head);

  const legs = [];
  for (const [x, z] of [[0.4, 0.23], [0.4, -0.23], [-0.4, 0.23], [-0.4, -0.23]]) {
    const leg = legMesh(1, 0.3, 0.065, pal.leg, pal.hoof, null);
    leg.position.set(x, 0.36, z);
    legs.push(leg);
  }
  visual.add(...legs);
  return { root, visual, head, legs, tail: null, height: 0.9 };
}

/* ---------------------------------- 青蛙 --------------------------------- */

export function createFrog(variant = 'green') {
  const pal = variant === 'yellow'
    ? { body: '#9aa553', belly: '#d6d2a2', spot: '#6e7f3f', eye: '#c6b352' }
    : { body: '#6b9950', belly: '#d1cfa1', spot: '#4c7138', eye: '#b8a94c' };
  const root = new THREE.Group();
  const visual = new THREE.Group();
  root.add(visual);
  visual.add(meshOf([
    sphere(pal.body, [0, 0.11, 0], [0.17, 0.1, 0.15]),
    sphere(pal.body, [0.12, 0.12, 0], [0.13, 0.09, 0.13]),
    sphere(pal.belly, [0.05, 0.055, 0], [0.14, 0.035, 0.12]),
    sphere(pal.spot, [-0.04, 0.16, 0.08], [0.04, 0.025, 0.03]),
    sphere(pal.spot, [-0.02, 0.16, -0.08], [0.035, 0.022, 0.03]),
    // 眼睛
    sphere(pal.eye, [0.17, 0.2, 0.075], [0.055, 0.055, 0.05]),
    sphere(pal.eye, [0.17, 0.2, -0.075], [0.055, 0.055, 0.05]),
    sphere('#171712', [0.195, 0.205, 0.095], [0.024, 0.028, 0.022]),
    sphere('#171712', [0.195, 0.205, -0.095], [0.024, 0.028, 0.022]),
    // 前腿
    sphere(pal.body, [0.2, 0.06, 0.12], [0.11, 0.04, 0.035], [0, 0.2, 0.4]),
    sphere(pal.body, [0.2, 0.06, -0.12], [0.11, 0.04, 0.035], [0, -0.2, 0.4]),
    // 折起的后腿，跳跃时会伸展
    sphere(pal.body, [-0.06, 0.09, 0.18], [0.13, 0.06, 0.06], [0.2, -0.55, 0.4]),
    sphere(pal.body, [-0.06, 0.09, -0.18], [0.13, 0.06, 0.06], [-0.2, 0.55, 0.4]),
    sphere(pal.body, [-0.2, 0.08, 0.22], [0.12, 0.035, 0.04], [0, 0, -0.7]),
    sphere(pal.body, [-0.2, 0.08, -0.22], [0.12, 0.035, 0.04], [0, 0, -0.7]),
  ]));
  const head = new THREE.Group();
  head.position.set(0.16, 0.13, 0);
  visual.add(head);
  return { root, visual, head, legs: [], tail: null, height: 0.28 };
}

/* ---------------------------------- 兔 ---------------------------------- */

export function createRabbit(variant = 'tan') {
  const palettes = {
    tan: { body: '#b39b7f', belly: '#d7c4aa', ear: '#c8a99a', tail: '#eee7d8', eye: '#221d18' },
    gray: { body: '#8e8b82', belly: '#c2beb1', ear: '#b39d96', tail: '#eee9df', eye: '#1e1c19' },
    white: { body: '#e4ded0', belly: '#f1ebdf', ear: '#d9b7b0', tail: '#faf6ec', eye: '#2a211d' },
  };
  const pal = palettes[variant] || palettes.tan;
  const root = new THREE.Group();
  const visual = new THREE.Group();
  root.add(visual);
  visual.add(meshOf([
    sphere(pal.body, [0, 0.22, 0], [0.3, 0.18, 0.17]),
    sphere(pal.body, [0.22, 0.29, 0], [0.18, 0.16, 0.15]),
    sphere(pal.belly, [0.06, 0.1, 0], [0.17, 0.04, 0.13]),
    sphere(pal.body, [-0.1, 0.09, 0.12], [0.14, 0.04, 0.04], [0, 0.2, 0.2]),
    sphere(pal.body, [-0.1, 0.09, -0.12], [0.14, 0.04, 0.04], [0, -0.2, 0.2]),
    sphere(pal.tail, [-0.31, 0.25, 0], [0.08, 0.075, 0.07]),
  ]));

  const head = new THREE.Group();
  head.position.set(0.3, 0.32, 0);
  head.add(meshOf([
    sphere(pal.body, [0.01, 0.01, 0], [0.14, 0.13, 0.12]),
    sphere(pal.belly, [0.11, -0.02, 0], [0.06, 0.05, 0.06]),
    sphere(pal.eye, [0.075, 0.04, 0.09], [0.023, 0.021, 0.014]),
    sphere(pal.eye, [0.075, 0.04, -0.09], [0.023, 0.021, 0.014]),
    sphere('#f0e7d6', [0.09, 0.05, 0.095], [0.009, 0.009, 0.006]),
    sphere('#f0e7d6', [0.09, 0.05, -0.095], [0.009, 0.009, 0.006]),
  ]));
  visual.add(head);

  // 两只长耳朵单独成组，便于轻轻抖动。
  const ears = [];
  for (const side of [-1, 1]) {
    const ear = new THREE.Group();
    ear.position.set(-0.02, 0.11, side * 0.06);
    ear.add(meshOf([
      capsule(pal.body, [0, 0.2, 0], 0.045, 0.31, [0.18, 0, side * 0.16]),
      capsule(pal.ear, [0.015, 0.17, 0], 0.018, 0.22, [0.18, 0, side * 0.16]),
    ]));
    head.add(ear);
    ears.push(ear);
  }

  const legs = [];
  for (const [x, z] of [[0.12, 0.11], [0.12, -0.11], [-0.14, 0.11], [-0.14, -0.11]]) {
    const leg = legMesh(1, 0.12, 0.03, pal.body, pal.body, null, 0.05);
    leg.position.set(x, 0.14, z);
    legs.push(leg);
  }
  visual.add(...legs);

  return { root, visual, head, ears, legs, tail: null, height: 0.55 };
}
