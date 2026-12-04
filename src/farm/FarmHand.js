import * as THREE from 'three';

const SKIN = new THREE.MeshStandardMaterial({ color: '#d6a57d', roughness: 0.74, metalness: 0 });
const SKIN_LIGHT = new THREE.MeshStandardMaterial({ color: '#e2b48d', roughness: 0.76 });
const NAIL = new THREE.MeshStandardMaterial({ color: '#efd3b8', roughness: 0.58 });
const CUFF = new THREE.MeshStandardMaterial({ color: '#405b4b', roughness: 0.9 });
const CUFF_EDGE = new THREE.MeshStandardMaterial({ color: '#c9a76a', roughness: 0.55, metalness: 0.2 });

function capsule(parent, radius, length, material, position, rotation = [0, 0, 0], segments = 7) {
  const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(radius, length, 3, segments), material);
  mesh.position.set(position[0], position[1], position[2]);
  mesh.rotation.set(rotation[0], rotation[1], rotation[2]);
  mesh.castShadow = false;
  mesh.receiveShadow = false;
  parent.add(mesh);
  return mesh;
}

/**
 * 农场里的 3D 鼠标手：悬挂在相机前，跟随屏幕鼠标移动。
 * 伸出的食指是瞄准点；按下抓取时收指，随后恢复。
 */
