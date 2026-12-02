import * as THREE from 'three';
import { LAYOUT, isInPond } from '../world/layout.js';
import { groundHeightAt, walkSurfaceHeightAt } from '../world/terrainMath.js';
import { clamp, dampAngle, damp } from '../utils.js';

/**
 * 第一人称点地移动。
 * 桌面端与手机共用一套逻辑：轻点地面走路，按住拖动环顾。
 */
export class PlayerControls {
  constructor({ camera, canvas, nav, callbacks = {} }) {
    this.camera = camera;
    this.canvas = canvas;
    this.nav = nav;
    this.callbacks = callbacks;
    this.enabled = false;
    this.position = new THREE.Vector3(LAYOUT.spawn.x, LAYOUT.walkY, LAYOUT.spawn.z);
    this.groundY = groundHeightAt(LAYOUT.spawn.x, LAYOUT.spawn.z);
    this.inWater = isInPond(LAYOUT.spawn.x, LAYOUT.spawn.z);
    this.yaw = LAYOUT.spawn.yaw;
    this.pitch = LAYOUT.spawn.pitch;
    this.path = [];
    this.pathIndex = 0;
    this.moving = false;
    this.currentSpeed = 0;
    this.walkSpeed = 4.25;
    this.bobPhase = 0;
    this.bobAmount = 0;
    this.stepAccumulator = 0;
    this.pointerDown = false;
    this.dragging = false;
    this.pointerId = null;
    this.startPointer = { x: 0, y: 0 };
    this.lastPointer = { x: 0, y: 0 };
    this.clientPointer = { x: 0, y: 0 };
    this.ndc = new THREE.Vector2();
    this.dragThreshold = 7;
    this.justLookedAt = 0;
    this.walkTarget = null;
    this.destination = null;

    this.camera.rotation.order = 'YXZ';
    this.raycaster = new THREE.Raycaster();

    this.bindEvents();
    this.applyCamera(0);
  }

  bindEvents() {
    this.onPointerDown = (event) => {
      if (!this.enabled) return;
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      if (this.dragging) return;
      this.pointerDown = true;
      this.dragging = false;
      this.pointerId = event.pointerId;
      this.startPointer.x = event.clientX;
      this.startPointer.y = event.clientY;
      this.lastPointer.x = event.clientX;
      this.lastPointer.y = event.clientY;
      this.clientPointer.x = event.clientX;
      this.clientPointer.y = event.clientY;
      this.canvas.setPointerCapture?.(event.pointerId);
    };

    this.onPointerMove = (event) => {
      this.clientPointer.x = event.clientX;
      this.clientPointer.y = event.clientY;
      this.updateNdc(event.clientX, event.clientY);
      if (!this.enabled) return;
      if (!this.pointerDown || event.pointerId !== this.pointerId) {
        if (event.pointerType === 'mouse') {
          this.callbacks.onHover?.({ ndc: this.ndc.clone(), clientX: event.clientX, clientY: event.clientY });
        }
        return;
      }
      const dx = event.clientX - this.lastPointer.x;
      const dy = event.clientY - this.lastPointer.y;
      const totalX = event.clientX - this.startPointer.x;
      const totalY = event.clientY - this.startPointer.y;
      if (!this.dragging && Math.hypot(totalX, totalY) > this.dragThreshold) {
        this.dragging = true;
        this.stop();
        this.callbacks.onLookStart?.();
      }
      if (this.dragging) {
        const sensitivity = event.pointerType === 'touch' ? 0.0042 : 0.0031;
        // 鼠标水平拖拽采用反向操控：向左拖，视野转向右侧。
        // 触屏保留直接拖拽手感，避免手机上出现反直觉的方向。
        const horizontalSign = event.pointerType === 'mouse' ? 1 : -1;
        this.yaw += dx * sensitivity * horizontalSign;
        this.pitch = clamp(this.pitch - dy * sensitivity * 0.82, -1.18, 0.72);
        this.justLookedAt = 0.32;
        this.callbacks.onLook?.();
      }
      this.lastPointer.x = event.clientX;
      this.lastPointer.y = event.clientY;
    };

    this.onPointerUp = (event) => {
      if (!this.enabled) {
        this.pointerDown = false;
        return;
      }
      if (!this.pointerDown || event.pointerId !== this.pointerId) return;
      const wasDragging = this.dragging;
      this.pointerDown = false;
      this.dragging = false;
      this.pointerId = null;
      this.canvas.releasePointerCapture?.(event.pointerId);
      this.updateNdc(event.clientX, event.clientY);
      if (!wasDragging) {
        this.callbacks.onTap?.({
          ndc: this.ndc.clone(),
          clientX: event.clientX,
          clientY: event.clientY,
          pointerType: event.pointerType,
        });
      }
    };

    this.onPointerCancel = () => {
      this.pointerDown = false;
      this.dragging = false;
      this.pointerId = null;
    };

    this.onPointerLeave = () => {
      if (!this.pointerDown) this.callbacks.onHoverEnd?.();
    };

    this.canvas.addEventListener('pointerdown', this.onPointerDown);
    this.canvas.addEventListener('pointermove', this.onPointerMove);
    this.canvas.addEventListener('pointerup', this.onPointerUp);
    this.canvas.addEventListener('pointercancel', this.onPointerCancel);
    this.canvas.addEventListener('pointerleave', this.onPointerLeave);
    this.canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  }

