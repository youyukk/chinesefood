import * as THREE from 'three';
import { LAYOUT } from './layout.js';
import {
  PI2,
  SeededRandom,
  createMistTexture,
  createSoftGlowTexture,
  rand,
} from '../utils.js';

class RippleSystem {
  constructor(scene) {
    this.group = new THREE.Group();
    this.group.name = 'water-ripples';
    this.pool = [];
    const geo = new THREE.RingGeometry(0.74, 0.81, 40);
    geo.rotateX(-Math.PI / 2);
    for (let i = 0; i < 20; i += 1) {
      const mat = new THREE.MeshBasicMaterial({
        color: '#e8d4a0',
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.visible = false;
      mesh.renderOrder = 7;
      this.group.add(mesh);
      this.pool.push({
        mesh,
        age: 0,
        life: 1,
        startScale: 0.3,
        endScale: 2.6,
        active: false,
      });
    }
    scene.add(this.group);
  }

  spawn(x, z, { color = '#e8d4a0', scale = 1, life = 1.4, opacity = 0.6, delay = 0 } = {}) {
    const slot = this.pool.find((item) => !item.active);
    if (!slot) return;
    slot.active = true;
    slot.age = -delay;
    slot.life = life;
    slot.startScale = 0.3 * scale;
    slot.endScale = 2.6 * scale;
    slot.opacity = opacity;
    slot.mesh.position.set(x, LAYOUT.waterY + 0.035, z);
    slot.mesh.scale.setScalar(slot.startScale);
    slot.mesh.material.color.set(color);
    slot.mesh.material.opacity = 0;
    slot.mesh.visible = false;
  }

  update(dt) {
    for (const slot of this.pool) {
      if (!slot.active) continue;
      slot.age += dt;
      if (slot.age < 0) continue;
      slot.mesh.visible = true;
      const t = Math.min(1, slot.age / slot.life);
      const ease = 1 - Math.pow(1 - t, 2.2);
      const scale = slot.startScale + (slot.endScale - slot.startScale) * ease;
      slot.mesh.scale.setScalar(scale);
      slot.mesh.material.opacity = slot.opacity * Math.sin(Math.min(1, t) * Math.PI) * (1 - t * 0.3);
      if (t >= 1) {
        slot.active = false;
        slot.mesh.visible = false;
      }
    }
  }
}

class SplashSystem {
  constructor(scene) {
    this.count = 140;
    this.cursor = 0;
    this.velocities = new Float32Array(this.count * 3);
    this.life = new Float32Array(this.count);
    this.maxLife = new Float32Array(this.count);
    const positions = new Float32Array(this.count * 3);
    positions.fill(-999);
    const colors = new Float32Array(this.count * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const texture = createSoftGlowTexture([215, 239, 235]);
    const mat = new THREE.PointsMaterial({
      map: texture,
      size: 0.16,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      vertexColors: true,
      blending: THREE.AdditiveBlending,
      sizeAttenuation: true,
    });
    this.points = new THREE.Points(geo, mat);
    this.points.frustumCulled = false;
    this.points.renderOrder = 8;
    this.positions = positions;
    this.colors = colors;
    this.geo = geo;
    scene.add(this.points);
  }

  burst(x, z, count = 22, color = new THREE.Color('#d8eee8'), power = 1) {
    for (let i = 0; i < count; i += 1) {
      const idx = this.cursor;
      this.cursor = (this.cursor + 1) % this.count;
      const p = idx * 3;
      this.positions[p] = x + rand(-0.12, 0.12);
      this.positions[p + 1] = LAYOUT.waterY + rand(0.01, 0.08);
      this.positions[p + 2] = z + rand(-0.12, 0.12);
      this.velocities[p] = rand(-1.25, 1.25) * power;
      this.velocities[p + 1] = rand(1.6, 3.2) * power;
      this.velocities[p + 2] = rand(-1.25, 1.25) * power;
      this.life[idx] = rand(0.45, 0.9);
      this.maxLife[idx] = this.life[idx];
      this.colors[p] = color.r;
      this.colors[p + 1] = color.g;
      this.colors[p + 2] = color.b;
    }
    this.geo.attributes.position.needsUpdate = true;
    this.geo.attributes.color.needsUpdate = true;
  }

  update(dt) {
    let dirty = false;
    for (let i = 0; i < this.count; i += 1) {
      if (this.life[i] <= 0) continue;
      this.life[i] -= dt;
      const p = i * 3;
      if (this.life[i] <= 0) {
        this.positions[p + 1] = -999;
        dirty = true;
        continue;
      }
      this.velocities[p + 1] -= 8.8 * dt;
      this.positions[p] += this.velocities[p] * dt;
      this.positions[p + 1] += this.velocities[p + 1] * dt;
      this.positions[p + 2] += this.velocities[p + 2] * dt;
      if (this.positions[p + 1] < LAYOUT.waterY - 0.02) {
        this.positions[p + 1] = -999;
        this.life[i] = 0;
      }
      dirty = true;
    }
    if (dirty) this.geo.attributes.position.needsUpdate = true;
  }
}

function makeBird() {
  const bird = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: '#3f4a42', side: THREE.DoubleSide, fog: true });
  const wingGeo = new THREE.BufferGeometry();
  wingGeo.setAttribute('position', new THREE.Float32BufferAttribute([
    0, 0, 0, 1.2, 0.15, -0.12, 0.8, 0.03, 0.24,
  ], 3));
  wingGeo.computeVertexNormals();
  const left = new THREE.Mesh(wingGeo, mat);
  left.scale.x = -1;
  const right = new THREE.Mesh(wingGeo, mat);
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.13, 6, 4), mat);
  body.scale.set(1.5, 0.75, 0.75);
  bird.add(left, right, body);
  bird.userData.left = left;
  bird.userData.right = right;
  bird.scale.setScalar(0.35);
  return bird;
}

