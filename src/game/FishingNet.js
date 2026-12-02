import * as THREE from 'three';
import { clamp, easeOutCubic, makeCanvasTexture } from '../utils.js';

/**
 * 第一人称手持抄网。
 * 平时停在屏幕中下方；撒网时网口会沿视线移向目标海鲜，
 * 在鱼被捕获的瞬间停在鱼的位置上方，再收网回到手边。
 */
export class FishingNet {
  constructor(camera, { mobile = false } = {}) {
    this.camera = camera;
    this.baseScale = mobile ? 0.64 : 0.92;
    this.group = new THREE.Group();
    this.group.name = 'first-person-net';
    this.group.visible = false;
    this.group.frustumCulled = false;
    this.group.renderOrder = 30;

    this.age = 0;
    this.time = 0;
    this.active = false;
    this.held = false;
    this.duration = 1.16;
    this.impactAt = 0.34;
    this.impactFired = false;
    this.onImpact = null;
    this.target = null;
    this.targetPoint = new THREE.Vector3();
    this.localTarget = new THREE.Vector3();

    const bamboo = new THREE.MeshStandardMaterial({
      color: '#8b6a43',
      roughness: 0.62,
      metalness: 0.02,
      emissive: new THREE.Color('#3e2b18'),
      emissiveIntensity: 0.15,
    });
    const frame = new THREE.MeshStandardMaterial({
      color: '#d8b878',
      roughness: 0.34,
      metalness: 0.38,
      emissive: new THREE.Color('#5a4523'),
      emissiveIntensity: 0.12,
    });
    const netTexture = makeCanvasTexture(256, 256, (ctx, w, h) => {
      ctx.clearRect(0, 0, w, h);
      // 半透明网衣：菱形网眼，边缘略深，方便在浅色水面上看清。
      ctx.strokeStyle = 'rgba(246, 235, 207, .74)';
      ctx.lineWidth = 2.2;
      const step = 22;
      for (let i = -h; i < w + h; i += step) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + h, h);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(i + h, 0);
        ctx.lineTo(i, h);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(91, 77, 53, .25)';
      ctx.lineWidth = 4;
      ctx.strokeRect(0, 0, w, h);
    }, {
      wrapS: THREE.RepeatWrapping,
      wrapT: THREE.RepeatWrapping,
      repeat: [2.6, 2],
      anisotropy: 4,
    });
    const netMaterial = new THREE.MeshStandardMaterial({
      map: netTexture,
      color: '#f0e4c7',
      roughness: 0.88,
      metalness: 0.02,
      transparent: true,
      opacity: 0.9,
      alphaTest: 0.08,
      side: THREE.DoubleSide,
      depthWrite: false,
      emissive: new THREE.Color('#736a52'),
      emissiveIntensity: 0.08,
    });
    this.netMaterial = netMaterial;

    const model = new THREE.Group();
    this.model = model;

