import * as THREE from 'three';
import { createSky } from './Sky.js';
import { createWater } from './Water.js';
import { createTerrain } from './Terrain.js';
import { createFlora } from './Flora.js';
import { createAmbient } from './Ambient.js';
import { FishSystem } from '../game/FishSystem.js';
import { FishingNet } from '../game/FishingNet.js';
import { LAYOUT } from './layout.js';
import { SUN_DIRECTION } from './sun.js';
import { groundHeightAt, walkSurfaceHeightAt } from './terrainMath.js';
import { detectQuality } from './quality.js';
import { setCreatureQuality } from './creaturesV2.js';

export class World {
  constructor(canvas, { mobile = false } = {}) {
    this.canvas = canvas;
    this.mobile = mobile;
    this.quality = detectQuality({ mobile });
    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(new THREE.Color('#c4dcd3'), 0.0038);
    this.camera = new THREE.PerspectiveCamera(60, 1, 0.07, 380);
    this.scene.add(this.camera);

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: this.quality.antialias,
      alpha: false,
      powerPreference: 'high-performance',
      stencil: false,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.99;
    this.renderer.shadowMap.enabled = this.quality.shadows > 0;
    this.renderer.shadowMap.type = this.quality.low ? THREE.PCFShadowMap : THREE.PCFSoftShadowMap;
    const ratio = Math.min(window.devicePixelRatio || 1, this.quality.dprCap);
    this.renderer.setPixelRatio(ratio);
    this.renderer.setSize(window.innerWidth, window.innerHeight, false);

    this.clock = 0;
    this.setupLights();
    this.sky = createSky();
    this.scene.add(this.sky.group);
    this.setupEnvironment();

    this.terrain = createTerrain();
    this.scene.add(this.terrain.group);

    this.water = createWater({ isMobile: mobile });
    this.scene.add(this.water);

    this.flora = createFlora();
    this.scene.add(this.flora.group);

    this.ambient = createAmbient(this.scene);

    setCreatureQuality(this.quality);
    this.fish = new FishSystem(this.scene, { quality: this.quality });
    this.fishingNet = new FishingNet(this.camera, { mobile });

    this.sunDirection = SUN_DIRECTION.clone();
    this.sun = new THREE.DirectionalLight('#fff1d0', 3.15);
    this.sun.castShadow = this.quality.shadows > 0;
    this.sun.shadow.mapSize.set(this.quality.shadows || 512, this.quality.shadows || 512);
    this.sun.shadow.camera.left = -28;
    this.sun.shadow.camera.right = 28;
    this.sun.shadow.camera.top = 28;
    this.sun.shadow.camera.bottom = -28;
    this.sun.shadow.camera.near = 1;
    this.sun.shadow.camera.far = 120;
    this.sun.shadow.bias = -0.00035;
    this.sun.shadow.normalBias = 0.035;
    this.scene.add(this.sun);
    this.scene.add(this.sun.target);

    // 天光与背光面的柔和补光。
    this.fillLight = new THREE.DirectionalLight('#d9eeff', 0.62);
    this.fillLight.position.set(-24, 22, 18);
    this.scene.add(this.fillLight);

    // 点地移动时的金色落点标记
    this.moveMarker = new THREE.Group();
    this.moveMarker.visible = false;
    const markerMat = new THREE.MeshBasicMaterial({
      color: '#e6c783',
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.moveMarkerOuter = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.48, 32), markerMat);
    this.moveMarkerOuter.rotation.x = -Math.PI / 2;
    this.moveMarker.add(this.moveMarkerOuter);
    this.moveMarkerInner = new THREE.Mesh(
      new THREE.RingGeometry(0.13, 0.18, 20),
      new THREE.MeshBasicMaterial({ color: '#f2dfae', transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide }),
    );
    this.moveMarkerInner.rotation.x = -Math.PI / 2;
    this.moveMarkerInner.position.y = 0.004;
    this.moveMarker.add(this.moveMarkerInner);
    const glow = new THREE.Sprite(new THREE.SpriteMaterial({
      map: (() => {
        const c = document.createElement('canvas');
        c.width = 64;
        c.height = 64;
        const ctx = c.getContext('2d');
        const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
        g.addColorStop(0, 'rgba(245,222,162,.85)');
        g.addColorStop(0.35, 'rgba(245,222,162,.18)');
        g.addColorStop(1, 'rgba(245,222,162,0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 64, 64);
        const tex = new THREE.CanvasTexture(c);
        tex.colorSpace = THREE.SRGBColorSpace;
        return tex;
      })(),
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }));
    glow.scale.set(1.4, 1.4, 1);
    glow.position.y = 0.02;
    this.moveMarker.add(glow);
    this.moveMarker.position.y = LAYOUT.walkY + 0.018;
    this.moveMarker.renderOrder = 5;
    this.moveMarker.visible = false;
    this.scene.add(this.moveMarker);

    this.camera.position.set(LAYOUT.spawn.x, groundHeightAt(LAYOUT.spawn.x, LAYOUT.spawn.z) + LAYOUT.eyeHeight, LAYOUT.spawn.z);
    this.camera.rotation.set(LAYOUT.spawn.pitch, LAYOUT.spawn.yaw, 0, 'YXZ');
    this.resize();
  }

  setupLights() {
    this.hemi = new THREE.HemisphereLight('#d7eef6', '#60744d', 1.26);
    this.scene.add(this.hemi);
    this.scene.add(new THREE.AmbientLight('#b9d4bb', 0.22));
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

  setupEnvironment() {
    // 把程序化天空烘成一张 PMREM，让鱼鳞、贝壳和湿润材质有真实的环境反射。
    const skyMesh = this.sky.group.children.find((child) => child.isMesh && child.material?.isShaderMaterial);
    if (!skyMesh) return;
    const envScene = new THREE.Scene();
    const skyClone = skyMesh.clone();
    skyClone.position.set(0, 0, 0);
    envScene.add(skyClone);
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    try {
      const target = pmrem.fromScene(envScene, 0.02, 0.1, 800);
      this.scene.environment = target.texture;
      this.scene.environmentIntensity = 0.38;
      this.environmentTarget = target;
    } catch (error) {
      console.warn('天空环境贴图生成失败，保留直接光照', error);
    } finally {
      pmrem.dispose();
    }
  }

  update(dt, camera, playerPosition) {
    this.clock += dt;
    const time = this.clock;
    this.sky.update(time, camera);
    this.terrain.update(time);
    if (this.water.userData.update) this.water.userData.update(time);
    this.flora.update(time);
    this.ambient.update(dt, time);
    this.updateMoveMarker(dt);

    // 阴影相机跟着玩家，但太阳方向保持不变。
    this.sun.target.position.set(playerPosition.x, playerPosition.y + 0.4, playerPosition.z);
    this.sun.position
      .copy(this.sun.target.position)
      .addScaledVector(this.sunDirection, 72);
    this.sun.target.updateMatrixWorld();

  }

  showMoveMarker(point) {
    if (!this.moveMarker) return;
    this.moveMarker.position.set(point.x, walkSurfaceHeightAt(point.x, point.z) + 0.018, point.z);
    this.moveMarker.visible = true;
    this.markerPulse = 0;
  }

  hideMoveMarker() {
    if (this.moveMarker) this.moveMarker.visible = false;
  }

  updateMoveMarker(dt) {
    if (!this.moveMarker?.visible) return;
    this.markerPulse = (this.markerPulse || 0) + dt;
    const p = this.markerPulse;
    const s = 1 + Math.sin(p * 4.2) * 0.08;
    this.moveMarkerOuter.scale.setScalar(s);
    this.moveMarkerOuter.rotation.z += dt * 0.55;
    this.moveMarkerInner.scale.setScalar(0.85 + Math.sin(p * 3.1) * 0.08);
    this.moveMarkerOuter.material.opacity = 0.48 + Math.sin(p * 2.1) * 0.15;
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }

  getRendererInfo() {
    return {
      calls: this.renderer.info.render.calls,
      triangles: this.renderer.info.render.triangles,
      textures: this.renderer.info.memory.textures,
      geometries: this.renderer.info.memory.geometries,
    };
  }
}
