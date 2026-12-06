import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PI2, makeCanvasTexture } from '../utils.js';

/**
 * 209 种水产的第二代程序化模型。
 *
 * 目标不是做照片级资产，而是用真实物种的体形、鳍位、壳形和配色，
 * 在移动端可承受的 draw call 内把它们做出“可辨认的写实感”。
 * 鱼类使用一张 512x256 的程序化皮肤纹理；其他门类使用顶点色，
 * 每个个体只保留一个 Mesh。
 */

const geometryCache = new Map();
const materialCache = new Map();
const textureCache = new Map();
let creatureQuality = { textureSize: 512, lowDetail: false };

export function setCreatureQuality(quality = {}) {
  creatureQuality = {
    textureSize: quality.textureSize || 512,
    lowDetail: Boolean(quality.lowDetail),
  };
}

const FISH_UV = {
  body: { u0: 0.018, u1: 0.758, v0: 0.03, v1: 0.97 },
  fin: { u0: 0.785, u1: 0.98, v0: 0.04, v1: 0.47 },
  eye: { u0: 0.785, u1: 0.975, v0: 0.56, v1: 0.97 },
};

const FISH_FORMS = {
  fusiform: {
    height: 0.31, width: 0.15,
    top: [0.16, 0.55, 0.83, 0.98, 1, 0.98, 0.9, 0.76, 0.56, 0.34, 0.13, 0.025],
    bottom: [0.12, 0.46, 0.74, 0.92, 1, 0.98, 0.88, 0.72, 0.5, 0.28, 0.1, 0.015],
    widthProfile: [0.2, 0.58, 0.85, 1, 1, 0.95, 0.82, 0.66, 0.46, 0.26, 0.09, 0.01],
    dorsal: 0.21, anal: 0.12, pectoral: 0.48,
  },
  deep: {
    height: 0.46, width: 0.13,
    top: [0.22, 0.62, 0.9, 1, 1, 0.95, 0.84, 0.68, 0.48, 0.27, 0.1, 0.02],
    bottom: [0.18, 0.55, 0.82, 0.96, 1, 0.96, 0.85, 0.66, 0.43, 0.22, 0.08, 0.01],
    widthProfile: [0.2, 0.55, 0.82, 0.96, 1, 0.94, 0.8, 0.62, 0.42, 0.22, 0.08, 0.01],
    dorsal: 0.28, anal: 0.16, pectoral: 0.42,
  },
  grouper: {
    height: 0.35, width: 0.2,
    top: [0.25, 0.65, 0.9, 1, 0.99, 0.94, 0.84, 0.7, 0.52, 0.32, 0.13, 0.02],
    bottom: [0.2, 0.56, 0.82, 0.96, 1, 0.96, 0.86, 0.7, 0.5, 0.28, 0.1, 0.015],
    widthProfile: [0.3, 0.65, 0.9, 1, 1, 0.95, 0.84, 0.68, 0.48, 0.28, 0.1, 0.01],
    dorsal: 0.26, anal: 0.14, pectoral: 0.5,
  },
  cod: {
    height: 0.28, width: 0.18,
    top: [0.24, 0.62, 0.88, 1, 1, 0.95, 0.86, 0.72, 0.52, 0.28, 0.1, 0.02],
    bottom: [0.2, 0.55, 0.8, 0.96, 1, 0.96, 0.87, 0.7, 0.48, 0.24, 0.08, 0.01],
    widthProfile: [0.25, 0.65, 0.9, 1, 1, 0.96, 0.86, 0.7, 0.5, 0.28, 0.1, 0.01],
    dorsal: 0.24, anal: 0.18, pectoral: 0.4,
  },
  flatfish: {
    height: 0.14, width: 0.5,
    top: [0.22, 0.66, 0.94, 1, 1, 0.98, 0.92, 0.82, 0.68, 0.48, 0.22, 0.03],
    bottom: [0.2, 0.6, 0.9, 0.99, 1, 0.98, 0.92, 0.8, 0.64, 0.42, 0.18, 0.02],
    widthProfile: [0.28, 0.7, 0.95, 1, 1, 0.98, 0.92, 0.82, 0.68, 0.48, 0.22, 0.015],
    dorsal: 0.3, anal: 0.22, pectoral: 0.28,
  },
  eel: {
    height: 0.12, width: 0.075,
    top: [0.22, 0.42, 0.62, 0.78, 0.9, 0.98, 1, 1, 0.96, 0.8, 0.48, 0.06],
    bottom: [0.2, 0.38, 0.55, 0.7, 0.84, 0.92, 0.96, 1, 0.98, 0.82, 0.5, 0.05],
    widthProfile: [0.25, 0.42, 0.58, 0.72, 0.82, 0.91, 0.96, 1, 0.96, 0.82, 0.5, 0.04],
    dorsal: 0.2, anal: 0.16, pectoral: 0.24,
  },
  ribbon: {
    height: 0.22, width: 0.04,
    top: [0.12, 0.36, 0.62, 0.82, 0.96, 1, 0.98, 0.92, 0.82, 0.66, 0.42, 0.12],
    bottom: [0.1, 0.3, 0.55, 0.76, 0.9, 0.98, 1, 0.96, 0.88, 0.7, 0.46, 0.1],
    widthProfile: [0.2, 0.36, 0.55, 0.7, 0.82, 0.9, 0.95, 1, 0.9, 0.7, 0.44, 0.1],
    dorsal: 0.14, anal: 0.1, pectoral: 0.18,
  },
  tuna: {
    height: 0.33, width: 0.19,
    top: [0.22, 0.62, 0.88, 0.99, 1, 0.98, 0.93, 0.84, 0.7, 0.5, 0.25, 0.03],
    bottom: [0.2, 0.56, 0.82, 0.96, 1, 0.98, 0.94, 0.86, 0.72, 0.52, 0.26, 0.02],
    widthProfile: [0.22, 0.62, 0.88, 1, 1, 0.98, 0.9, 0.78, 0.62, 0.44, 0.22, 0.01],
    dorsal: 0.25, anal: 0.16, pectoral: 0.4,
  },
  puffer: {
    height: 0.48, width: 0.4,
    top: [0.2, 0.62, 0.9, 1, 1, 0.98, 0.92, 0.82, 0.66, 0.44, 0.2, 0.03],
    bottom: [0.18, 0.56, 0.84, 0.98, 1, 0.99, 0.94, 0.84, 0.68, 0.44, 0.19, 0.02],
    widthProfile: [0.25, 0.65, 0.9, 1, 1, 0.98, 0.92, 0.82, 0.66, 0.44, 0.2, 0.015],
    dorsal: 0.12, anal: 0.1, pectoral: 0.28,
  },
  long: {
    height: 0.24, width: 0.13,
    top: [0.2, 0.56, 0.82, 0.96, 1, 1, 0.97, 0.9, 0.75, 0.5, 0.22, 0.03],
    bottom: [0.18, 0.5, 0.76, 0.92, 0.99, 1, 0.98, 0.9, 0.72, 0.44, 0.18, 0.02],
    widthProfile: [0.22, 0.58, 0.82, 0.95, 1, 1, 0.96, 0.88, 0.7, 0.44, 0.18, 0.01],
    dorsal: 0.2, anal: 0.14, pectoral: 0.4,
  },
  catfish: {
    height: 0.26, width: 0.22,
    top: [0.18, 0.52, 0.8, 0.96, 1, 0.98, 0.92, 0.82, 0.66, 0.45, 0.2, 0.03],
    bottom: [0.16, 0.48, 0.74, 0.92, 1, 0.98, 0.92, 0.8, 0.62, 0.4, 0.16, 0.02],
    widthProfile: [0.32, 0.7, 0.9, 1, 1, 0.96, 0.86, 0.7, 0.5, 0.28, 0.1, 0.01],
    dorsal: 0.2, anal: 0.28, pectoral: 0.46,
  },
};

function hashString(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function seededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state += 0x6d2b79f5;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const color = (hex) => new THREE.Color(hex);
const mixColor = (a, b, t) => a.clone().lerp(b, t);

function stripGeometry(geo, attributes) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  for (const name of Object.keys(g.attributes)) {
    if (!attributes.includes(name)) g.deleteAttribute(name);
  }
  if (!g.attributes.normal) g.computeVertexNormals();
  return g;
}

function addSolidColor(geo, hex, { top, bottom, variance = 0 } = {}) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const pos = g.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const base = color(hex);
  const topColor = top ? color(top) : base.clone().offsetHSL(0, 0, 0.04);
  const bottomColor = bottom ? color(bottom) : base.clone().offsetHSL(0, 0, -0.08);
  let minY = Infinity;
  let maxY = -Infinity;
  for (let i = 0; i < pos.count; i += 1) {
    const y = pos.getY(i);
    if (y < minY) minY = y;
    if (y > maxY) maxY = y;
  }
  const range = Math.max(0.0001, maxY - minY);
  for (let i = 0; i < pos.count; i += 1) {
    const t = (pos.getY(i) - minY) / range;
    const c = mixColor(bottomColor, topColor, Math.min(1, Math.max(0, t)));
    if (variance) c.offsetHSL(0, 0, (Math.sin(i * 12.9898 + minY * 78.233) * 0.5) * variance);
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return g;
}

function addColorBy(geo, painter) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (!g.attributes.normal) g.computeVertexNormals();
  const pos = g.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const c = new THREE.Color();
  for (let i = 0; i < pos.count; i += 1) {
    painter(c, pos.getX(i), pos.getY(i), pos.getZ(i), i);
    colors[i * 3] = c.r;
    colors[i * 3 + 1] = c.g;
    colors[i * 3 + 2] = c.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  return g;
}

function finishVertexMesh(parts) {
  const geos = parts
    .filter(Boolean)
    .map((geo) => stripGeometry(geo, ['position', 'normal', 'color']));
  const merged = mergeGeometries(geos, false);
  merged.computeBoundingSphere();
  return merged;
}

function finishFishMesh(parts) {
  const geos = parts
    .filter(Boolean)
    .map((geo) => stripGeometry(geo, ['position', 'normal', 'uv']));
  const merged = mergeGeometries(geos, false);
  merged.computeBoundingSphere();
  return merged;
}

function matrixAt(position, rotation = [0, 0, 0], scale = [1, 1, 1]) {
  const m = new THREE.Matrix4();
  m.compose(
    new THREE.Vector3(position[0], position[1], position[2]),
    new THREE.Quaternion().setFromEuler(new THREE.Euler(rotation[0], rotation[1], rotation[2])),
    new THREE.Vector3(scale[0], scale[1], scale[2]),
  );
  return m;
}

