import * as THREE from 'three';
import { FIELD, FIELD_CROPS, fieldGroundHeight, fieldSurfaceHeight, fieldIsWater } from './FieldConfig.js';
import { FieldNav } from './FieldNav.js';
import { FieldWorld } from './FieldWorld.js';
import { PlayerControls } from '../game/Controls.js';
import { VirtualJoystick } from '../game/VirtualJoystick.js';
import { AudioEngine } from '../game/Audio.js';
import { mountJourneyHud } from '../journey/hud.js';
import { markCollected } from '../journey/index.js';
import { t, locale } from '../i18n/index.js';
import { ingredientLabel } from '../i18n/ingredients.js';

const POINTER_COARSE = window.matchMedia?.('(pointer: coarse)')?.matches;
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * 田畴篇：从南岸过桥，沿田埂认识谷物、蔬果与果树。
 * 走近可记入图鉴，点击/轻点作物可采摘；鼠标为白色手形，没有计时，也不播放脚步声。
 */
export class FieldGame {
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
    this.hintAccumulator = 0;
    this.harvesting = false;
    this.harvestedCount = 0;
    this.pointerStart = null;
    this.hovered = null;
    this.lastHoverRay = 0;
    this.raycaster = new THREE.Raycaster();
    this.audio = new AudioEngine();
    this.audioStarted = false;

    this.el = {
      loading: document.querySelector('#fieldLoading'),
      intro: document.querySelector('#fieldIntro'),
      introStart: document.querySelector('#fieldIntroStart'),
      hud: document.querySelector('#fieldHud'),
      roster: document.querySelector('#fieldRoster'),
      progress: document.querySelector('#fieldProgress'),
      basket: document.querySelector('#fieldBasket'),
      near: document.querySelector('#fieldNearby'),
      toast: document.querySelector('#fieldToast'),
      complete: document.querySelector('#fieldComplete'),
      completeList: document.querySelector('#fieldCompleteList'),
      continue: document.querySelector('#fieldContinue'),
      sound: document.querySelector('#fieldSound'),
      joystick: document.querySelector('#fieldJoystick'),
      cursor: document.querySelector('#fieldCursor'),
    };

    this.nav = new FieldNav();
    this.world = new FieldWorld(canvas, { mobile: this.mobile });
    this.controls = new PlayerControls({
      camera: this.world.camera,
      canvas,
      nav: this.nav,
      surface: {
        spawn: FIELD.spawn,
        eyeHeight: FIELD.eyeHeight,
        walkSpeed: FIELD.walkSpeed,
        waterSpeedFactor: 1,
        groundHeight: fieldGroundHeight,
        surfaceHeight: fieldSurfaceHeight,
        isWater: fieldIsWater,
      },
      callbacks: {
        onWalkStart: () => {},
        onWalkEnd: () => {},
        onFootstep: () => {},
        onArrive: () => {},
        onZoom: () => {},
      },
    });
    this.controls.setStart(FIELD.spawn.x, FIELD.spawn.z, FIELD.spawn.yaw, FIELD.spawn.pitch);
    this.controls.setEnabled(false);

    this.setupCursor();

    this.joystick = new VirtualJoystick({
      element: this.el.joystick,
      onChange: (x, z) => this.controls.setJoystickMove(x, z),
      onStart: () => {},
      onEnd: () => {},
    });

