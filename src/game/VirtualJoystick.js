/**
 * 手机端透明虚拟摇杆。
 * 只负责把拖拽方向写回 Controls；不产生任何脚步声或额外 UI 音效。
 */
export class VirtualJoystick {
  constructor({ element, onChange, onStart, onEnd } = {}) {
    this.element = element;
    this.base = element?.querySelector('.virtual-joystick__base') || null;
    this.knob = element?.querySelector('.virtual-joystick__knob') || null;
    this.onChange = onChange || (() => {});
    this.onStart = onStart || (() => {});
    this.onEnd = onEnd || (() => {});
    this.enabled = false;
    this.pointerId = null;
    this.center = { x: 0, y: 0 };
    this.radius = 1;
    this.vector = { x: 0, z: 0 };
    this.bind();
  }

  bind() {
    if (!this.element || !this.base || !this.knob) return;
    this.onPointerDown = (event) => {
      if (!this.enabled) return;
      if (event.pointerId === this.pointerId) return;
      event.preventDefault();
      event.stopPropagation();
      this.pointerId = event.pointerId;
      this.element.setPointerCapture?.(event.pointerId);
      const rect = this.base.getBoundingClientRect();
      this.center.x = rect.left + rect.width / 2;
      this.center.y = rect.top + rect.height / 2;
      this.radius = Math.max(24, rect.width * 0.34);
      this.element.classList.add('is-dragging');
      this.update(event.clientX, event.clientY);
      this.onStart();
    };
    this.onPointerMove = (event) => {
      if (event.pointerId !== this.pointerId) return;
      event.preventDefault();
      this.update(event.clientX, event.clientY);
    };
    this.onPointerUp = (event) => {
      if (event.pointerId !== this.pointerId) return;
      event.preventDefault();
      this.reset();
    };
    this.onPointerCancel = (event) => {
      if (event.pointerId !== this.pointerId) return;
      this.reset();
    };
    this.element.addEventListener('pointerdown', this.onPointerDown);
    this.element.addEventListener('pointermove', this.onPointerMove);
    this.element.addEventListener('pointerup', this.onPointerUp);
    this.element.addEventListener('pointercancel', this.onPointerCancel);
    this.element.addEventListener('lostpointercapture', this.onPointerCancel);
  }

  update(clientX, clientY) {
    let dx = clientX - this.center.x;
    let dy = clientY - this.center.y;
    const length = Math.hypot(dx, dy);
    if (length > this.radius) {
      dx = (dx / length) * this.radius;
      dy = (dy / length) * this.radius;
    }
    const x = dx / this.radius;
    const z = -dy / this.radius;
    this.vector.x = x;
    this.vector.z = z;
    if (this.knob) {
      this.knob.style.transform = `translate(calc(-50% + ${dx.toFixed(1)}px), calc(-50% + ${dy.toFixed(1)}px))`;
    }
    this.onChange(x, z);
  }

  reset() {
    this.pointerId = null;
    this.vector.x = 0;
    this.vector.z = 0;
    this.element?.classList.remove('is-dragging');
    if (this.knob) this.knob.style.transform = 'translate(-50%, -50%)';
    this.onChange(0, 0);
    this.onEnd();
  }

  setEnabled(enabled) {
    const next = Boolean(enabled && this.element);
    if (next === this.enabled) return;
    this.enabled = next;
    this.element?.classList.toggle('is-visible', next);
    this.element?.setAttribute('aria-hidden', String(!next));
    if (!next) this.reset();
  }

  destroy() {
    if (!this.element) return;
    this.element.removeEventListener('pointerdown', this.onPointerDown);
    this.element.removeEventListener('pointermove', this.onPointerMove);
    this.element.removeEventListener('pointerup', this.onPointerUp);
    this.element.removeEventListener('pointercancel', this.onPointerCancel);
    this.element.removeEventListener('lostpointercapture', this.onPointerCancel);
  }
}
