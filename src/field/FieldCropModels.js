import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const CROP_WIND = { value: 0 };
const PI2 = Math.PI * 2;

function makeMaterial(windAmount = 0.06, speed = 0.72) {
  const material = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.88,
    metalness: 0,
    side: THREE.DoubleSide,
    flatShading: true,
  });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uWindTime = CROP_WIND;
    shader.uniforms.uWindAmount = { value: windAmount };
    shader.uniforms.uWindSpeed = { value: speed };
    shader.vertexShader = `uniform float uWindTime;\nuniform float uWindAmount;\nuniform float uWindSpeed;\n${shader.vertexShader}`;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      /* glsl */ `
        #include <begin_vertex>
        #ifdef USE_INSTANCING
          float cropPhase = instanceMatrix[3].x * 0.41 + instanceMatrix[3].z * 0.29;
          float cropHeight = max(position.y, 0.0);
          float cropSway = sin(uWindTime * uWindSpeed + cropPhase) * 0.72 + sin(uWindTime * uWindSpeed * 1.73 + cropPhase * 1.7) * 0.28;
          transformed.x += cropSway * uWindAmount * cropHeight * cropHeight;
          transformed.z += cos(uWindTime * uWindSpeed * 0.78 + cropPhase) * uWindAmount * 0.38 * cropHeight * cropHeight;
        #endif
      `,
    );
  };
  material.customProgramCacheKey = () => `field-crop-${windAmount}-${speed}`;
  return material;
}

export function setFieldCropWind(time) {
  CROP_WIND.value = time;
}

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

const _matrix = new THREE.Matrix4();
const _quaternion = new THREE.Quaternion();
const _euler = new THREE.Euler();

function place(geometry, position = [0, 0, 0], rotation = [0, 0, 0], scale = [1, 1, 1]) {
  _euler.set(rotation[0], rotation[1], rotation[2]);
  _quaternion.setFromEuler(_euler);
  _matrix.compose(
    new THREE.Vector3(position[0], position[1], position[2]),
    _quaternion,
    new THREE.Vector3(scale[0], scale[1], scale[2]),
  );
  geometry.applyMatrix4(_matrix);
  return geometry;
}

function stalk(color, height, radius, position = [0, 0, 0], rotation = [0, 0, 0], taper = 0.72) {
  const geo = new THREE.CylinderGeometry(radius * taper, radius, height, 5);
  tint(geo, color);
  return place(geo, [position[0], position[1] + height / 2, position[2]], rotation);
}

function ellipsoid(color, position, scale, rotation = [0, 0, 0], segments = 8) {
  const geo = new THREE.SphereGeometry(1, segments, 4);
  tint(geo, color);
  return place(geo, position, rotation, scale);
}

function cone(color, position, radius, height, rotation = [0, 0, 0], segments = 6) {
  const geo = new THREE.ConeGeometry(radius, height, Math.max(4, segments));
  tint(geo, color);
  return place(geo, position, rotation);
}