export class FarmHand {
  constructor(camera, { scale = 0.28 } = {}) {
    this.camera = camera;
    this.group = new THREE.Group();
    this.group.name = 'farm-3d-hand';
    this.group.scale.setScalar(scale);
    this.group.visible = false;
    camera.add(this.group);

    const hand = new THREE.Group();
    this.hand = hand;
    this.group.add(hand);

    // 手掌与腕部
    const palm = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 7), SKIN);
    palm.scale.set(0.13, 0.16, 0.07);
    palm.position.set(0, 0.04, 0);
    hand.add(palm);
    const heel = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 5), SKIN_LIGHT);
    heel.scale.set(0.1, 0.07, 0.065);
    heel.position.set(0, -0.07, 0.01);
    hand.add(heel);
    // 袖口
    capsule(hand, 0.09, 0.24, CUFF, [0, -0.28, 0.01], [0.03, 0, 0], 8);
    capsule(hand, 0.075, 0.07, CUFF_EDGE, [0, -0.14, 0.01], [0, 0, 0], 8);

    // 食指：瞄准方向
    this.index = new THREE.Group();
    this.index.position.set(-0.035, 0.14, 0.0);
    this.index.rotation.z = 0.04;
    hand.add(this.index);
    capsule(this.index, 0.032, 0.21, SKIN, [0, 0.11, 0], [0, 0, 0], 8);
    const indexJoint = new THREE.Group();
    indexJoint.position.set(0, 0.2, 0);
    indexJoint.rotation.x = -0.08;
    this.index.add(indexJoint);
    capsule(indexJoint, 0.028, 0.15, SKIN_LIGHT, [0, 0.07, 0], [0, 0, 0], 8);
    const nail = new THREE.Mesh(new THREE.SphereGeometry(1, 6, 4), NAIL);
    nail.scale.set(0.018, 0.025, 0.036);
    nail.position.set(0, 0.145, -0.018);
    indexJoint.add(nail);

    // 三根收拢的手指
    this.folded = [];
    for (let i = 0; i < 3; i += 1) {
      const pivot = new THREE.Group();
      pivot.position.set(0.055 + i * 0.036, 0.12 - i * 0.01, 0);
      pivot.rotation.z = -0.12 - i * 0.1;
      pivot.rotation.x = -1.15;
      hand.add(pivot);
      capsule(pivot, 0.027, 0.15, SKIN, [0, 0.065, 0], [0, 0, 0], 7);
      const tip = new THREE.Group();
      tip.position.set(0, 0.13, 0);
      tip.rotation.x = -1.3;
      pivot.add(tip);
      capsule(tip, 0.024, 0.08, SKIN_LIGHT, [0, 0.035, 0], [0, 0, 0], 7);
      this.folded.push({ pivot, tip, baseZ: pivot.rotation.z });
    }

    // 拇指
    this.thumb = new THREE.Group();
    this.thumb.position.set(-0.12, -0.01, 0.005);
    this.thumb.rotation.z = 0.85;
    this.thumb.rotation.x = -0.25;
    hand.add(this.thumb);
    capsule(this.thumb, 0.034, 0.13, SKIN_LIGHT, [0, 0.06, 0], [0, 0, 0], 8);
    this.thumbTip = new THREE.Group();
    this.thumbTip.position.set(0, 0.12, 0);
    this.thumbTip.rotation.x = -0.35;
    this.thumb.add(this.thumbTip);
    capsule(this.thumbTip, 0.026, 0.07, SKIN, [0, 0.03, 0], [0, 0, 0], 7);

    this.state = 'idle';
    this.grabT = 0;
    this.visible = false;
    this.time = 0;
  }

  setVisible(visible) {
    this.visible = visible;
    this.group.visible = visible;
    if (!visible) this.reset();
  }

  setScreen(ndcX, ndcY) {
    const halfH = Math.tan(THREE.MathUtils.degToRad(this.camera.fov * 0.5)) * 0.9;
    const halfW = halfH * this.camera.aspect;
    // 指尖对准鼠标，手掌落在指针下方，避免挡住被瞄准的动物。
    this.group.position.set(ndcX * halfW + 0.018, ndcY * halfH - 0.108, -0.9);
  }

  grab() {
    if (this.state === 'grab') return;
    this.state = 'grab';
    this.grabT = 0;
  }

  reset() {
    this.state = 'idle';
    this.grabT = 0;
    for (const finger of this.folded) {
      finger.pivot.rotation.x = -1.15;
      finger.pivot.rotation.z = finger.baseZ;
      finger.tip.rotation.x = -1.3;
    }
    this.thumb.rotation.z = 0.85;
  }

  update(dt, time) {
    if (!this.group.visible) return;
    this.time = time;
    const breathe = Math.sin(time * 1.4) * 0.012;
    if (this.state === 'grab') {
      this.grabT = Math.min(1, this.grabT + dt / 0.4);
      const t = this.grabT;
      const curl = Math.sin(Math.min(1, t * 1.5) * Math.PI * 0.5);
      this.index.rotation.z = 0.04 + curl * 0.42;
      this.index.rotation.x = -curl * 0.55;
      for (const finger of this.folded) {
        finger.pivot.rotation.x = -1.15 - curl * 0.26;
        finger.pivot.rotation.z = finger.baseZ + curl * 0.08;
      }
      this.thumb.rotation.z = 0.85 - curl * 0.38;
      this.hand.position.set(0, 0.02 - Math.sin(t * Math.PI) * 0.035 + breathe, -0.02 * Math.sin(t * Math.PI));
      this.hand.rotation.x = -0.06 + Math.sin(t * Math.PI) * 0.16;
      if (t >= 1) {
        this.state = 'recover';
        this.grabT = 0;
      }
    } else if (this.state === 'recover') {
      this.grabT = Math.min(1, this.grabT + dt / 0.26);
      const k = Math.min(1, dt * 12);
      this.index.rotation.z += (0.04 - this.index.rotation.z) * k;
      this.index.rotation.x += (0 - this.index.rotation.x) * k;
      for (const finger of this.folded) {
        finger.pivot.rotation.x += (-1.15 - finger.pivot.rotation.x) * k;
        finger.pivot.rotation.z += (finger.baseZ - finger.pivot.rotation.z) * k;
      }
      this.thumb.rotation.z += (0.85 - this.thumb.rotation.z) * k;
      this.hand.position.set(0, breathe, 0);
      this.hand.rotation.x = 0;
      if (this.grabT >= 1) this.state = 'idle';
    } else {
      this.hand.position.set(0, breathe, 0);
      this.hand.rotation.x = 0;
      this.index.rotation.z = 0.04;
      this.index.rotation.x = 0;
    }
  }
}
