import * as THREE from 'three';
import { FARM, FARM_ANIMALS } from './FarmConfig.js';
import { PI2, SeededRandom, clamp, damp, dampAngle } from '../utils.js';
import {
  createChicken,
  createDuck,
  createGoose,
  createPigeon,
  createCow,
  createSheep,
  createPig,
  createFrog,
  createRabbit,
} from './FarmAnimalModels.js';

const BUILDERS = {
  chicken: createChicken,
  duck: createDuck,
  goose: createGoose,
  pigeon: createPigeon,
  cow: createCow,
  sheep: createSheep,
  pig: createPig,
  frog: createFrog,
  rabbit: createRabbit,
};

const INFO = Object.fromEntries(FARM_ANIMALS.map((entry) => [entry.id, entry]));

/**
 * 农场动物只做轻量、可信的行为：
 * 鸡鸭鹅在林缘和池边踱步啄食，牛羊慢慢吃草，猪拱土，兔和蛙在草里跳。
 * 不追人、不互动伤害；走近就会记入“农场见闻”。
 */
export class FarmAnimals {
  constructor(scene, { onDiscover } = {}) {
    this.scene = scene;
    this.group = new THREE.Group();
    this.group.name = 'farm-animals';
    this.scene.add(this.group);
    this.onDiscover = onDiscover;
    this.animals = [];
    this.discovered = new Set();
    this.discoveryEnabled = false;
    this.rng = new SeededRandom(0xf4a6e2);
    this.build();
  }

  add(metaId, variant, home, area, options = {}) {
    const builder = BUILDERS[metaId];
    const built = builder(variant);
    const meta = INFO[metaId];
    const root = built.root;
    root.name = `${metaId}-${this.animals.length}`;
    root.position.set(home[0], options.baseY ?? FARM.groundY, home[1]);
    root.rotation.y = options.yaw ?? this.rng.range(-Math.PI, Math.PI);
    this.group.add(root);

    const animal = {
      ...built,
      meta,
      type: metaId,
      variant,
      home: { x: home[0], z: home[1] },
      area,
      baseY: options.baseY ?? FARM.groundY,
      static: !!options.static,
      perched: !!options.perched,
      state: 'idle',
      timer: this.rng.range(1.2, 5.5),
      speed: options.speed ?? this.speedFor(metaId),
      walkPhase: this.rng.range(0, PI2),
      bobPhase: this.rng.range(0, PI2),
      hopPhase: 0,
      hopHeight: options.hopHeight ?? (metaId === 'rabbit' ? 0.17 : metaId === 'frog' ? 0.12 : 0),
      headDown: 0,
      target: null,
      moving: false,
      root,
    };
    // 小体型动物稍微放大一点，保证在 3.36m 的高视点下也能看清；
    // 每只仍有轻微体量差异，群体不会像复制粘贴。
    const readability = {
      chicken: 1.2, duck: 1.2, goose: 1.12, pigeon: 1.28,
      cow: 1.0, sheep: 1.06, pig: 1.02, frog: 1.28, rabbit: 1.22,
    }[metaId] ?? 1;
    const scale = options.scale ?? this.rng.range(0.94, 1.06) * readability;
    built.visual.scale.setScalar(scale);
    animal.visualScale = scale;
    if (built.ears) animal.earPhase = this.rng.range(0, PI2);
    this.animals.push(animal);
    return animal;
  }

  speedFor(type) {
    return {
      chicken: 0.66,
      duck: 0.5,
      goose: 0.52,
      pigeon: 0.55,
      cow: 0.34,
      sheep: 0.4,
      pig: 0.46,
      frog: 0.75,
      rabbit: 1.0,
    }[type] || 0.5;
  }

