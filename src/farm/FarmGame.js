import * as THREE from 'three';
import { FARM, FARM_ANIMALS, FARM_TOTAL_ANIMALS, farmGroundHeight, farmSurfaceHeight, farmIsWater } from './FarmConfig.js';
import { FarmNav } from './FarmNav.js';
import { FarmWorld } from './FarmWorld.js';
import { PlayerControls } from '../game/Controls.js';
import { VirtualJoystick } from '../game/VirtualJoystick.js';
import { AudioEngine } from '../game/Audio.js';
import { FarmHand } from './FarmHand.js';
import { mountJourneyHud } from '../journey/hud.js';
import { markCollected, loadJourney, sceneRequirements } from '../journey/index.js';
import { getRecipeById } from '../data/recipes.js';
import { composedDishName } from '../i18n/ingredients.js';
import { t, locale } from '../i18n/index.js';
import { ingredientLabel } from '../i18n/ingredients.js';

const POINTER_COARSE = window.matchMedia?.('(pointer: coarse)')?.matches;
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * 农场篇是一个安静的漫步场景：没有计时和菜谱，目标是把林间九种畜禽都见上一面。
 * 它复用鱼塘篇的 WASD/摇杆、反向鼠标和缩放；走路依旧不发声。
 */
export class FarmGame {
  constructor(canvas) {
    this.canvas = canvas;
    this.mobile = Boolean(POINTER_COARSE) || window.innerWidth < 820;
    this.debug = new URLSearchParams(window.location.search).get('debug') === '1';
    this.autoStart = new URLSearchParams(window.location.search).get('autostart') === '1';
    this.state = 'loading';
    this.time = 0;
    this.lastFrame = performance.now();
    this.seen = new Set();
    this.discoveryCount = 0;
    this.toastTimer = null;
    this.completionTimer = null;
    this.hintAccumulator = 0;
    this.hovered = null;
    this.capturedCount = 0;
    this.pointerStart = null;
    this.lastHover = 0;
    this.raycaster = new THREE.Raycaster();
    this.pickProjection = new THREE.Vector3();
    this.pickCenter = new THREE.Vector3();
    this.audio = new AudioEngine();
    this.audioStarted = false;

    this.el = {
      loading: document.querySelector('#farmLoading'),
      intro: document.querySelector('#farmIntro'),
      introStart: document.querySelector('#farmIntroStart'),
      hud: document.querySelector('#farmHud'),
      roster: document.querySelector('#farmRoster'),
      progress: document.querySelector('#farmProgress'),
      watchLabel: document.querySelector('.farm-watch__head span'),
      watchSmall: document.querySelector('.farm-watch__head small'),
      captured: document.querySelector('#farmCaptured'),
      near: document.querySelector('#farmNearby'),
      toast: document.querySelector('#farmToast'),
      complete: document.querySelector('#farmComplete'),
      completeList: document.querySelector('#farmCompleteList'),
      continue: document.querySelector('#farmContinue'),
      sound: document.querySelector('#farmSound'),
      joystick: document.querySelector('#farmJoystick'),
    };

    this.nav = new FarmNav();
    this.world = new FarmWorld(canvas, {
      mobile: this.mobile,
      onDiscover: (meta) => this.handleDiscover(meta),
    });
    this.controls = new PlayerControls({
      camera: this.world.camera,
      canvas,
      nav: this.nav,
      surface: {
        spawn: FARM.spawn,
        eyeHeight: FARM.eyeHeight,
        walkSpeed: 4.4,
        waterSpeedFactor: 1,
        groundHeight: farmGroundHeight,
        surfaceHeight: farmSurfaceHeight,
        isWater: farmIsWater,
      },
      callbacks: {
        onWalkStart: () => {},
        onWalkEnd: () => {},
        // 农场篇同样保持走路静音，只留下环境声与见闻提示。
        onFootstep: () => {},
        onArrive: () => {},
        onZoom: () => {},
      },
    });
    this.controls.setStart(FARM.spawn.x, FARM.spawn.z, FARM.spawn.yaw, FARM.spawn.pitch);
    this.controls.setEnabled(false);
    this.hand = new FarmHand(this.world.camera, { scale: 0.2 });
    this.hand.setVisible(false);
    this.setupPointerHand();
    mountJourneyHud('farm');

    this.joystick = new VirtualJoystick({
      element: this.el.joystick,
      onChange: (x, z) => this.controls.setJoystickMove(x, z),
      onStart: () => {},
      onEnd: () => {},
    });

    this.renderRoster();
    this.updateCapturedUi();
    this.bind();
    window.addEventListener('resize', () => this.world.resize());
    this.loop = this.loop.bind(this);
    this.frameId = requestAnimationFrame(this.loop);
    this.boot();
  }