    this.renderRoster();
    this.bind();
    mountJourneyHud('field');
    window.addEventListener('resize', () => this.world.resize());
    this.loop = this.loop.bind(this);
    this.frameId = requestAnimationFrame(this.loop);
    this.boot();
  }

  setupCursor() {
    this.cursorEl = this.el.cursor;
    if (this.mobile || !this.cursorEl) return;
    document.body.classList.add('field-cursor-active');
    this.cursorEl.classList.add('is-visible');
    this.onCursorMove = (event) => {
      if (event.pointerType === 'touch') return;
      this.moveCursor(event.clientX, event.clientY);
      if (event.target === this.canvas && this.state === 'playing') {
        this.updateHover(event.clientX, event.clientY);
      } else {
        this.clearHover();
      }
    };
    this.onCursorLeave = () => {
      this.cursorEl.classList.remove('is-visible');
      this.clearHover();
    };
    this.onCursorEnter = () => this.cursorEl.classList.add('is-visible');
    window.addEventListener('pointermove', this.onCursorMove, { passive: true });
    document.addEventListener('pointerleave', this.onCursorLeave);
    document.addEventListener('pointerenter', this.onCursorEnter);
  }

  moveCursor(x, y) {
    if (!this.cursorEl) return;
    this.cursorEl.style.transform = `translate3d(${x - 19}px, ${y - 3}px, 0)`;
  }

  updateHover(clientX, clientY) {
    if (!this.cursorEl || this.state !== 'playing') return;
    const now = performance.now();
    if (now - this.lastHoverRay < 55) return;
    this.lastHoverRay = now;
    const rect = this.canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    );
    this.raycaster.setFromCamera(ndc, this.world.camera);
    const hit = this.world.crops.pick(this.raycaster);
    if (!hit) {
      this.clearHover();
      return;
    }
    if (!this.hovered || this.hovered.entry !== hit.entry || this.hovered.instanceId !== hit.instanceId) {
      if (this.hovered) this.world.crops.fadeHighlight(this.hovered.entry, 0.16);
      this.hovered = { entry: hit.entry, instanceId: hit.instanceId };
      this.cursorEl.classList.add('is-over-crop');
    }
    this.world.crops.refreshHighlight(hit.entry, hit.instanceId, 0.8);
  }

  clearHover() {
    if (this.hovered) this.world.crops.fadeHighlight(this.hovered.entry, 0.16);
    this.hovered = null;
    this.cursorEl?.classList.remove('is-over-crop');
  }

  clenchCursor() {
    if (!this.cursorEl) return;
    this.cursorEl.classList.remove('is-grabbing');
    void this.cursorEl.offsetWidth;
    this.cursorEl.classList.add('is-grabbing');
  }

  renderRoster() {
    if (!this.el.roster) return;
    this.el.roster.innerHTML = FIELD_CROPS.map((crop, index) => `
      <li class="field-roster__item" data-crop="${crop.id}">
        <span class="field-roster__mark">${String(index + 1).padStart(2, '0')}</span>
        <span class="field-roster__text"><b>${crop.label}</b><small>${crop.epithet}</small></span>
        <i aria-hidden="true"></i>
      </li>
    `).join('');
    this.el.progress.textContent = `0 / ${FIELD_CROPS.length}`;
    if (this.el.basket) this.el.basket.textContent = `${t('harvestBasket')} 0`;
  }

  bind() {
    this.el.introStart?.addEventListener('click', () => this.begin());
    this.el.continue?.addEventListener('click', () => this.resume());
    this.el.sound?.addEventListener('click', () => this.toggleSound());
    window.addEventListener('keydown', (event) => {
      if (event.code === 'KeyM') this.toggleSound();
    });
    this.canvas.addEventListener('pointerdown', (event) => {
      if (this.state !== 'playing' || event.isPrimary === false) return;
      this.pointerStart = { x: event.clientX, y: event.clientY, time: performance.now() };
    });
    this.canvas.addEventListener('pointerup', (event) => {
      if (!this.pointerStart || this.state !== 'playing') return;
      const start = this.pointerStart;
      this.pointerStart = null;
      const moved = Math.hypot(event.clientX - start.x, event.clientY - start.y);
      if (moved > 9) return;
      this.tryHarvest(event.clientX, event.clientY);
    });
    this.canvas.addEventListener('pointercancel', () => { this.pointerStart = null; });
  }

  tryHarvest(clientX, clientY) {
    if (this.harvesting || !this.controls.enabled) return;
    const rect = this.canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((clientX - rect.left) / rect.width) * 2 - 1,
      -((clientY - rect.top) / rect.height) * 2 + 1,
    );
    this.raycaster.setFromCamera(ndc, this.world.camera);
    const hit = this.world.crops.pick(this.raycaster);
    if (!hit) return;
    const dx = hit.point.x - this.controls.position.x;
    const dz = hit.point.z - this.controls.position.z;
    if (Math.hypot(dx, dz) > 8.5) {
      this.showToast('还差几步', '再走近这块田，伸手才够得着。', 'reach');
      return;
    }
    this.harvesting = true;
    // 先留下金色残影，再把这一株从田里摘掉；残影由动画帧自动淡出。
    this.world.crops.refreshHighlight(hit.entry, hit.instanceId, 1.0);
    this.hovered = null;
    this.cursorEl?.classList.remove('is-over-crop');
    if (!this.world.crops.harvest(hit.entry, hit.instanceId)) {
      this.harvesting = false;
      return;
    }
    this.clenchCursor();
    this.harvestedCount += 1;
    if (this.el.basket) this.el.basket.textContent = `${t('harvestBasket')} ${this.harvestedCount}`;
    const crop = hit.entry.crop;
    markCollected('field', crop.id, 1);
    this.discover(crop);
    this.showToast(`采得 ${crop.label}`, `${crop.epithet} · ${crop.description}`, 'harvest');
    if (this.audioStarted && this.audio.enabled) {
      const now = this.audio.now();
      this.audio.note(523.25, now, 0.18, 0.02, 'sine');
      this.audio.note(783.99, now + 0.07, 0.25, 0.014, 'sine');
    }
    this.harvesting = false;
  }


  async boot() {
    await wait(500);
    this.el.loading?.classList.add('is-hidden');
    this.world.render();
    window.__FIELD_READY__ = true;
    if (this.autoStart) {
      this.el.intro?.classList.add('is-hidden');
      this.begin();
    } else {
      this.state = 'intro';
      this.el.intro?.classList.add('is-visible');
    }
    if (this.debug) window.__FIELD__ = { game: this, THREE };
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
    this.showToast('田畴 · 满圃农事', '沿田埂走一圈，走近作物记下名字；看到中意的，点一下就能采摘。', 'intro');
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

  discover(crop) {
    if (this.seen.has(crop.id) || !this.discoveryEnabled) return;
    this.seen.add(crop.id);
    this.el.progress.textContent = `${this.seen.size} / ${FIELD_CROPS.length}`;
    const item = this.el.roster?.querySelector(`[data-crop="${crop.id}"]`);
    item?.classList.add('is-seen');
    this.showToast(`${crop.label} · ${crop.epithet}`, crop.description, crop.id);
    if (this.audioStarted && this.audio.enabled) {
      const now = this.audio.now();
      this.audio.note(392 + this.seen.size * 14, now, 0.3, 0.021, 'sine');
      this.audio.note(587 + this.seen.size * 11, now + 0.09, 0.4, 0.013, 'sine');
    }
    if (this.seen.size >= FIELD_CROPS.length) {
      this.finish();
    }
  }

  updateDiscovery(dt) {
    if (!this.discoveryEnabled || this.state !== 'playing') return;
    this.hintAccumulator += dt;
    if (this.hintAccumulator < 0.16) return;
    this.hintAccumulator = 0;
    let nearest = null;
    let nearestDist = Infinity;
    for (const crop of FIELD_CROPS) {
      const d = Math.hypot(crop.plotCenter.x - this.controls.position.x, crop.plotCenter.z - this.controls.position.z);
      if (d < nearestDist) {
        nearestDist = d;
        nearest = crop;
      }
      if (!this.seen.has(crop.id) && d < crop.discoveryRadius) this.discover(crop);
    }
    if (this.el.near) {
      if (nearest && nearestDist < 9.5) {
        const seen = this.seen.has(nearest.id);
        this.el.near.innerHTML = `<span>${seen ? '已记' : '附近'}</span>${nearest.label} · ${nearest.epithet}<em>点击采摘</em>`;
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
    if (this.el.completeList) {
      this.el.completeList.innerHTML = FIELD_CROPS.map((crop) => `<span>${crop.label} · ${crop.epithet}</span>`).join('');
    }
    this.el.complete?.classList.add('is-visible');
    if (this.audioStarted && this.audio.enabled) {
      const now = this.audio.now();
      [392, 523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        this.audio.note(freq, now + i * 0.15, 0.7, 0.022, 'sine');
      });
    }
  }

  showToast(title, body, kind = '') {
    if (!this.el.toast) return;
    window.clearTimeout(this.toastTimer);
    this.el.toast.innerHTML = `<span class="field-toast__seal">${kind === 'intro' ? '禾' : '收'}</span><div><b>${title}</b><p>${body}</p></div>`;
    this.el.toast.className = `field-toast is-visible ${kind ? `is-${kind}` : ''}`;
    this.toastTimer = window.setTimeout(() => {
      this.el.toast.classList.remove('is-visible');
    }, kind === 'intro' ? 5200 : 4200);
  }

  loop(now) {
    const dt = Math.min(0.05, (now - this.lastFrame) / 1000);
    this.lastFrame = now;
    this.time += dt;
    if (this.state === 'playing') {
      this.controls.update(dt, this.time);
    }
    this.joystick.setEnabled(this.mobile && this.state === 'playing' && this.controls.enabled);
    if (this.hovered && this.state === 'playing') {
      this.world.crops.refreshHighlight(this.hovered.entry, this.hovered.instanceId, 0.8);
    }
    this.updateDiscovery(dt);
    this.world.update(dt, this.time, this.world.camera, this.controls.position);
    this.world.render();
    this.frameId = requestAnimationFrame(this.loop);
  }
}
