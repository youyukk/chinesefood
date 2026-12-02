import * as THREE from 'three';
import { LAYOUT } from './layout.js';
import { SUN_DIRECTION } from './sun.js';

const vertexShader = /* glsl */ `
  uniform float uTime;
  varying vec3 vWorldPos;
  varying vec3 vWaveNormal;
  varying vec2 vUv;

  void main() {
    vec3 p = position;
    float t = uTime;

    float h =
      sin(p.x * 0.38 + t * 0.82) * 0.055 +
      sin(p.y * 0.52 - t * 0.63) * 0.038 +
      sin((p.x + p.y) * 0.23 + t * 0.42) * 0.058 +
      sin((p.x * 0.87 - p.y * 0.44) + t * 0.97) * 0.015;

    float hx =
      cos(p.x * 0.38 + t * 0.82) * 0.055 * 0.38 +
      cos((p.x + p.y) * 0.23 + t * 0.42) * 0.058 * 0.23 +
      cos((p.x * 0.87 - p.y * 0.44) + t * 0.97) * 0.015 * 0.87;

    float hz =
      cos(p.y * 0.52 - t * 0.63) * 0.038 * 0.52 +
      cos((p.x + p.y) * 0.23 + t * 0.42) * 0.058 * 0.23 -
      cos((p.x * 0.87 - p.y * 0.44) + t * 0.97) * 0.015 * 0.44;

    p.y += h;

    vec4 world = modelMatrix * vec4(p, 1.0);
    vWorldPos = world.xyz;
    vWaveNormal = normalize(vec3(-hx * 4.0, 1.0, -hz * 4.0));
    vUv = uv;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`;

const fragmentShader = /* glsl */ `
  uniform float uTime;
  uniform vec3 uDeepColor;
  uniform vec3 uShallowColor;
  uniform vec3 uSkyColor;
  uniform vec3 uHorizonColor;
  uniform vec3 uSunDirection;
  uniform vec3 uSunColor;
  uniform vec3 uFogColor;
  uniform float uFogDensity;
  uniform float uPondRx;
  uniform float uPondRz;

  varying vec3 vWorldPos;
  varying vec3 vWaveNormal;
  varying vec2 vUv;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  void main() {
    vec2 p = vWorldPos.xz;
    vec3 viewDir = normalize(cameraPosition - vWorldPos);
    vec3 normal = normalize(vWaveNormal);

    // 细小的第二层波纹，使高光不呆板
    float micro =
      sin(p.x * 2.4 + uTime * 1.4) *
      sin(p.y * 2.1 - uTime * 1.1) *
      sin((p.x - p.y) * 1.3 + uTime * 0.7);
    normal = normalize(normal + vec3(micro * 0.014, 0.0, micro * 0.011));

    float fresnel = pow(1.0 - clamp(dot(viewDir, normal), 0.0, 1.0), 3.3);
    float edge = smoothstep(0.72, 0.99, length(vec2(p.x / uPondRx, p.y / uPondRz)));
    float shallow = smoothstep(0.2, 0.96, edge);

    vec3 water = mix(uDeepColor, uShallowColor, shallow * 0.85 + fresnel * 0.08);
    vec3 reflection = mix(uHorizonColor, uSkyColor, smoothstep(0.08, 0.76, normal.y));
    // 即使垂直看下去，也保留一层很薄的天空色，让水面和青草区分开。
    water = mix(water, reflection, 0.14 + fresnel * 0.3);

    // 顺光的金色碎光 + 一片柔和的太阳倒影
    vec3 reflectedSun = reflect(-viewDir, normal);
    float spec = pow(max(dot(reflectedSun, normalize(uSunDirection)), 0.0), 96.0);
    float broadGlow = pow(max(dot(reflectedSun, normalize(uSunDirection)), 0.0), 12.0);
    // 细碎金鳞：用连续的波峰做微光，避免网格状白色斑点。
    float shimmer =
      sin(p.x * 1.55 + uTime * 0.9 + sin(p.y * 0.42)) *
      sin(p.y * 2.1 - uTime * 0.7) *
      sin((p.x - p.y) * 1.3 + uTime * 0.45);
    float glint = smoothstep(0.58, 0.98, shimmer) * smoothstep(0.2, 0.9, fresnel + broadGlow);
    water += uSunColor * spec * 0.5;
    water += uSunColor * broadGlow * 0.06;
    water += uSunColor * glint * 0.16;

    // 岸边泛起的一线浅色水沫
    float foamLine = smoothstep(0.955, 1.0, edge) * (0.42 + 0.16 * sin(p.x * 2.1 + p.y * 1.8 + uTime * 1.2));
    water = mix(water, vec3(0.58, 0.68, 0.57), foamLine * 0.22);

    // 水下一点暗部，让鱼有水层深度
    float deepPatch = smoothstep(0.42, 0.0, length(vec2(p.x / uPondRx, p.y / uPondRz)));
    water *= 0.93 + deepPatch * 0.035;

    float alpha = mix(0.57, 0.73, fresnel);
    alpha += foamLine * 0.16;

    float fogDepth = length(cameraPosition - vWorldPos);
    float fog = 1.0 - exp(-uFogDensity * uFogDensity * fogDepth * fogDepth);
    water = mix(water, uFogColor, fog * 0.58);

    gl_FragColor = vec4(water, alpha);
    // 水面保留自己的颜色关系，不再被整体 ACES 压成灰绿。
    #include <colorspace_fragment>
  }
`;

function makeWaterGeometry(rx, rz, rings = 40, segments = 128) {
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let ri = 0; ri <= rings; ri += 1) {
    const r = ri / rings;
    for (let si = 0; si < segments; si += 1) {
      const angle = (si / segments) * Math.PI * 2;
      const x = Math.cos(angle) * rx * r;
      const z = Math.sin(angle) * rz * r;
      positions.push(x, 0, z);
      uvs.push(x / (rx * 2) + 0.5, z / (rz * 2) + 0.5);
    }
  }

  for (let ri = 0; ri < rings; ri += 1) {
    for (let si = 0; si < segments; si += 1) {
      const a = ri * segments + si;
      const b = ri * segments + ((si + 1) % segments);
      const c = (ri + 1) * segments + si;
      const d = (ri + 1) * segments + ((si + 1) % segments);
      indices.push(a, c, b, b, c, d);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  geometry.computeBoundingSphere();
  return geometry;
}

export function createWater({ isMobile = false } = {}) {
  const geometry = makeWaterGeometry(
    LAYOUT.pond.rx,
    LAYOUT.pond.rz,
    isMobile ? 26 : 42,
    isMobile ? 88 : 144,
  );

  const uniforms = {
    uTime: { value: 0 },
    uDeepColor: { value: new THREE.Color('#0d4f68') },
    uShallowColor: { value: new THREE.Color('#3f8fa2') },
    uSkyColor: { value: new THREE.Color('#9fd2e6') },
    uHorizonColor: { value: new THREE.Color('#cfe4e1') },
    uSunDirection: { value: SUN_DIRECTION.clone() },
    uSunColor: { value: new THREE.Color('#fff4cf') },
    uFogColor: { value: new THREE.Color('#bed8cf') },
    uFogDensity: { value: 0.0038 },
    uPondRx: { value: LAYOUT.pond.rx },
    uPondRz: { value: LAYOUT.pond.rz },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: true,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.position.y = LAYOUT.waterY;
  mesh.renderOrder = 4;
  mesh.frustumCulled = false;
  mesh.name = 'pond-water';

  mesh.userData.update = (time) => {
    uniforms.uTime.value = time;
  };
  mesh.userData.uniforms = uniforms;
  return mesh;
}
