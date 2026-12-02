import * as THREE from 'three';
import { KITCHEN, KITCHEN_EQUIPMENT, kitchenGroundHeight, kitchenSurfaceHeight, kitchenIsWater } from './KitchenConfig.js';
import { KitchenNav } from './KitchenNav.js';
import { KitchenWorld } from './KitchenWorld.js';
import { KitchenAudio } from './KitchenAudio.js';
import { PlayerControls } from '../game/Controls.js';
import { VirtualJoystick } from '../game/VirtualJoystick.js';

const POINTER_COARSE = window.matchMedia?.('(pointer: coarse)')?.matches;
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * 灶房篇：走进一间高梁木顶、砖地木窗的中式厨房，认识二十二件常用设备。
 * 靠近灶台可以起灶关火；设备图鉴集齐后出现“一应俱全”完成卡。
 */
export class KitchenGame {
  constructor(canvas) {
    this.canvas = canvas;
    this.mobile = Boolean(POINTER_COARSE) || window.innerWidth < 820;
    this.debug = new URLSearchParams(window.location.search).get('debug') === '1';
    this.autoStart = new URLSearchParams(window.location.search).get('autostart') === '1';
    this.state = 'loading';
    this.time = 0;
    this.lastFrame = performance.now();
    this.seen = new Set();
    this.discoveryEnabled = false;
    this.toastTimer = null;
    this.stoveNear = false;
    this.hintAccumulator = 0;
    this.audio = new KitchenAudio();
    this.audioStarted = false;

    this.el = {
      loading: document.querySelector('#kitchenLoading'),
      intro: document.querySelector('#kitchenIntro'),
      introStart: document.querySelector('#kitchenIntroStart'),
      hud: document.querySelector('#kitchenHud'),
      roster: document.querySelector('#kitchenRoster'),
      progress: document.querySelector('#kitchenProgress'),
      near: document.querySelector('#kitchenNearby'),
      toast: document.querySelector('#kitchenToast'),
      complete: document.querySelector('#kitchenComplete'),
      completeList: document.querySelector('#kitchenCompleteList'),
      continue: document.querySelector('#kitchenContinue'),
      sound: document.querySelector('#kitchenSound'),
      stoveAction: document.querySelector('#kitchenStoveAction'),
      stoveLabel: document.querySelector('#kitchenStoveLabel'),
      joystick: document.querySelector('#kitchenJoystick'),
    };

    this.nav = new KitchenNav();
    this.world = new KitchenWorld(canvas, { mobile: this.mobile });
    this.controls = new PlayerControls({
      camera: this.world.camera,
      canvas,
      nav: this.nav,
      surface: {
        spawn: KITCHEN.spawn,
        eyeHeight: KITCHEN.eyeHeight,
        walkSpeed: KITCHEN.walkSpeed,
        waterSpeedFactor: 1,
        groundHeight: kitchenGroundHeight,
        surfaceHeight: kitchenSurfaceHeight,
        isWater: kitchenIsWater,
      },
      callbacks: {
        onWalkStart: () => {},
        onWalkEnd: () => {},
        onFootstep: () => {},
        onArrive: () => {},
        onZoom: () => {},
      },
    });
    this.controls.setStart(KITCHEN.spawn.x, KITCHEN.spawn.z, KITCHEN.spawn.yaw, KITCHEN.spawn.pitch);
    this.controls.setEnabled(false);

    this.joystick = new VirtualJoystick({
      element: this.el.joystick,
      onChange: (x, z) => this.controls.setJoystickMove(x, z),
      onStart: () => {},
      onEnd: () => {},
    });

    this.renderRoster();
    this.bind();
    window.addEventListener('resize', () => this.world.resize());
    this.loop = this.loop.bind(this);
    this.frameId = requestAnimationFrame(this.loop);
    this.boot();
  }

