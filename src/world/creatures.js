import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { PI2, makeCanvasTexture } from '../utils.js';

function mergeSafe(geos) {
  return mergeGeometries(geos.map((geo) => (geo.index ? geo.toNonIndexed() : geo)), false);
}

const geometryCache = new Map();
const materialCache = new Map();
const textureCache = new Map();

const FISH_SHAPES = {
  bass: { height: 0.31, width: 0.15, fin: 0.34, head: 0.34 },
  crucian: { height: 0.43, width: 0.19, fin: 0.3, head: 0.32 },
  bighead: { height: 0.37, width: 0.17, fin: 0.36, head: 0.3 },
};

function fishTexture(species) {
  if (textureCache.has(species.id)) return textureCache.get(species.id);
  const texture = makeCanvasTexture(512, 320, (ctx, w, h) => {
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, species.back);
    grad.addColorStop(0.38, species.body);
    grad.addColorStop(0.72, species.belly);
    grad.addColorStop(1, '#f6eee0');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // 鳞片
    ctx.globalAlpha = 0.16;
    for (let row = 0; row < 16; row += 1) {
      const y = 40 + row * 15;
      const offset = (row % 2) * 13;
      for (let col = 0; col < 30; col += 1) {
        const x = col * 26 + offset;
        ctx.strokeStyle = row > 8 ? '#e9dfc7' : '#263b3b';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(x, y, 10, 0.2, Math.PI - 0.2);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;

    if (species.id === 'bass') {
      ctx.fillStyle = 'rgba(31,47,47,.4)';
      for (let i = 0; i < 58; i += 1) {
        const x = Math.random() * w;
        const y = 20 + Math.random() * 120;
        ctx.beginPath();
        ctx.ellipse(x, y, 2 + Math.random() * 5, 1.5 + Math.random() * 3, Math.random(), 0, PI2);
        ctx.fill();
      }
      const stripe = ctx.createLinearGradient(0, 0, 0, h);
      stripe.addColorStop(0, 'rgba(24,39,38,.34)');
      stripe.addColorStop(0.18, 'rgba(24,39,38,0)');
      ctx.fillStyle = stripe;
      ctx.fillRect(0, 0, w, h * 0.35);
    }
    if (species.id === 'crucian') {
      ctx.fillStyle = 'rgba(169,136,70,.14)';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = 'rgba(69,80,53,.17)';
      for (let i = 0; i < 12; i += 1) {
        ctx.beginPath();
        ctx.moveTo(i * 44, 0);
        ctx.quadraticCurveTo(i * 44 + 15, h / 2, i * 44 - 8, h);
        ctx.stroke();
      }
    }
    if (species.id === 'bighead') {
      ctx.fillStyle = 'rgba(28,37,36,.44)';
      for (let i = 0; i < 45; i += 1) {
        const x = Math.random() * w;
        const y = Math.random() * 175;
        const r = 4 + Math.random() * 17;
        ctx.beginPath();
        ctx.ellipse(x, y, r, r * 0.55, Math.random() * PI2, 0, PI2);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(208,201,176,.14)';
      ctx.fillRect(0, h * 0.53, w, 5);
    }
  }, { wrapS: THREE.RepeatWrapping, wrapT: THREE.ClampToEdgeWrapping });
  textureCache.set(species.id, texture);
  return texture;
}

function fishBodyGeometry(length, shape) {
  const profile = [0.035, 0.34, 0.7, 0.94, 1, 0.94, 0.79, 0.58, 0.35, 0.15, 0.03];
  const rings = profile.length;
  const radial = 16;
  const positions = [];
  const uvs = [];
  const indices = [];
  const H = length * shape.height;
  const W = length * shape.width;

  for (let i = 0; i < rings; i += 1) {
    const t = i / (rings - 1);
    const x = length * (0.5 - t);
    for (let j = 0; j <= radial; j += 1) {
      const theta = (j / radial) * PI2;
      const sy = Math.sin(theta);
      const ry = (H / 2) * profile[i] * (sy > 0 ? 1 : 0.83);
      const rz = (W / 2) * profile[i];
      positions.push(x, sy * ry, Math.cos(theta) * rz);
      uvs.push(t, sy * 0.5 + 0.5);
      if (i < rings - 1 && j < radial) {
        const a = i * (radial + 1) + j;
        const b = a + 1;
        const c = a + radial + 1;
        const d = c + 1;
        indices.push(a, b, c, b, d, c);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

function finGeometry(length, shape) {
  const H = length * shape.height;
  const W = length * shape.width;
  const geos = [];
  const tailLen = length * 0.34;
  const tailH = H * 1.25;
  const tail = new THREE.Shape();
  tail.moveTo(0, 0);
  tail.lineTo(-tailLen * 0.52, tailH * 0.62);
  tail.lineTo(-tailLen, tailH * 0.38);
  tail.lineTo(-tailLen * 0.68, 0);
  tail.lineTo(-tailLen, -tailH * 0.38);
  tail.lineTo(-tailLen * 0.52, -tailH * 0.62);
  tail.closePath();
  const tailGeo = new THREE.ShapeGeometry(tail);
  tailGeo.translate(-length * 0.45, 0, 0);
  geos.push(tailGeo);

  const dorsal = new THREE.Shape();
  const dx = length * 0.45;
  dorsal.moveTo(-dx * 0.2, H * 0.37);
  dorsal.quadraticCurveTo(dx * 0.05, H * 1.02, dx * 0.36, H * 0.75);
  dorsal.lineTo(dx * 0.44, H * 0.35);
  dorsal.closePath();
  geos.push(new THREE.ShapeGeometry(dorsal));

  const anal = new THREE.Shape();
  anal.moveTo(-length * 0.3, -H * 0.32);
  anal.quadraticCurveTo(-length * 0.16, -H * 0.68, -length * 0.02, -H * 0.3);
  anal.closePath();
  geos.push(new THREE.ShapeGeometry(anal));

  const pectoral = new THREE.Shape();
  pectoral.moveTo(0, 0);
  pectoral.quadraticCurveTo(length * 0.16, H * 0.18, length * 0.05, -H * 0.38);
  pectoral.lineTo(-length * 0.07, -H * 0.06);
  pectoral.closePath();
  for (const side of [-1, 1]) {
    const fin = new THREE.ShapeGeometry(pectoral);
    fin.scale(1, 1, 1);
    fin.rotateY(side * 1.1);
    fin.rotateX(side * 0.28);
    fin.translate(length * 0.23, -H * 0.08, side * W * 0.38);
    geos.push(fin);
  }

  return { geometry: mergeSafe(geos), tail: null };
}

function eyesGeometry(eyePositions, radius) {
  const geos = [];
  for (const [x, y, z] of eyePositions) {
    const eye = new THREE.SphereGeometry(radius, 9, 7);
    eye.translate(x, y, z);
    geos.push(eye);
  }
  return mergeSafe(geos);
}

function finTexture(species) {
  const key = `fintex-${species.id}`;
  if (textureCache.has(key)) return textureCache.get(key);
  const texture = makeCanvasTexture(256, 256, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    const base = ctx.createLinearGradient(0, h, 0, 0);
    base.addColorStop(0, species.fin);
    base.addColorStop(0.6, species.fin);
    base.addColorStop(1, species.body);
    ctx.globalAlpha = 0.93;
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);
    ctx.globalCompositeOperation = 'destination-out';
    // 鳍条之间的空隙，让鳍在光里透出一点水色
    for (let i = 0; i < 9; i += 1) {
      ctx.strokeStyle = `rgba(0,0,0,${0.18 + Math.random() * 0.2})`;
      ctx.lineWidth = 1 + Math.random() * 2.4;
      ctx.beginPath();
      ctx.moveTo(w * (0.15 + i * 0.085), h);
      ctx.quadraticCurveTo(w * (0.25 + i * 0.065), h * 0.45, w * (0.08 + i * 0.1), h * 0.02);
      ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = 'rgba(238,226,200,.28)';
    ctx.lineWidth = 1;
    for (let i = 0; i < 8; i += 1) {
      ctx.beginPath();
      ctx.moveTo(w * (0.15 + i * 0.09), h);
      ctx.quadraticCurveTo(w * (0.22 + i * 0.07), h * 0.5, w * (0.08 + i * 0.105), h * 0.03);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(28,44,42,.14)';
    ctx.fillRect(0, 0, w, 7);
  });
  textureCache.set(key, texture);
  return texture;
}

function finMaterial(species) {
  const key = `fin-${species.id}`;
  if (materialCache.has(key)) return materialCache.get(key);
  const mat = new THREE.MeshStandardMaterial({
    map: finTexture(species),
    color: '#ffffff',
    roughness: 0.52,
    metalness: 0.03,
    transparent: true,
    opacity: 0.82,
    alphaTest: 0.03,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  materialCache.set(key, mat);
  return mat;
}

function bodyMaterial(species) {
  const key = `body-${species.id}`;
  if (materialCache.has(key)) return materialCache.get(key);
  const mat = new THREE.MeshStandardMaterial({
    map: fishTexture(species),
    color: '#ffffff',
    roughness: 0.3,
    metalness: 0.1,
    emissive: new THREE.Color(species.back).multiplyScalar(0.1),
    emissiveIntensity: 0.5,
  });
  materialCache.set(key, mat);
  return mat;
}

function eyeMaterial() {
  if (materialCache.has('eye')) return materialCache.get('eye');
  const mat = new THREE.MeshStandardMaterial({ color: '#0d1515', roughness: 0.14, metalness: 0.45 });
  materialCache.set('eye', mat);
  return mat;
}

function cloneGeo(geo) {
  return geo.clone();
}

function transformedGeo(geo, position, rotation, scale) {
  const dummy = new THREE.Object3D();
  dummy.position.set(position[0], position[1], position[2]);
  dummy.rotation.set(rotation[0], rotation[1], rotation[2]);
  dummy.scale.set(scale[0], scale[1], scale[2]);
  dummy.updateMatrix();
  return geo.clone().applyMatrix4(dummy.matrix);
}

function tubeBetween(start, end, radius, material, radial = 5) {
  const dir = new THREE.Vector3().subVectors(end, start);
  const length = dir.length();
  const geo = new THREE.CylinderGeometry(radius * 0.8, radius, length, radial, 1);
  const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  const mid = new THREE.Vector3().addVectors(start, end).multiplyScalar(0.5);
  const mat = new THREE.Matrix4().compose(mid, quat, new THREE.Vector3(1, 1, 1));
  geo.applyMatrix4(mat);
  return geo;
}

function createFish(species) {
  const group = new THREE.Group();
  const shape = FISH_SHAPES[species.id] || FISH_SHAPES.bass;
  const L = species.length;
  const H = L * shape.height;
  const W = L * shape.width;

  const body = new THREE.Mesh(fishBodyGeometry(L, shape), bodyMaterial(species));
  const fins = new THREE.Mesh(finGeometry(L, shape).geometry, finMaterial(species));
  const eyes = new THREE.Mesh(
    eyesGeometry([
      [L * shape.head, H * 0.12, W * 0.38],
      [L * shape.head, H * 0.12, -W * 0.38],
    ], Math.max(0.025, L * 0.034)),
    eyeMaterial(),
  );
  group.add(body, fins, eyes);
  return group;
}

function buildShrimpGeometry(species) {
  const L = species.length;
  const geos = [];
  const segments = 7;
  for (let i = 0; i < segments; i += 1) {
    const t = i / (segments - 1);
    const r = (1 - t * 0.52);
    const sphere = new THREE.SphereGeometry(1, 9, 6);
    sphere.scale(L * 0.1 * r, L * 0.07 * r, L * 0.078 * r);
    const x = L * (0.29 - t * 0.62);
    const y = L * (0.05 + Math.sin(t * Math.PI) * 0.04 - t * t * 0.08);
    geos.push(transformedGeo(sphere, [x, y, 0], [0, 0, -0.18 - t * 0.22], [1, 1, 1]));
  }

  // 额剑与尾扇
  const rostrum = new THREE.ConeGeometry(L * 0.025, L * 0.28, 6);
  rostrum.rotateZ(-Math.PI / 2);
  rostrum.translate(L * 0.43, L * 0.08, 0);
  geos.push(rostrum);

  for (const [angle, len] of [[-0.4, 0.18], [0, 0.22], [0.4, 0.18]]) {
    const fan = new THREE.CircleGeometry(L * len, 5);
    fan.scale(1, 0.38, 1);
    fan.rotateX(-Math.PI / 2);
    fan.rotateY(angle);
    fan.translate(-L * 0.36, L * 0.005, 0);
    geos.push(fan);
  }

  // 步足
  for (let i = 0; i < 4; i += 1) {
    const x = L * (0.2 - i * 0.1);
    for (const side of [-1, 1]) {
      const start = new THREE.Vector3(x, -L * 0.015, side * L * 0.035);
      const end = new THREE.Vector3(x - L * 0.035, -L * 0.13, side * L * 0.14);
      geos.push(tubeBetween(start, end, L * 0.007, species));
      const end2 = new THREE.Vector3(x - L * 0.05, -L * 0.16, side * L * 0.19);
      geos.push(tubeBetween(end, end2, L * 0.0045, species));
    }
  }

  return {
    body: mergeSafe(geos),
    eyes: eyesGeometry([
      [L * 0.29, L * 0.1, L * 0.075],
      [L * 0.29, L * 0.1, -L * 0.075],
    ], L * 0.028),
    antennae: (() => {
      const pts = [];
      for (const side of [-1, 1]) {
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(L * 0.43, L * 0.09, side * L * 0.025),
          new THREE.Vector3(L * 0.68, L * 0.18, side * L * 0.09),
          new THREE.Vector3(L * 0.92, L * 0.07, side * L * 0.17),
          new THREE.Vector3(L * 1.04, L * 0.18, side * L * 0.2),
        ]);
        const samples = curve.getPoints(8);
        for (let i = 0; i < samples.length - 1; i += 1) {
          pts.push(samples[i], samples[i + 1]);
        }
      }
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      return geo;
    })(),
  };
}

function crustaceanMaterial(species) {
  const key = `crust-${species.id}`;
  if (materialCache.has(key)) return materialCache.get(key);
  const mat = new THREE.MeshStandardMaterial({
    color: species.body,
    roughness: 0.46,
    metalness: 0.12,
    flatShading: false,
  });
  materialCache.set(key, mat);
  return mat;
}

function antennaMaterial(species) {
  const key = `antenna-${species.id}`;
  if (materialCache.has(key)) return materialCache.get(key);
  const mat = new THREE.LineBasicMaterial({ color: species.back, transparent: true, opacity: 0.7 });
  materialCache.set(key, mat);
  return mat;
}

function createShrimp(species) {
  if (!geometryCache.has('shrimp')) geometryCache.set('shrimp', buildShrimpGeometry(species));
  const geo = geometryCache.get('shrimp');
  const group = new THREE.Group();
  const body = new THREE.Mesh(geo.body, crustaceanMaterial(species));
  const eyes = new THREE.Mesh(geo.eyes, eyeMaterial());
  const antennae = new THREE.LineSegments(geo.antennae, antennaMaterial(species));
  group.add(body, antennae, eyes);
  return group;
}

function buildCrabGeometry(species) {
  const L = species.length;
  const geos = [];
  const shell = new THREE.SphereGeometry(1, 16, 8, 0, PI2, 0, Math.PI * 0.62);
  shell.scale(L * 0.45, L * 0.22, L * 0.32);
  shell.translate(0, L * 0.04, 0);
  geos.push(shell);
  // 甲壳前缘的小齿
  for (let i = 0; i < 5; i += 1) {
    const a = -0.7 + i * 0.35;
    const spike = new THREE.ConeGeometry(L * 0.035, L * 0.12, 4);
    spike.rotateZ(-Math.PI / 2);
    spike.translate(L * 0.4, L * 0.04, Math.sin(a) * L * 0.16);
    geos.push(spike);
  }
  // 八条步足
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i += 1) {
      const x = L * (0.13 - i * 0.13);
      const z = side * L * 0.25;
      const start = new THREE.Vector3(x, L * 0.03, z);
      const knee = new THREE.Vector3(x - L * 0.04, L * 0.12, z + side * L * 0.24);
      const end = new THREE.Vector3(x - L * 0.1, -L * 0.03, z + side * L * 0.38);
      geos.push(tubeBetween(start, knee, L * 0.032, species));
      geos.push(tubeBetween(knee, end, L * 0.024, species));
    }
    // 大螯
    const shoulder = new THREE.Vector3(L * 0.26, L * 0.06, side * L * 0.18);
    const elbow = new THREE.Vector3(L * 0.46, L * 0.12, side * L * 0.28);
    geos.push(tubeBetween(shoulder, elbow, L * 0.038, species));
    const claw = new THREE.SphereGeometry(L * 0.1, 9, 6);
    claw.scale(1.3, 0.7, 0.75);
    claw.translate(L * 0.55, L * 0.12, side * L * 0.29);
    geos.push(claw);
    const pincer = new THREE.ConeGeometry(L * 0.045, L * 0.22, 5);
    pincer.rotateZ(-Math.PI / 2.2);
    pincer.translate(L * 0.64, L * 0.16, side * L * 0.29);
    geos.push(pincer);
  }
  // 眼柄
  for (const side of [-1, 1]) {
    geos.push(tubeBetween(
      new THREE.Vector3(L * 0.27, L * 0.14, side * L * 0.09),
      new THREE.Vector3(L * 0.34, L * 0.25, side * L * 0.09),
      L * 0.018,
      species,
    ));
  }
  return {
    body: mergeSafe(geos),
    eyes: eyesGeometry([
      [L * 0.34, L * 0.255, L * 0.09],
      [L * 0.34, L * 0.255, -L * 0.09],
    ], L * 0.035),
  };
}

function createCrab(species) {
  if (!geometryCache.has('crab')) geometryCache.set('crab', buildCrabGeometry(species));
  const geo = geometryCache.get('crab');
  const group = new THREE.Group();
  group.add(new THREE.Mesh(geo.body, crustaceanMaterial(species)));
  group.add(new THREE.Mesh(geo.eyes, eyeMaterial()));
  return group;
}

function buildSquidGeometry(species) {
  const L = species.length;
  const geos = [];
  const mantle = new THREE.ConeGeometry(L * 0.17, L * 0.62, 12);
  mantle.rotateZ(Math.PI / 2);
  mantle.translate(-L * 0.1, 0, 0);
  geos.push(mantle);
  const head = new THREE.SphereGeometry(L * 0.15, 12, 8);
  head.scale(0.9, 0.8, 1);
  head.translate(L * 0.25, 0, 0);
  geos.push(head);
  for (let i = 0; i < 8; i += 1) {
    const a = (i / 8) * PI2;
    const start = new THREE.Vector3(L * 0.28, Math.cos(a) * L * 0.055, Math.sin(a) * L * 0.07);
    const mid = new THREE.Vector3(L * 0.53, Math.cos(a) * L * 0.09, Math.sin(a) * L * 0.12);
    const end = new THREE.Vector3(L * 0.74, Math.cos(a) * L * 0.04 - L * 0.02, Math.sin(a) * L * 0.18);
    geos.push(tubeBetween(start, mid, L * 0.012, species, 4));
    geos.push(tubeBetween(mid, end, L * 0.008, species, 4));
  }
  return {
    body: mergeSafe(geos),
    eyes: eyesGeometry([
      [L * 0.28, L * 0.055, L * 0.105],
      [L * 0.28, L * 0.055, -L * 0.105],
    ], L * 0.038),
  };
}

function createSquid(species) {
  if (!geometryCache.has('squid')) geometryCache.set('squid', buildSquidGeometry(species));
  const geo = geometryCache.get('squid');
  const group = new THREE.Group();
  group.add(new THREE.Mesh(geo.body, crustaceanMaterial(species)));
  group.add(new THREE.Mesh(geo.eyes, eyeMaterial()));
  const finShape = new THREE.Shape();
  finShape.moveTo(0, 0);
  finShape.quadraticCurveTo(-0.32, 0.18, -0.46, 0.02);
  finShape.quadraticCurveTo(-0.34, -0.18, 0, 0);
  const fin = new THREE.Mesh(new THREE.ShapeGeometry(finShape), finMaterial(species));
  fin.position.set(-species.length * 0.27, 0, 0);
  fin.rotation.x = -Math.PI / 2;
  fin.scale.set(1, 1, 1);
  group.add(fin);
  return group;
}

function buildMantisGeometry(species) {
  const L = species.length;
  const geos = [];
  for (let i = 0; i < 9; i += 1) {
    const t = i / 8;
    const seg = new THREE.SphereGeometry(1, 8, 6);
    const r = 1 - t * 0.68;
    seg.scale(L * 0.075 * r, L * 0.06 * r, L * 0.07 * r);
    geos.push(transformedGeo(seg, [L * (0.38 - t * 0.75), 0, 0], [0, 0, 0], [1, 1, 1]));
  }
  // 尾扇
  for (const angle of [-0.45, 0, 0.45]) {
    const tailShape = new THREE.Shape();
    tailShape.moveTo(0, 0);
    tailShape.lineTo(-L * 0.16, L * 0.11);
    tailShape.lineTo(-L * 0.21, 0);
    tailShape.lineTo(-L * 0.16, -L * 0.11);
    tailShape.closePath();
    const fan = new THREE.ShapeGeometry(tailShape);
    fan.rotateX(-Math.PI / 2);
    fan.rotateY(angle);
    fan.translate(-L * 0.35, 0, 0);
    geos.push(fan);
  }
  // 步足与捕肢
  for (const side of [-1, 1]) {
    for (let i = 0; i < 3; i += 1) {
      const x = L * (0.1 - i * 0.13);
      geos.push(tubeBetween(
        new THREE.Vector3(x, 0, side * L * 0.04),
        new THREE.Vector3(x - L * 0.05, -L * 0.1, side * L * 0.16),
        L * 0.01,
        species,
      ));
    }
    geos.push(tubeBetween(
      new THREE.Vector3(L * 0.28, 0, side * L * 0.05),
      new THREE.Vector3(L * 0.43, L * 0.08, side * L * 0.12),
      L * 0.025,
      species,
    ));
    const club = new THREE.SphereGeometry(1, 8, 6);
    club.scale(L * 0.07, L * 0.035, L * 0.045);
    club.translate(L * 0.49, L * 0.1, side * L * 0.15);
    geos.push(club);
    for (let k = 0; k < 3; k += 1) {
      const spike = new THREE.ConeGeometry(L * 0.012, L * 0.09, 4);
      spike.rotateZ(-Math.PI / 2);
      spike.translate(L * (0.5 + k * 0.03), L * 0.1, side * L * (0.18 + k * 0.015));
      geos.push(spike);
    }
  }
  return {
    body: mergeSafe(geos),
    eyes: eyesGeometry([
      [L * 0.36, L * 0.03, L * 0.07],
      [L * 0.36, L * 0.03, -L * 0.07],
    ], L * 0.035),
  };
}

function createMantis(species) {
  if (!geometryCache.has('mantis')) geometryCache.set('mantis', buildMantisGeometry(species));
  const geo = geometryCache.get('mantis');
  const group = new THREE.Group();
  group.add(new THREE.Mesh(geo.body, crustaceanMaterial(species)));
  group.add(new THREE.Mesh(geo.eyes, eyeMaterial()));
  return group;
}

function shellTexture(species) {
  const key = `shell-${species.id}`;
  if (textureCache.has(key)) return textureCache.get(key);
  const texture = makeCanvasTexture(512, 512, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, species.belly);
    g.addColorStop(0.55, species.body);
    g.addColorStop(1, species.back);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.translate(w / 2, h * 0.92);
    if (species.id === 'scallop') {
      for (let i = -10; i <= 10; i += 1) {
        const angle = (i / 10) * 1.05;
        ctx.strokeStyle = i % 2 === 0 ? 'rgba(88,67,39,.3)' : 'rgba(255,248,225,.28)';
        ctx.lineWidth = 2 + Math.abs(i) * 0.25;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.sin(angle) * 440, -Math.cos(angle) * 440);
        ctx.stroke();
      }
      for (let r = 50; r < 460; r += 34) {
        ctx.strokeStyle = 'rgba(92,72,42,.16)';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(0, 0, r, -1.1, 1.1);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(132,93,45,.22)';
      for (let i = 0; i < 90; i += 1) {
        ctx.beginPath();
        ctx.arc(Math.random() * 440 - 220, -Math.random() * 380, 1 + Math.random() * 5, 0, PI2);
        ctx.fill();
      }
    } else {
      for (let i = 0; i < 7; i += 1) {
        ctx.strokeStyle = `rgba(83,65,42,${0.16 + i * 0.02})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(0, -250, 190 + i * 16, 65 + i * 7, 0, 0, PI2);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(139,109,71,.2)';
      for (let i = 0; i < 120; i += 1) {
        ctx.beginPath();
        ctx.arc(Math.random() * 460 - 230, -Math.random() * 430, 1 + Math.random() * 4.5, 0, PI2);
        ctx.fill();
      }
    }
  });
  textureCache.set(key, texture);
  return texture;
}

function shellMaterial(species) {
  const key = `shell-mat-${species.id}`;
  if (materialCache.has(key)) return materialCache.get(key);
  const mat = new THREE.MeshStandardMaterial({
    map: shellTexture(species),
    color: '#ffffff',
    roughness: 0.52,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });
  materialCache.set(key, mat);
  return mat;
}

function scallopGeometry(species) {
  const size = species.length * 1.05;
  const buildValve = (flip) => {
    const positions = [];
    const uvs = [];
    const indices = [];
    const rings = 6;
    const segments = 18;
    for (let ri = 0; ri <= rings; ri += 1) {
      const rt = ri / rings;
      for (let si = 0; si <= segments; si += 1) {
        const a = -1.04 + (si / segments) * 2.08;
        const r = 0.12 + rt * 0.88;
        const x = Math.sin(a) * r * size;
        const z = Math.cos(a) * r * size * 0.82 - size * 0.12;
        const rib = Math.sin(a * 10.5) * 0.012 * rt;
        const y = (flip ? -1 : 1) * (0.02 + Math.pow(rt, 1.5) * 0.2 + rib) + 0.06;
        positions.push(x, y, z);
        uvs.push(si / segments, rt);
        if (ri < rings && si < segments) {
          const p = ri * (segments + 1) + si;
          const q = p + 1;
          const u = p + segments + 1;
          const v = u + 1;
          if (flip) indices.push(p, q, u, q, v, u);
          else indices.push(p, u, q, q, u, v);
        }
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  };

  const top = buildValve(false);
  const bottom = buildValve(true);
  bottom.translate(0, -0.085, 0);
  const hinge = new THREE.SphereGeometry(size * 0.06, 6, 4);
  hinge.translate(0, 0.05, -size * 0.1);
  return mergeSafe([top, bottom, hinge]);
}

function clamGeometry(species) {
  const size = species.length;
  const geos = [];
  for (const flip of [1, -1]) {
    const geo = new THREE.SphereGeometry(1, 14, 7, 0, PI2, 0, Math.PI * 0.5);
    geo.scale(size * 0.72, size * 0.32, size * 0.53);
    if (flip < 0) geo.rotateX(Math.PI);
    geo.translate(0, size * 0.28, 0);
    geos.push(geo);
  }
  const line = new THREE.SphereGeometry(1, 8, 4);
  line.scale(size * 0.65, size * 0.018, size * 0.47);
  line.translate(0, size * 0.3, 0);
  geos.push(line);
  return mergeSafe(geos);
}

function createScallop(species) {
  if (!geometryCache.has('scallop')) geometryCache.set('scallop', scallopGeometry(species));
  const group = new THREE.Group();
  const shell = new THREE.Mesh(geometryCache.get('scallop'), shellMaterial(species));
  group.add(shell);
  return group;
}

function createClam(species) {
  if (!geometryCache.has('clam')) geometryCache.set('clam', clamGeometry(species));
  const group = new THREE.Group();
  const shell = new THREE.Mesh(geometryCache.get('clam'), shellMaterial(species));
  group.add(shell);
  return group;
}

/**
 * 根据 species 生成可放进场景的水产模型。
 * 除鱼类外，各部分都合并为 1~3 个 draw call，保证手机端也能游起来。
 */
export function createCreature(species) {
  switch (species.kind) {
    case 'fish':
      return createFish(species);
    case 'crustacean':
      if (species.id === 'mantis') return createMantis(species);
      if (species.id === 'crab') return createCrab(species);
      return createShrimp(species);
    case 'cephalopod':
      return createSquid(species);
    case 'shell':
      if (species.id === 'scallop') return createScallop(species);
      return createClam(species);
    default:
      return createFish(species);
  }
}

export function disposeCreatureCaches() {
  geometryCache.forEach((geo) => geo?.dispose?.());
  materialCache.forEach((mat) => mat?.dispose?.());
  textureCache.forEach((tex) => tex?.dispose?.());
  geometryCache.clear();
  materialCache.clear();
  textureCache.clear();
}