  updateNdc(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    this.ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.clientPointer.x = clientX;
    this.clientPointer.y = clientY;
  }

  setEnabled(enabled) {
    this.enabled = enabled;
    if (!enabled) {
      this.pointerDown = false;
      this.dragging = false;
      this.stop();
    }
  }

  setStart(x, z, yaw = 0, pitch = -0.13) {
    this.stop();
    this.groundY = groundHeightAt(x, z);
    this.position.set(x, this.groundY, z);
    this.inWater = isInPond(x, z);
    this.yaw = yaw;
    this.pitch = pitch;
    this.currentSpeed = 0;
    this.bobPhase = 0;
    this.bobAmount = 0;
    this.destination = null;
    this.applyCamera(0);
  }

  setLook(yaw, pitch) {
    this.yaw = yaw;
    this.pitch = clamp(pitch, -1.18, 0.72);
  }

  moveTo(point) {
    if (!this.enabled) return { ok: false, reason: 'disabled' };
    if (this.path.length && this.destination) {
      const d = Math.hypot(this.destination.x - point.x, this.destination.z - point.z);
      if (d < 0.35) return { ok: true, same: true };
    }
    const path = this.nav.findPath(this.position, point);
    if (!path || !path.length) return { ok: false, reason: 'unreachable' };
    this.path = path;
    this.pathIndex = 0;
    this.destination = new THREE.Vector3(point.x, walkSurfaceHeightAt(point.x, point.z), point.z);
    this.walkTarget = point;
    this.moving = true;
    this.callbacks.onWalkStart?.(point);
    return { ok: true, path };
  }

  stop() {
    const wasMoving = this.moving;
    this.path.length = 0;
    this.pathIndex = 0;
    this.moving = false;
    this.destination = null;
    this.currentSpeed = 0;
    if (wasMoving) this.callbacks.onWalkEnd?.();
  }

  cancelWalk() {
    if (this.moving) {
      this.stop();
      this.callbacks.onWalkCancel?.();
    }
  }

  getPointerNdc() {
    return this.ndc;
  }

  getEyePosition(out = new THREE.Vector3()) {
    return out.copy(this.camera.position);
  }

  getForward(out = new THREE.Vector3()) {
    return this.camera.getWorldDirection(out);
  }

