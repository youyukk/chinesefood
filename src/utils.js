import * as THREE from 'three';

export const PI2 = Math.PI * 2;

export function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function damp(current, target, lambda, dt) {
  return lerp(current, target, 1 - Math.exp(-lambda * dt));
}

export function dampAngle(current, target, lambda, dt) {
  let delta = ((target - current + Math.PI) % PI2 + PI2) % PI2 - Math.PI;
  return current + delta * (1 - Math.exp(-lambda * dt));
}

export function smoothstep(min, max, value) {
  const x = clamp((value - min) / (max - min), 0, 1);
  return x * x * (3 - 2 * x);
}

export function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

export function easeInOutCubic(t) {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function formatTime(seconds) {
  const safe = Math.max(0, Math.ceil(seconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export class SeededRandom {
  constructor(seed = 0x51a7f00d) {
    this.state = seed >>> 0;
  }

  next() {
    this.state = (this.state * 1664525 + 1013904223) >>> 0;
    return this.state / 4294967296;
  }

  range(min, max) {
    return min + (max - min) * this.next();
  }

  pick(items) {
    return items[Math.floor(this.next() * items.length)];
  }
}

export const rand = (min, max) => min + Math.random() * (max - min);

export function makeCanvasTexture(width, height, draw, options = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  draw(ctx, width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = options.colorSpace ?? THREE.SRGBColorSpace;
  texture.wrapS = options.wrapS ?? THREE.ClampToEdgeWrapping;
  texture.wrapT = options.wrapT ?? THREE.ClampToEdgeWrapping;
  if (options.repeat) texture.repeat.set(options.repeat[0], options.repeat[1]);
  texture.anisotropy = options.anisotropy ?? 4;
  texture.needsUpdate = true;
  return texture;
}

export function createWoodTexture() {
  return makeCanvasTexture(512, 512, (ctx, w, h) => {
    const base = ctx.createLinearGradient(0, 0, w, h);
    base.addColorStop(0, '#73533a');
    base.addColorStop(0.46, '#8a6545');
    base.addColorStop(1, '#6a4b34');
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, w, h);

    // 木纹
    for (let i = 0; i < 180; i += 1) {
      const y = Math.random() * h;
      const alpha = 0.025 + Math.random() * 0.08;
      ctx.strokeStyle = Math.random() > 0.45 ? `rgba(38,24,15,${alpha})` : `rgba(239,210,164,${alpha * 0.7})`;
      ctx.lineWidth = 0.4 + Math.random() * 1.8;
      ctx.beginPath();
      for (let x = -10; x < w + 10; x += 9) {
        const yy = y + Math.sin(x * 0.025 + i) * 3.2 + Math.sin(x * 0.077 + i * 0.6) * 1.1;
        if (x === -10) ctx.moveTo(x, yy);
        else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }

    // 老木头上的斑驳
    for (let i = 0; i < 24; i += 1) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      const grd = ctx.createRadialGradient(x, y, 1, x, y, 9 + Math.random() * 35);
      grd.addColorStop(0, `rgba(39,26,17,${0.05 + Math.random() * 0.08})`);
      grd.addColorStop(1, 'rgba(39,26,17,0)');
      ctx.fillStyle = grd;
      ctx.fillRect(x - 50, y - 50, 100, 100);
    }
  }, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, repeat: [1, 3] });
}

export function createGroundTexture() {
  return makeCanvasTexture(512, 512, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#6f7f56');
    g.addColorStop(0.42, '#7e8960');
    g.addColorStop(0.7, '#6b7c54');
    g.addColorStop(1, '#77815b');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    for (let i = 0; i < 4600; i += 1) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      const r = 0.3 + Math.random() * 2.3;
      const colors = ['rgba(45,59,36,.12)', 'rgba(211,192,137,.1)', 'rgba(108,91,59,.11)', 'rgba(159,167,120,.09)'];
      ctx.fillStyle = colors[Math.floor(Math.random() * colors.length)];
      ctx.beginPath();
      ctx.arc(x, y, r, 0, PI2);
      ctx.fill();
    }

    // 细草纹理
    for (let i = 0; i < 500; i += 1) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      ctx.strokeStyle = `rgba(44,64,37,${0.05 + Math.random() * 0.09})`;
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 2, y - 6, x + (Math.random() - 0.5) * 6, y - 12);
      ctx.stroke();
    }
  }, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, repeat: [14, 14], anisotropy: 8 });
}

export function createSandTexture() {
  return makeCanvasTexture(512, 512, (ctx, w, h) => {
    const g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, '#ab9c7d');
    g.addColorStop(0.5, '#b9aa8a');
    g.addColorStop(1, '#a49677');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    for (let i = 0; i < 5000; i += 1) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      const shade = Math.random() > 0.5 ? '30,30,24' : '238,225,200';
      ctx.fillStyle = `rgba(${shade},${0.02 + Math.random() * 0.06})`;
      ctx.beginPath();
      ctx.arc(x, y, 0.4 + Math.random() * 2.2, 0, PI2);
      ctx.fill();
    }
    // 水下暗斑
    for (let i = 0; i < 40; i += 1) {
      const x = Math.random() * w;
      const y = Math.random() * h;
      const r = 10 + Math.random() * 60;
      const rg = ctx.createRadialGradient(x, y, 0, x, y, r);
      rg.addColorStop(0, 'rgba(73,83,57,.08)');
      rg.addColorStop(1, 'rgba(73,83,57,0)');
      ctx.fillStyle = rg;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, repeat: [7, 5], anisotropy: 8 });
}