function createBirds() {
  const group = new THREE.Group();
  group.name = 'birds';
  const rng = new SeededRandom(0x9112d);
  const birds = [];
  const paths = [
    { cx: -8, cz: -34, rx: 36, rz: 17, y: 28, speed: 0.035, offset: 0.1 },
    { cx: -20, cz: -15, rx: 47, rz: 25, y: 23, speed: 0.028, offset: 2.2 },
    { cx: 18, cz: -25, rx: 28, rz: 18, y: 31, speed: 0.042, offset: 4.1 },
    { cx: 5, cz: 5, rx: 54, rz: 33, y: 35, speed: 0.021, offset: 1.3 },
  ];
  for (const path of paths) {
    const bird = makeBird();
    bird.userData.path = path;
    bird.userData.flapPhase = rng.range(0, PI2);
    group.add(bird);
    birds.push(bird);
  }
  return {
    group,
    update(time) {
      for (const bird of birds) {
        const p = bird.userData.path;
        const a = time * p.speed + p.offset;
        bird.position.set(p.cx + Math.cos(a) * p.rx, p.y + Math.sin(a * 2.3) * 1.2, p.cz + Math.sin(a) * p.rz);
        const dx = -Math.sin(a) * p.rx;
        const dz = Math.cos(a) * p.rz;
        bird.rotation.y = Math.atan2(-dz, dx);
        const flap = Math.sin(time * 4.4 + bird.userData.flapPhase) * 0.6;
        bird.userData.left.rotation.z = flap;
        bird.userData.right.rotation.z = -flap;
      }
    },
  };
}

function createDragonflies() {
  const group = new THREE.Group();
  group.name = 'dragonflies';
  const bodyMat = new THREE.MeshStandardMaterial({ color: '#4e7c64', metalness: 0.25, roughness: 0.42 });
  const wingMat = new THREE.MeshBasicMaterial({
    color: '#e3eee0',
    transparent: true,
    opacity: 0.28,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const flies = [];
  const paths = [
    { cx: -12, cz: 12, r: 2.8, y: 1.35, speed: 0.8 },
    { cx: 8.2, cz: 8.8, r: 2.2, y: 1.05, speed: 1.12 },
    { cx: -4.5, cz: -5, r: 3.4, y: 1.55, speed: 0.65 },
  ];
  for (const path of paths) {
    const fly = new THREE.Group();
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.04, 0.52, 5), bodyMat);
    body.rotation.z = Math.PI / 2;
    fly.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.055, 6, 5), bodyMat);
    head.position.x = 0.27;
    fly.add(head);
    for (const side of [-1, 1]) {
      for (const offset of [-0.04, 0.08]) {
        const wing = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.11), wingMat);
        wing.position.set(offset, 0.04, side * 0.12);
        wing.rotation.set(-Math.PI / 2.4, 0, side * 0.16);
        fly.add(wing);
      }
    }
    fly.scale.setScalar(0.65);
    fly.userData.path = path;
    group.add(fly);
    flies.push(fly);
  }
  return {
    group,
    update(time) {
      for (const fly of flies) {
        const p = fly.userData.path;
        const a = time * p.speed;
        fly.position.set(
          p.cx + Math.cos(a) * p.r,
          p.y + Math.sin(a * 2.5) * 0.16,
          p.cz + Math.sin(a) * p.r,
        );
        fly.rotation.y = -a + Math.PI / 2;
      }
    },
  };
}