function transformed(geo, matrix) {
  return geo.applyMatrix4(matrix);
}

function tubeBetween(start, end, radius, radial = 6) {
  const dir = new THREE.Vector3().subVectors(end, start);
  const length = dir.length();
  if (length < 0.00001) return null;
  const geo = new THREE.CylinderGeometry(radius * 0.86, radius, length, radial, 1);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  const mid = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
  geo.applyMatrix4(new THREE.Matrix4().compose(mid, q, new THREE.Vector3(1, 1, 1)));
  return geo;
}

function curveTube(points, radius, radial = 5) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p[0], p[1], p[2])));
  return new THREE.TubeGeometry(curve, Math.max(4, points.length * 3), radius, radial, false);
}

function shapeGeometry(shape, matrix) {
  const geo = new THREE.ShapeGeometry(shape, 8);
  if (matrix) geo.applyMatrix4(matrix);
  return geo;
}

function remapUv(geo, rect) {
  const uv = geo.attributes.uv;
  if (!uv) return geo;
  for (let i = 0; i < uv.count; i += 1) {
    uv.setXY(i, rect.u0 + uv.getX(i) * (rect.u1 - rect.u0), rect.v0 + uv.getY(i) * (rect.v1 - rect.v0));
  }
  uv.needsUpdate = true;
  return geo;
}

function uvToRect(geo, rect) {
  const pos = geo.attributes.position;
  const uv = geo.attributes.uv || new THREE.Float32BufferAttribute(new Float32Array(pos.count * 2), 2);
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (let i = 0; i < pos.count; i += 1) {
    minX = Math.min(minX, pos.getX(i));
    maxX = Math.max(maxX, pos.getX(i));
    minY = Math.min(minY, pos.getY(i));
    maxY = Math.max(maxY, pos.getY(i));
  }
  const dx = Math.max(0.0001, maxX - minX);
  const dy = Math.max(0.0001, maxY - minY);
  for (let i = 0; i < pos.count; i += 1) {
    uv.setXY(
      i,
      rect.u0 + ((pos.getX(i) - minX) / dx) * (rect.u1 - rect.u0),
      rect.v0 + ((pos.getY(i) - minY) / dy) * (rect.v1 - rect.v0),
    );
  }
  geo.setAttribute('uv', uv);
  return geo;
}

function setConstantUv(geo, u, v) {
  const pos = geo.attributes.position;
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i += 1) {
    uv[i * 2] = u;
    uv[i * 2 + 1] = v;
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  return geo;
}

function sampleProfile(profile, t) {
  const clamped = Math.min(1, Math.max(0, t));
  const f = clamped * (profile.length - 1);
  const i = Math.floor(f);
  const a = profile[i];
  const b = profile[Math.min(profile.length - 1, i + 1)];
  return a + (b - a) * (f - i);
}