export function createCausticTexture() {
  return makeCanvasTexture(512, 512, (ctx, w, h) => {
    ctx.clearRect(0, 0, w, h);
    ctx.lineCap = 'round';
    for (let i = 0; i < 55; i += 1) {
      ctx.strokeStyle = `rgba(239,250,228,${0.04 + Math.random() * 0.16})`;
      ctx.lineWidth = 0.6 + Math.random() * 2.2;
      const y = Math.random() * h;
      ctx.beginPath();
      for (let x = -30; x < w + 30; x += 6) {
        const yy = y + Math.sin(x * 0.033 + i * 1.7) * 14 + Math.sin(x * 0.082 + i) * 5;
        if (x === -30) ctx.moveTo(x, yy);
        else ctx.lineTo(x, yy);
      }
      ctx.stroke();
    }
    for (let i = 0; i < 32; i += 1) {
      ctx.strokeStyle = 'rgba(240,250,230,.07)';
      ctx.lineWidth = 1;
      const x = Math.random() * w;
      ctx.beginPath();
      for (let y = -20; y < h + 20; y += 7) {
        const xx = x + Math.sin(y * 0.04 + i) * 13;
        if (y === -20) ctx.moveTo(xx, y);
        else ctx.lineTo(xx, y);
      }
      ctx.stroke();
    }
  }, { wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, repeat: [2, 2] });
}

export function createSoftGlowTexture(color = [255, 231, 183]) {
  return makeCanvasTexture(128, 128, (ctx, w, h) => {
    const grd = ctx.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    grd.addColorStop(0, `rgba(${color[0]},${color[1]},${color[2]},1)`);
    grd.addColorStop(0.12, `rgba(${color[0]},${color[1]},${color[2]},.8)`);
    grd.addColorStop(0.4, `rgba(${color[0]},${color[1]},${color[2]},.16)`);
    grd.addColorStop(1, `rgba(${color[0]},${color[1]},${color[2]},0)`);
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, w, h);
  });
}

export function createMistTexture() {
  return makeCanvasTexture(256, 128, (ctx, w, h) => {
    const grd = ctx.createRadialGradient(w / 2, h / 2, 4, w / 2, h / 2, w / 2);
    grd.addColorStop(0, 'rgba(229,239,228,.55)');
    grd.addColorStop(0.4, 'rgba(229,239,228,.17)');
    grd.addColorStop(1, 'rgba(229,239,228,0)');
    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, w, h);
  });
}

export function makeTextSprite(text, options = {}) {
  const {
    fontSize = 52,
    font = '500 52px "Songti SC", "STSong", serif',
    color = '#f1dfb5',
    subColor = 'rgba(240,226,195,.7)',
    paddingX = 36,
    paddingY = 22,
    background = 'rgba(8,24,20,.72)',
    border = 'rgba(218,186,119,.32)',
    radius = 12,
    sub = '',
  } = options;
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  const labelFont = font.replace('52px', `${fontSize}px`);
  ctx.font = labelFont;
  const textWidth = ctx.measureText(text).width;
  const subFontSize = Math.max(16, Math.floor(fontSize * 0.34));
  ctx.font = `400 ${subFontSize}px "PingFang SC", sans-serif`;
  const subWidth = sub ? ctx.measureText(sub).width : 0;
  const width = Math.ceil(Math.max(textWidth, subWidth) + paddingX * 2);
  const height = Math.ceil(fontSize + (sub ? subFontSize + 8 : 0) + paddingY * 2);
  canvas.width = width;
  canvas.height = height;

  ctx.font = labelFont;
  ctx.fillStyle = background;
  ctx.beginPath();
  ctx.roundRect(0, 0, width, height, radius);
  ctx.fill();
  ctx.strokeStyle = border;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(text, width / 2, paddingY + fontSize / 2);
  if (sub) {
    ctx.fillStyle = subColor;
    ctx.font = `400 ${subFontSize}px "PingFang SC", sans-serif`;
    ctx.fillText(sub, width / 2, paddingY + fontSize + 5 + subFontSize / 2);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return { texture, width, height };
}

export function cylinderBetween(start, end, radius, material, radialSegments = 6) {
  const dir = new THREE.Vector3().subVectors(end, start);
  const length = dir.length();
  const geometry = new THREE.CylinderGeometry(radius * 0.78, radius, length, radialSegments, 1, false);
  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.copy(start).add(end).multiplyScalar(0.5);
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function makeEllipseRing(rx, rz, segments = 128, inset = 0) {
  const points = [];
  for (let i = 0; i < segments; i += 1) {
    const angle = (i / segments) * PI2;
    points.push(new THREE.Vector3(
      Math.cos(angle) * (rx + inset),
      0,
      Math.sin(angle) * (rz + inset),
    ));
  }
  return points;
}

export function createLatheBowl(points, material, segments = 24) {
  const lathe = new THREE.LatheGeometry(points.map(([x, y]) => new THREE.Vector2(x, y)), segments);
  return new THREE.Mesh(lathe, material);
}

export function randSign() {
  return Math.random() > 0.5 ? 1 : -1;
}