  renderRoster() {
    if (!this.el.roster) return;
    this.el.roster.innerHTML = KITCHEN_EQUIPMENT.map((item) => `
      <li class="kitchen-roster__item" data-equipment="${item.id}">
        <span class="kitchen-roster__mark">${String(item.index).padStart(2, '0')}</span>
        <span class="kitchen-roster__text"><b>${item.label}</b><small>${item.group}</small></span>
        <i aria-hidden="true"></i>
      </li>
    `).join('');
    this.el.progress.textContent = `0 / ${KITCHEN_EQUIPMENT.length}`;
  }

  bind() {
    this.el.introStart?.addEventListener('click', () => this.begin());
    this.el.continue?.addEventListener('click', () => this.resume());
    this.el.sound?.addEventListener('click', () => this.toggleSound());
    this.el.stoveAction?.addEventListener('click', () => this.toggleStove());
    window.addEventListener('keydown', (event) => {
      if (event.code === 'KeyM') this.toggleSound();
      if (event.code === 'KeyE' && this.state === 'playing' && this.stoveNear) this.toggleStove();
    });
  }

  async boot() {
    await wait(450);
    this.el.loading?.classList.add('is-hidden');
    this.world.render();
    window.__KITCHEN_READY__ = true;
    if (this.autoStart) {
      this.el.intro?.classList.add('is-hidden');
      this.begin();
    } else {
      this.state = 'intro';
      this.el.intro?.classList.add('is-visible');
    }
    if (this.debug) window.__KITCHEN__ = { game: this, THREE };
  }

  async begin() {
    if (this.state === 'playing') return;
    this.el.intro?.classList.add('is-hidden');
    this.state = 'playing';
    this.controls.setEnabled(true);
    this.discoveryEnabled = true;
    this.el.hud?.classList.add('is-active');
    this.joystick.setEnabled(this.mobile);
    try {
      await this.audio.start();
      this.audioStarted = true;
      this.el.sound?.classList.add('is-on');
      this.el.sound?.setAttribute('aria-pressed', 'true');
    } catch {
      this.audioStarted = false;
    }
    this.showToast('灶房 · 一应俱全', '屋里二十二件家什都齐了，就差一把火。走近灶台，按 E 起灶。', 'intro');
  }

  resume() {
    this.el.complete?.classList.remove('is-visible');
    this.state = 'playing';
    this.controls.setEnabled(true);
    this.discoveryEnabled = true;
    this.joystick.setEnabled(this.mobile);
  }

  async toggleSound() {
    if (!this.audioStarted) {
      try {
        await this.audio.start();
        this.audioStarted = true;
      } catch {
        return;
      }
    } else {
      await this.audio.toggle();
    }
    const on = this.audio.enabled;
    this.el.sound?.classList.toggle('is-on', on);
    this.el.sound?.setAttribute('aria-pressed', String(on));
  }

  toggleStove() {
    if (this.state !== 'playing') return;
    const next = !this.world.isStoveOn();
    this.world.setStove(next);
    this.audio.setStove(next);
    this.el.stoveLabel.textContent = next ? '关火 · 收灶' : '起灶 · 开火';
    this.el.stoveAction?.classList.toggle('is-on', next);
    this.showToast(next ? '灶火正旺' : '灶火已收', next ? '蓝火舔着锅底，油热了，可以下菜。' : '火关了，锅里的余温还在。', 'stove');
  }

  discover(item) {
    if (this.seen.has(item.id) || !this.discoveryEnabled) return;
    this.seen.add(item.id);
    this.el.progress.textContent = `${this.seen.size} / ${KITCHEN_EQUIPMENT.length}`;
    const row = this.el.roster?.querySelector(`[data-equipment="${item.id}"]`);
    row?.classList.add('is-seen');
    this.showToast(`${item.label} · ${item.group}`, item.description, item.id);
    if (this.audioStarted && this.audio.enabled) {
      const now = this.audio.now();
      this.audio.note(330 + this.seen.size * 9, now, 0.26, 0.018, 'sine');
      this.audio.note(523 + this.seen.size * 7, now + 0.08, 0.32, 0.01, 'sine');
    }
    if (this.seen.size >= KITCHEN_EQUIPMENT.length) this.finish();
  }