function fishTexture(species) {
  if (textureCache.has(species.id)) return textureCache.get(species.id);
  const seed = hashString(species.id);
  const rand = seededRandom(seed);
  const back = color(species.back);
  const body = color(species.body);
  const belly = color(species.belly);
  const accent = color(species.patternColor || species.back);
  const finBase = color(species.fin);
  const W = creatureQuality.textureSize;
  const H = Math.round(creatureQuality.textureSize / 2);
  const texture = makeCanvasTexture(W, H, (ctx) => {
    ctx.clearRect(0, 0, W, H);
    const bx = FISH_UV.body.u0 * W;
    const by = (1 - FISH_UV.body.v1) * H;
    const bw = (FISH_UV.body.u1 - FISH_UV.body.u0) * W;
    const bh = (FISH_UV.body.v1 - FISH_UV.body.v0) * H;

    // 体侧：背深、腹浅，鳞片与侧线都画在同一张皮肤上。
    const grad = ctx.createLinearGradient(0, by, 0, by + bh);
    grad.addColorStop(0, species.back);
    grad.addColorStop(0.32, species.body);
    grad.addColorStop(0.72, species.body);
    grad.addColorStop(1, species.belly);
    ctx.fillStyle = grad;
    ctx.fillRect(bx, by, bw, bh);

    // 腮盖和口部阴影
    const gillX = bx + bw * 0.17;
    ctx.strokeStyle = 'rgba(39,48,41,.32)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(gillX, by + bh * 0.2);
    ctx.quadraticCurveTo(gillX - bw * 0.05, by + bh * 0.5, gillX + bw * 0.02, by + bh * 0.78);
    ctx.stroke();
    ctx.fillStyle = 'rgba(26,30,24,.35)';
    ctx.beginPath();
    ctx.ellipse(bx + 3, by + bh * 0.58, 8, 6, 0, 0, PI2);
    ctx.fill();

    // 鳞片
    ctx.globalAlpha = 0.13;
    ctx.strokeStyle = '#e7e2cd';
    ctx.lineWidth = 1;
    for (let row = 0; row < 15; row += 1) {
      const yy = by + bh * (0.22 + row * 0.045);
      for (let col = 0; col < 28; col += 1) {
        const xx = bx + 16 + col * 13 + (row % 2) * 7;
        ctx.beginPath();
        ctx.arc(xx, yy, 6, 0.2, Math.PI - 0.2);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;

    const px = (u) => bx + u * bw;
    const py = (v) => by + v * bh;
    const pattern = species.pattern || 'plain';
    const upper = (v, x) => {
      const c = accent.clone();
      c.offsetHSL(0, 0, (rand() - 0.5) * 0.08);
      ctx.fillStyle = `rgba(${Math.round(c.r * 255)},${Math.round(c.g * 255)},${Math.round(c.b * 255)},${v})`;
      ctx.fill();
    };

    if (pattern === 'bars' || pattern === 'bands') {
      const bands = pattern === 'bands' ? 6 : 8;
      for (let i = 0; i < bands; i += 1) {
        const x = px(0.22 + i * 0.085);
        const grad2 = ctx.createLinearGradient(0, by, 0, by + bh);
        grad2.addColorStop(0, 'rgba(26,38,39,.34)');
        grad2.addColorStop(0.55, 'rgba(26,38,39,.2)');
        grad2.addColorStop(1, 'rgba(26,38,39,0)');
        ctx.fillStyle = grad2;
        ctx.beginPath();
        ctx.moveTo(x, by + 6);
        ctx.quadraticCurveTo(x + 8, by + bh * 0.3, x - 4, by + bh * 0.76);
        ctx.lineTo(x + 12, by + bh * 0.76);
        ctx.quadraticCurveTo(x + 25, by + bh * 0.3, x + 17, by + 6);
        ctx.closePath();
        ctx.fill();
      }
    } else if (pattern === 'spots') {
      for (let i = 0; i < 78; i += 1) {
        const u = 0.15 + rand() * 0.72;
        const v = 0.12 + rand() * 0.5;
        const r = 1.5 + rand() * (species.form === 'puffer' ? 7 : 4);
        ctx.globalAlpha = 0.2 + rand() * 0.36;
        ctx.fillStyle = species.patternColor || species.back;
        ctx.beginPath();
        ctx.ellipse(px(u), py(v), r * 1.4, r, rand() * PI2, 0, PI2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else if (pattern === 'mottle') {
      for (let i = 0; i < 34; i += 1) {
        const u = 0.14 + rand() * 0.7;
        const v = 0.08 + rand() * 0.48;
        const r = 5 + rand() * 19;
        ctx.globalAlpha = 0.1 + rand() * 0.22;
        ctx.fillStyle = species.patternColor || species.back;
        ctx.beginPath();
        ctx.ellipse(px(u), py(v), r * 1.6, r * 0.8, rand() * PI2, 0, PI2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else if (pattern === 'stripe' || pattern === 'lateral') {
      const stripe = ctx.createLinearGradient(0, by, 0, by + bh);
      stripe.addColorStop(0, 'rgba(0,0,0,0)');
      stripe.addColorStop(0.48, pattern === 'lateral' ? 'rgba(196,112,105,.45)' : 'rgba(218,205,149,.46)');
      stripe.addColorStop(0.56, 'rgba(255,247,219,.2)');
      stripe.addColorStop(0.64, 'rgba(0,0,0,0)');
      ctx.fillStyle = stripe;
      ctx.fillRect(bx, by, bw, bh);
    } else if (pattern === 'reticulate') {
      ctx.strokeStyle = `rgba(54,62,48,.2)`;
      ctx.lineWidth = 1.4;
      for (let i = -4; i < 28; i += 1) {
        ctx.beginPath();
        ctx.moveTo(bx + i * 18, by + 4);
        ctx.lineTo(bx + i * 18 + 160, by + bh);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(bx + i * 18, by + bh);
        ctx.lineTo(bx + i * 18 + 160, by + 4);
        ctx.stroke();
      }
    }

    if (pattern === 'scales') {
      ctx.globalAlpha = 0.22;
      ctx.strokeStyle = 'rgba(56,65,48,.75)';
      ctx.lineWidth = 1.2;
      for (let row = 0; row < 14; row += 1) {
        for (let col = 0; col < 23; col += 1) {
          ctx.beginPath();
          ctx.arc(bx + 16 + col * 16 + (row % 2) * 8, by + 18 + row * 15, 8, 0.2, Math.PI - 0.2);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
    }

    // 侧线
    ctx.strokeStyle = 'rgba(240,233,206,.24)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(px(0.15), py(0.49));
    ctx.bezierCurveTo(px(0.38), py(0.44), px(0.58), py(0.52), px(0.82), py(0.47));
    ctx.stroke();

    // 腹部珠光
    const sheen = ctx.createLinearGradient(0, by + bh * 0.62, 0, by + bh);
    sheen.addColorStop(0, 'rgba(255,249,226,0)');
    sheen.addColorStop(0.7, 'rgba(255,249,226,.16)');
    sheen.addColorStop(1, 'rgba(255,249,226,.42)');
    ctx.fillStyle = sheen;
    ctx.fillRect(bx, by + bh * 0.62, bw, bh * 0.38);

    // 鳍：放在皮肤纹理的另一块区域，所有鳍共享。
    const fx = FISH_UV.fin.u0 * W;
    const fy = (1 - FISH_UV.fin.v1) * H;
    const fw = (FISH_UV.fin.u1 - FISH_UV.fin.u0) * W;
    const fh = (FISH_UV.fin.v1 - FISH_UV.fin.v0) * H;
    const fgrad = ctx.createLinearGradient(0, fy, 0, fy + fh);
    fgrad.addColorStop(0, species.fin);
    fgrad.addColorStop(0.55, species.fin);
    fgrad.addColorStop(1, species.body);
    ctx.fillStyle = fgrad;
    ctx.fillRect(fx, fy, fw, fh);
    // 鳍膜只保留很轻的珠光和细小斑点。方向性鳍条会因为不同鱼鳍
    // 共用同一块 UV 而显得像条纹板，因此不再画成粗竖线。
    const finShine = ctx.createLinearGradient(0, fy, 0, fy + fh);
    finShine.addColorStop(0, 'rgba(255,248,224,.24)');
    finShine.addColorStop(0.55, 'rgba(255,248,224,.04)');
    finShine.addColorStop(1, 'rgba(51,56,43,.08)');
    ctx.fillStyle = finShine;
    ctx.fillRect(fx, fy, fw, fh);
    ctx.globalAlpha = 0.12;
    ctx.fillStyle = species.back;
    for (let i = 0; i < 42; i += 1) {
      const x = fx + rand() * fw;
      const y = fy + rand() * fh;
      ctx.beginPath();
      ctx.arc(x, y, 0.8 + rand() * 2.6, 0, PI2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 眼睛：一圈金色虹膜 + 黑瞳 + 高光。
    const ex = FISH_UV.eye.u0 * W;
    const ey = (1 - FISH_UV.eye.v1) * H;
    const ew = (FISH_UV.eye.u1 - FISH_UV.eye.u0) * W;
    const eh = (FISH_UV.eye.v1 - FISH_UV.eye.v0) * H;
    ctx.fillStyle = species.body;
    ctx.fillRect(ex, ey, ew, eh);
    const centerX = ex + ew * 0.5;
    const centerY = ey + eh * 0.5;
    const iris = ctx.createRadialGradient(centerX, centerY, 2, centerX, centerY, eh * 0.32);
    iris.addColorStop(0, '#090d0c');
    iris.addColorStop(0.55, '#101817');
    iris.addColorStop(0.75, '#b19b62');
    iris.addColorStop(1, 'rgba(93,79,53,.1)');
    ctx.fillStyle = iris;
    ctx.beginPath();
    ctx.arc(centerX, centerY, eh * 0.34, 0, PI2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,250,226,.9)';
    ctx.beginPath();
    ctx.arc(centerX - eh * 0.08, centerY - eh * 0.09, eh * 0.07, 0, PI2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(22,27,23,.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(centerX, centerY, eh * 0.34, 0, PI2);
    ctx.stroke();
  }, {
    anisotropy: creatureQuality.lowDetail ? 1 : 4,
    wrapS: THREE.ClampToEdgeWrapping,
    wrapT: THREE.ClampToEdgeWrapping,
  });
  textureCache.set(species.id, texture);
  return texture;
}

function fishMaterial(species) {
  if (materialCache.has(species.id)) return materialCache.get(species.id);
  const mat = new THREE.MeshStandardMaterial({
    map: fishTexture(species),
    color: '#ffffff',
    roughness: 0.34,
    metalness: 0.06,
    side: THREE.DoubleSide,
    alphaTest: 0.08,
    emissive: color(species.back).multiplyScalar(0.35),
    emissiveIntensity: 0.16,
  });
  materialCache.set(species.id, mat);
  return mat;
}

function fishBody(species, form) {
  const L = species.length;
  const H = L * form.height;
  const W = L * form.width;
  const rings = creatureQuality.lowDetail ? 18 : 28;
  const segments = creatureQuality.lowDetail ? 16 : 24;
  const positions = [];
  const uvs = [];
  const indices = [];
  for (let i = 0; i < rings; i += 1) {
    const t = i / (rings - 1);
    const x = L * (0.5 - t);
    const top = sampleProfile(form.top, t);
    const bottom = sampleProfile(form.bottom, t);
    const width = sampleProfile(form.widthProfile, t);
    for (let j = 0; j < segments; j += 1) {
      const theta = (j / segments) * PI2;
      const sy = Math.sin(theta);
      const y = (H / 2) * (sy >= 0 ? sy * top : sy * bottom);
      const z = (W / 2) * width * Math.cos(theta);
      positions.push(x, y, z);
      uvs.push(
        FISH_UV.body.u0 + t * (FISH_UV.body.u1 - FISH_UV.body.u0),
        FISH_UV.body.v0 + ((1 + sy) / 2) * (FISH_UV.body.v1 - FISH_UV.body.v0),
      );
      if (i < rings - 1) {
        const a = i * segments + j;
        const b = i * segments + ((j + 1) % segments);
        const c = (i + 1) * segments + j;
        const d = (i + 1) * segments + ((j + 1) % segments);
        indices.push(a, b, c, b, d, c);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return { geo, H, W };
}

function fishHead(species, form, H, W) {
  const L = species.length;
  const sphere = new THREE.SphereGeometry(1, 18, 12);
  sphere.scale(L * 0.018, H * 0.2, W * 0.28);
  sphere.translate(L * 0.5, -H * 0.03, 0);
  remapUv(sphere, FISH_UV.body);
  return sphere;
}

function fishTail(species, form, H) {
  const L = species.length;
  const type = species.tail || 'forked';
  const tailLen = L * (type === 'long' ? 0.34 : type === 'lunate' ? 0.27 : type === 'round' ? 0.19 : 0.22);
  const tailH = Math.max(H * 0.92, L * 0.07);
  const base = H * 0.22;
  const shape = new THREE.Shape();
  shape.moveTo(0, -base);
  if (type === 'round') {
    shape.quadraticCurveTo(-tailLen * 0.7, -tailH * 0.72, -tailLen, -tailH * 0.42);
    shape.quadraticCurveTo(-tailLen * 1.03, 0, -tailLen, tailH * 0.42);
    shape.quadraticCurveTo(-tailLen * 0.7, tailH * 0.72, 0, base);
    shape.quadraticCurveTo(-tailLen * 0.12, 0, 0, -base);
  } else if (type === 'point') {
    shape.lineTo(-tailLen, 0);
    shape.quadraticCurveTo(-tailLen * 0.35, tailH * 0.2, 0, base);
    shape.quadraticCurveTo(-tailLen * 0.12, 0, 0, -base);
  } else if (type === 'lunate') {
    shape.quadraticCurveTo(-tailLen * 0.4, -tailH * 0.5, -tailLen, -tailH);
    shape.quadraticCurveTo(-tailLen * 0.7, -tailH * 0.2, -tailLen * 0.45, 0);
    shape.quadraticCurveTo(-tailLen * 0.7, tailH * 0.2, -tailLen, tailH);
    shape.quadraticCurveTo(-tailLen * 0.4, tailH * 0.5, 0, base);
    shape.quadraticCurveTo(-tailLen * 0.08, 0, 0, -base);
  } else {
    const notch = type === 'long' ? 0.48 : 0.42;
    shape.quadraticCurveTo(-tailLen * 0.35, -tailH * 0.58, -tailLen, -tailH * 0.9);
    shape.quadraticCurveTo(-tailLen * 0.72, -tailH * 0.3, -tailLen * notch, 0);
    shape.quadraticCurveTo(-tailLen * 0.72, tailH * 0.3, -tailLen, tailH * 0.9);
    shape.quadraticCurveTo(-tailLen * 0.35, tailH * 0.58, 0, base);
    shape.quadraticCurveTo(-tailLen * 0.1, 0, 0, -base);
  }
  shape.closePath();
  const geo = shapeGeometry(shape);
  uvToRect(geo, FISH_UV.fin);
  geo.translate(-L * 0.49, 0, 0);
  return geo;
}

function fishDorsal(species, form, H) {
  const L = species.length;
  const shape = new THREE.Shape();
  const start = 0.2;
  const end = species.form === 'eel' ? 0.96 : 0.8;
  const points = [];
  const steps = species.form === 'eel' ? 12 : 7;
  for (let i = 0; i <= steps; i += 1) {
    const f = i / steps;
    const t = start + (end - start) * f;
    const x = L * (0.5 - t);
    const y = (H / 2) * sampleProfile(form.top, t) * 0.92;
    const amplitude = species.form === 'eel' ? 0.08 : form.dorsal;
    const ridge = Math.sin(f * Math.PI) * H * amplitude * (0.7 + 0.3 * Math.sin(f * 15));
    points.push([x, y, y + ridge]);
  }
  shape.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i += 1) shape.lineTo(points[i][0], points[i][2]);
  for (let i = points.length - 1; i >= 0; i -= 1) shape.lineTo(points[i][0], points[i][1]);
  shape.closePath();
  const geo = shapeGeometry(shape);
  uvToRect(geo, FISH_UV.fin);
  return geo;
}

function fishAnal(species, form, H) {
  const L = species.length;
  const shape = new THREE.Shape();
  const start = 0.52;
  const end = 0.84;
  const steps = 6;
  const points = [];
  for (let i = 0; i <= steps; i += 1) {
    const f = i / steps;
    const t = start + (end - start) * f;
    const x = L * (0.5 - t);
    const y = -(H / 2) * sampleProfile(form.bottom, t) * 0.9;
    const ridge = Math.sin(f * Math.PI) * H * form.anal * (0.72 + 0.28 * Math.sin(f * 13));
    points.push([x, y, y - ridge]);
  }
  shape.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i += 1) shape.lineTo(points[i][0], points[i][2]);
  for (let i = points.length - 1; i >= 0; i -= 1) shape.lineTo(points[i][0], points[i][1]);
  shape.closePath();
  const geo = shapeGeometry(shape);
  uvToRect(geo, FISH_UV.fin);
  return geo;
}

function fishPectorals(species, form, H, W) {
  const L = species.length;
  const parts = [];
  for (const side of [-1, 1]) {
    const shape = new THREE.Shape();
    const len = L * form.pectoral * (species.form === 'eel' ? 0.35 : 1);
    const height = Math.max(H * 0.35, L * 0.05);
    shape.moveTo(0, 0);
    shape.quadraticCurveTo(-len * 0.45, -height, -len, -height * 0.45);
    shape.quadraticCurveTo(-len * 0.4, -height * 0.12, 0, 0);
    shape.closePath();
    const geo = shapeGeometry(shape);
    uvToRect(geo, FISH_UV.fin);
    geo.rotateY(side * 1.55);
    geo.rotateZ(side * 0.18);
    geo.translate(L * 0.12, -H * 0.08, side * W * 0.38);
    parts.push(geo);
  }
  return parts;
}

function fishEyes(species, form, H, W) {
  const L = species.length;
  const radius = Math.max(0.016, L * 0.036);
  const eyes = [];
  const flat = form === 'flatfish';
  for (const side of [-1, 1]) {
    const eye = new THREE.SphereGeometry(radius, 12, 9);
    remapUv(eye, FISH_UV.eye);
    const y = flat ? H * 0.36 : H * 0.17;
    const z = flat ? side * W * 0.13 : side * W * 0.42;
    eye.translate(L * 0.365, y, z);
    eyes.push(eye);
  }
  // 金鱼/河豚等头型较圆的物种，把眼睛放得稍靠前。
  return eyes;
}

function fishMouth(species, form, H) {
  const L = species.length;
  const mouth = new THREE.SphereGeometry(0.001, 4, 3);
  mouth.scale(L * 0.028, H * 0.05, L * 0.035);
  mouth.translate(L * 0.48, -H * 0.08, 0);
  setConstantUv(mouth, FISH_UV.eye.u0 + (FISH_UV.eye.u1 - FISH_UV.eye.u0) * 0.5, FISH_UV.eye.v0 + (FISH_UV.eye.v1 - FISH_UV.eye.v0) * 0.5);
  return mouth;
}

function fishBarbels(species, form, H, W) {
  const L = species.length;
  const count = species.barbels || 0;
  if (!count) return [];
  const parts = [];
  for (let i = 0; i < count; i += 1) {
    const side = i % 2 === 0 ? -1 : 1;
    const row = Math.floor(i / 2);
    const start = [L * 0.46, -H * 0.06 - row * H * 0.03, side * W * (0.08 + row * 0.06)];
    const mid = [L * 0.52, -H * (0.18 + row * 0.1), side * W * (0.18 + row * 0.1)];
    const end = [L * 0.42, -H * (0.4 + row * 0.12), side * W * (0.22 + row * 0.13)];
    const tube = curveTube([start, mid, end], Math.max(0.0025, L * 0.006), 4);
    setConstantUv(tube, FISH_UV.fin.u0 + 0.02, FISH_UV.fin.v1 - 0.02);
    parts.push(tube);
  }
  return parts;
}

function fishSpines(species, form, H, W) {
  if (!species.spines) return [];
  const L = species.length;
  const rand = seededRandom(hashString(species.id));
  const parts = [];
  for (let i = 0; i < 32; i += 1) {
    const a = rand() * PI2;
    const y = (rand() - 0.25) * H * 0.72;
    const z = Math.cos(a) * W * 0.4;
    const x = L * (0.24 - rand() * 0.55);
    const spine = new THREE.ConeGeometry(L * 0.008, L * 0.035, 4);
    const matrix = new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rand() * 0.6, rand() * PI2, rand() * 0.6)),
      new THREE.Vector3(1, 1, 1),
    );
    spine.applyMatrix4(matrix);
    setConstantUv(spine, FISH_UV.fin.u0 + 0.05, FISH_UV.fin.v1 - 0.05);
    parts.push(spine);
  }
  return parts;
}

function createFishGeometry(species) {
  const formKey = FISH_FORMS[species.form] ? species.form : 'fusiform';
  const form = FISH_FORMS[formKey];
  const { geo: body, H, W } = fishBody(species, form);
  const parts = [body, fishHead(species, form, H, W)];
  parts.push(fishTail(species, form, H));
  parts.push(fishDorsal(species, form, H));
  parts.push(fishAnal(species, form, H));
  parts.push(...fishPectorals(species, form, H, W));
  parts.push(...fishEyes(species, form, H, W));
  parts.push(fishMouth(species, form, H));
  parts.push(...fishBarbels(species, form, H, W));
  parts.push(...fishSpines(species, form, H, W));

  if (species.adipose) {
    const L = species.length;
    const fin = new THREE.Shape();
    fin.moveTo(-L * 0.3, H * 0.38);
    fin.quadraticCurveTo(-L * 0.3, H * 0.66, -L * 0.37, H * 0.44);
    fin.closePath();
    const geo = shapeGeometry(fin);
    uvToRect(geo, FISH_UV.fin);
    parts.push(geo);
  }
  return finishFishMesh(parts);
}

// ---------------------------------------------------------------------------
// 无纹理门类：贝、螺、虾蟹、头足、棘皮、星虫、水母
// ---------------------------------------------------------------------------

function vertexMaterial() {
  if (materialCache.has('v2-vertex')) return materialCache.get('v2-vertex');
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.48,
    metalness: 0.08,
    side: THREE.DoubleSide,
  });
  materialCache.set('v2-vertex', mat);
  return mat;
}

function jellyMaterial() {
  if (materialCache.has('v2-jelly')) return materialCache.get('v2-jelly');
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: 0.22,
    metalness: 0.02,
    transparent: true,
    opacity: 0.55,
    depthWrite: false,
    side: THREE.DoubleSide,
    emissive: new THREE.Color('#7f9890'),
    emissiveIntensity: 0.2,
  });
  materialCache.set('v2-jelly', mat);
  return mat;
}

function ellipsoid(rx, ry, rz, matrix, hex, details = {}) {
  const geo = new THREE.SphereGeometry(1, details.segments || 12, details.rings || 8);
  geo.scale(rx, ry, rz);
  if (matrix) geo.applyMatrix4(matrix);
  return addSolidColor(geo, hex, details);
}

function buildBivalve(species) {
  const L = species.length;
  const form = species.form;
  const rand = seededRandom(hashString(species.id));
  const parts = [];
  const fan = ['scallop', 'cockle', 'penshell'].includes(form);
  const isRazor = form === 'razor';
  const isOyster = form === 'oyster';
  const isMussel = form === 'mussel';

  if (form === 'abalone') {
    // 鲍鱼：耳形、低矮的螺旋壳，表面有一列呼吸孔。
    const rings = 10;
    const segments = 36;
    const positions = [];
    const colors = [];
    const indices = [];
    for (let ri = 0; ri <= rings; ri += 1) {
      const rt = ri / rings;
      for (let si = 0; si <= segments; si += 1) {
        const a = (si / segments) * PI2;
        const outline = 1 + Math.sin(a * 3.0 + 0.8) * 0.08;
        const x = Math.cos(a) * L * 0.72 * rt * outline;
        const z = Math.sin(a) * L * 0.54 * rt * outline - L * 0.1;
        const dome = L * 0.18 * Math.pow(1 - rt, 1.25);
        const y = L * 0.03 + dome;
        positions.push(x, y, z);
        const c = color(species.body);
        const band = Math.sin(rt * 31 + a * 2) * 0.5 + 0.5;
        c.lerp(color(species.back), 0.18 + band * 0.22);
        if (rt > 0.72) c.lerp(color(species.belly), 0.25);
        colors.push(c.r, c.g, c.b);
        if (ri < rings && si < segments) {
          const p = ri * (segments + 1) + si;
          const q = p + 1;
          const u = p + segments + 1;
          const v = u + 1;
          indices.push(p, q, u, q, v, u);
        }
      }
    }
    const top = new THREE.BufferGeometry();
    top.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    top.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    top.setIndex(indices);
    top.computeVertexNormals();
    parts.push(top);
    // 边缘与呼吸孔
    for (let i = 0; i < 5; i += 1) {
      const x = L * (-0.1 + i * 0.13);
      parts.push(ellipsoid(L * 0.026, L * 0.012, L * 0.02, matrixAt([x, L * 0.19, -L * 0.13]), '#2b241f'));
    }
    parts.push(ellipsoid(L * 0.2, L * 0.06, L * 0.14, matrixAt([L * 0.38, L * 0.08, 0]), species.back));
    return finishVertexMesh(parts);
  }

  const rx = L * (form === 'scallop' ? 0.64 : form === 'cockle' ? 0.5 : form === 'penshell' ? 0.27 : isRazor ? 0.16 : isMussel ? 0.23 : isOyster ? 0.46 : 0.54);
  const rz = L * (form === 'penshell' ? 0.82 : isRazor ? 0.72 : isMussel ? 0.5 : isOyster ? 0.45 : form === 'scallop' ? 0.48 : 0.44);
  const domeHeight = L * (form === 'oyster' ? 0.18 : form === 'scallop' ? 0.14 : isMussel ? 0.13 : isRazor ? 0.08 : 0.12);
  const ribs = form === 'scallop' ? 15 : form === 'cockle' ? 12 : form === 'clam' ? 7 : 5;
  const span = fan ? (form === 'scallop' ? 1.06 : form === 'cockle' ? 1.34 : 0.7) : Math.PI;
  const segments = fan ? 36 : 40;
  const rings = 10;
  const rimY = L * 0.025;

  const buildValve = (flip) => {
    const positions = [];
    const colors = [];
    const indices = [];
    const segmentCount = fan ? segments : segments;
    for (let ri = 0; ri <= rings; ri += 1) {
      const rt = ri / rings;
      for (let si = 0; si <= segmentCount; si += 1) {
        const a = -span + (si / segmentCount) * span * 2;
        const wobble = isOyster ? 1 + Math.sin(a * 5.7 + 0.8) * 0.08 * rt : form === 'mussel' ? 1 - Math.sin(Math.abs(a)) * 0.12 : 1;
        const x = Math.sin(a) * rx * rt * wobble;
        let z;
        if (fan) {
          z = Math.cos(a) * rz * rt - rz * 0.55;
        } else {
          const umboShift = isMussel ? -0.16 : -0.06;
          z = Math.cos(a) * rz * rt + umboShift * rz * rt;
        }
        // 壳顶靠近铰合部，壳缘落回铰合面，两片壳在边缘相接。
        const umboBias = fan ? 0.55 + 0.45 * Math.cos(a) : 0.55 + 0.45 * (-z / Math.max(0.001, rz));
        const dome = domeHeight * Math.pow(1 - rt, 1.35) * (0.62 + 0.38 * Math.min(1, Math.max(0, umboBias)));
        const rib = Math.sin(a * ribs * 2.8) * L * 0.012 * rt * (1 - rt);
        const y = rimY + (flip ? -dome * 0.55 - rib * 0.5 : dome + rib);
        positions.push(x, y, z);
        const c = color(species.body);
        const growth = Math.sin(rt * 38 + a * 1.5 + 0.4) * 0.5 + 0.5;
        if (flip) {
          c.lerp(color(species.belly), 0.35);
        } else {
          c.lerp(color(species.back), 0.14 + growth * 0.11 + Math.abs(Math.sin(a * ribs * 2.8)) * 0.12);
        }
        c.offsetHSL(0, 0, (rand() - 0.5) * 0.045);
        if (form === 'cockle' && Math.sin(a * 11 + rt * 10) > 0.5) c.lerp(color(species.accent), 0.2);
        if (isOyster && Math.sin(a * 7 + rt * 22) > 0.65) c.lerp(color(species.belly), 0.3);
        colors.push(c.r, c.g, c.b);
        if (ri < rings && si < segmentCount) {
          const p = ri * (segmentCount + 1) + si;
          const q = p + 1;
          const u = p + segmentCount + 1;
          const v = u + 1;
          if (flip) indices.push(p, q, u, q, v, u);
          else indices.push(p, u, q, q, u, v);
        }
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  };

  parts.push(buildValve(false));
  parts.push(buildValve(true));

  // 铰合部与壳顶
  const hingeZ = fan ? -rz * 0.55 : isMussel ? -rz * 0.55 : -rz * 0.7;
  parts.push(ellipsoid(L * 0.07, L * 0.04, L * 0.04, matrixAt([0, rimY + L * 0.015, hingeZ]), species.back));
  if (form === 'scallop') {
    // 扇贝的壳耳
    for (const side of [-1, 1]) {
      parts.push(ellipsoid(L * 0.16, L * 0.018, L * 0.06, matrixAt([side * L * 0.26, rimY + L * 0.02, -rz * 0.5], [0, side * 0.16, 0]), species.body, { top: species.back, bottom: species.belly }));
    }
    for (let i = 0; i < 8; i += 1) {
      const a = -1.35 + i * 0.12;
      const x = Math.sin(a) * rx * 0.96;
      const z = Math.cos(a) * rz * 0.96 - rz * 0.55;
      parts.push(ellipsoid(L * 0.018, L * 0.016, L * 0.018, matrixAt([x, rimY + L * 0.02, z]), species.accent));
    }
  }
  if (isRazor) {
    // 蛏子两端的出入水管
    for (const side of [-1, 1]) {
      parts.push(ellipsoid(L * 0.045, L * 0.018, L * 0.035, matrixAt([side * L * 0.08, rimY + L * 0.02, rz * 0.92]), species.belly));
    }
  }
  if (isMussel) {
    // 贻贝的足丝与尖顶
    parts.push(ellipsoid(L * 0.06, L * 0.03, L * 0.12, matrixAt([0, rimY + L * 0.02, rz * 0.6]), species.fin));
  }

  // 年轮状的生长纹：在壳面轻轻凸起两圈，贝类从俯视也更有层次。
  for (const rf of [0.46, 0.72]) {
    const ringPts = [];
    if (fan) {
      for (let i = 0; i <= 24; i += 1) {
        const aa = -span + (i / 24) * span * 2;
        ringPts.push([
          Math.sin(aa) * rx * rf,
          rimY + domeHeight * Math.pow(1 - rf, 1.35) * 0.74,
          Math.cos(aa) * rz * rf - rz * 0.55,
        ]);
      }
    } else {
      for (let i = 0; i < 30; i += 1) {
        const aa = (i / 30) * PI2;
        ringPts.push([
          Math.cos(aa) * rx * rf,
          rimY + domeHeight * Math.pow(1 - rf, 1.35) * 0.72,
          Math.sin(aa) * rz * rf + (isMussel ? -0.16 : -0.06) * rz * rf,
        ]);
      }
      ringPts.push(ringPts[0]);
    }
    parts.push(addSolidColor(curveTube(ringPts, Math.max(0.0012, L * 0.004), 4), species.accent));
  }

  // 扇贝/鸟贝/蚶的放射肋：细而隆起，从壳顶一直连到壳缘。
  if (fan) {
    const ribCount = form === 'scallop' ? 15 : form === 'cockle' ? 12 : 8;
    for (let i = 0; i < ribCount; i += 1) {
      const aa = -span + ((i + 0.5) / ribCount) * span * 2;
      const ribPts = [
        [0, rimY + domeHeight * 0.98, -rz * 0.55],
        [Math.sin(aa) * rx * 0.45, rimY + domeHeight * 0.52, Math.cos(aa) * rz * 0.45 - rz * 0.55],
        [Math.sin(aa) * rx * 0.82, rimY + domeHeight * 0.08, Math.cos(aa) * rz * 0.82 - rz * 0.55],
        [Math.sin(aa) * rx, rimY + L * 0.005, Math.cos(aa) * rz - rz * 0.55],
      ];
      parts.push(addSolidColor(curveTube(ribPts, Math.max(0.0015, L * 0.008), 4), species.accent));
    }
  }

  // 壳缘一圈略微隆起的生长纹，低角度看也能看出壳的厚度。
  const beadCount = 30;
  for (let i = 0; i < beadCount; i += 1) {
    const a = (i / beadCount) * PI2;
    let bx;
    let bz;
    if (fan) {
      const aa = -span + (i / beadCount) * span * 2;
      bx = Math.sin(aa) * rx;
      bz = Math.cos(aa) * rz - rz * 0.55;
    } else {
      const wobble = isOyster ? 1 + Math.sin(a * 5.7 + 0.8) * 0.08 : form === 'mussel' ? 1 - Math.sin(Math.abs(a)) * 0.12 : 1;
      bx = Math.cos(a) * rx * wobble;
      bz = Math.sin(a) * rz * wobble;
    }
    parts.push(ellipsoid(L * 0.016, L * 0.008, L * 0.016, matrixAt([bx, rimY, bz]), i % 3 ? species.body : species.accent));
  }
  return finishVertexMesh(parts);
}

function buildGastropod(species) {
  const L = species.length;
  const form = species.form;
  const rand = seededRandom(hashString(species.id));

  if (form === 'slug') {
    const parts = [];
    const body = ellipsoid(L * 0.62, L * 0.2, L * 0.3, matrixAt([0, L * 0.16, 0]), species.body, { top: species.back, bottom: species.belly });
    parts.push(body);
    parts.push(ellipsoid(L * 0.3, L * 0.07, L * 0.18, matrixAt([L * 0.05, L * 0.27, 0]), species.fin));
    for (let i = 0; i < 4; i += 1) {
      parts.push(ellipsoid(L * 0.012, L * 0.04, L * 0.012, matrixAt([L * (0.46 + i * 0.05), L * 0.24, L * (i % 2 ? 0.1 : -0.1)]), species.accent));
    }
    return finishVertexMesh(parts);
  }

  const tall = form === 'spiralTall';
  const long = form === 'conchLong';
  const whelk = form === 'whelk';
  const turns = tall ? 4.4 : long ? 3.2 : whelk ? 2.6 : 3.4;
  const steps = 58;
  const radial = 9;
  const baseY = L * 0.075;
  const apexY = baseY + L * (tall ? 0.7 : long ? 0.56 : whelk ? 0.38 : 0.5);
  const positions = [];
  const colors = [];
  const indices = [];
  const path = [];
  const frameData = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const a = t * turns * PI2;
    const radius = L * (0.028 + 0.3 * Math.pow(t, 1.15));
    const x = Math.cos(a) * radius;
    const z = Math.sin(a) * radius;
    const y = apexY - (apexY - baseY) * Math.pow(t, 0.92);
    path.push(new THREE.Vector3(x, y, z));
  }
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const p = path[i];
    const before = path[Math.max(0, i - 1)];
    const after = path[Math.min(steps, i + 1)];
    const tangent = new THREE.Vector3().subVectors(after, before).normalize();
    const side = new THREE.Vector3(-tangent.z, 0, tangent.x).normalize();
    const up = new THREE.Vector3().crossVectors(tangent, side).normalize();
    const rad = L * (0.008 + 0.068 * Math.pow(t, 1.35));
    frameData.push({ p, side, up, rad, t });
    for (let j = 0; j < radial; j += 1) {
      const a = (j / radial) * PI2;
      const dir = side.clone().multiplyScalar(Math.cos(a) * rad * 1.12).addScaledVector(up, Math.sin(a) * rad * 0.82);
      const v = p.clone().add(dir);
      positions.push(v.x, v.y, v.z);
      const c = color(species.body);
      const band = Math.sin(t * 46 + a * 1.8) * 0.5 + 0.5;
      c.lerp(color(species.back), 0.16 + band * 0.22);
      if (t > 0.78) c.lerp(color(species.belly), 0.16);
      c.offsetHSL(0, 0, (rand() - 0.5) * 0.035);
      if (form === 'whelk' && Math.sin(t * 80) > 0.6) c.lerp(color(species.accent), 0.2);
      colors.push(c.r, c.g, c.b);
      if (i < steps) {
        const n = i * radial + j;
        const n2 = i * radial + ((j + 1) % radial);
        const n3 = (i + 1) * radial + j;
        const n4 = (i + 1) * radial + ((j + 1) % radial);
        indices.push(n, n2, n3, n2, n4, n3);
      }
    }
  }
  const shell = new THREE.BufferGeometry();
  shell.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  shell.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  shell.setIndex(indices);
  shell.computeVertexNormals();
  // 壳顶的尖锥
  const spire = new THREE.ConeGeometry(L * 0.035, L * 0.09, 8);
  spire.translate(path[0].x, path[0].y + L * 0.05, path[0].z);
  const parts = [shell, addSolidColor(spire, species.back)];

  // 最后的壳口：深色开口 + 外翻唇缘
  const last = frameData[steps];
  const lastTangent = path[steps].clone().sub(path[steps - 1]).normalize();
  const openingNormal = lastTangent.clone().multiplyScalar(-1);
  const openingCenter = last.p.clone().addScaledVector(openingNormal, last.rad * 0.1);
  const openingGeo = new THREE.CircleGeometry(1, 22);
  openingGeo.scale(last.rad * 1.04, last.rad * 0.8, 1);
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), openingNormal);
  openingGeo.applyMatrix4(new THREE.Matrix4().compose(openingCenter, q, new THREE.Vector3(1, 1, 1)));
  parts.push(addSolidColor(openingGeo, '#201d18', { top: '#201d18', bottom: '#201d18' }));
  const lip = new THREE.TorusGeometry(last.rad * 1.02, L * 0.024, 6, 22);
  lip.applyMatrix4(new THREE.Matrix4().compose(openingCenter, q, new THREE.Vector3(1, 1, 1)));
  parts.push(addSolidColor(lip, species.accent, { top: species.belly, bottom: species.back }));

  // 腹足与头部
  const foot = ellipsoid(L * 0.22, L * 0.07, L * 0.16, matrixAt([last.p.x + L * 0.07, baseY + L * 0.015, last.p.z + L * 0.05]), species.body, { top: species.fin, bottom: species.belly });
  parts.push(foot);
  const head = ellipsoid(L * 0.1, L * 0.075, L * 0.075, matrixAt([last.p.x + L * 0.15, baseY + L * 0.1, last.p.z]), species.body);
  parts.push(head);
  for (const side of [-1, 1]) {
    const tentacle = curveTube([
      [last.p.x + L * 0.2, baseY + L * 0.12, side * L * 0.03],
      [last.p.x + L * 0.29, baseY + L * 0.19, side * L * 0.06],
      [last.p.x + L * 0.36, baseY + L * 0.15, side * L * 0.1],
    ], L * 0.012, 5);
    parts.push(addSolidColor(tentacle, species.accent));
    parts.push(ellipsoid(L * 0.018, L * 0.018, L * 0.018, matrixAt([last.p.x + L * 0.36, baseY + L * 0.15, side * L * 0.1]), '#111615'));
  }
  return finishVertexMesh(parts);
}

function decapodLeg(parts, start, knee, end, thickness, hex, side, paddle = false) {
  parts.push(addSolidColor(tubeBetween(start, knee, thickness), hex, { top: hex, bottom: '#d2b28f' }));
  parts.push(addSolidColor(tubeBetween(knee, end, thickness * 0.75), hex));
  if (paddle) {
    const paddleGeo = new THREE.SphereGeometry(1, 8, 5);
    paddleGeo.scale(thickness * 2.5, thickness * 1.4, thickness * 0.28);
    paddleGeo.translate(end.x, end.y, end.z);
    parts.push(addSolidColor(paddleGeo, hex, { top: hex, bottom: '#c6b08f' }));
  }
}

function crabClaw(parts, species, L, side, scale = 1) {
  const base = new THREE.Vector3(L * 0.22, L * 0.08, side * L * 0.24);
  const elbow = new THREE.Vector3(L * 0.34, L * 0.13, side * L * 0.35);
  const wrist = new THREE.Vector3(L * 0.42, L * 0.14, side * L * 0.42);
  parts.push(addSolidColor(tubeBetween(base, elbow, L * 0.04 * scale), species.back));
  parts.push(addSolidColor(tubeBetween(elbow, wrist, L * 0.045 * scale), species.body));
  const claw = ellipsoid(L * 0.11 * scale, L * 0.07 * scale, L * 0.1 * scale, matrixAt([L * 0.5, L * 0.16, side * L * 0.46], [0, side * 0.2, 0]), species.body, { top: species.back, bottom: species.belly });
  parts.push(claw);
  const pincer = new THREE.ConeGeometry(L * 0.035 * scale, L * 0.2 * scale, 5);
  pincer.rotateZ(-Math.PI / 2.2);
  pincer.translate(L * 0.61, L * 0.18, side * L * 0.46);
  parts.push(addSolidColor(pincer, species.accent));
  const pincer2 = new THREE.ConeGeometry(L * 0.028 * scale, L * 0.16 * scale, 5);
  pincer2.rotateZ(-Math.PI / 1.9);
  pincer2.translate(L * 0.6, L * 0.11, side * L * 0.46);
  parts.push(addSolidColor(pincer2, species.fin));
}

function buildCrab(species) {
  const L = species.length;
  const form = species.form;
  const sideMax = form === 'crabSpider' ? 2.7 : form === 'crabLongLeg' ? 1.6 : 1;
  const shellWidth = form === 'crabBroad' ? L * 0.26 : form === 'crabSpider' ? L * 0.18 : L * 0.24;
  const shellDepth = form === 'crabSwim' ? L * 0.18 : form === 'crabRound' ? L * 0.25 : L * 0.2;
  const shellHeight = form === 'crabFlat' ? L * 0.08 : L * 0.14;
  const parts = [];
  const shell = new THREE.SphereGeometry(1, 20, 10, 0, PI2, 0, Math.PI * 0.64);
  shell.scale(shellWidth, shellHeight, shellDepth);
  shell.translate(0, shellHeight * 0.2, 0);
  parts.push(addColorBy(shell, (c, x, y, z) => {
    c.copy(color(species.body)).lerp(color(species.back), Math.min(0.55, Math.max(0, y / shellHeight * 0.55)));
    if (Math.sin(x * 68) * Math.cos(z * 50) > 0.35) c.lerp(color(species.accent), 0.18);
    if (y < 0) c.lerp(color(species.belly), 0.55);
  }));

  // 前缘齿
  for (let i = 0; i < 6; i += 1) {
    const side = i < 3 ? -1 : 1;
    const ax = (i % 3) / 2;
    const tooth = new THREE.ConeGeometry(L * 0.018, L * 0.075, 4);
    tooth.rotateZ(-Math.PI / 2);
    tooth.translate(L * (0.19 + ax * 0.03), L * 0.08, side * L * (0.14 + ax * 0.04));
    parts.push(addSolidColor(tooth, species.accent));
  }

  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i += 1) {
      const rootX = L * (0.12 - i * 0.1);
      const rootZ = side * L * (0.13 + i * 0.015);
      const hip = new THREE.Vector3(rootX, L * 0.04, rootZ);
      const knee = new THREE.Vector3(rootX - L * 0.08, L * (0.14 - i * 0.012), rootZ + side * L * (0.19 + i * 0.035) * sideMax);
      const foot = new THREE.Vector3(rootX - L * 0.15, L * 0.005, rootZ + side * L * (0.32 + i * 0.07) * sideMax);
      decapodLeg(parts, hip, knee, foot, L * (0.018 + (sideMax - 1) * 0.006), i % 2 ? species.back : species.body, side, form === 'crabSwim' && i === 3);
    }
    crabClaw(parts, species, L, side, form === 'crabSpider' ? 0.75 : form === 'crabBroad' ? 1.15 : 0.95);
    // 眼柄
    const eyel = new THREE.Vector3(L * 0.19, L * 0.13, side * L * 0.08);
    const eyeP = new THREE.Vector3(L * 0.24, L * 0.23, side * L * 0.075);
    parts.push(addSolidColor(tubeBetween(eyel, eyeP, L * 0.014), species.body));
    parts.push(ellipsoid(L * 0.028, L * 0.028, L * 0.028, matrixAt([eyeP.x, eyeP.y, eyeP.z]), '#0f1514'));
  }
  // 腹甲
  const abdomen = new THREE.SphereGeometry(1, 14, 6, 0, PI2, Math.PI * 0.5, Math.PI * 0.5);
  abdomen.scale(shellWidth * 0.8, shellHeight * 0.35, shellDepth * 0.8);
  abdomen.translate(0, L * 0.01, 0);
  parts.push(addSolidColor(abdomen, species.belly));
  return finishVertexMesh(parts);
}

function buildLobster(species) {
  const L = species.length;
  const form = species.form;
  const parts = [];
  const bodyColor = species.body;
  // 头胸甲
  const carapace = new THREE.SphereGeometry(1, 18, 10);
  carapace.scale(L * 0.16, L * 0.13, L * 0.15);
  carapace.translate(L * 0.18, L * 0.08, 0);
  parts.push(addColorBy(carapace, (c, x, y) => {
    c.copy(color(bodyColor)).lerp(color(species.back), Math.max(0, y / (L * 0.2)));
    if (y < 0) c.lerp(color(species.belly), 0.38);
  }));
  // 腹部与尾节
  for (let i = 0; i < 7; i += 1) {
    const t = i / 6;
    const seg = ellipsoid(L * (0.095 - t * 0.02), L * (0.07 - t * 0.008), L * (0.11 - t * 0.018), matrixAt([-L * (0.02 + t * 0.24), L * (0.045 - t * 0.02), 0]), i % 2 ? species.body : species.back);
    parts.push(seg);
  }
  // 尾扇
  for (const a of [-0.55, 0, 0.55]) {
    const fan = new THREE.SphereGeometry(1, 10, 5);
    fan.scale(L * 0.12, L * 0.014, L * 0.05);
    fan.rotateY(a);
    fan.translate(-L * 0.35, L * 0.015, 0);
    parts.push(addSolidColor(fan, species.fin));
  }
  // 大螯
  for (const side of [-1, 1]) {
    crabClaw(parts, { ...species, body: species.body, back: species.back, accent: species.accent, belly: species.belly }, L, side, form === 'lobsterSmall' ? 0.6 : 1.1);
    // 步足
    for (let i = 0; i < 4; i += 1) {
      const rootX = L * (0.17 - i * 0.08);
      const hip = new THREE.Vector3(rootX, L * 0.035, side * L * 0.08);
      const knee = new THREE.Vector3(rootX - L * 0.06, L * 0.01, side * L * 0.17);
      const foot = new THREE.Vector3(rootX - L * 0.11, L * -0.04, side * L * 0.22);
      decapodLeg(parts, hip, knee, foot, L * 0.015, species.back, side);
    }
    // 长触角
    const antenna = curveTube([
      [L * 0.3, L * 0.15, side * L * 0.06],
      [L * 0.55, L * 0.24, side * L * 0.14],
      [L * 0.75, L * 0.12, side * L * 0.25],
    ], L * 0.009, 4);
    parts.push(addSolidColor(antenna, species.fin));
    // 眼
    parts.push(ellipsoid(L * 0.032, L * 0.032, L * 0.032, matrixAt([L * 0.29, L * 0.2, side * L * 0.06]), '#0b1110'));
  }
  return finishVertexMesh(parts);
}

function buildShrimp(species) {
  const L = species.length;
  const parts = [];
  const segments = 8;
  for (let i = 0; i < segments; i += 1) {
    const t = i / (segments - 1);
    const x = L * (0.24 - t * 0.64);
    const y = L * (0.04 + Math.sin(t * Math.PI) * 0.035 - t * t * 0.09);
    const r = 1 - t * 0.55;
    const seg = ellipsoid(L * 0.075 * r, L * 0.055 * r, L * 0.06 * r, matrixAt([x, y, 0], [0, 0, -0.18 - t * 0.22]), i % 3 === 0 ? species.accent : species.body, { top: species.back, bottom: species.belly });
    parts.push(seg);
  }
  // 头胸甲与额剑
  parts.push(ellipsoid(L * 0.12, L * 0.085, L * 0.075, matrixAt([L * 0.28, L * 0.07, 0]), species.body, { top: species.back, bottom: species.belly }));
  const rostrum = new THREE.ConeGeometry(L * 0.018, L * 0.26, 5);
  rostrum.rotateZ(-Math.PI / 2.1);
  rostrum.translate(L * 0.44, L * 0.1, 0);
  parts.push(addSolidColor(rostrum, species.accent));
  // 尾扇
  for (const a of [-0.5, 0, 0.5]) {
    const fan = new THREE.SphereGeometry(1, 9, 5);
    fan.scale(L * 0.11, L * 0.01, L * 0.05);
    fan.rotateY(a);
    fan.translate(-L * 0.4, L * 0.0, 0);
    parts.push(addSolidColor(fan, species.fin));
  }
  for (const side of [-1, 1]) {
    // 长触须
    parts.push(addSolidColor(curveTube([
      [L * 0.42, L * 0.1, side * L * 0.03],
      [L * 0.65, L * 0.2, side * L * 0.09],
      [L * 0.93, L * 0.1, side * L * 0.2],
    ], L * 0.006, 4), species.fin));
    // 步足
    for (let i = 0; i < 4; i += 1) {
      const x = L * (0.2 - i * 0.085);
      const hip = new THREE.Vector3(x, L * 0.02, side * L * 0.03);
      const knee = new THREE.Vector3(x - L * 0.025, L * -0.04, side * L * 0.1);
      const foot = new THREE.Vector3(x - L * 0.07, L * -0.11, side * L * 0.16);
      decapodLeg(parts, hip, knee, foot, L * 0.009, species.fin, side);
    }
    // 眼
    parts.push(ellipsoid(L * 0.024, L * 0.024, L * 0.024, matrixAt([L * 0.3, L * 0.13, side * L * 0.065]), '#0c1210'));
  }
  return finishVertexMesh(parts);
}

function buildMantisShrimp(species) {
  const L = species.length;
  const parts = [];
  for (let i = 0; i < 10; i += 1) {
    const t = i / 9;
    const seg = ellipsoid(L * (0.065 - t * 0.028), L * (0.05 - t * 0.022), L * (0.06 - t * 0.02), matrixAt([L * (0.35 - t * 0.7), L * (0.03 + Math.sin(t * Math.PI) * 0.01), 0]), i % 3 === 0 ? species.back : species.body, { top: species.back, bottom: species.belly });
    parts.push(seg);
  }
  for (const a of [-0.5, 0, 0.5]) {
    const fan = new THREE.SphereGeometry(1, 9, 5);
    fan.scale(L * 0.13, L * 0.012, L * 0.06);
    fan.rotateY(a);
    fan.translate(-L * 0.37, 0, 0);
    parts.push(addSolidColor(fan, species.fin));
  }
  for (const side of [-1, 1]) {
    // 捕肢
    const shoulder = new THREE.Vector3(L * 0.22, L * 0.03, side * L * 0.04);
    const elbow = new THREE.Vector3(L * 0.31, L * 0.09, side * L * 0.09);
    const club = new THREE.Vector3(L * 0.38, L * 0.11, side * L * 0.11);
    parts.push(addSolidColor(tubeBetween(shoulder, elbow, L * 0.022), species.body));
    parts.push(addSolidColor(tubeBetween(elbow, club, L * 0.018), species.accent));
    for (let k = 0; k < 4; k += 1) {
      const spike = new THREE.ConeGeometry(L * 0.009, L * 0.064, 4);
      spike.rotateZ(-Math.PI / 2.2);
      spike.translate(L * (0.41 + k * 0.018), L * 0.11, side * L * 0.12);
      parts.push(addSolidColor(spike, species.back));
    }
    for (let i = 0; i < 3; i += 1) {
      const x = L * (0.03 - i * 0.11);
      decapodLeg(parts, new THREE.Vector3(x, 0, side * L * 0.03), new THREE.Vector3(x - L * 0.03, -L * 0.07, side * L * 0.12), new THREE.Vector3(x - L * 0.06, -L * 0.11, side * L * 0.17), L * 0.008, species.fin, side);
    }
    parts.push(ellipsoid(L * 0.026, L * 0.026, L * 0.026, matrixAt([L * 0.3, L * 0.07, side * L * 0.065]), '#101514'));
    parts.push(addSolidColor(curveTube([[L * 0.32, L * 0.08, side * L * 0.03], [L * 0.48, L * 0.12, side * L * 0.1], [L * 0.62, L * 0.2, side * L * 0.14]], L * 0.005, 4), species.fin));
  }
  return finishVertexMesh(parts);
}

function buildSquid(species) {
  const L = species.length;
  const parts = [];
  const mantle = new THREE.ConeGeometry(L * 0.14, L * 0.62, 14);
  mantle.rotateZ(Math.PI / 2);
  mantle.translate(-L * 0.12, 0, 0);
  parts.push(addSolidColor(mantle, species.body, { top: species.back, bottom: species.belly }));
  // 鳍
  const fins = new THREE.SphereGeometry(1, 10, 4);
  fins.scale(L * 0.25, L * 0.012, L * 0.1);
  fins.rotateY(-0.15);
  fins.translate(-L * 0.21, 0, 0);
  parts.push(addSolidColor(fins, species.fin));
  // 头部
  parts.push(ellipsoid(L * 0.13, L * 0.11, L * 0.11, matrixAt([L * 0.26, 0, 0]), species.body, { top: species.back, bottom: species.belly }));
  // 臂与触腕
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * PI2;
    parts.push(addSolidColor(curveTube([
      [L * 0.3, Math.cos(a) * L * 0.045, Math.sin(a) * L * 0.05],
      [L * 0.52, Math.cos(a) * L * 0.08, Math.sin(a) * L * 0.1],
      [L * 0.7, Math.cos(a) * L * 0.035, Math.sin(a) * L * 0.16],
    ], L * 0.01, 5), species.fin));
  }
  for (const side of [-1, 1]) {
    parts.push(addSolidColor(curveTube([
      [L * 0.28, side * L * 0.055, side * L * 0.04],
      [L * 0.5, side * L * 0.02, side * L * 0.1],
      [L * 0.66, side * L * 0.0, side * L * 0.19],
    ], L * 0.012, 5), species.accent));
    parts.push(ellipsoid(L * 0.04, L * 0.04, L * 0.04, matrixAt([L * 0.27, side * L * 0.07, side * L * 0.1]), '#0d1211'));
  }
  return finishVertexMesh(parts);
}

function buildCuttlefish(species) {
  const L = species.length;
  const parts = [];
  // 扁平的椭圆外套膜
  const mantle = ellipsoid(L * 0.3, L * 0.12, L * 0.21, matrixAt([-L * 0.04, 0, 0]), species.body, { top: species.back, bottom: species.belly });
  parts.push(mantle);
  // 两侧鳍：不再做成一整圈飞碟状裙边
  for (const side of [-1, 1]) {
    const fin = new THREE.SphereGeometry(1, 18, 4);
    fin.scale(L * 0.32, L * 0.018, L * 0.1);
    fin.translate(-L * 0.03, 0, side * L * 0.21);
    parts.push(addColorBy(fin, (c, x, y, z) => {
      c.copy(color(species.fin)).lerp(color(species.body), 0.12);
      if (y < 0) c.lerp(color(species.belly), 0.24);
    }));
  }
  // 背面的石灰质内壳
  const cuttlebone = new THREE.SphereGeometry(1, 18, 5);
  cuttlebone.scale(L * 0.22, L * 0.012, L * 0.1);
  cuttlebone.translate(-L * 0.04, L * 0.13, 0);
  parts.push(addSolidColor(cuttlebone, species.belly, { top: species.belly, bottom: species.fin }));
  // 头部与眼睛
  parts.push(ellipsoid(L * 0.11, L * 0.095, L * 0.11, matrixAt([L * 0.26, 0.01, 0]), species.body, { top: species.back, bottom: species.belly }));
  for (const side of [-1, 1]) {
    parts.push(ellipsoid(L * 0.035, L * 0.05, L * 0.045, matrixAt([L * 0.27, L * 0.06, side * L * 0.078]), '#0b1110'));
  }
  // 八条腕与两条触腕
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * PI2;
    parts.push(addSolidColor(curveTube([
      [L * 0.31, Math.cos(a) * L * 0.018, Math.sin(a) * L * 0.07],
      [L * 0.5, Math.cos(a) * L * 0.04, Math.sin(a) * L * 0.15],
      [L * 0.66, Math.cos(a) * L * 0.02, Math.sin(a) * L * 0.22],
    ], L * 0.011, 5), i % 2 ? species.back : species.accent));
  }
  for (const side of [-1, 1]) {
    parts.push(addSolidColor(curveTube([
      [L * 0.27, side * L * 0.03, side * L * 0.05],
      [L * 0.43, side * L * 0.02, side * L * 0.13],
      [L * 0.52, side * L * 0.04, side * L * 0.2],
    ], L * 0.013, 5), species.belly));
  }
  // 外套膜上的斑点，贴近乌贼的真实现有纹理
  for (let i = 0; i < 17; i += 1) {
    const t = i / 16;
    const side = i % 2 ? 1 : -1;
    parts.push(ellipsoid(L * 0.02, L * 0.005, L * 0.025, matrixAt([L * (-0.25 + t * 0.34), L * 0.105, side * L * (0.04 + Math.sin(i * 2.7) * 0.06)]), species.accent));
  }
  return finishVertexMesh(parts);
}

function buildOctopus(species) {
  const L = species.length;
  const parts = [];
  parts.push(ellipsoid(L * 0.2, L * 0.22, L * 0.18, matrixAt([-L * 0.12, L * 0.22, 0]), species.body, { top: species.back, bottom: species.belly }));
  parts.push(ellipsoid(L * 0.13, L * 0.12, L * 0.12, matrixAt([L * 0.09, L * 0.12, 0]), species.body, { top: species.back, bottom: species.belly }));
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * PI2;
    const baseX = L * 0.12;
    const arm = addSolidColor(curveTube([
      [baseX, L * 0.08, Math.sin(a) * L * 0.05],
      [baseX + Math.cos(a) * L * 0.17, L * 0.02, Math.sin(a) * L * 0.15],
      [baseX + Math.cos(a) * L * 0.34, L * 0.01, Math.sin(a) * L * 0.3],
      [baseX + Math.cos(a) * L * 0.48, L * 0.05, Math.sin(a) * L * 0.42],
    ], L * 0.018, 5), i % 2 ? species.body : species.back);
    parts.push(arm);
    // 吸盘
    for (let k = 1; k <= 5; k += 1) {
      const t = k / 6;
      parts.push(ellipsoid(L * 0.012, L * 0.006, L * 0.012, matrixAt([
        baseX + Math.cos(a) * L * (0.34 * t + 0.05),
        L * (0.035 - t * 0.02),
        Math.sin(a) * L * (0.4 * t + 0.05),
      ]), species.belly));
    }
  }
  for (const side of [-1, 1]) {
    parts.push(ellipsoid(L * 0.032, L * 0.04, L * 0.04, matrixAt([L * 0.11, L * 0.2, side * L * 0.1]), '#0c1110'));
  }
  return finishVertexMesh(parts);
}

function buildStarfish(species) {
  const L = species.length;
  const shape = new THREE.Shape();
  const arms = 5;
  for (let i = 0; i <= 180; i += 1) {
    const a = (i / 180) * PI2 - Math.PI / 2;
    const arm = Math.cos(a * arms);
    const r = L * (0.12 + Math.pow(Math.max(0, arm), 0.38) * 0.4);
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: L * 0.09,
    bevelEnabled: true,
    bevelThickness: L * 0.025,
    bevelSize: L * 0.025,
    bevelSegments: 2,
    curveSegments: 3,
  });
  geo.rotateX(-Math.PI / 2);
  const colored = addColorBy(geo, (c, x, y, z) => {
    const r = Math.hypot(x, z);
    c.copy(color(species.body)).lerp(color(species.back), Math.max(0, 1 - r / (L * 0.5)) * 0.2);
    if (r > L * 0.34) c.lerp(color(species.accent), 0.25);
  });
  const parts = [colored];
  const rand = seededRandom(hashString(species.id));
  for (let i = 0; i < 44; i += 1) {
    const a = rand() * PI2;
    const r = L * (0.08 + rand() * 0.36);
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    const spine = new THREE.ConeGeometry(L * 0.014, L * 0.035, 4);
    spine.translate(x, L * 0.08, z);
    parts.push(addSolidColor(spine, species.accent));
  }
  return finishVertexMesh(parts);
}