  update(dt, time) {
    if (!this.enabled) {
      this.applyCamera(dt);
      return;
    }
    this.justLookedAt = Math.max(0, this.justLookedAt - dt);
    this.inWater = isInPond(this.position.x, this.position.z);
    if (this.moving && this.path.length) {
      const waypoint = this.path[this.pathIndex];
      if (!waypoint) {
        this.stop();
      } else {
        const dx = waypoint.x - this.position.x;
        const dz = waypoint.z - this.position.z;
        const dist = Math.hypot(dx, dz);
        if (dist < 0.34) {
          this.pathIndex += 1;
          if (this.pathIndex >= this.path.length) {
            this.moveArrived();
          }
        } else {
          const desiredYaw = Math.atan2(-dx, -dz);
          if (this.justLookedAt <= 0) {
            this.yaw = dampAngle(this.yaw, desiredYaw, 7.4, dt);
          }
          const angleDelta = Math.abs((((desiredYaw - this.yaw + Math.PI) % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2) - Math.PI);
          const alignment = angleDelta > 1.4 ? 0.28 : angleDelta > 0.8 ? 0.65 : 1;
          const waterFactor = this.inWater ? 0.7 : 1;
          const targetSpeed = this.walkSpeed * waterFactor * alignment;
          this.currentSpeed = damp(this.currentSpeed, targetSpeed, 5.5, dt);
          const step = Math.min(dist, this.currentSpeed * dt);
          this.position.x += (dx / dist) * step;
          this.position.z += (dz / dist) * step;
          this.inWater = isInPond(this.position.x, this.position.z);
          this.bobPhase += dt * ((this.inWater ? 4.6 : 6.6) + this.currentSpeed * 0.35);
          this.bobAmount = damp(this.bobAmount, 1, 5, dt);
          this.stepAccumulator += step;
          if (this.stepAccumulator > (this.inWater ? 0.68 : 0.78)) {
            this.stepAccumulator = 0;
            this.callbacks.onFootstep?.({ inWater: this.inWater });
          }
        }
      }
    } else {
      this.currentSpeed = damp(this.currentSpeed, 0, 8, dt);
      this.bobAmount = damp(this.bobAmount, 0, 4, dt);
    }
    const targetGround = groundHeightAt(this.position.x, this.position.z);
    this.groundY = damp(this.groundY, targetGround, this.moving ? 10 : 7, dt);
    this.position.y = this.groundY;
    this.applyCamera(dt);
    this.callbacks.onUpdate?.(dt, this);
  }

  moveArrived() {
    this.moving = false;
    this.path.length = 0;
    this.pathIndex = 0;
    this.currentSpeed = 0;
    this.callbacks.onArrive?.(this.destination);
    this.destination = null;
  }

  applyCamera(dt) {
    const bob = this.bobAmount * Math.sin(this.bobPhase) * 0.026;
    const sway = this.bobAmount * Math.sin(this.bobPhase * 0.5) * 0.016;
    const rightX = Math.cos(this.yaw);
    const rightZ = -Math.sin(this.yaw);
    this.camera.position.set(
      this.position.x + rightX * sway,
      this.groundY + LAYOUT.eyeHeight + bob,
      this.position.z + rightZ * sway,
    );
    const roll = this.bobAmount * Math.sin(this.bobPhase * 0.5) * 0.0045;
    this.camera.rotation.set(this.pitch, this.yaw, roll, 'YXZ');
  }

  /**
   * 沿视线在“水面/草地高度场”上求交点，而不是踩一个固定高度的平面。
   * 这样玩家点浅水与点岸边时，落点都在可见表面附近。
   */
  pickGround(ndc) {
    this.raycaster.setFromCamera(ndc, this.camera);
    const ray = this.raycaster.ray;
    if (ray.direction.y >= -0.001) return null;
    let previous = 0;
    let previousDiff = ray.origin.y - walkSurfaceHeightAt(ray.origin.x, ray.origin.z);
    const samplePoint = new THREE.Vector3();
    for (let distance = 0.35; distance <= 88; distance += 0.4) {
      samplePoint.copy(ray.origin).addScaledVector(ray.direction, distance);
      const surface = walkSurfaceHeightAt(samplePoint.x, samplePoint.z);
      const diff = samplePoint.y - surface;
      if (diff <= 0 && previousDiff > 0) {
        // 在两次采样之间二分，保证点击水面和上坡都不会偏很远。
        let low = previous;
        let high = distance;
        for (let i = 0; i < 9; i += 1) {
          const mid = (low + high) * 0.5;
          samplePoint.copy(ray.origin).addScaledVector(ray.direction, mid);
          const midDiff = samplePoint.y - walkSurfaceHeightAt(samplePoint.x, samplePoint.z);
          if (midDiff > 0) low = mid;
          else high = mid;
        }
        samplePoint.copy(ray.origin).addScaledVector(ray.direction, high);
        return new THREE.Vector3(
          samplePoint.x,
          walkSurfaceHeightAt(samplePoint.x, samplePoint.z),
          samplePoint.z,
        );
      }
      previous = distance;
      previousDiff = diff;
    }
    return null;
  }

  /**
   * 计算某个世界坐标在屏幕上的位置，用于鱼获的点击命中与 HUD 提示。
   * 返回 {x, y, visible, depth, screenDistance}
   */
  projectToScreen(worldPosition) {
    const projected = worldPosition.clone().project(this.camera);
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: (projected.x * 0.5 + 0.5) * rect.width,
      y: (-projected.y * 0.5 + 0.5) * rect.height,
      ndcX: projected.x,
      ndcY: projected.y,
      depth: projected.z,
      visible: projected.z > -1 && projected.z < 1 && projected.x > -1.15 && projected.x < 1.15 && projected.y > -1.15 && projected.y < 1.15,
    };
  }

  destroy() {
    this.canvas.removeEventListener('pointerdown', this.onPointerDown);
    this.canvas.removeEventListener('pointermove', this.onPointerMove);
    this.canvas.removeEventListener('pointerup', this.onPointerUp);
    this.canvas.removeEventListener('pointercancel', this.onPointerCancel);
    this.canvas.removeEventListener('pointerleave', this.onPointerLeave);
  }
}
