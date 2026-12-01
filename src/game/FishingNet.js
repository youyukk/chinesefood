import * as THREE from 'three';
import { clamp, easeOutCubic } from '../utils.js';

/**
 * 第一人称手里的竹柄抄网。只在撒网动作的一秒内出现，
 * 从画面右下沿弧线抄向水面，不遮挡平时的视野。
 */
export class FishingNet {
  constructor(camera) {
    this.camera = camera;
    this.group = new THREE.Group();
    this.group.name = 'first-person-net';
    this.group.visible = false;
    this.group.frustumCulled = false;
    this.age = 0;
    this.active = false;
    this.impactAt = 0.32;
    this.duration = 0.98;
    this.impactFired = false;
    this.onImpact = null;

    const bamboo = new THREE.MeshStandardMaterial({
      color: '#7c5d39',
      roughness: 0.68,
      metalness: 0.03,
      emissive: new THREE.Color('#3b2b1a'),
      emissiveIntensity: 0.12,
    });
    const frame = new THREE.MeshStandardMaterial({
      color: '#d1b177',
      roughness: 0.38,
      metalness: 0.32,
      emissive: new THREE.Color('#5a4523'),
      emissiveIntensity: 0.1,
    });
    const mesh = new THREE.MeshStandardMaterial({
      color: '#d8cfb5',
      roughness: 0.9,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const lineMat = new THREE.LineBasicMaterial({
      color: '#f2e5c9',
      transparent: true,
      opacity: 0.55,
    });

    const model = new THREE.Group();
    this.model = model;

    const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.02, 6, 32), frame);
    hoop.rotation.x = Math.PI / 2;
    model.add(hoop);

    const hoopInner = new THREE.Mesh(new THREE.TorusGeometry(0.255, 0.006, 4, 28), frame);
    hoopInner.rotation.x = Math.PI / 2;
    hoopInner.position.y = -0.005;
    model.add(hoopInner);

    // 网兜：上宽下窄的一圈面
    const bagGeo = new THREE.CylinderGeometry(0.265, 0.07, 0.36, 20, 3, true);
    const bag = new THREE.Mesh(bagGeo, mesh);
    bag.position.y = -0.185;
    model.add(bag);

    const netLines = [];
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2;
      const points = [
        new THREE.Vector3(Math.cos(a) * 0.27, 0, Math.sin(a) * 0.27),
        new THREE.Vector3(Math.cos(a + 0.4) * 0.17, -0.2, Math.sin(a + 0.4) * 0.17),
        new THREE.Vector3(Math.cos(a + 0.15) * 0.07, -0.36, Math.sin(a + 0.15) * 0.07),
      ];
      netLines.push(new THREE.BufferGeometry().setFromPoints(points));
    }
    for (let r = 0.09; r < 0.27; r += 0.06) {
      const points = [];
      for (let i = 0; i <= 24; i += 1) {
        const a = (i / 24) * Math.PI * 2;
        points.push(new THREE.Vector3(Math.cos(a) * r, -0.14 - (0.27 - r) * 0.7, Math.sin(a) * r));
      }
      netLines.push(new THREE.BufferGeometry().setFromPoints(points));
    }
    netLines.forEach((geo) => model.add(new THREE.Line(geo, lineMat)));

    // 竹柄
    const handleStart = new THREE.Vector3(0.24, -0.005, 0.04);
    const handleEnd = new THREE.Vector3(1.38, -0.36, 0.9);
    const handle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.017, 0.026, handleStart.distanceTo(handleEnd), 7),
      bamboo,
    );
    handle.position.copy(handleStart).add(handleEnd).multiplyScalar(0.5);
    handle.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      handleEnd.clone().sub(handleStart).normalize(),
    );
    model.add(handle);

    const wrap = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.011, 4, 9), frame);
    wrap.position.copy(handleStart).lerp(handleEnd, 0.26);
    wrap.quaternion.copy(handle.quaternion);
    wrap.rotateX(Math.PI / 2);
    model.add(wrap);

    const grip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.031, 0.034, 0.36, 7),
      new THREE.MeshStandardMaterial({ color: '#6d6248', roughness: 0.92 }),
    );
    const gripPos = handleStart.clone().lerp(handleEnd, 0.72);
    grip.position.copy(gripPos);
    grip.quaternion.copy(handle.quaternion);
    model.add(grip);

    // 提高材质亮度，避免贴脸时太暗
    model.traverse((obj) => {
      obj.renderOrder = 22;
      obj.frustumCulled = false;
    });

    this.group.add(model);
    this.camera.add(this.group);

    this.rest = {
      position: new THREE.Vector3(0.78, -1.05, -0.8),
      rotation: new THREE.Euler(0.2, 0.46, -0.22),
    };
    this.raised = {
      position: new THREE.Vector3(0.12, -0.24, -1.32),
      rotation: new THREE.Euler(0.03, 0.1, -0.02),
    };
    this.scoop = {
      position: new THREE.Vector3(0.04, -0.4, -1.12),
      rotation: new THREE.Euler(0.2, -0.02, 0.04),
    };
    this.group.position.copy(this.rest.position);
    this.group.rotation.copy(this.rest.rotation);
  }

  cancel() {
    this.active = false;
    this.group.visible = false;
    this.onImpact = null;
  }

  play(onImpact) {
    if (this.active) return false;
    this.active = true;
    this.age = 0;
    this.impactFired = false;
    this.onImpact = onImpact;
    this.group.visible = true;
    this.group.position.copy(this.rest.position);
    this.group.rotation.copy(this.rest.rotation);
    return true;
  }

  update(dt) {
    if (!this.active) return;
    this.age += dt;
    const t = this.age / this.duration;

    if (this.age >= this.impactAt && !this.impactFired) {
      this.impactFired = true;
      this.onImpact?.();
    }

    let position;
    let rotation;
    if (t < 0.24) {
      const local = easeOutCubic(t / 0.24);
      position = this.rest.position.clone().lerp(this.raised.position, local);
      rotation = new THREE.Euler(
        THREE.MathUtils.lerp(this.rest.rotation.x, this.raised.rotation.x, local),
        THREE.MathUtils.lerp(this.rest.rotation.y, this.raised.rotation.y, local),
        THREE.MathUtils.lerp(this.rest.rotation.z, this.raised.rotation.z, local),
      );
    } else if (t < 0.43) {
      const local = easeOutCubic((t - 0.24) / 0.19);
      position = this.raised.position.clone().lerp(this.scoop.position, local);
      rotation = new THREE.Euler(
        THREE.MathUtils.lerp(this.raised.rotation.x, this.scoop.rotation.x, local),
        THREE.MathUtils.lerp(this.raised.rotation.y, this.scoop.rotation.y, local),
        THREE.MathUtils.lerp(this.raised.rotation.z, this.scoop.rotation.z, local),
      );
    } else {
      const local = clamp((t - 0.43) / 0.57, 0, 1);
      const back = 1 - easeOutCubic(local);
      position = this.rest.position.clone().lerp(this.scoop.position, back);
      rotation = new THREE.Euler(
        THREE.MathUtils.lerp(this.rest.rotation.x, this.scoop.rotation.x, back),
        THREE.MathUtils.lerp(this.rest.rotation.y, this.scoop.rotation.y, back),
        THREE.MathUtils.lerp(this.rest.rotation.z, this.scoop.rotation.z, back),
      );
    }

    this.group.position.copy(position);
    this.group.position.y += Math.sin(this.age * 32) * 0.006 * (1 - t);
    this.group.rotation.copy(rotation);

    if (t >= 1) {
      this.active = false;
      this.group.visible = false;
    }
  }
}