function buildSeaCucumber(species) {
  const L = species.length;
  const parts = [];
  const body = ellipsoid(L * 0.42, L * 0.13, L * 0.16, matrixAt([0, L * 0.13, 0]), species.body, { top: species.back, bottom: species.belly });
  parts.push(body);
  const rand = seededRandom(hashString(species.id));
  for (let i = 0; i < 28; i += 1) {
    const t = rand();
    const side = i % 2 ? 1 : -1;
    const papilla = new THREE.ConeGeometry(L * 0.014, L * 0.06, 4);
    papilla.translate(L * (0.35 - t * 0.7), L * (0.24 + rand() * 0.06), side * L * (0.08 + rand() * 0.08));
    parts.push(addSolidColor(papilla, species.accent));
  }
  for (let i = 0; i < 8; i += 1) {
    parts.push(addSolidColor(curveTube([
      [L * -0.4, L * 0.08, 0],
      [L * -0.46, L * 0.03, Math.sin(i) * L * 0.04],
      [L * -0.48, L * -0.01, Math.sin(i) * L * 0.06],
    ], L * 0.007, 4), species.fin));
  }
  return finishVertexMesh(parts);
}

function buildUrchin(species) {
  const L = species.length;
  const parts = [];
  parts.push(ellipsoid(L * 0.5, L * 0.35, L * 0.5, matrixAt([0, L * 0.3, 0]), species.body, { top: species.back, bottom: species.belly }));
  const rand = seededRandom(hashString(species.id));
  for (let i = 0; i < 110; i += 1) {
    const theta = rand() * PI2;
    const phi = Math.acos(1 - rand() * 2);
    const dir = new THREE.Vector3(Math.sin(phi) * Math.cos(theta), Math.cos(phi), Math.sin(phi) * Math.sin(theta));
    const base = dir.clone().multiply(new THREE.Vector3(L * 0.5, L * 0.35, L * 0.5)).add(new THREE.Vector3(0, L * 0.3, 0));
    const length = L * (0.28 + rand() * 0.38);
    const spine = new THREE.ConeGeometry(L * 0.012, length, 4);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    spine.applyMatrix4(new THREE.Matrix4().compose(base.clone().addScaledVector(dir, length * 0.45), q, new THREE.Vector3(1, 1, 1)));
    parts.push(addSolidColor(spine, i % 4 === 0 ? species.accent : species.back));
  }
  return finishVertexMesh(parts);
}

