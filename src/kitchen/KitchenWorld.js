import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { KITCHEN, kitchenGroundHeight } from './KitchenConfig.js';
import { createKitchenRoom } from './KitchenRoom.js';
import { createKitchenEquipment } from './KitchenEquipment.js';

/**
 * 灶房是一个封闭的室内场景：高梁顶、砖地、木窗、暖灯与一整墙的灶具。
 * 光照走室内 PMREM 环境 + 窗光 + 吊灯 + 灶台暖光；不生成室外天空。
 */
export class KitchenWorld {
  constructor(canvas, { mobile = false } = {}) {
    this.canvas = canvas;
    this.mobile = mobile;
    this.clock = 0;
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#211a13');
    this.scene.fog = new THREE.FogExp2('#241c14', 0.012);
    this.camera = new THREE.PerspectiveCamera(59, 1, 0.05, 80);
    this.scene.add(this.camera);

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
      stencil: false,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.06;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const ratio = Math.min(window.devicePixelRatio || 1, mobile ? 1.6 : 2);
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);

    this.setupEnvironment();
    this.room = createKitchenRoom();
    this.scene.add(this.room.group);
    this.equipment = createKitchenEquipment();
    this.scene.add(this.equipment.group);
    this.setupLights();
    this.addDust();

    this.camera.position.set(KITCHEN.spawn.x, kitchenGroundHeight() + KITCHEN.eyeHeight, KITCHEN.spawn.z);
    this.camera.rotation.set(KITCHEN.spawn.pitch, KITCHEN.spawn.yaw, 0, 'YXZ');
    this.resize();
  }

  setupEnvironment() {
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    try {
      const env = new RoomEnvironment();
      this.environmentTarget = pmrem.fromScene(env, 0.035);
      this.scene.environment = this.environmentTarget.texture;
      this.scene.environmentIntensity = 0.44;
      env.dispose?.();
    } catch (error) {
      console.warn('灶房环境贴图生成失败，继续使用直接光照', error);
    } finally {
      pmrem.dispose();
    }
  }

  setupLights() {
    this.hemi = new THREE.HemisphereLight('#ffe5c0', '#2c2620', 0.85);
    this.scene.add(this.hemi);
    this.scene.add(new THREE.AmbientLight('#a68a68', 0.28));

    // 西窗的斜阳，穿过窗洞落在灶房地面。
    this.windowLight = new THREE.DirectionalLight('#ffe0b1', 3.0);
    this.windowLight.position.set(-12, 5.6, -0.5);
    this.windowLight.target.position.set(0.4, 0.8, 0.2);
    this.windowLight.castShadow = true;
    this.windowLight.shadow.mapSize.set(this.mobile ? 1024 : 2048, this.mobile ? 1024 : 2048);
    this.windowLight.shadow.camera.left = -9;
    this.windowLight.shadow.camera.right = 9;
    this.windowLight.shadow.camera.top = 8;
    this.windowLight.shadow.camera.bottom = -8;
    this.windowLight.shadow.camera.near = 1;
    this.windowLight.shadow.camera.far = 30;
    this.windowLight.shadow.bias = -0.0003;
    this.windowLight.shadow.normalBias = 0.04;
    this.scene.add(this.windowLight);
    this.scene.add(this.windowLight.target);

    // 岛台上方的两盏暖灯。
    this.pendantLights = [];
    for (const pos of this.room.lampPositions || []) {
      const light = new THREE.PointLight('#ffd19a', 8.5, 8, 2);
      light.position.copy(pos);
      light.castShadow = false;
      this.scene.add(light);
      this.pendantLights.push(light);
    }
    // 抽油烟机下的操作灯
    this.hoodLight = new THREE.PointLight('#ffd7a2', 4.8, 5, 2);
    this.hoodLight.position.set(0, 1.95, -5.15);
    this.scene.add(this.hoodLight);
    // 水槽上方的窗台补光
    this.sinkLight = new THREE.PointLight('#d8e7dd', 2.6, 5, 2);
    this.sinkLight.position.set(-6.2, 2.6, -0.2);
    this.scene.add(this.sinkLight);

    // 灶火打开后才亮的暖红点光
    this.fireLight = new THREE.PointLight('#ff7b3e', 0, 4, 2);
    this.fireLight.position.set(-0.44, 1.3, -5.4);
    this.scene.add(this.fireLight);
  }

  addDust() {
    const count = this.mobile ? 80 : 150;
    const positions = new Float32Array(count * 3);
    this.dustSeeds = new Float32Array(count);
    for (let i = 0; i < count; i += 1) {
      positions[i * 3] = -6 + Math.random() * 9;
      positions[i * 3 + 1] = 0.8 + Math.random() * 3.2;
      positions[i * 3 + 2] = -4 + Math.random() * 8;
      this.dustSeeds[i] = Math.random() * Math.PI * 2;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.dust = new THREE.Points(geo, new THREE.PointsMaterial({
      color: '#ffe5b2', size: 0.026, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    this.dust.name = 'kitchen-dust';
    this.dust.frustumCulled = false;
    this.scene.add(this.dust);
  }

  setStove(on) {
    this.equipment.setStove(on);
    this.fireLight.intensity = on ? 5.5 : 0;
    this.hoodLight.intensity = on ? 7.2 : 4.8;
  }

  isStoveOn() {
    return this.equipment.isStoveOn();
  }

  resize() {
    const width = window.innerWidth;
    const height = window.innerHeight;
    const aspect = width / height;
    this.renderer.setSize(width, height, false);
    this.camera.aspect = aspect;
    this.camera.fov = aspect < 0.8 ? 74 : aspect < 1.15 ? 68 : 59;
    this.camera.updateProjectionMatrix();
  }

  update(dt, time, camera) {
    this.clock += dt;
    this.equipment.update(dt, time);
    if (this.dust) {
      const pos = this.dust.geometry.attributes.position;
      for (let i = 0; i < pos.count; i += 1) {
        const seed = this.dustSeeds[i];
        pos.array[i * 3] += Math.sin(time * 0.17 + seed) * dt * 0.018;
        pos.array[i * 3 + 1] += Math.cos(time * 0.13 + seed * 1.3) * dt * 0.012;
        pos.array[i * 3 + 2] += Math.cos(time * 0.11 + seed * 0.7) * dt * 0.014;
      }
      pos.needsUpdate = true;
    }
    if (this.fireLight.intensity > 0) {
      this.fireLight.intensity = 5.5 + Math.sin(time * 13) * 0.8 + Math.sin(time * 21) * 0.35;
    }
    this.hoodLight.intensity = (this.isStoveOn() ? 7.2 : 4.8) + Math.sin(time * 2.1) * 0.08;
    for (let i = 0; i < this.pendantLights.length; i += 1) {
      this.pendantLights[i].intensity = 8.2 + Math.sin(time * 1.7 + i) * 0.18;
    }
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }
}