  updateNearby(dt) {
    if (this.state !== 'playing') {
      this.el.near?.classList.remove('is-visible');
      this.el.stoveAction?.classList.remove('is-visible');
      return;
    }
    this.hintAccumulator += dt;
    if (this.hintAccumulator < 0.15) return;
    this.hintAccumulator = 0;
    let nearest = null;
    let nearestDist = Infinity;
    for (const item of KITCHEN_EQUIPMENT) {
      const d = Math.hypot(item.pos[0] - this.controls.position.x, item.pos[1] - this.controls.position.z);
      if (!this.seen.has(item.id) && this.discoveryEnabled && d < item.radius) this.discover(item);
      if (d < nearestDist) {
        nearestDist = d;
        nearest = item;
      }
    }
    const stoveDist = Math.hypot(KITCHEN.stove.x - this.controls.position.x, KITCHEN.stove.z - this.controls.position.z);
    this.stoveNear = stoveDist < 3.9;
    this.el.stoveAction?.classList.toggle('is-visible', this.stoveNear);
    if (this.stoveNear) {
      this.el.stoveLabel.textContent = this.world.isStoveOn() ? '关火 · 收灶' : '起灶 · 开火';
    }
    if (this.el.near) {
      if (nearest && nearestDist < 4.5) {
        const seen = this.seen.has(nearest.id);
        this.el.near.innerHTML = `<span>${seen ? '已识' : '附近'}</span>${nearest.label} · ${nearest.group}`;
        this.el.near.classList.add('is-visible');
        this.el.near.classList.toggle('is-seen', seen);
      } else {
        this.el.near.classList.remove('is-visible');
      }
    }
  }

  finish() {
    if (this.state === 'complete') return;
    this.state = 'complete';
    this.discoveryEnabled = false;
    this.controls.setEnabled(false);
    this.joystick.setEnabled(false);
    this.world.setStove(false);
    this.el.stoveAction?.classList.remove('is-visible');
    if (this.el.completeList) {
      this.el.completeList.innerHTML = KITCHEN_EQUIPMENT.map((item) => `<span>${item.label}</span>`).join('');
    }
    this.el.complete?.classList.add('is-visible');
    if (this.audioStarted && this.audio.enabled) {
      const now = this.audio.now();
      [330, 440, 523.25, 659.25].forEach((freq, i) => {
        this.audio.note(freq, now + i * 0.15, 0.7, 0.02, 'sine');
      });
    }
  }

  showToast(title, body, kind = '') {
    if (!this.el.toast) return;
    window.clearTimeout(this.toastTimer);
    this.el.toast.innerHTML = `<span class="kitchen-toast__seal">${kind === 'intro' ? '火' : kind === 'stove' ? '灶' : '识'}</span><div><b>${title}</b><p>${body}</p></div>`;
    this.el.toast.className = `kitchen-toast is-visible ${kind ? `is-${kind}` : ''}`;
    this.toastTimer = window.setTimeout(() => {
      this.el.toast.classList.remove('is-visible');
    }, kind === 'intro' ? 5200 : 3600);
  }

  loop(now) {
    const dt = Math.min(0.05, (now - this.lastFrame) / 1000);
    this.lastFrame = now;
    this.time += dt;
    if (this.state === 'playing') {
      this.controls.update(dt, this.time);
    }
    this.joystick.setEnabled(this.mobile && this.state === 'playing' && this.controls.enabled);
    this.updateNearby(dt);
    this.world.update(dt, this.time, this.world.camera);
    this.world.render();
    this.frameId = requestAnimationFrame(this.loop);
  }
}