/** 一片沿 +X 伸展、向上抬升再下垂的叶。 */
function leafGeometry(length, width, lift, droop, segments = 5) {
  const positions = [];
  const uvs = [];
  const indices = [];
  for (let i = 0; i <= segments; i += 1) {
    const t = i / segments;
    const x = length * t;
    const y = Math.sin(t * 1.25) * lift - droop * t * t;
    const half = width * 0.5 * Math.pow(1 - t * 0.9, 0.8);
    positions.push(x, y, -half, x, y, half);
    uvs.push(t, 0, t, 1);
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

function leaf(parts, color, length, width, lift, droop, angleY, base, roll = 0) {
  const geo = leafGeometry(length, width, lift, droop, 3);
  tint(geo, color);
  geo.rotateZ(roll);
  geo.rotateY(angleY);
  geo.translate(base[0], base[1], base[2]);
  parts.push(geo);
}

function addFlowers(parts, color, center, count, radius, size = 0.025) {
  for (let i = 0; i < count; i += 1) {
    const a = (i / count) * PI2;
    parts.push(ellipsoid(color, [
      center[0] + Math.cos(a) * radius,
      center[1] + Math.sin(i * 1.9) * radius * 0.42,
      center[2] + Math.sin(a) * radius,
    ], [size, size, size], [0, 0, 0], 5));
  }
}

function addPods(parts, color, center, count, length = 0.07, spread = 0.12) {
  for (let i = 0; i < count; i += 1) {
    const a = (i / count) * PI2;
    parts.push(ellipsoid(color, [
      center[0] + Math.cos(a) * spread,
      center[1] - (i % 3) * 0.04,
      center[2] + Math.sin(a) * spread,
    ], [length, length * 0.28, length * 0.28], [0, a, 0], 5));
  }
}

function addAwns(parts, color, center, count, height) {
  for (let i = 0; i < count; i += 1) {
    const a = (i / count) * PI2;
    parts.push(cone(color, [
      center[0] + Math.cos(a) * 0.055,
      center[1] + height * 0.5,
      center[2] + Math.sin(a) * 0.055,
    ], 0.006, height, [0, 0, a - Math.PI / 2], 4));
  }
}

function finish(parts, material) {
  const merged = mergeGeometries(parts, false);
  const mesh = new THREE.Mesh(merged, material);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/* -------------------------------- 谷物 -------------------------------- */

function wheatGeometry() {
  const parts = [];
  const rng = (i, a) => Math.sin(i * 12.9898 + a * 78.233) * 0.5 + 0.5;
  const stalkColor = '#b4a05e';
  const leafColor = '#9f9859';
  const headColor = '#d0ad55';
  for (let s = 0; s < 12; s += 1) {
    const a = rng(s, 1) * PI2;
    const radius = rng(s, 2) * 0.32;
    const x = Math.cos(a) * radius;
    const z = Math.sin(a) * radius;
    const h = 0.7 + rng(s, 3) * 0.28;
    parts.push(stalk(stalkColor, h, 0.007, [x, 0, z], [0, 0, 0], 0.85));
    leaf(parts, leafColor, 0.24, 0.02, 0.09, 0.06, a + 0.5, [x, h * 0.4, z], 0.1);
    const headY = h + 0.065;
    parts.push(ellipsoid(headColor, [x, headY, z], [0.024, 0.075, 0.024], [0.14, a, 0.06], 5));
    addAwns(parts, '#e0c273', [x, headY, z], 3, 0.1);
  }
  return finish(parts, makeMaterial(0.075, 0.8));
}

function riceGeometry() {
  const parts = [];
  const rng = (i, a) => Math.sin(i * 7.113 + a * 33.17) * 0.5 + 0.5;
  for (let s = 0; s < 12; s += 1) {
    const a = rng(s, 1) * PI2;
    const x = Math.cos(a) * rng(s, 2) * 0.3;
    const z = Math.sin(a) * rng(s, 2) * 0.3;
    const h = 0.6 + rng(s, 3) * 0.3;
    parts.push(stalk('#83945a', h, 0.006, [x, 0, z], [0, 0, 0], 0.8));
    leaf(parts, '#7f9752', 0.3, 0.018, 0.16, 0.13, a + 0.4, [x, h * 0.48, z]);
    parts.push(ellipsoid('#c4b96b', [x + 0.03, h + 0.02, z], [0.022, 0.065, 0.022], [0.38, a, 0.2], 4));
    parts.push(ellipsoid('#d1c374', [x + 0.05, h + 0.075, z], [0.014, 0.04, 0.014], [0.45, a, 0.24], 4));
  }
  return finish(parts, makeMaterial(0.08, 0.75));
}

function cornGeometry() {
  const parts = [];
  const stalkColor = '#668c42';
  parts.push(stalk(stalkColor, 2.05, 0.045, [0, 0, 0], [0, 0, 0], 0.6));
  for (let n = 0; n < 6; n += 1) {
    parts.push(ellipsoid('#557c38', [0, 0.38 + n * 0.25, 0], [0.055, 0.055, 0.055], [0, 0, 0], 5));
  }
  for (let l = 0; l < 9; l += 1) {
    const a = l * 1.72 + 0.35;
    leaf(parts, l % 2 ? '#719344' : '#5f8540', 1.22 + (l % 3) * 0.16, 0.105, 0.42, 0.72, a, [0, 0.3 + l * 0.18, 0], 0.1);
  }
  // 玉米棒：带苞叶，斜向下挂在茎上。
  for (const [x, y, z, angle] of [[0.16, 1.02, 0.08, -0.85], [-0.14, 1.36, -0.06, 0.85]]) {
    parts.push(ellipsoid('#d6ad4c', [x, y, z], [0.065, 0.16, 0.065], [0, 0, angle], 5));
    for (let k = 0; k < 4; k += 1) {
      leaf(parts, '#96a75b', 0.3, 0.06, 0.08, 0.16, k * 1.55 + 0.3, [x * 0.35, y - 0.12, z * 0.35], 0.9);
    }
  }
  // 天花
  for (let t = 0; t < 6; t += 1) {
    const a = (t / 6) * PI2;
    parts.push(stalk('#b8a467', 0.3, 0.008, [Math.cos(a) * 0.06, 2.02, Math.sin(a) * 0.06], [Math.cos(a) * 0.4, 0, Math.sin(a) * 0.4], 0.5));
  }
  return finish(parts, makeMaterial(0.055, 0.65));
}

function sugarcaneGeometry() {
  const parts = [];
  const rng = (i, a) => Math.sin(i * 9.17 + a * 41.3) * 0.5 + 0.5;
  for (let s = 0; s < 4; s += 1) {
    const x = (s - 1) * 0.18;
    const z = (s % 2 ? 0.12 : -0.12);
    const h = 2.45 + rng(s, 1) * 0.55;
    parts.push(stalk(s % 2 ? '#7e8d4b' : '#88714c', h, 0.075, [x, 0, z], [0.035, 0, 0.025], 0.82));
    for (let n = 1; n < 8; n += 1) {
      parts.push(ellipsoid('#a29a70', [x, (h / 8) * n, z], [0.062, 0.022, 0.062], [0, 0, 0], 5));
    }
    for (let l = 0; l < 4; l += 1) {
      leaf(parts, l % 2 ? '#64844a' : '#758b4f', 1.28, 0.095, 0.34, 0.8, l * 1.45 + s * 0.8, [x, h * 0.62 + l * 0.12, z], 0.18);
    }
    parts.push(ellipsoid('#b9a86a', [x, h + 0.05, z], [0.035, 0.12, 0.035], [0, 0, 0], 5));
  }
  return finish(parts, makeMaterial(0.045, 0.58));
}

function sorghumGeometry() {
  const parts = [];
  const h = 1.85;
  parts.push(stalk('#6f8a49', h, 0.035, [0, 0, 0], [0, 0, 0], 0.65));
  for (let l = 0; l < 6; l += 1) {
    leaf(parts, l % 2 ? '#8c9a54' : '#7b8f4a', 0.72, 0.065, 0.25, 0.35, l * 1.9 + 0.4, [0, 0.35 + l * 0.2, 0], 0.1);
  }
  // 红褐色穗头，沉甸甸地弯下来。
  parts.push(ellipsoid('#984f3c', [0.08, h + 0.12, 0], [0.12, 0.28, 0.12], [0, 0, 0.35], 7));
  for (let g = 0; g < 12; g += 1) {
    const a = (g / 12) * PI2;
    parts.push(ellipsoid('#ac6243', [0.09 + Math.cos(a) * 0.06, h + 0.02 + (g % 3) * 0.08, Math.sin(a) * 0.06], [0.025, 0.04, 0.025], [0, a, 0.2], 5));
  }
  return finish(parts, makeMaterial(0.06, 0.7));
}

function rapeseedGeometry() {
  const parts = [];
  parts.push(stalk('#72914e', 0.95, 0.022, [0, 0, 0], [0, 0, 0], 0.7));
  for (let l = 0; l < 4; l += 1) {
    leaf(parts, '#7d984f', 0.32, 0.055, 0.15, 0.12, l * 1.6, [0, 0.18 + l * 0.16, 0], 0.2);
  }
  const tops = [[0, 0.98, 0], [0.22, 0.82, 0.1], [-0.2, 0.86, -0.12], [0.1, 0.9, -0.2], [-0.12, 0.92, 0.18]];
  tops.forEach(([x, y, z], i) => {
    parts.push(stalk('#7d994d', 0.18, 0.012, [x, y - 0.2, z], [0, 0, 0], 0.7));
    addFlowers(parts, i % 2 ? '#e2c33d' : '#d7b536', [x, y + 0.03, z], 7, 0.07, 0.026);
  });
  return finish(parts, makeMaterial(0.065, 0.78));
}

/* -------------------------------- 豆类 -------------------------------- */

function soybeanGeometry() {
  const parts = [];
  for (let s = 0; s < 4; s += 1) {
    const a = (s / 3) * PI2;
    const x = Math.cos(a) * 0.14;
    const z = Math.sin(a) * 0.14;
    parts.push(stalk('#728b4a', 0.55, 0.018, [x, 0, z], [0, 0, 0], 0.7));
    for (let l = 0; l < 5; l += 1) {
      leaf(parts, l % 2 ? '#78964f' : '#658846', 0.22, 0.055, 0.12, 0.06, a + l * 1.3, [x, 0.2 + l * 0.065, z], 0.15);
    }
    addPods(parts, '#aeb16c', [x, 0.38, z], 5, 0.075, 0.13);
  }
  return finish(parts, makeMaterial(0.065, 0.82));
}

function peanutGeometry() {
  const parts = [];
  for (let s = 0; s < 7; s += 1) {
    const a = (s / 7) * PI2 + 0.4;
    const x = Math.cos(a) * 0.16;
    const z = Math.sin(a) * 0.16;
    parts.push(stalk('#668544', 0.25, 0.012, [x, 0, z], [0, 0, 0], 0.7));
    leaf(parts, '#72944e', 0.18, 0.05, 0.08, 0.05, a, [x, 0.08, z], 0.1);
    leaf(parts, '#839e56', 0.16, 0.045, 0.08, 0.06, a + 1.2, [x, 0.14, z], 0.3);
    if (s % 2 === 0) parts.push(ellipsoid('#dcbf4f', [x, 0.24, z], [0.035, 0.025, 0.035], [0, 0, 0], 5));
  }
  // 花生是花落后把荚果推入土里，土面附近补几个小荚。
  for (let i = 0; i < 4; i += 1) {
    parts.push(ellipsoid('#a99662', [Math.cos(i * 2.1) * 0.2, 0.035, Math.sin(i * 2.1) * 0.2], [0.06, 0.035, 0.045], [0, i, 0], 5));
  }
  return finish(parts, makeMaterial(0.055, 0.86));
}

function sesameGeometry() {
  const parts = [];
  parts.push(stalk('#78924d', 1.15, 0.018, [0, 0, 0], [0, 0, 0], 0.7));
  for (let l = 0; l < 8; l += 1) {
    const y = 0.18 + l * 0.115;
    leaf(parts, '#78944f', 0.2, 0.035, 0.08, 0.05, l * 2.4, [0, y, 0], 0.1);
    if (l > 3) {
      parts.push(ellipsoid('#a99a67', [0.035, y + 0.03, 0.02], [0.04, 0.065, 0.028], [0, 0.4, 0.25], 5));
      parts.push(ellipsoid('#a99a67', [-0.03, y + 0.05, -0.02], [0.035, 0.055, 0.025], [0, -0.4, -0.2], 5));
    }
  }
  addFlowers(parts, '#eae5cf', [0, 1.16, 0], 6, 0.06, 0.022);
  return finish(parts, makeMaterial(0.055, 0.75));
}

/* -------------------------------- 辛香/蔬菜 -------------------------------- */

function garlicGeometry() {
  const parts = [];
  parts.push(ellipsoid('#e3d9b9', [0, 0.055, 0], [0.075, 0.055, 0.07], [0, 0, 0], 6));
  for (let l = 0; l < 7; l += 1) {
    const a = (l / 7) * PI2;
    leaf(parts, l % 2 ? '#718d4d' : '#5d7d43', 0.3 + (l % 3) * 0.04, 0.024, 0.22, 0.1, a, [Math.cos(a) * 0.02, 0.06, Math.sin(a) * 0.02], 0.18);
  }
  return finish(parts, makeMaterial(0.07, 0.9));
}

function gingerGeometry() {
  const parts = [];
  parts.push(ellipsoid('#b49b6a', [0, 0.06, 0], [0.12, 0.055, 0.08], [0, 0.3, 0], 6));
  for (let s = 0; s < 4; s += 1) {
    const a = (s / 3) * PI2;
    const x = Math.cos(a) * 0.1;
    const z = Math.sin(a) * 0.1;
    parts.push(stalk('#7d9558', 0.38, 0.014, [x, 0, z], [0.12, 0, 0.08], 0.72));
    leaf(parts, '#7e9b52', 0.3, 0.07, 0.16, 0.12, a, [x, 0.18, z], 0.25);
    leaf(parts, '#6f8a4b', 0.24, 0.055, 0.14, 0.1, a + 1.8, [x, 0.28, z], 0.2);
  }
  return finish(parts, makeMaterial(0.065, 0.8));
}

function scallionGeometry() {
  const parts = [];
  for (let l = 0; l < 11; l += 1) {
    const a = (l / 11) * PI2;
    const x = Math.cos(a) * 0.035;
    const z = Math.sin(a) * 0.035;
    parts.push(stalk('#e4ddbc', 0.15, 0.017, [x, 0, z], [0, 0, 0], 0.9));
    leaf(parts, '#5f8745', 0.32 + (l % 3) * 0.06, 0.026, 0.28, 0.08, a, [x, 0.12, z], 0.12);
  }
  return finish(parts, makeMaterial(0.08, 0.9));
}

function chiliGeometry() {
  const parts = [];
  for (let s = 0; s < 2; s += 1) {
    const a = s * 2.1;
    const x = Math.cos(a) * 0.08;
    const z = Math.sin(a) * 0.08;
    parts.push(stalk('#6c8547', 0.55, 0.018, [x, 0, z], [0, 0, 0.06], 0.7));
    for (let l = 0; l < 5; l += 1) {
      leaf(parts, '#6e8f4a', 0.25, 0.07, 0.12, 0.05, a + l * 1.4, [x, 0.2 + l * 0.07, z], 0.2);
    }
    for (let f = 0; f < 4; f += 1) {
      parts.push(cone(f % 2 ? '#a4382d' : '#c24834', [x + Math.cos(a + f) * 0.1, 0.32 + f * 0.055, z + Math.sin(a + f) * 0.1], 0.037, 0.18, [Math.PI, 0, 0.25], 6));
    }
  }
  return finish(parts, makeMaterial(0.07, 0.82));
}

function radishGeometry() {
  const parts = [];
  parts.push(ellipsoid('#d7c8b1', [0, 0.075, 0], [0.1, 0.075, 0.095], [0, 0, 0], 7));
  parts.push(ellipsoid('#bd6d5b', [0, 0.04, 0], [0.09, 0.045, 0.085], [0, 0, 0], 7));
  for (let l = 0; l < 7; l += 1) {
    const a = (l / 7) * PI2;
    leaf(parts, l % 2 ? '#6d8a54' : '#7e9a5c', 0.3, 0.075, 0.18, 0.16, a, [0, 0.08, 0], 0.28);
  }
  return finish(parts, makeMaterial(0.07, 0.85));
}

function cabbageGeometry() {
  const parts = [];
  parts.push(ellipsoid('#b6c497', [0, 0.21, 0], [0.205, 0.18, 0.205], [0, 0, 0], 7));
  parts.push(ellipsoid('#d3dcba', [0, 0.31, 0], [0.145, 0.15, 0.145], [0, 0, 0], 7));
  for (let l = 0; l < 6; l += 1) {
    const a = (l / 6) * PI2;
    leaf(parts, l % 2 ? '#7d9957' : '#92a96a', 0.32, 0.13, 0.15, 0.17, a, [0, 0.13, 0], 0.3);
  }
  return finish(parts, makeMaterial(0.05, 0.8));
}

function sweetPotatoGeometry() {
  const parts = [];
  for (let s = 0; s < 4; s += 1) {
    const a = (s / 4) * PI2;
    const x = Math.cos(a) * 0.18;
    const z = Math.sin(a) * 0.18;
    parts.push(stalk('#628344', 0.12, 0.012, [x * 0.4, 0, z * 0.4], [0, a, 0.4], 0.7));
    for (let l = 0; l < 4; l += 1) {
      leaf(parts, l % 2 ? '#6d924f' : '#7ba45a', 0.2, 0.085, 0.1, 0.08, a + l * 1.3, [x, 0.06, z], 0.25);
    }
  }
  // 地面下露出的红薯顶
  for (let i = 0; i < 3; i += 1) {
    parts.push(ellipsoid('#ad7454', [Math.cos(i * 2.3) * 0.22, 0.035, Math.sin(i * 2.3) * 0.22], [0.07, 0.045, 0.06], [0, i, 0], 6));
  }
  return finish(parts, makeMaterial(0.055, 0.85));
}

function potatoGeometry() {
  const parts = [];
  parts.push(stalk('#6b8749', 0.48, 0.02, [0, 0, 0], [0, 0, 0], 0.7));
  for (let l = 0; l < 7; l += 1) {
    leaf(parts, l % 2 ? '#6f914b' : '#7b9b54', 0.24, 0.065, 0.12, 0.08, l * 1.2, [0, 0.15 + l * 0.045, 0], 0.2);
  }
  addFlowers(parts, '#e7e1c9', [0.06, 0.51, 0.04], 5, 0.07, 0.035);
  return finish(parts, makeMaterial(0.065, 0.82));
}

function taroGeometry() {
  const parts = [];
  for (let s = 0; s < 4; s += 1) {
    const a = (s / 3) * PI2;
    const x = Math.cos(a) * 0.12;
    const z = Math.sin(a) * 0.12;
    parts.push(stalk('#81975a', 0.48, 0.018, [x, 0, z], [0.12, 0, 0.08], 0.7));
    leaf(parts, '#6b8f52', 0.48, 0.16, 0.22, 0.18, a, [x, 0.36, z], 0.1);
    leaf(parts, '#7c9c59', 0.4, 0.13, 0.18, 0.14, a + 0.6, [x, 0.48, z], 0.1);
  }
  return finish(parts, makeMaterial(0.055, 0.78));
}

const GEOMETRY_BUILDERS = {
  wheat: wheatGeometry,
  rice: riceGeometry,
  corn: cornGeometry,
  sugarcane: sugarcaneGeometry,
  sorghum: sorghumGeometry,
  rapeseed: rapeseedGeometry,
  soybean: soybeanGeometry,
  peanut: peanutGeometry,
  sesame: sesameGeometry,
  garlic: garlicGeometry,
  ginger: gingerGeometry,
  scallion: scallionGeometry,
  chili: chiliGeometry,
  radish: radishGeometry,
  cabbage: cabbageGeometry,
  'sweet-potato': sweetPotatoGeometry,
  potato: potatoGeometry,
  taro: taroGeometry,
};

export function buildCropGeometry(cropId) {
  return GEOMETRY_BUILDERS[cropId]?.() || null;
}
