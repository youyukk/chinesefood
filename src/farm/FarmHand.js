import * as THREE from 'three';

const SKIN = new THREE.MeshStandardMaterial({ color: '#c99169', roughness: 0.76, metalness: 0 });
const SKIN_LIGHT = new THREE.MeshStandardMaterial({ color: '#d9a67d', roughness: 0.78, metalness: 0 });
const NAIL = new THREE.MeshStandardMaterial({ color: '#edcdb0', roughness: 0.55 });
const CUFF = new THREE.MeshStandardMaterial({ color: '#405b4b', roughness: 0.9 });
const CUFF_EDGE = new THREE.MeshStandardMaterial({ color: '#c9a76a', roughness: 0.55, metalness: 0.2 });

function sphereKnuckle(parent, x, y, z, material) {
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 5), material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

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
 * 农场的 3D 鼠标手：四指并拢、掌心朝前，微微收拢成抓取姿态。
 * 手指是整只手的主体，点击时一起向内扣，像真的伸手抓一只动物。
 */
export class FarmHand {
  constructor(camera, { scale = 0.24 } = {}) {
    this.camera = camera;
    this.group = new THREE.Group();
    this.group.name = 'farm-3d-hand';
    this.group.scale.setScalar(scale);
    this.group.visible = false;
    camera.add(this.group);

    this.hand = new THREE.Group();
    this.group.add(this.hand);

    // 手掌和手腕，肤色
    const palm = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), SKIN);
    palm.scale.set(0.145, 0.11, 0.06);
    palm.position.set(0, -0.005, 0.005);
    this.hand.add(palm);
    const heel = new THREE.Mesh(new THREE.SphereGeometry(1, 8, 6), SKIN_LIGHT);
    heel.scale.set(0.1, 0.06, 0.058);
    heel.position.set(0, -0.075, 0.012);
    this.hand.add(heel);
    capsule(this.hand, 0.085, 0.17, CUFF, [0, -0.19, 0.015], [0.03, 0, 0], 8);
    capsule(this.hand, 0.075, 0.055, CUFF_EDGE, [0, -0.105, 0.012], [0, 0, 0], 8);

    // 四指并拢：同一排、同长、同向，稍向内扣。
    this.fingers = [];
    const xs = [-0.093, -0.031, 0.031, 0.093];
    for (let i = 0; i < 4; i += 1) {
      const pivot = new THREE.Group();
      pivot.position.set(xs[i], 0.085, 0.0);
      pivot.rotation.x = -0.56;
      pivot.rotation.z = (xs[i] < 0 ? -1 : 1) * 0.035;
      this.hand.add(pivot);
      // 四指并拢但保留指缝；交替肤色让手指边界读得出来
      const fingerMat = i % 2 ? SKIN_LIGHT : SKIN;
      capsule(pivot, 0.021, 0.16, fingerMat, [0, 0.083, 0], [0, 0, 0], 7);
      const joint = new THREE.Group();
      joint.position.set(0, 0.165, 0);
      joint.rotation.x = -0.58;
      pivot.add(joint);
      capsule(joint, 0.019, 0.09, i % 2 ? SKIN : SKIN_LIGHT, [0, 0.045, 0], [0, 0, 0], 7);
      const nail = new THREE.Mesh(new THREE.SphereGeometry(1, 6, 4), NAIL);
      nail.scale.set(0.015, 0.022, 0.028);
      nail.position.set(0, 0.092, -0.012);
      joint.add(nail);
      // 指节
      sphereKnuckle(this.hand, xs[i], 0.09, 0.012, i % 2 ? SKIN : SKIN_LIGHT);
      this.fingers.push({ pivot, joint, baseX: -0.56, baseZ: pivot.rotation.z });
    }

    // 拇指从侧面合拢
    this.thumb = new THREE.Group();
    this.thumb.position.set(-0.13, -0.035, 0.012);
    this.thumb.rotation.z = 0.58;
    this.thumb.rotation.x = -0.5;
    this.hand.add(this.thumb);
    capsule(this.thumb, 0.035, 0.12, SKIN_LIGHT, [0, 0.055, 0], [0, 0, 0], 8);
    this.thumbTip = new THREE.Group();
    this.thumbTip.position.set(0, 0.1, 0);
    this.thumbTip.rotation.x = -0.4;
    this.thumb.add(this.thumbTip);
    capsule(this.thumbTip, 0.027, 0.06, SKIN, [0, 0.026, 0], [0, 0, 0], 7);

    this.state = 'idle';
    this.grabT = 0;
    this.time = 0;
  }

  setVisible(visible) {
    this.group.visible = visible;
    if (!visible) this.reset();
  }

  setScreen(ndcX, ndcY) {
    const halfH = Math.tan(THREE.MathUtils.degToRad(this.camera.fov * 0.5)) * 0.9;
    const halfW = halfH * this.camera.aspect;
    this.group.position.set(ndcX * halfW + 0.05, ndcY * halfH - 0.065, -0.9);
  }

  grab() {
    if (this.state === 'grab') return;
    this.state = 'grab';
    this.grabT = 0;
  }

  reset() {
    this.state = 'idle';
    this.grabT = 0;
    for (const finger of this.fingers) {
      finger.pivot.rotation.x = finger.baseX;
      finger.pivot.rotation.z = finger.baseZ;
      finger.joint.rotation.x = -0.58;
    }
    this.thumb.rotation.z = 0.58;
  }

  update(dt, time) {
    if (!this.group.visible) return;
    this.time = time;
    const breathe = Math.sin(time * 1.4) * 0.01;
    if (this.state === 'grab') {
      this.grabT = Math.min(1, this.grabT + dt / 0.38);
      const t = this.grabT;
      const curl = Math.sin(Math.min(1, t * 1.55) * Math.PI * 0.5);
      for (const finger of this.fingers) {
        finger.pivot.rotation.x = finger.baseX - curl * 0.92;
        finger.joint.rotation.x = -0.58 - curl * 0.62;
        finger.pivot.rotation.z = finger.baseZ + (finger.baseZ < 0 ? -1 : 1) * curl * 0.025;
      }
      this.thumb.rotation.z = 0.58 - curl * 0.38;
      this.hand.position.set(0, 0.02 - Math.sin(t * Math.PI) * 0.04 + breathe, -0.02 * Math.sin(t * Math.PI));
      this.hand.rotation.x = -0.06 + Math.sin(t * Math.PI) * 0.17;
      this.hand.rotation.z = -0.16 + Math.sin(t * Math.PI) * 0.12;
      if (t >= 1) {
        this.state = 'recover';
        this.grabT = 0;
      }
    } else if (this.state === 'recover') {
      this.grabT = Math.min(1, this.grabT + dt / 0.26);
      const k = Math.min(1, dt * 12);
      for (const finger of this.fingers) {
        finger.pivot.rotation.x += (finger.baseX - finger.pivot.rotation.x) * k;
        finger.pivot.rotation.z += (finger.baseZ - finger.pivot.rotation.z) * k;
        finger.joint.rotation.x += (-0.58 - finger.joint.rotation.x) * k;
      }
      this.thumb.rotation.z += (0.58 - this.thumb.rotation.z) * k;
      this.hand.position.set(0, breathe, 0);
      this.hand.rotation.x = 0;
      this.hand.rotation.z = -0.16;
      if (this.grabT >= 1) this.state = 'idle';
    } else {
      this.hand.position.set(0, breathe, 0);
      this.hand.rotation.x = 0;
      this.hand.rotation.z = -0.16;
      for (const finger of this.fingers) {
        finger.pivot.rotation.x = finger.baseX;
        finger.pivot.rotation.z = finger.baseZ;
        finger.joint.rotation.x = -0.58;
      }
    }
  }
}