  build() {
    const rng = this.rng;
    const circle = (x, z, r) => ({ x, z, rx: r, rz: r, kind: 'circle' });
    const ellipse = (x, z, rx, rz) => ({ x, z, rx, rz, kind: 'ellipse' });

    // 鸡：一只大公鸡在靠近入口的土路上巡视，四只母鸡在鸡舍周围。
    for (let i = 0; i < 5; i += 1) {
      const a = ((i - 1) / 4) * PI2 + 0.3;
      const home = i === 0
        ? [-1.2, 17.0]
        : [-10.4 + Math.cos(a) * rng.range(1.8, 4.8), -16.1 + Math.sin(a) * rng.range(1.6, 4.2)];
      this.add('chicken', i === 0 ? 'rooster' : i % 2 ? 'hen-brown' : 'hen-white', home, i === 0 ? circle(-0.6, 18.0, 3.0) : circle(-10.2, -16.0, 6.3), {
        yaw: i === 0 ? -0.6 : rng.range(-Math.PI, Math.PI),
        speed: i === 0 ? 0.7 : rng.range(0.54, 0.75),
      });
    }

    // 鸭：三只落在池塘水面上，鸭子划水时身体轻微起伏。
    const duckHomes = [[14.6, 15.0], [19.2, 17.2], [16.4, 19.0]];
    duckHomes.forEach((home, i) => {
      this.add('duck', i === 0 ? 'mallard' : i === 1 ? 'white' : 'gray', home, ellipse(FARM.pond.x, FARM.pond.z, FARM.pond.rx * 0.8, FARM.pond.rz * 0.8), {
        baseY: 0.075,
        yaw: rng.range(-Math.PI, Math.PI),
        speed: rng.range(0.28, 0.42),
        scale: rng.range(0.92, 1.05),
      });
    });

    // 鹅：一只白鹅、一只灰鹅在池塘边巡视。
    this.add('goose', 'white', [20.8, 11.8], ellipse(19.3, 12.6, 4.3, 3.2), { yaw: -1.7, speed: 0.38 });
    this.add('goose', 'gray', [13.0, 21.0], ellipse(14.5, 20.8, 4.2, 3.3), { yaw: 2.5, speed: 0.36 });

    // 鸽子：两只栖息在谷仓顶的鸽楼，四只在地面啄食。
    this.add('pigeon', 'blue', [0.62, -24.15], circle(0.6, -24.15, 0), {
      baseY: 8.46, perched: true, static: true, yaw: -Math.PI / 2, scale: 0.95,
    });
    this.add('pigeon', 'white', [-0.62, -24.15], circle(-0.6, -24.15, 0), {
      baseY: 8.46, perched: true, static: true, yaw: -Math.PI / 2, scale: 0.9,
    });
    for (let i = 0; i < 4; i += 1) {
      const a = (i / 4) * PI2;
      this.add('pigeon', ['blue', 'white', 'brown', 'blue'][i], [3.8 + Math.cos(a) * 2.1, -17.8 + Math.sin(a) * 1.9], circle(3.5, -17.5, 5.5), {
        yaw: rng.range(-Math.PI, Math.PI),
        speed: rng.range(0.35, 0.62),
        scale: rng.range(0.88, 1.03),
      });
    }

    // 牛、羊、猪各在自己的牧场里。
    const cowZone = FARM.pastures.cows;
    for (let i = 0; i < 3; i += 1) {
      const a = (i / 3) * PI2 + 0.7;
      this.add('cow', i === 1 ? 'brown' : 'holstein', [cowZone.x + Math.cos(a) * 3.2, cowZone.z + Math.sin(a) * 2.2], ellipse(cowZone.x, cowZone.z, cowZone.rx * 0.78, cowZone.rz * 0.76), {
        yaw: rng.range(-Math.PI, Math.PI),
        speed: rng.range(0.2, 0.3),
        scale: i === 2 ? 0.88 : 1,
      });
    }

    const sheepZone = FARM.pastures.sheep;
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * PI2 + 0.2;
      this.add('sheep', i === 4 ? 'lamb' : i === 2 ? 'gray' : 'white', [sheepZone.x + Math.cos(a) * 3.0, sheepZone.z + Math.sin(a) * 2.2], ellipse(sheepZone.x, sheepZone.z, sheepZone.rx * 0.78, sheepZone.rz * 0.76), {
        yaw: rng.range(-Math.PI, Math.PI),
        speed: rng.range(0.25, 0.4),
      });
    }

    const pigZone = FARM.pastures.pigs;
    for (let i = 0; i < 3; i += 1) {
      const a = (i / 3) * PI2 - 0.5;
      this.add('pig', i === 1 ? 'spotted' : 'pink', [pigZone.x + Math.cos(a) * 2.4, pigZone.z + Math.sin(a) * 1.8], ellipse(pigZone.x, pigZone.z, pigZone.rx * 0.72, pigZone.rz * 0.72), {
        yaw: rng.range(-Math.PI, Math.PI),
        speed: rng.range(0.3, 0.46),
        scale: i === 2 ? 0.84 : 1,
      });
    }