  setupPointerHand() {
    this.onPointerMove = (event) => {
      if (event.pointerType === 'touch') return;
      if (this.state !== 'playing' || event.target !== this.canvas) {
        this.hand.setVisible(false);
        this.clearHover();
        return;
      }
      const rect = this.canvas.getBoundingClientRect();
      const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      if (!this.mobile) {
        document.body.classList.add('farm-hand-active');
        this.hand.setVisible(true);
        this.hand.setScreen(nx, ny);
      }
      const now = performance.now();
      if (now - this.lastHover > 42) {
        this.lastHover = now;
        this.updateHover(nx, ny);
      }
    };
    this.onPointerLeave = () => {
      this.hand.setVisible(false);
      this.clearHover();
    };
    window.addEventListener('pointermove', this.onPointerMove, { passive: true });
    document.addEventListener('pointerleave', this.onPointerLeave);
    this.canvas.addEventListener('pointerdown', (event) => {
      if (this.state !== 'playing') return;
      this.pointerStart = { x: event.clientX, y: event.clientY };
    });
    this.canvas.addEventListener('pointerup', (event) => {
      if (!this.pointerStart || this.state !== 'playing') return;
      const start = this.pointerStart;
      this.pointerStart = null;
      if (Math.hypot(event.clientX - start.x, event.clientY - start.y) > 9) return;
      const rect = this.canvas.getBoundingClientRect();
      const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      const target = this.hovered || this.pickAnimal(nx, ny);
      if (target) this.captureAnimal(target.animal);
    });
    this.canvas.addEventListener('pointercancel', () => { this.pointerStart = null; });
  }

  pickAnimal(nx, ny) {
    // 先按鼠标射线精确命中；手型光标的指尖与鼠标重合，但手掌有偏移。
    this.raycaster.setFromCamera({ x: nx, y: ny }, this.world.camera);
    const hit = this.world.animals.pick(this.raycaster);
    if (hit) return hit;
    // 青蛙在 3.36m 视高里只占几像素，低矮又贴着草，射线很容易擦过。
    // 射线未命中时，再用屏幕投影中心做一次近邻容错。
    const rect = this.canvas.getBoundingClientRect();
    const px = (nx * 0.5 + 0.5) * rect.width;
    const py = (-ny * 0.5 + 0.5) * rect.height;
    const threshold = this.mobile ? 42 : 30;
    let nearest = null;
    let nearestPx = Infinity;
    for (const animal of this.world.animals.animals) {
      if (animal.captured || !animal.root.visible) continue;
      const center = this.pickCenter.set(
        animal.root.position.x,
        animal.root.position.y + animal.height * 0.45 * animal.visualScale,
        animal.root.position.z,
      );
      const v = this.pickProjection.copy(center).project(this.world.camera);
      if (v.z < -1 || v.z > 1) continue;
      const sx = (v.x * 0.5 + 0.5) * rect.width;
      const sy = (-v.y * 0.5 + 0.5) * rect.height;
      if (sx < -threshold || sx > rect.width + threshold || sy < -threshold || sy > rect.height + threshold) continue;
      const d = Math.hypot(sx - px, sy - py);
      if (d < nearestPx) {
        nearestPx = d;
        nearest = animal;
      }
    }
    if (nearest && nearestPx <= threshold) {
      return { animal: nearest, distance: 0, point: nearest.root.position.clone() };
    }
    return null;
  }

  updateHover(nx, ny) {
    const hit = this.pickAnimal(nx, ny);
    if (hit) {
      this.hovered = hit;
      this.world.animals.setHover(hit.animal);
      if (this.el.near) {
        this.el.near.innerHTML = `<span>${t('target')}</span>${hit.animal.meta.label} · ${hit.animal.meta.epithet}<em>${t('clickCatch')}</em>`;
        this.el.near.classList.add('is-visible');
        this.el.near.classList.add('is-target');
      }
    } else {
      this.clearHover();
    }
  }