function buildWorm(species) {
  const L = species.length;
  const form = species.form;
  const parts = [];
  const segments = form === 'sipunculid' ? 9 : 18;
  const curve = [];
  for (let i = 0; i < segments; i += 1) {
    const t = i / (segments - 1);
    curve.push([
      -L * 0.45 + t * L * 0.9,
      L * 0.08 + Math.sin(t * 5.5) * L * 0.035,
      Math.sin(t * 3.7) * L * 0.03,
    ]);
  }
  for (let i = 0; i < segments; i += 1) {
    const t = i / (segments - 1);
    const r = form === 'sipunculid' ? L * (0.075 + Math.sin(t * Math.PI) * 0.013) : L * 0.035;
    const seg = ellipsoid(L * 0.06, r, r, matrixAt(curve[i], [0, 0, Math.sin(i) * 0.08]), i % 2 ? species.body : species.accent, { top: species.back, bottom: species.belly });
    parts.push(seg);
    if (form === 'worm') {
      for (const side of [-1, 1]) {
        const seta = new THREE.ConeGeometry(L * 0.005, L * 0.06, 4);
        seta.rotateZ(Math.PI / 2);
        seta.translate(curve[i][0], curve[i][1], side * r);
        parts.push(addSolidColor(seta, species.fin));
      }
    }
  }
  if (form === 'sipunculid') {
    // 吻部与触手冠
    parts.push(addSolidColor(curveTube([
      [L * 0.44, L * 0.08, 0],
      [L * 0.55, L * 0.13, 0],
      [L * 0.63, L * 0.1, 0],
    ], L * 0.045, 6), species.body));
    for (let i = 0; i < 10; i += 1) {
      const a = (i / 10) * PI2;
      parts.push(addSolidColor(curveTube([
        [L * 0.62, L * 0.1, 0],
        [L * 0.7, L * 0.16, Math.sin(a) * L * 0.04],
        [L * 0.76, L * 0.12, Math.cos(a) * L * 0.07],
      ], L * 0.005, 4), species.accent));
    }
  }
  return finishVertexMesh(parts);
}

