import * as THREE from 'three';
import { createSky } from '../world/Sky.js';
import { SUN_DIRECTION } from '../world/sun.js';
import { FARM, farmGroundHeight } from './FarmConfig.js';
import { createFarmTerrain } from './FarmTerrain.js';
import { createFarmForest } from './FarmForest.js';
import { createFarmBuildings } from './FarmBuildings.js';
import { FarmAnimals } from './FarmAnimals.js';

/**
 * 无山的林间农场：一圈密林围住圆形空地，中央是鸡舍、谷仓和牧场，
 * 南侧留一条土路和池塘。光照/环境贴图与鱼塘篇保持同一个晴天系统。
 */
export class FarmWorld {
  constructor(canvas, { mobile = false, onDiscover } = {}) {
    this.canvas = canvas;
    this.mobile = mobile;
    this.clock = 0;
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2('#c8d7c0', 0.0062);
    this.camera = new THREE.PerspectiveCamera(59, 1, 0.07, 320);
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
    this.renderer.toneMappingExposure = 1.02;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const ratio = Math.min(window.devicePixelRatio || 1, mobile ? 1.65 : 2);
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);

    this.sky = createSky({ mountains: false });
    this.scene.add(this.sky.group);
    this.setupEnvironment();

    this.terrain = createFarmTerrain();
    this.scene.add(this.terrain.group);

    this.forest = createFarmForest();
    this.scene.add(this.forest);

    this.buildings = createFarmBuildings();
    this.scene.add(this.buildings);

    this.animals = new FarmAnimals(this.scene, { onDiscover });
    this.addPollen();

    this.sunDirection = SUN_DIRECTION.clone();
    this.hemi = new THREE.HemisphereLight('#d8eef0', '#52663f', 1.28);
    this.scene.add(this.hemi);
    this.scene.add(new THREE.AmbientLight('#c3d8ba', 0.24));
    this.sun = new THREE.DirectionalLight('#fff0cd', 3.1);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
    this.sun.shadow.camera.left = -40;
    this.sun.shadow.camera.right = 40;
    this.sun.shadow.camera.top = 40;
    this.sun.shadow.camera.bottom = -40;
    this.sun.shadow.camera.near = 1;
    this.sun.shadow.camera.far = 150;
    this.sun.shadow.bias = -0.00035;
    this.sun.shadow.normalBias = 0.045;
    this.scene.add(this.sun);
    this.scene.add(this.sun.target);
    this.fill = new THREE.DirectionalLight('#d9eeff', 0.5);
    this.fill.position.set(-24, 18, 22);
    this.scene.add(this.fill);

    this.camera.position.set(FARM.spawn.x, farmGroundHeight() + FARM.eyeHeight, FARM.spawn.z);
    this.camera.rotation.set(FARM.spawn.pitch, FARM.spawn.yaw, 0, 'YXZ');
    this.resize();
  }

  addPollen() {
    const count = this.mobile ? 150 : 280;
    const positions = new Float32Array(count * 3);
    this.pollenSeeds = new Float32Array(count);
    for (let i = 0; i < count; i += 1) {
      const a = Math.random() * Math.PI * 2;
      const r = Math.sqrt(Math.random()) * 30;
      positions[i * 3] = Math.cos(a) * r;
      positions[i * 3 + 1] = 0.6 + Math.random() * 7.5;
      positions[i * 3 + 2] = Math.sin(a) * r;
      this.pollenSeeds[i] = Math.random() * Math.PI * 2;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: '#f5e4b2',
      size: 0.055,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      sizeAttenuation: true,
    });
    this.pollen = new THREE.Points(geo, mat);
    this.pollen.name = 'pollen';
    this.pollen.frustumCulled = false;
    this.scene.add(this.pollen);
  }

  setupEnvironment() {
    const skyMesh = this.sky.group.children.find((child) => child.isMesh && child.material?.isShaderMaterial);
    if (!skyMesh) return;
    const envScene = new THREE.Scene();
    const clone = skyMesh.clone();
    clone.position.set(0, 0, 0);
    envScene.add(clone);
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    try {
      this.environmentTarget = pmrem.fromScene(envScene, 0.03, 0.1, 800);
      this.scene.environment = this.environmentTarget.texture;
      this.scene.environmentIntensity = 0.36;
    } catch (error) {
      console.warn('农场天空环境贴图生成失败，继续使用直接光照', error);
    } finally {
      pmrem.dispose();
    }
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

  update(dt, time, camera, playerPosition) {
    this.clock += dt;
    this.sky.update(time, camera);
    this.terrain.update(time);
    this.animals.update(dt, time, playerPosition);

    this.sun.target.position.set(playerPosition.x, 0.5, playerPosition.z);
    this.sun.position.copy(this.sun.target.position).addScaledVector(this.sunDirection, 80);
    this.sun.target.updateMatrixWorld();

    if (this.pollen) {
      const pos = this.pollen.geometry.attributes.position;
      for (let i = 0; i < pos.count; i += 1) {
        const seed = this.pollenSeeds[i];
        pos.array[i * 3] += Math.sin(time * 0.32 + seed) * dt * 0.06;
        pos.array[i * 3 + 1] += Math.cos(time * 0.5 + seed * 1.3) * dt * 0.025;
        pos.array[i * 3 + 2] += Math.cos(time * 0.27 + seed) * dt * 0.05;
        if (pos.array[i * 3 + 1] > 8.5) pos.array[i * 3 + 1] = 0.6;
      }
      pos.needsUpdate = true;
    }
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }
}