    // 网口：水平向上开口，镜头从上方能看到网圈和网兜。
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.019, 7, 44), frame);
    hoop.rotation.x = Math.PI / 2;
    model.add(hoop);
    this.hoop = hoop;

    const hoopOuter = new THREE.Mesh(new THREE.TorusGeometry(0.325, 0.007, 4, 40), frame);
    hoopOuter.rotation.x = Math.PI / 2;
    hoopOuter.position.y = 0.015;
    model.add(hoopOuter);

    // 真正的网兜：从网圈向下收口，带菱形网衣纹理。
    const bagPoints = [
      new THREE.Vector2(0.305, 0),
      new THREE.Vector2(0.295, -0.06),
      new THREE.Vector2(0.25, -0.14),
      new THREE.Vector2(0.19, -0.23),
      new THREE.Vector2(0.12, -0.32),
      new THREE.Vector2(0.06, -0.4),
      new THREE.Vector2(0.014, -0.46),
    ];
    const bag = new THREE.Mesh(new THREE.LatheGeometry(bagPoints, 28), netMaterial);
    bag.position.y = -0.02;
    bag.renderOrder = 31;
    model.add(bag);
    this.bag = bag;

    // 网圈上的一圈系绳。
    const ropeMat = new THREE.LineBasicMaterial({
      color: '#f8edcf',
      transparent: true,
      opacity: 0.74,
    });
    const rope = [];
    for (let i = 0; i < 18; i += 1) {
      const a = (i / 18) * Math.PI * 2;
      const b = ((i + 1) / 18) * Math.PI * 2;
      rope.push(
        new THREE.Vector3(Math.cos(a) * 0.315, 0.01, Math.sin(a) * 0.315),
        new THREE.Vector3(Math.cos(b) * 0.315, 0.01, Math.sin(b) * 0.315),
      );
    }
    model.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(rope), ropeMat));

    // 竹柄：从网圈后侧伸向玩家身体下方，不穿过网兜。
    // 手柄沿网圈中轴垂直向下，从第一人称看位于屏幕正中。
    const handleStart = new THREE.Vector3(0, -0.008, 0.22);
    const handleEnd = new THREE.Vector3(0, -1.02, 0.82);
    const handle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.018, 0.028, handleStart.distanceTo(handleEnd), 8),
      bamboo,
    );
    handle.position.copy(handleStart).add(handleEnd).multiplyScalar(0.5);
    handle.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0),
      handleEnd.clone().sub(handleStart).normalize(),
    );
    model.add(handle);

    const wrap = new THREE.Mesh(new THREE.TorusGeometry(0.037, 0.012, 5, 10), frame);
    wrap.position.copy(handleStart).lerp(handleEnd, 0.19);
    wrap.quaternion.copy(handle.quaternion);
    wrap.rotateX(Math.PI / 2);
    model.add(wrap);

    const grip = new THREE.Mesh(
      new THREE.CylinderGeometry(0.032, 0.038, 0.38, 8),
      new THREE.MeshStandardMaterial({ color: '#73654b', roughness: 0.9 }),
    );
    grip.position.copy(handleStart).lerp(handleEnd, 0.7);
    grip.quaternion.copy(handle.quaternion);
    model.add(grip);

    model.traverse((obj) => {
      obj.frustumCulled = false;
      obj.renderOrder = 30;
    });

    this.group.add(model);
    this.camera.add(this.group);

    this.restPosition = new THREE.Vector3(0, -0.43, -1.32);
    this.restRotation = new THREE.Euler(0.16, 0.02, 0.035);
    this.windupPosition = new THREE.Vector3(0, -0.49, -1.2);
    this.windupRotation = new THREE.Euler(0.08, 0.04, 0.01);
    this.group.position.copy(this.restPosition);
    this.group.rotation.copy(this.restRotation);
    this.group.scale.setScalar(this.baseScale);
  }

  setHeld(held) {
    if (this.held === held) return;
    this.held = held;
    if (!this.active) {
      this.group.visible = held;
      if (held) {
        this.group.position.copy(this.restPosition);
        this.group.rotation.copy(this.restRotation);
      }
    }
  }

  cancel() {
    this.active = false;
    this.age = 0;
    this.onImpact = null;
    this.target = null;
    this.impactFired = false;
    this.group.visible = this.held;
    if (this.held) {
      this.group.position.copy(this.restPosition);
      this.group.rotation.copy(this.restRotation);
    }
  }

  play(onImpact, target = null) {
    if (this.active) return false;
    this.active = true;
    this.age = 0;
    this.impactFired = false;
    this.onImpact = onImpact;
    this.target = target;
    this.group.visible = true;
    this.group.position.copy(this.restPosition);
    this.group.rotation.copy(this.restRotation);
    this.group.scale.setScalar(this.baseScale);
    this.bag.scale.set(1, 1, 1);
    return true;
  }

  /** 把目标的世界坐标压到镜头前 1.35m 的同一视线方向上。 */
  aimPosition() {
    if (!this.target) return null;
    if (this.target.isObject3D) this.targetPoint.copy(this.target.position);
    else this.targetPoint.copy(this.target);
    this.camera.updateMatrixWorld();
    this.localTarget.copy(this.targetPoint).applyMatrix4(this.camera.matrixWorldInverse);
    if (this.localTarget.z > -0.55) return null;
    const depth = 1.35;
    const factor = depth / -this.localTarget.z;
    return new THREE.Vector3(
      clamp(this.localTarget.x * factor, -0.78, 0.78),
      clamp(this.localTarget.y * factor, -0.72, 0.18) + 0.01,
      -depth,
    );
  }

  update(dt) {
    this.time += dt;
    if (!this.active) {
      if (this.held) {
        const bob = Math.sin(this.time * 1.55) * 0.007;
        const sway = Math.sin(this.time * 0.82) * 0.006;
        this.group.visible = true;
        this.group.position.copy(this.restPosition);
        this.group.position.y += bob;
        this.group.position.x += sway;
        this.group.rotation.copy(this.restRotation);
        this.group.rotation.z += Math.sin(this.time * 0.95) * 0.006;
      } else {
        this.group.visible = false;
      }
      return;
    }

    this.age += dt;
    const t = clamp(this.age / this.duration, 0, 1);
    if (this.age >= this.impactAt && !this.impactFired) {
      this.impactFired = true;
      this.onImpact?.();
    }

    const aim = this.aimPosition();
    const rest = this.restPosition;
    let position;
    let rotation;
    let scale = this.baseScale;

    if (t < 0.16) {
      // 手腕先把网提起来
      const p = easeOutCubic(t / 0.16);
      position = rest.clone().lerp(this.windupPosition, p);
      rotation = new THREE.Euler(
        THREE.MathUtils.lerp(this.restRotation.x, this.windupRotation.x, p),
        THREE.MathUtils.lerp(this.restRotation.y, this.windupRotation.y, p),
        THREE.MathUtils.lerp(this.restRotation.z, this.windupRotation.z, p),
      );
    } else if (t < 0.34) {
      // 网圈顺着目标在屏幕中的方向探出
      const p = easeOutCubic((t - 0.16) / 0.18);
      const targetPos = aim || new THREE.Vector3(0, -0.22, -1.35);
      position = this.windupPosition.clone().lerp(targetPos, p);
      rotation = new THREE.Euler(
        THREE.MathUtils.lerp(this.windupRotation.x, 0.28, p),
        THREE.MathUtils.lerp(this.windupRotation.y, 0.06, p),
        0,
      );
      scale = THREE.MathUtils.lerp(this.baseScale, this.baseScale * 1.1, p);
    } else if (t < 0.7) {
      // 捕获瞬间网身在鱼上方停住，网衣轻微收拢
      const targetPos = aim || new THREE.Vector3(0, -0.22, -1.35);
      position = targetPos.clone();
      position.y += Math.sin(clamp((t - 0.34) / 0.36, 0, 1) * Math.PI) * 0.035;
      rotation = new THREE.Euler(0.3, 0.06, Math.sin(t * 24) * 0.015);
      scale = this.baseScale * 1.1;
      const close = clamp((t - 0.36) / 0.2, 0, 1);
      this.bag.scale.set(1 - close * 0.18, 1 - close * 0.08, 1 - close * 0.18);
    } else {
      // 收网
      const p = easeOutCubic((t - 0.7) / 0.3);
      const back = 1 - p;
      position = rest.clone().lerp(aim || new THREE.Vector3(0, -0.22, -1.35), back);
      rotation = new THREE.Euler(
        THREE.MathUtils.lerp(this.restRotation.x, 0.3, back),
        THREE.MathUtils.lerp(this.restRotation.y, 0.06, back),
        THREE.MathUtils.lerp(this.restRotation.z, 0, back),
      );
      scale = THREE.MathUtils.lerp(this.baseScale, this.baseScale * 1.1, back);
      this.bag.scale.set(0.82, 0.92, 0.82);
    }

    // 手持网始终略带行走呼吸感。
    position.y += Math.sin(this.time * 2.1) * 0.0035;
    this.group.position.copy(position);
    this.group.rotation.copy(rotation);
    this.group.scale.setScalar(scale);

    if (t >= 1) {
      this.active = false;
      this.onImpact = null;
      this.target = null;
      this.bag.scale.set(1, 1, 1);
      this.group.position.copy(this.restPosition);
      this.group.rotation.copy(this.restRotation);
      this.group.scale.setScalar(this.baseScale);
      this.group.visible = this.held;
    }
  }
}