function buildJellyfish(species) {
  const L = species.length;
  const parts = [];
  const points = [];
  const profile = [
    [0.02, 0], [0.16, 0.02], [0.3, 0.09], [0.38, 0.2], [0.34, 0.3], [0.2, 0.37], [0.05, 0.4],
  ];
  for (const [r, y] of profile) points.push(new THREE.Vector2(L * r, L * y));
  const bell = new THREE.LatheGeometry(points, 24);
  parts.push(addColorBy(bell, (c, x, y, z) => {
    const r = Math.hypot(x, z);
    c.copy(color(species.body)).lerp(color(species.back), Math.max(0, 0.42 - y / (L * 0.4)) * 0.4);
    if (r < L * 0.06) c.lerp(color(species.accent), 0.4);
  }));
  const rand = seededRandom(hashString(species.id));
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * PI2;
    const tentacle = curveTube([
      [Math.cos(a) * L * 0.2, L * 0.02, Math.sin(a) * L * 0.2],
      [Math.cos(a) * L * 0.27, -L * 0.25, Math.sin(a) * L * 0.27],
      [Math.cos(a + 0.3) * L * 0.38, -L * 0.55, Math.sin(a + 0.3) * L * 0.38],
    ], L * 0.006, 4);
    parts.push(addSolidColor(tentacle, species.accent));
  }
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * PI2;
    const arm = curveTube([
      [Math.cos(a) * L * 0.08, L * 0.03, Math.sin(a) * L * 0.08],
      [Math.cos(a) * L * 0.16, -L * 0.28, Math.sin(a) * L * 0.16],
      [Math.cos(a) * L * 0.2, -L * 0.5, Math.sin(a) * L * 0.2],
    ], L * 0.018, 5);
    parts.push(addSolidColor(arm, species.belly));
  }
  return finishVertexMesh(parts);
}