  clearHover() {
    this.hovered = null;
    this.world.animals.clearHover();
    this.el.near?.classList.remove('is-target');
    this.el.near?.classList.remove('is-visible');
  }

  captureAnimal(animal) {
    if (!animal || animal.captured) return;
    if (!this.world.animals.capture(animal)) return;
    this.capturedCount += 1;
    this.hovered = null;
    this.world.animals.clearHover();
    this.hand.grab();
    markCollected('farm', animal.type, 1);
    this.renderRoster();
    this.handleDiscover(animal.meta);
    this.showToast(`捕到 ${animal.meta.label}`, `${animal.meta.epithet} · 已从这片林间带走。`, 'capture');
    if (this.audioStarted && this.audio.enabled) {
      const now = this.audio.now();
      this.audio.note(392, now, 0.18, 0.024, 'sine');
      this.audio.note(587.33, now + 0.07, 0.28, 0.016, 'sine');
    }
  }

  updateCapturedUi() {
    const journey = loadJourney();
    if (journey) return;
    if (this.el.captured) this.el.captured.textContent = `${t('caught')} ${this.capturedCount} / ${FARM_TOTAL_ANIMALS}`;
  }

  renderFarmRequirements(journey, recipe, reqs) {
    const got = journey.collected?.farm || {};
    let done = 0;
    let total = 0;
    for (const req of reqs) {
      total += req.required;
      done += Math.min(req.required, got[req.id] || 0);
    }
    if (this.el.watchLabel) this.el.watchLabel.textContent = t('ingredients');
    if (this.el.watchSmall) this.el.watchSmall.innerHTML = `${composedDishName(recipe)}<span id="farmCaptured">${done}/${total}</span>`;
    this.el.captured = document.querySelector('#farmCaptured');
    this.el.progress.textContent = `${done} / ${total}`;
    this.el.roster.innerHTML = reqs.length
      ? reqs.map((req, index) => {
        const current = Math.min(req.required, got[req.id] || 0);
        const complete = current >= req.required;
        return `<li class="farm-roster__item ${complete ? 'is-seen' : ''}" data-species="${req.id}">
          <span class="farm-roster__mark">${String(index + 1).padStart(2, '0')}</span>
          <span class="farm-roster__text"><b>${req.label}</b><small>${t('required')} ${current}/${req.required}</small></span>
          <i aria-hidden="true"></i>
        </li>`;
      }).join('')
      : `<li class="farm-roster__item is-seen"><span class="farm-roster__mark">✓</span><span class="farm-roster__text"><b>${t('complete')}</b><small>${t('sceneDone')}</small></span><i aria-hidden="true"></i></li>`;
  }


  renderRoster() {
    if (!this.el.roster) return;
    const journey = loadJourney();
    const recipe = journey ? getRecipeById(journey.recipeId) : null;
    if (journey && recipe) {
      this.renderFarmRequirements(journey, recipe, sceneRequirements(recipe, 'farm'));
      return;
    }
    this.el.roster.innerHTML = FARM_ANIMALS.map((meta, index) => `
      <li class="farm-roster__item" data-species="${meta.id}">
        <span class="farm-roster__mark">${String(index + 1).padStart(2, '0')}</span>
        <span class="farm-roster__text"><b>${locale() === 'zh' ? meta.label : ingredientLabel({ key: `farm:${meta.id}` })}</b><small>${locale() === 'zh' ? meta.epithet : t('farm')}</small></span>
        <i aria-hidden="true"></i>
      </li>
    `).join('');
    this.el.progress.textContent = `0 / ${FARM_ANIMALS.length}`;
  }

  bind() {
    this.el.introStart?.addEventListener('click', () => this.begin());
    this.el.continue?.addEventListener('click', () => this.resume());
    this.el.sound?.addEventListener('click', () => this.toggleSound());
    window.addEventListener('keydown', (event) => {
      if (event.code === 'KeyM') this.toggleSound();
    });
  }

  async boot() {
    await wait(500);
    this.el.loading?.classList.add('is-hidden');
    this.world.render();
    window.__FARM_READY__ = true;
    if (this.autoStart) {
      this.el.intro?.classList.add('is-hidden');
      this.begin();
    } else {
      this.state = 'intro';
      this.el.intro?.classList.add('is-visible');
    }
    if (this.debug) window.__FARM__ = { game: this, THREE };
  }