    // 青蛙：池塘周围，靠近浅水与芦苇。
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * PI2 + 0.8;
      const home = [
        FARM.pond.x + Math.cos(a) * (FARM.pond.rx + rng.range(0.3, 2.1)),
        FARM.pond.z + Math.sin(a) * (FARM.pond.rz + rng.range(0.3, 2.1)),
      ];
      this.add('frog', i % 2 ? 'yellow' : 'green', home, circle(home[0], home[1], 1.7), {
        yaw: rng.range(0, PI2), speed: rng.range(0.45, 0.7), scale: rng.range(0.85, 1.15),
      });
    }

    // 兔：西南林缘的草坡，靠近森林但不进密林。
    for (let i = 0; i < 4; i += 1) {
      const a = (i / 4) * PI2 + 0.4;
      this.add('rabbit', i === 2 ? 'gray' : i === 3 ? 'white' : 'tan', [-21.5 + Math.cos(a) * 3.1, 21.2 + Math.sin(a) * 2.4], circle(-21.5, 21.2, 5.8), {
        yaw: rng.range(-Math.PI, Math.PI),
        speed: rng.range(0.6, 1.1),
      });
    }
  }

  pickTarget(animal) {
    const area = animal.area;
    for (let attempt = 0; attempt < 24; attempt += 1) {
      const a = this.rng.range(0, PI2);
      const r = Math.sqrt(this.rng.next());
      const x = area.x + Math.cos(a) * area.rx * r;
      const z = area.z + Math.sin(a) * area.rz * r;
      // 牛、羊、猪不跑到牧场外；鸡也不进入谷仓。
      const dx = x - animal.root.position.x;
      const dz = z - animal.root.position.z;
      if (dx * dx + dz * dz < 0.35) continue;
      if (animal.type === 'cow' || animal.type === 'sheep' || animal.type === 'pig') {
        const px = (x - area.x) / area.rx;
        const pz = (z - area.z) / area.rz;
        if (px * px + pz * pz > 0.95) continue;
      }
      if (animal.type === 'duck') {
        const px = (x - FARM.pond.x) / (FARM.pond.rx * 0.74);
        const pz = (z - FARM.pond.z) / (FARM.pond.rz * 0.74);
        if (px * px + pz * pz > 1) continue;
      }
      if ((x - 0) ** 2 / 7.5 ** 2 + (z + 25) ** 2 / 4.7 ** 2 < 1) continue;
      if ((x - -12.5) ** 2 / 3.2 ** 2 + (z + 18.5) ** 2 / 2.5 ** 2 < 1) continue;
      return { x, z };
    }
    return null;
  }

  update(dt, time, playerPosition) {
    const playerX = playerPosition.x;
    const playerZ = playerPosition.z;
    for (const animal of this.animals) {
      // 侧向发现，动物的高度不影响判断。
      if (this.discoveryEnabled && !this.discovered.has(animal.type)) {
        const d = Math.hypot(animal.root.position.x - playerX, animal.root.position.z - playerZ);
        if (d < animal.meta.discoveryRadius) {
          this.discovered.add(animal.type);
          this.onDiscover?.(animal.meta, animal);
        }
      }

      if (animal.static) {
        this.animateIdle(animal, dt, time);
        continue;
      }

      animal.timer -= dt;
      if (animal.state === 'walk') {
        if (!animal.target || animal.timer <= 0) {
          animal.state = 'idle';
          animal.target = null;
          animal.timer = this.rng.range(1.4, 6.0);
          animal.moving = false;
        } else {
          const dx = animal.target.x - animal.root.position.x;
          const dz = animal.target.z - animal.root.position.z;
          const dist = Math.hypot(dx, dz);
          if (dist < 0.18) {
            animal.target = null;
            animal.state = 'idle';
            animal.timer = this.rng.range(1.2, 5.5);
            animal.moving = false;
          } else {
            const heading = Math.atan2(-dz, dx);
            animal.root.rotation.y = dampAngle(animal.root.rotation.y, heading, 5.2, dt);
            const step = Math.min(dist, animal.speed * dt * (animal.type === 'rabbit' || animal.type === 'frog' ? 1.4 : 1));
            const vx = Math.cos(animal.root.rotation.y) * step;
            const vz = -Math.sin(animal.root.rotation.y) * step;
            animal.root.position.x += vx;
            animal.root.position.z += vz;
            animal.moving = true;
            animal.walkPhase += dt * (animal.type === 'rabbit' ? 13 : animal.type === 'frog' ? 10 : 7.5);
            if (animal.hopHeight > 0) animal.hopPhase += dt * (animal.type === 'rabbit' ? 8.5 : 6.5);
          }
        }
      } else if (animal.timer <= 0) {
        const target = this.pickTarget(animal);
        if (target) {
          animal.target = target;
          animal.state = 'walk';
          animal.timer = this.rng.range(3.0, 8.5);
        } else {
          animal.timer = this.rng.range(1.5, 4.0);
        }
      }

      const moving = animal.state === 'walk' && animal.moving;
      const hop = animal.hopHeight > 0 && moving ? Math.abs(Math.sin(animal.hopPhase)) * animal.hopHeight : 0;
      animal.root.position.y = animal.baseY + hop;
      if (hop > 0.001) {
        animal.visual.rotation.z = Math.sin(animal.hopPhase * 2) * 0.05;
      } else {
        animal.visual.rotation.z = 0;
      }
      this.animateLegs(animal, moving, dt, time);
      this.animateHead(animal, moving, dt, time);
      this.animateBody(animal, moving, time);
    }
  }

  animateLegs(animal, moving, dt, time) {
    if (!animal.legs.length) return;
    const amp = animal.type === 'cow' ? 0.22 : animal.type === 'sheep' ? 0.3 : animal.type === 'pig' ? 0.34 : 0.5;
    animal.legs.forEach((leg, i) => {
      const side = i % 2 === 0 ? 1 : -1;
      const phase = animal.walkPhase + (i >= 2 ? Math.PI : 0) + (side > 0 ? 0 : Math.PI);
      const target = moving ? Math.sin(phase) * amp : 0;
      leg.rotation.z = damp(leg.rotation.z, target, 12, dt);
    });
  }

  animateHead(animal, moving, dt, time) {
    let target = 0;
    let targetY = 0;
    if (animal.type === 'cow' || animal.type === 'sheep') {
      target = moving ? 0.08 : 0.58 + Math.sin(time * 0.6 + animal.bobPhase) * 0.07;
      targetY = Math.sin(time * 0.27 + animal.bobPhase) * 0.08;
    } else if (animal.type === 'pig') {
      target = moving ? 0.06 : 0.34 + Math.sin(time * 0.9 + animal.bobPhase) * 0.1;
    } else if (animal.type === 'chicken') {
      const peck = Math.max(0, Math.sin(time * 1.25 + animal.bobPhase) - 0.83) / 0.17;
      target = moving ? 0.02 : 0.1 + peck * 0.52;
    } else if (animal.type === 'duck' || animal.type === 'goose') {
      target = moving ? 0.02 : 0.12 + Math.max(0, Math.sin(time * 0.7 + animal.bobPhase) - 0.7) * 0.45;
    } else if (animal.type === 'pigeon') {
      const peck = Math.max(0, Math.sin(time * 2.2 + animal.bobPhase) - 0.8) / 0.2;
      target = 0.06 + peck * 0.4;
    } else if (animal.type === 'rabbit') {
      target = 0.08 + Math.max(0, Math.sin(time * 1.7 + animal.bobPhase) - 0.9) * 0.4;
    } else if (animal.type === 'frog') {
      target = -0.03;
    }
    animal.head.rotation.z = damp(animal.head.rotation.z, -target, 5.5, dt);
    animal.head.rotation.y = damp(animal.head.rotation.y, targetY, 2.4, dt);
    if (animal.type === 'rabbit' && animal.ears) {
      const twitch = Math.max(0, Math.sin(time * 3.1 + animal.earPhase) - 0.92) * 0.28;
      animal.ears[0].rotation.z = damp(animal.ears[0].rotation.z, twitch, 10, dt);
      animal.ears[1].rotation.z = damp(animal.ears[1].rotation.z, -twitch * 0.7, 10, dt);
    }
  }

  animateBody(animal, moving, time) {
    animal.visual.position.y = Math.sin(time * (animal.type === 'frog' ? 3.0 : 1.8) + animal.bobPhase) * (animal.type === 'cow' ? 0.008 : 0.012);
    if (animal.tail) {
      animal.tail.rotation.y = Math.sin(time * 1.25 + animal.bobPhase) * 0.22;
      animal.tail.rotation.z = Math.sin(time * 1.6 + animal.bobPhase) * 0.06;
    }
    if (animal.type === 'chicken' && !moving) {
      animal.visual.rotation.x = Math.sin(time * 0.9 + animal.bobPhase) * 0.015;
    } else if (animal.type === 'duck' || animal.type === 'goose') {
      animal.visual.rotation.z = Math.sin(time * 1.6 + animal.bobPhase) * (moving ? 0.035 : 0.012);
    }
    if (animal.type === 'frog' && !moving) {
      const throat = 1 + Math.max(0, Math.sin(time * 3.8 + animal.bobPhase)) * 0.13;
      animal.visual.scale.set(animal.visualScale, animal.visualScale * throat, animal.visualScale);
    } else if (animal.visualScale && animal.type === 'frog') {
      animal.visual.scale.setScalar(animal.visualScale);
    }
  }

  animateIdle(animal, dt, time) {
    // 栖在鸽楼上的鸽子只有头部轻动，不改变位置。
    let target = 0;
    if (animal.type === 'pigeon') {
      target = 0.06 + Math.max(0, Math.sin(time * 1.4 + animal.bobPhase) - 0.87) * 0.4;
    }
    animal.head.rotation.z = damp(animal.head.rotation.z, -target, 4, dt);
    animal.head.rotation.y = Math.sin(time * 0.4 + animal.bobPhase) * 0.2;
    animal.visual.position.y = Math.sin(time * 1.6 + animal.bobPhase) * 0.004;
  }
}