function createV2Geometry(species) {
  if (geometryCache.has(species.id)) return geometryCache.get(species.id);
  let geo;
  switch (species.kind) {
    case 'fish':
      geo = createFishGeometry(species);
      break;
    case 'shell':
      geo = ['conch', 'conchLong', 'whelk', 'spiral', 'spiralTall', 'slug'].includes(species.form)
        ? buildGastropod(species)
        : buildBivalve(species);
      break;
    case 'crustacean':
      if (['prawn', 'shrimp'].includes(species.form)) geo = buildShrimp(species);
      else if (species.form === 'mantis') geo = buildMantisShrimp(species);
      else if (['lobster', 'lobsterSmall', 'crayfish'].includes(species.form)) geo = buildLobster(species);
      else geo = buildCrab(species);
      break;
    case 'cephalopod':
      geo = species.form === 'squid' ? buildSquid(species) : species.form === 'cuttlefish' ? buildCuttlefish(species) : buildOctopus(species);
      break;
    case 'echinoderm':
      geo = species.form === 'starfish' ? buildStarfish(species) : species.form === 'urchin' ? buildUrchin(species) : buildSeaCucumber(species);
      break;
    case 'worm':
      geo = buildWorm(species);
      break;
    case 'jellyfish':
      geo = buildJellyfish(species);
      break;
    default:
      geo = createFishGeometry(species);
  }
  geometryCache.set(species.id, geo);
  return geo;
}

/**
 * 与旧版 createCreature 保持同样的返回约定：一个 Object3D。
 * 每个物种的所有结构合并为一个 Mesh，整塘 100 多种水产仍能维持较低 draw call。
 */
export function createV2Creature(species) {
  const group = new THREE.Group();
  const geo = createV2Geometry(species);
  const material = species.kind === 'fish'
    ? fishMaterial(species)
    : species.kind === 'jellyfish'
      ? jellyMaterial()
      : vertexMaterial();
  const mesh = new THREE.Mesh(geo, material);
  mesh.name = `${species.id}-mesh`;
  mesh.frustumCulled = true;
  if (species.kind === 'jellyfish') mesh.renderOrder = 2;
  group.add(mesh);
  group.userData.species = species;
  return group;
}

export function disposeV2Caches() {
  geometryCache.forEach((geo) => geo?.dispose?.());
  materialCache.forEach((mat) => mat?.dispose?.());
  textureCache.forEach((tex) => tex?.dispose?.());
  geometryCache.clear();
  materialCache.clear();
  textureCache.clear();
}