  async begin() {
    if (this.state === 'playing') return;
    this.el.intro?.classList.add('is-hidden');
    this.state = 'playing';
    this.controls.setEnabled(true);
    this.world.animals.discoveryEnabled = true;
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
    this.showToast('林中农场', '沿着土路走一圈，走近九种畜禽，记下它们的样子。', 'intro');
  }

  resume() {
    this.el.complete?.classList.remove('is-visible');
    this.state = 'playing';
    this.controls.setEnabled(true);
    this.world.animals.discoveryEnabled = true;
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

  handleDiscover(meta) {
    if (this.seen.has(meta.id)) return;
    this.seen.add(meta.id);
    this.discoveryCount += 1;
    if (!loadJourney()) this.el.progress.textContent = `${this.discoveryCount} / ${FARM_ANIMALS.length}`;
    const item = this.el.roster?.querySelector(`[data-species="${meta.id}"]`);
    item?.classList.add('is-seen');
    this.showToast(`${meta.label} · ${meta.epithet}`, meta.description, meta.id);
    if (this.audioStarted && this.audio.enabled) {
      const now = this.audio.now();
      this.audio.note(523.25 + this.discoveryCount * 22, now, 0.3, 0.022, 'sine');
      this.audio.note(783.99 + this.discoveryCount * 18, now + 0.09, 0.4, 0.014, 'sine');
    }
    if (!loadJourney() && this.discoveryCount >= FARM_ANIMALS.length && !this.completionTimer) {
      this.completionTimer = window.setTimeout(() => this.finish(), 1600);
    }
  }

  finish() {
    if (this.state === 'complete') return;
    this.state = 'complete';
    this.world.animals.discoveryEnabled = false;
    this.controls.setEnabled(false);
    this.joystick.setEnabled(false);
    if (this.el.completeList) {
      this.el.completeList.innerHTML = FARM_ANIMALS.map((meta) => `<span>${meta.label} · ${meta.epithet}</span>`).join('');
    }
    this.el.complete?.classList.add('is-visible');
    if (this.audioStarted && this.audio.enabled) {
      const now = this.audio.now();
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        this.audio.note(freq, now + i * 0.16, 0.7, 0.024, 'sine');
      });
    }
  }

  showToast(title, body, kind = '') {
    if (!this.el.toast) return;
    window.clearTimeout(this.toastTimer);
    this.el.toast.innerHTML = `<span class="farm-toast__seal">${kind === 'intro' ? '牧' : kind === 'capture' ? '获' : '见'}</span><div><b>${title}</b><p>${body}</p></div>`;
    this.el.toast.className = `farm-toast is-visible ${kind ? `is-${kind}` : ''}`;
    this.toastTimer = window.setTimeout(() => {
      this.el.toast.classList.remove('is-visible');
    }, kind === 'intro' ? 5200 : 4200);
  }

  updateNearby(dt) {
    if (!this.el.near) return;
    this.hintAccumulator += dt;
    if (this.hintAccumulator < 0.2) return;
    this.hintAccumulator = 0;
    if (this.state !== 'playing') {
      this.el.near.classList.remove('is-visible');
      return;
    }
    let best = null;
    let bestD = Infinity;
    for (const animal of this.world.animals.animals) {
      const d = Math.hypot(
        animal.root.position.x - this.controls.position.x,
        animal.root.position.z - this.controls.position.z,
      );
      if (d < bestD) {
        bestD = d;
        best = animal;
      }
    }
    if (this.hovered) return;
    if (best && bestD < 6.4) {
      const seen = this.seen.has(best.type);
      this.el.near.innerHTML = `<span>${seen ? t('seen') : t('nearby')}</span>${best.meta.label} · ${best.meta.epithet}`;
      this.el.near.classList.add('is-visible');
      this.el.near.classList.toggle('is-seen', seen);
    } else {
      this.el.near.classList.remove('is-visible');
    }
  }

  loop(now) {
    const dt = Math.min(0.05, (now - this.lastFrame) / 1000);
    this.lastFrame = now;
    this.time += dt;
    if (this.state === 'playing') {
      this.controls.update(dt, this.time);
    }
    this.joystick.setEnabled(this.mobile && this.state === 'playing' && this.controls.enabled);
    this.hand.update(dt, this.time);
    this.world.update(dt, this.time, this.world.camera, this.controls.position);
    this.updateNearby(dt);
    this.world.render();
    this.frameId = requestAnimationFrame(this.loop);
  }
}