function createMotes() {
  const rng = new SeededRandom(0x123abc);
  const count = 220;
  const positions = new Float32Array(count * 3);
  const seeds = [];
  for (let i = 0; i < count; i += 1) {
    const angle = rng.range(0, PI2);
    const radius = rng.range(8, 54);
    const x = Math.cos(angle) * radius;
    const z = Math.sin(angle) * radius * 0.75;
    const y = rng.range(0.5, 12);
    positions[i * 3] = x;
    positions[i * 3 + 1] = y;
    positions[i * 3 + 2] = z;
    seeds.push({ x, y, z, phase: rng.range(0, PI2), speed: rng.range(0.1, 0.4) });
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const texture = createSoftGlowTexture([246, 226, 178]);
  const mat = new THREE.PointsMaterial({
    map: texture,
    color: '#eed7aa',
    size: 0.18,
    transparent: true,
    opacity: 0.48,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  });
  const points = new THREE.Points(geo, mat);
  points.frustumCulled = false;
  points.name = 'pollen';
  return {
    points,
    update(time) {
      for (let i = 0; i < count; i += 1) {
        const s = seeds[i];
        positions[i * 3] = s.x + Math.sin(time * s.speed + s.phase) * 1.5;
        positions[i * 3 + 1] = s.y + Math.sin(time * s.speed * 0.7 + s.phase * 1.8) * 0.5;
        positions[i * 3 + 2] = s.z + Math.cos(time * s.speed * 0.8 + s.phase) * 1.1;
      }
      geo.attributes.position.needsUpdate = true;
    },
  };
}

function createMist() {
  const group = new THREE.Group();
  group.name = 'pond-mist';
  const texture = createMistTexture();
  const rng = new SeededRandom(0x51f7);
  const sprites = [];
  for (let i = 0; i < 9; i += 1) {
    const mat = new THREE.SpriteMaterial({
      map: texture,
      color: '#f2ead7',
      transparent: true,
      opacity: rng.range(0.025, 0.075),
      depthWrite: false,
      depthTest: true,
      blending: THREE.NormalBlending,
    });
    const sprite = new THREE.Sprite(mat);
    const angle = rng.range(0, PI2);
    const radius = rng.range(5, 27);
    sprite.position.set(Math.cos(angle) * radius, rng.range(0.4, 1.4), Math.sin(angle) * radius * 0.7);
    const scale = rng.range(12, 28);
    sprite.scale.set(scale, scale * 0.22, 1);
    sprite.renderOrder = 6;
    group.add(sprite);
    sprites.push({ sprite, speed: rng.range(0.03, 0.08), phase: rng.range(0, PI2), baseX: sprite.position.x });
  }
  return {
    group,
    update(time) {
      for (const item of sprites) {
        item.sprite.position.x = item.baseX + Math.sin(time * item.speed + item.phase) * 5;
        item.sprite.material.opacity = 0.045 + Math.sin(time * 0.05 + item.phase) * 0.018;
      }
    },
  };
}

export function createAmbient(scene) {
  const group = new THREE.Group();
  group.name = 'ambient-life';
  const ripples = new RippleSystem(group);
  const splash = new SplashSystem(group);
  const birds = createBirds();
  const dragonflies = createDragonflies();
  const motes = createMotes();
  const mist = createMist();
  group.add(birds.group, dragonflies.group, motes.points, mist.group);
  scene.add(group);

  let nextRipple = 1.2;
  const rippleRng = new SeededRandom(0x1f15);

  return {
    group,
    ripples,
    splash,
    update(dt, time) {
      ripples.update(dt);
      splash.update(dt);
      birds.update(time);
      dragonflies.update(time);
      motes.update(time);
      mist.update(time);

      nextRipple -= dt;
      if (nextRipple <= 0) {
        nextRipple = rippleRng.range(1.3, 4.2);
        const angle = rippleRng.range(0, PI2);
        const r = rippleRng.range(0.35, 0.88);
        ripples.spawn(
          Math.cos(angle) * LAYOUT.pond.rx * r,
          Math.sin(angle) * LAYOUT.pond.rz * r,
          { color: '#d8d6b1', scale: rippleRng.range(0.35, 0.8), opacity: 0.18, life: 1.8 },
        );
      }
    },
  };
}
