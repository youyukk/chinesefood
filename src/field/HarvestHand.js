import * as THREE from 'three';

const SKIN = new THREE.MeshStandardMaterial({ color: '#c88f6a', roughness: 0.78, metalness: 0 });
const SKIN_LIGHT = new THREE.MeshStandardMaterial({ color: '#d5a17c', roughness: 0.8 });
const NAIL = new THREE.MeshStandardMaterial({ color: '#e7c4aa', roughness: 0.6 });
const SLEEVE = new THREE.MeshStandardMaterial({ color: '#405d4d', roughness: 0.92 });
const CUFF = new THREE.MeshStandardMaterial({ color: '#d6c8a8', roughness: 0.9 });

function capsule(parent, radius, length, material, position, rotation = [0, 0, 0], segments = 8) {
  const geo = new THREE.CapsuleGeometry(radius, length, 3, segments);
  const mesh = new THREE.Mesh(geo, material);
  mesh.position.set(position[0], position[1], position[2]);
  mesh.rotation.set(rotation[0], rotation[1], rotation[2]);
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  parent.add(mesh);
  return mesh;
}

/**
 * 第一人称采摘的手：常驻屏幕中间下方，抓取时抬手、收指。
 * 不依赖图片，全部由低面数几何组成。
 */
export class HarvestHand {
  constructor(camera, { scale = 0.72 } = {}) {
    this.camera = camera;
    this.group = new THREE.Group();
    this.group.name = 'harvest-hand';
    this.group.position.set(0, -0.49, -0.82);
    this.group.rotation.set(-0.12, 0, 0);
    this.group.scale.setScalar(scale);
    this.group.visible = false;
    camera.add(this.group);

    this.arm = new THREE.Group();
    this.group.add(this.arm);

    // 袖口与前臂，从画面下沿伸进来
    capsule(this.arm, 0.09, 0.3, SLEEVE, [0, -0.24, 0.02], [0.02, 0, 0.02], 8);
    capsule(this.arm, 0.075, 0.12, CUFF, [0, -0.11, 0.015], [0, 0, 0], 8);
    capsule(this.arm, 0.065, 0.22, SKIN, [0, 0.015, 0.0], [0, 0, 0], 8);

    const palm = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 7), SKIN);
    palm.scale.set(0.115, 0.14, 0.075);
    palm.position.set(0, 0.105, -0.005);
    this.arm.add(palm);

    const heel = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 5), SKIN_LIGHT);
    heel.scale.set(0.09, 0.055, 0.06);
    heel.position.set(0, 0.0, 0.01);
    this.arm.add(heel);

    this.fingers = [];
    const fingerData = [
      [-0.075, 0.13, 0.012, 0.16, -0.12],
      [-0.026, 0.16, 0.007, 0.185, -0.08],
      [0.027, 0.16, 0.007, 0.18, -0.08],
      [0.076, 0.135, 0.012, 0.16, -0.12],
    ];
    for (const [x, y, z, length, splay] of fingerData) {
      const pivot = new THREE.Group();
      pivot.position.set(x, y, z);
      pivot.rotation.z = splay;
      pivot.rotation.x = -0.1;
      this.arm.add(pivot);
      const lower = capsule(pivot, 0.026, length * 0.55, SKIN, [0, length * 0.26, 0], [0, 0, 0], 7);
      const joint = new THREE.Group();
      joint.position.set(0, length * 0.52, 0);
      joint.rotation.x = -0.16;
      pivot.add(joint);
      capsule(joint, 0.023, length * 0.42, SKIN_LIGHT, [0, length * 0.18, 0], [0, 0, 0], 7);
      const nail = new THREE.Mesh(new THREE.SphereGeometry(1, 6, 4), NAIL);
      nail.scale.set(0.017, 0.021, 0.032);
      nail.position.set(0, length * 0.38, -0.014);
      joint.add(nail);
      this.fingers.push({ pivot, joint, baseX: pivot.rotation.x, baseZ: splay });
      lower.castShadow = false;
    }

    const thumb = new THREE.Group();
    thumb.position.set(-0.095, 0.07, 0.008);
    thumb.rotation.z = 0.75;
    thumb.rotation.x = -0.25;
    this.arm.add(thumb);
    capsule(thumb, 0.03, 0.15, SKIN_LIGHT, [0, 0.075, 0], [0, 0, 0], 7);
    const thumbTip = new THREE.Group();
    thumbTip.position.set(0, 0.14, 0);
    thumbTip.rotation.x = -0.32;
    thumb.add(thumbTip);
    capsule(thumbTip, 0.024, 0.08, SKIN, [0, 0.04, 0], [0, 0, 0], 7);
    this.thumb = thumb;

    this.state = 'idle';
    this.grabT = 0;
    this.time = 0;
    this.onGrabPeak = null;
  }

  setVisible(visible) {
    this.group.visible = visible;
    if (!visible) this.reset();
  }

  grab(onPeak) {
    if (this.state === 'grab') return false;
    this.state = 'grab';
    this.grabT = 0;
    this.onGrabPeak = onPeak || null;
    return true;
  }

  reset() {
    this.state = 'idle';
    this.grabT = 0;
    this.onGrabPeak = null;
    this.arm.rotation.set(0, 0, 0);
    this.arm.position.set(0, 0, 0);
    for (const finger of this.fingers) {
      finger.pivot.rotation.x = -0.1;
      finger.joint.rotation.x = -0.16;
      finger.pivot.rotation.z = finger.baseZ;
    }
    this.thumb.rotation.z = 0.75;
  }

  update(dt, time) {
    if (!this.group.visible) return;
    this.time = time;
    const idleY = Math.sin(time * 1.35) * 0.006;
    if (this.state === 'grab') {
      this.grabT = Math.min(1, this.grabT + dt / 0.52);
      const t = this.grabT;
      const lift = Math.sin(t * Math.PI) * 0.12;
      const reach = Math.sin(t * Math.PI) * 0.055;
      this.group.position.set(0, -0.49 + lift + idleY, -0.82 + reach);
      this.group.rotation.x = -0.12 + Math.sin(t * Math.PI) * 0.24;
      this.group.rotation.z = Math.sin(t * Math.PI) * -0.035;
      const curl = Math.sin(Math.min(1, t * 1.35) * Math.PI * 0.5);
      for (const finger of this.fingers) {
        finger.pivot.rotation.x = -0.1 - curl * 0.62;
        finger.joint.rotation.x = -0.16 - curl * 0.75;
      }
      this.thumb.rotation.z = 0.75 + curl * 0.18;
      if (t >= 0.55 && this.onGrabPeak) {
        const cb = this.onGrabPeak;
        this.onGrabPeak = null;
        cb();
      }
      if (t >= 1) {
        this.state = 'return';
        this.grabT = 0;
      }
    } else if (this.state === 'return') {
      this.grabT = Math.min(1, this.grabT + dt / 0.26);
      const t = 1 - this.grabT;
      this.group.position.set(0, -0.49 + Math.sin(t * Math.PI * 0.5) * 0.05 + idleY, -0.82);
      this.group.rotation.x = -0.12;
      this.group.rotation.z = 0;
      for (const finger of this.fingers) {
        finger.pivot.rotation.x += (-0.1 - finger.pivot.rotation.x) * Math.min(1, dt * 10);
        finger.joint.rotation.x += (-0.16 - finger.joint.rotation.x) * Math.min(1, dt * 10);
      }
      if (this.grabT >= 1) this.state = 'idle';
    } else {
      this.group.position.set(0, -0.49 + idleY, -0.82);
      this.group.rotation.x = -0.12;
      this.group.rotation.z = Math.sin(time * 0.7) * 0.006;
    }
  }
}
