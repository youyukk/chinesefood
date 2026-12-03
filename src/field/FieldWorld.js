import * as THREE from 'three';
import { createSky } from '../world/Sky.js';
import { SUN_DIRECTION } from '../world/sun.js';
import { FIELD, fieldGroundHeight } from './FieldConfig.js';
import { createFieldTerrain } from './FieldTerrain.js';
import { createFieldForest } from './FieldForest.js';
import { createFieldBuildings } from './FieldBuildings.js';
import { FieldCrops } from './FieldCrops.js';

/**
 * 田畴篇：南岸入口、灌溉渠和中央木桥，桥后是 5×8 的四十块田垄，其中三十八块种着谷物、蔬菜与果树。
 * 没有山。防风林、远处树线和田块色带一起收住地平线。
 */
export class FieldWorld {
  constructor(canvas, { mobile = false } = {}) {
    this.canvas = canvas;
    this.mobile = mobile;
    this.clock = 0;
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2('#c9d3bb', 0.0052);
    this.camera = new THREE.PerspectiveCamera(59, 1, 0.07, 340);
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
    this.renderer.toneMappingExposure = 1.01;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const ratio = Math.min(window.devicePixelRatio || 1, mobile ? 1.65 : 2);
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);

    this.sky = createSky({ mountains: false });
    this.scene.add(this.sky.group);
    this.setupEnvironment();

    this.terrain = createFieldTerrain();
    this.scene.add(this.terrain.group);
    this.forest = createFieldForest();
    this.scene.add(this.forest);
    this.crops = new FieldCrops(this.scene, { mobile });
    this.buildings = createFieldBuildings();
    this.scene.add(this.buildings.group);
    this.addPollen();

    this.sunDirection = SUN_DIRECTION.clone();
    this.hemi = new THREE.HemisphereLight('#d9edef', '#5b6945', 1.32);
    this.scene.add(this.hemi);
    this.scene.add(new THREE.AmbientLight('#c8d6b7', 0.26));
    this.sun = new THREE.DirectionalLight('#fff0cd', 3.12);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
    this.sun.shadow.camera.left = -58;
    this.sun.shadow.camera.right = 58;
    this.sun.shadow.camera.top = 48;
    this.sun.shadow.camera.bottom = -48;
    this.sun.shadow.camera.near = 1;
    this.sun.shadow.camera.far = 160;
    this.sun.shadow.bias = -0.00032;
    this.sun.shadow.normalBias = 0.04;
    this.scene.add(this.sun);
    this.scene.add(this.sun.target);
    this.fill = new THREE.DirectionalLight('#d7e8ff', 0.48);
    this.fill.position.set(-26, 20, 18);
    this.scene.add(this.fill);

    this.camera.position.set(FIELD.spawn.x, fieldGroundHeight() + FIELD.eyeHeight, FIELD.spawn.z);
    this.camera.rotation.set(FIELD.spawn.pitch, FIELD.spawn.yaw, 0, 'YXZ');
    this.resize();
  }

  addPollen() {
    const count = this.mobile ? 140 : 240;
    const positions = new Float32Array(count * 3);
    this.pollenSeeds = new Float32Array(count);
    for (let i = 0; i < count; i += 1) {
      positions[i * 3] = (Math.random() - 0.5) * 100;
      positions[i * 3 + 1] = 0.5 + Math.random() * 6;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 82;
      this.pollenSeeds[i] = Math.random() * Math.PI * 2;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.pollen = new THREE.Points(geo, new THREE.PointsMaterial({
      color: '#f3dfae', size: 0.055, transparent: true, opacity: 0.5, depthWrite: false, sizeAttenuation: true,
    }));
    this.pollen.name = 'field-pollen';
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
      this.scene.environmentIntensity = 0.34;
    } catch (error) {
      console.warn('农田天空环境贴图生成失败，继续使用直接光照', error);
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
    this.crops.update(time, dt);
    this.buildings.update(time);

    this.sun.target.position.set(playerPosition.x, 0.4, playerPosition.z);
    this.sun.position.copy(this.sun.target.position).addScaledVector(this.sunDirection, 82);
    this.sun.target.updateMatrixWorld();

    if (this.pollen) {
      const pos = this.pollen.geometry.attributes.position;
      for (let i = 0; i < pos.count; i += 1) {
        const seed = this.pollenSeeds[i];
        pos.array[i * 3] += Math.sin(time * 0.23 + seed) * dt * 0.055;
        pos.array[i * 3 + 1] += Math.cos(time * 0.36 + seed * 1.4) * dt * 0.018;
        pos.array[i * 3 + 2] += Math.cos(time * 0.2 + seed * 0.8) * dt * 0.045;
        if (pos.array[i * 3 + 1] > 7.2) pos.array[i * 3 + 1] = 0.5;
      }
      pos.needsUpdate = true;
    }
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }
}
