import * as THREE from 'three';
import { SUN_DIRECTION } from './sun.js';

const SUN_DIR = SUN_DIRECTION.clone();

const skyVertex = /* glsl */ `
  varying vec3 vDirection;
  void main() {
    vDirection = normalize(position);
    vec4 clip = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    gl_Position = clip.xyww;
  }
`;

const skyFragment = /* glsl */ `
  uniform float uTime;
  uniform vec3 uSunDirection;
  varying vec3 vDirection;

  float hash21(vec2 p) {
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }

  float valueNoise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash21(i);
    float b = hash21(i + vec2(1.0, 0.0));
    float c = hash21(i + vec2(0.0, 1.0));
    float d = hash21(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  float fbm(vec2 p) {
    float value = 0.0;
    float amplitude = 0.5;
    mat2 rotate = mat2(0.84, 0.54, -0.54, 0.84);
    for (int i = 0; i < 4; i++) {
      value += amplitude * valueNoise(p);
      p = rotate * p * 2.03 + 17.1;
      amplitude *= 0.5;
    }
    return value;
  }

  void main() {
    vec3 dir = normalize(vDirection);
    float h = clamp(dir.y, -0.2, 1.0);

    vec3 zenith = vec3(0.08, 0.31, 0.66);
    vec3 upper = vec3(0.31, 0.57, 0.82);
    vec3 horizon = vec3(0.72, 0.85, 0.9);
    vec3 mist = vec3(0.66, 0.79, 0.72);

    vec3 col = mix(horizon, upper, smoothstep(-0.02, 0.34, h));
    col = mix(col, zenith, smoothstep(0.26, 0.86, h));
    col = mix(mist, col, smoothstep(-0.16, 0.018, h));

    float azimuth = atan(dir.z, dir.x);
    vec2 cloudUv = vec2(azimuth * 1.9 + uTime * 0.0015, h * 7.2);
    float cloudNoise = fbm(cloudUv * vec2(0.92, 1.7) + vec2(1.2, 5.1));
    cloudNoise += fbm(cloudUv * vec2(2.2, 3.0) + vec2(8.3, 0.3)) * 0.28;
    float band = smoothstep(0.015, 0.095, h) * (1.0 - smoothstep(0.42, 0.7, h));
    float clouds = smoothstep(0.51, 0.72, cloudNoise * 0.82 + 0.13) * band;
    clouds *= smoothstep(-0.35, 0.22, dir.x + 0.15);
    col = mix(col, vec3(1.0, 0.99, 0.95), clouds * 0.8);
    col = mix(col, vec3(0.58, 0.66, 0.72), clouds * smoothstep(0.16, 0.42, h) * 0.22);

    float sunDot = max(dot(dir, uSunDirection), 0.0);
    float halo = pow(sunDot, 7.0) * 0.22 + pow(sunDot, 26.0) * 0.3 + pow(sunDot, 160.0) * 0.55;
    col += vec3(1.0, 0.84, 0.55) * halo;
    float disc = smoothstep(0.99955, 0.99986, sunDot);
    col = mix(col, vec3(1.0, 0.96, 0.82), disc);

    // 天光里极淡的暖灰颗粒，避免大面积渐变出现色带
    float grain = hash21(gl_FragCoord.xy + uTime * 0.01);
    col += (grain - 0.5) * 0.012;

    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

function createCloudTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 220;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  for (let i = 0; i < 23; i += 1) {
    const x = 70 + Math.random() * 370;
    const y = 80 + Math.random() * 80;
    const rx = 30 + Math.random() * 85;
    const ry = 15 + Math.random() * 30;
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, ry / rx);
    const grd = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
    grd.addColorStop(0, 'rgba(255,240,217,.35)');
    grd.addColorStop(0.45, 'rgba(255,239,214,.18)');
    grd.addColorStop(1, 'rgba(255,239,214,0)');
    ctx.fillStyle = grd;
    ctx.beginPath();
    ctx.arc(0, 0, rx, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function mountainRing({ radius, baseHeight, peaks, color, seed = 1, opacity = 1 }) {
  const segments = 192;
  const positions = [];
  const indices = [];
  const phase = seed * 1.879;
  const peakCount = 19;
  const peakAngles = [];
  const peakHeights = [];
  for (let i = 0; i < peakCount; i += 1) {
    peakAngles.push(((i + 0.24 + Math.sin(i * 7.13 + seed) * 0.35) / peakCount) * Math.PI * 2);
    peakHeights.push(peaks * (0.42 + Math.abs(Math.sin(i * 3.77 + seed)) * 0.8));
  }

  for (let i = 0; i <= segments; i += 1) {
    const angle = (i / segments) * Math.PI * 2;
    let ridge = baseHeight + Math.sin(angle * 3.1 + phase) * peaks * 0.07;
    for (let p = 0; p < peakCount; p += 1) {
      let d = Math.abs(angle - peakAngles[p]);
      d = Math.min(d, Math.PI * 2 - d);
      const width = 0.19 + (p % 3) * 0.055;
      const falloff = Math.max(0, 1 - d / width);
      ridge += peakHeights[p] * falloff * falloff * (1.3 - falloff * 0.3);
    }
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius;
    positions.push(x, -4, z);
    positions.push(x, ridge, z);
    if (i < segments) {
      const k = i * 2;
      indices.push(k, k + 2, k + 1, k + 1, k + 2, k + 3);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  const material = new THREE.MeshBasicMaterial({
    color,
    side: THREE.DoubleSide,
    transparent: opacity < 1,
    opacity,
    fog: false,
    depthWrite: true,
  });
  const mesh = new THREE.Mesh(geo, material);
  mesh.renderOrder = -20;
  return mesh;
}

export function createSky({ mountains = true } = {}) {
  const group = new THREE.Group();
  group.name = 'sky';

  const skyMaterial = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uSunDirection: { value: SUN_DIR.clone() },
    },
    vertexShader: skyVertex,
    fragmentShader: skyFragment,
    side: THREE.BackSide,
    depthWrite: false,
    depthTest: false,
    fog: false,
    toneMapped: false,
  });
  const skyMesh = new THREE.Mesh(new THREE.SphereGeometry(320, 40, 24), skyMaterial);
  skyMesh.renderOrder = -100;
  skyMesh.frustumCulled = false;
  group.add(skyMesh);

  // 一层柔和太阳光晕，让水面的高光有一个来源
  const glowCanvas = document.createElement('canvas');
  glowCanvas.width = 256;
  glowCanvas.height = 256;
  const ctx = glowCanvas.getContext('2d');
  const grd = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  grd.addColorStop(0, 'rgba(255,251,225,.8)');
  grd.addColorStop(0.08, 'rgba(255,241,190,.36)');
  grd.addColorStop(0.32, 'rgba(255,227,159,.1)');
  grd.addColorStop(1, 'rgba(255,227,159,0)');
  ctx.fillStyle = grd;
  ctx.fillRect(0, 0, 256, 256);
  const glowTexture = new THREE.CanvasTexture(glowCanvas);
  glowTexture.colorSpace = THREE.SRGBColorSpace;
  const sunSprite = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTexture,
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthWrite: false,
    depthTest: true,
    opacity: 0.6,
    fog: false,
  }));
  sunSprite.scale.set(92, 92, 1);
  group.add(sunSprite);

  if (mountains) {
    const mountainGroup = new THREE.Group();
    mountainGroup.name = 'mountains';
    mountainGroup.add(mountainRing({ radius: 232, baseHeight: 9, peaks: 38, color: '#9fc0b4', seed: 2, opacity: 0.52 }));
    mountainGroup.add(mountainRing({ radius: 176, baseHeight: 7, peaks: 33, color: '#83aa95', seed: 5, opacity: 0.64 }));
    mountainGroup.add(mountainRing({ radius: 122, baseHeight: 4, peaks: 23, color: '#608a72', seed: 8, opacity: 0.76 }));
    group.add(mountainGroup);
  }

  const clouds = new THREE.Group();
  clouds.name = 'clouds';
  const cloudTexture = createCloudTexture();
  const cloudData = [
    [-90, 50, -150, 110, 38, 0.5],
    [80, 64, -180, 145, 48, 0.42],
    [160, 42, -100, 90, 33, 0.32],
    [-170, 40, -40, 100, 36, 0.26],
    [40, 76, -210, 150, 52, 0.34],
  ];
  for (const [x, y, z, sx, sy, opacity] of cloudData) {
    const mat = new THREE.SpriteMaterial({
      map: cloudTexture,
      transparent: true,
      opacity,
      depthWrite: false,
      depthTest: true,
      fog: false,
      color: new THREE.Color('#ffffff'),
    });
    const sprite = new THREE.Sprite(mat);
    sprite.position.set(x, y, z);
    sprite.scale.set(sx, sy, 1);
    clouds.add(sprite);
  }
  group.add(clouds);

  return {
    group,
    sunDirection: SUN_DIR.clone(),
    update(time, camera) {
      skyMaterial.uniforms.uTime.value = time;
      skyMesh.position.copy(camera.position);
      sunSprite.position.copy(camera.position).addScaledVector(SUN_DIR, 250);
      group.userData.cloudDrift = (group.userData.cloudDrift || 0) + 0.0008;
    },
  };
}
