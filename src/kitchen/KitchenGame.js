import * as THREE from 'three';
import { KITCHEN, KITCHEN_INGREDIENTS, KITCHEN_INGREDIENT_BY_ID, KITCHEN_RECIPE, kitchenGroundHeight, kitchenSurfaceHeight, kitchenIsWater } from './KitchenConfig.js';
import { KitchenNav } from './KitchenNav.js';
import { KitchenWorld } from './KitchenWorld.js';
import { KitchenAudio } from './KitchenAudio.js';
import { PlayerControls } from '../game/Controls.js';
import { VirtualJoystick } from '../game/VirtualJoystick.js';

const POINTER_COARSE = window.matchMedia?.('(pointer: coarse)')?.matches;
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function formatTime(seconds) {
  const total = Math.max(0, Math.floor(seconds));
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

function formatStage(seconds) {
  return `${Math.max(0, seconds).toFixed(1)}s`;
}

/**
 * 灶房篇：一字灶台、水槽、炉灶、磨粉机与一面墙的调料。
 * 小麦磨粉、番茄小葱洗切，四样下锅，最后按整道菜的真实耗时出菜。
 */
export class KitchenGame {
  constructor(canvas) {
    this.canvas = canvas;
    this.mobile = Boolean(POINTER_COARSE) || window.innerWidth < 820;
    this.debug = new URLSearchParams(window.location.search).get('debug') === '1';
    this.autoStart = new URLSearchParams(window.location.search).get('autostart') === '1';
    this.state = 'loading';
    this.phase = 'idle';
    this.time = 0;
    this.lastFrame = performance.now();
    this.startAt = 0;
    this.finishAt = 0;
    this.selectedId = null;
    this.processing = null;
    this.cooking = false;
    this.cookStartedAt = 0;
    this.stageTotals = { wash: 0, mill: 0, cook: 0 };
    this.toastTimer = null;
    this.pointerStart = null;
    this.raycaster = new THREE.Raycaster();
    this.audio = new KitchenAudio();
    this.audioStarted = false;
    this.ingredients = KITCHEN_INGREDIENTS.map((item) => ({ ...item, processed: Boolean(item.ready) }));

    this.el = {
      loading: document.querySelector('#kitchenLoading'),
      intro: document.querySelector('#kitchenIntro'),
      introStart: document.querySelector('#kitchenIntroStart'),
      hud: document.querySelector('#kitchenHud'),
      timer: document.querySelector('#kitchenTimer'),
      step: document.querySelector('#kitchenStep'),
      ingredientList: document.querySelector('#kitchenIngredients'),
      actions: document.querySelector('#kitchenActions'),
      cookButton: document.querySelector('#kitchenCookButton'),
      near: document.querySelector('#kitchenNearby'),
      toast: document.querySelector('#kitchenToast'),
      process: document.querySelector('#kitchenProcess'),
      processTitle: document.querySelector('#kitchenProcessTitle'),
      processText: document.querySelector('#kitchenProcessText'),
      processBar: document.querySelector('#kitchenProcessBar'),
      processTime: document.querySelector('#kitchenProcessTime'),
      dish: document.querySelector('#kitchenDish'),
      dishTotal: document.querySelector('#kitchenDishTotal'),
      dishStages: document.querySelector('#kitchenDishStages'),
      dishRestart: document.querySelector('#kitchenDishRestart'),
      sound: document.querySelector('#kitchenSound'),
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
    const spawn = this.mobile ? KITCHEN.mobileSpawn : KITCHEN.spawn;
    this.controls.setStart(spawn.x, spawn.z, spawn.yaw, spawn.pitch);
    this.controls.setEnabled(false);

    this.joystick = new VirtualJoystick({
      element: this.el.joystick,
      onChange: (x, z) => this.controls.setJoystickMove(x, z),
      onStart: () => {},
      onEnd: () => {},
    });

    this.renderIngredients();
    this.bind();
    window.addEventListener('resize', () => this.world.resize());
    this.loop = this.loop.bind(this);
    this.frameId = requestAnimationFrame(this.loop);
    this.boot();
  }

  renderIngredients() {
    if (!this.el.ingredientList) return;
    this.el.ingredientList.innerHTML = this.ingredients.map((item) => `
      <li class="kitchen-ingredient" data-ingredient="${item.id}">
        <span class="kitchen-ingredient__icon" style="--crop-color:${item.color}">${item.short}</span>
        <span class="kitchen-ingredient__body"><b>${item.label}</b><small>${item.ready ? item.processedLabel : item.rawHint}</small></span>
        <i aria-hidden="true"></i>
      </li>
    `).join('');
    this.updateIngredientUi();
  }

  updateIngredientUi() {
    if (!this.el.ingredientList) return;
    for (const item of this.ingredients) {
      const row = this.el.ingredientList.querySelector(`[data-ingredient="${item.id}"]`);
      if (!row) continue;
      const status = row.querySelector('small');
      if (status) status.textContent = item.processed ? item.processedLabel : item.rawHint;
      row.classList.toggle('is-selected', this.selectedId === item.id);
      row.classList.toggle('is-ready', item.processed);
      row.classList.toggle('is-processing', this.processing?.id === item.id);
    }
    const allReady = this.allReady();
    if (this.el.cookButton) {
      this.el.cookButton.disabled = !allReady || this.phase === 'cooking' || this.phase === 'done';
      this.el.cookButton.classList.toggle('is-ready', allReady && this.phase !== 'cooking' && this.phase !== 'done');
    }
    for (const button of this.el.actions?.querySelectorAll('[data-station="sink"],[data-station="mill"]') || []) {
      button.disabled = this.phase === 'processing' || this.phase === 'cooking' || this.phase === 'done';
    }
  }

  bind() {
    this.el.introStart?.addEventListener('click', () => this.begin());
    this.el.sound?.addEventListener('click', () => this.toggleSound());
    this.el.dishRestart?.addEventListener('click', () => this.resetDish());
    this.el.ingredientList?.addEventListener('click', (event) => {
      const row = event.target.closest('[data-ingredient]');
      if (row) this.selectIngredient(row.dataset.ingredient);
    });
    for (const button of this.el.actions?.querySelectorAll('[data-station]') || []) {
      button.addEventListener('click', () => this.handleStation(button.dataset.station));
    }
    this.el.cookButton?.addEventListener('click', () => this.handleStation('stove'));
    window.addEventListener('keydown', (event) => {
      if (event.code === 'KeyM') this.toggleSound();
    });
    this.canvas.addEventListener('pointerdown', (event) => {
      if (this.state !== 'playing' || this.phase === 'cooking' || this.phase === 'done') return;
      this.pointerStart = { x: event.clientX, y: event.clientY };
    });
    this.canvas.addEventListener('pointerup', (event) => {
      if (!this.pointerStart) return;
      const start = this.pointerStart;
      this.pointerStart = null;
      if (Math.hypot(event.clientX - start.x, event.clientY - start.y) > 9) return;
      const rect = this.canvas.getBoundingClientRect();
      const ndc = new THREE.Vector2(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        -((event.clientY - rect.top) / rect.height) * 2 + 1,
      );
      this.raycaster.setFromCamera(ndc, this.world.camera);
      const hits = this.raycaster.intersectObjects(this.world.stations.interactives, false);
      const station = hits.find((hit) => hit.object.userData.station)?.object.userData.station;
      if (station) this.handleStation(station);
    });
    this.canvas.addEventListener('pointercancel', () => { this.pointerStart = null; });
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
    this.phase = 'prep';
    this.controls.setEnabled(true);
    this.el.hud?.classList.add('is-active');
    this.joystick.setEnabled(this.mobile);
    this.startAt = performance.now();
    this.finishAt = 0;
    this.stageTotals = { wash: 0, mill: 0, cook: 0 };
    this.stopAt = 0;
    this.resetIngredients({ keepStart: true });
    try {
      await this.audio.start();
      this.audioStarted = true;
      this.el.sound?.classList.add('is-on');
      this.el.sound?.setAttribute('aria-pressed', 'true');
    } catch {
      this.audioStarted = false;
    }
    this.showToast('一碗面 · 开始备菜', '选小麦送进磨粉机；西红柿、小葱放进水槽洗切；四样备齐后一起下锅。', 'intro');
  }

  resetIngredients({ keepStart = false } = {}) {
    this.ingredients = KITCHEN_INGREDIENTS.map((item) => ({ ...item, processed: Boolean(item.ready) }));
    this.selectedId = null;
    this.processing = null;
    this.cooking = false;
    this.phase = 'prep';
    this.world.stations.reset();
    this.world.stations.setPlate('egg', true);
    if (!keepStart) this.startAt = performance.now();
    this.el.process?.classList.remove('is-visible');
    this.el.dish?.classList.remove('is-visible');
    this.updateIngredientUi();
    this.updateStep('先选小麦，送去磨粉机。西红柿和小葱放进水槽洗切。');
    this.updateTimer();
  }

  selectIngredient(id) {
    if (this.state !== 'playing' || this.phase === 'processing' || this.phase === 'cooking' || this.phase === 'done') return;
    const item = this.ingredients.find((entry) => entry.id === id);
    if (!item) return;
    if (item.processed) {
      this.showToast(`${item.label} · 已备好`, `${item.processedLabel}已经放在灶台边的碟里了。`, 'ready');
      return;
    }
    if (this.selectedId === id) {
      this.selectedId = null;
      this.updateStep('选出一样还没处理的食材，再点水槽或磨粉机。');
    } else {
      this.selectedId = id;
      this.updateStep(item.selectedHint);
    }
    this.updateIngredientUi();
  }

  handleStation(station) {
    if (this.state !== 'playing' || this.phase === 'done') return;
    if (this.phase === 'processing' || this.phase === 'cooking') return;
    if (station === 'stove') {
      if (this.allReady()) this.startCooking();
      else this.showToast('还差一味', '把小麦、西红柿、小葱都处理好，四样齐了才能下锅。', 'reach');
      return;
    }
    if (!this.selectedId) {
      this.showToast('先选食材', '在左边点一样还没处理的食材，再送到水槽或磨粉机。', 'reach');
      return;
    }
    const item = this.ingredients.find((entry) => entry.id === this.selectedId);
    if (!item || item.processed) {
      this.selectedId = null;
      this.updateIngredientUi();
      return;
    }
    if (station === 'sink' && item.station !== 'sink') {
      this.showToast(item.id === 'wheat' ? '小麦要走磨粉机' : '这样不用洗切', item.id === 'wheat' ? '小麦放进水槽洗不出一碟面粉，送进右边磨粉机。' : '鸡蛋已经打散，直接等最后下锅。', 'reach');
      return;
    }
    if (station === 'mill' && item.station !== 'mill') {
      this.showToast('磨粉机只磨谷物', `${item.label}不用磨粉，放进水槽洗切就好。`, 'reach');
      return;
    }
    if (!item.station) {
      this.showToast(`${item.label} · 已备好`, '鸡蛋已经打散，等最后一起下锅。', 'ready');
      return;
    }
    this.startProcessing(item, station);
  }

  startProcessing(item, station) {
    const durationMs = item.duration * 1000;
    this.phase = 'processing';
    this.selectedId = null;
    this.processing = { id: item.id, station, startedAt: performance.now(), durationMs };
    if (station === 'sink') this.world.stations.startWash(item.color);
    else this.world.stations.startMill();
    this.showProcess(
      station === 'sink' ? '水洗 · 切配' : '石磨 · 磨粉',
      station === 'sink' ? `${item.label}正在水槽里冲洗、切好，约 ${item.duration.toFixed(1)} 秒。` : `${item.label}正在磨粉，石轮转起来，约 ${item.duration.toFixed(1)} 秒。`,
      item.duration,
    );
    this.updateIngredientUi();
    this.updateStep(station === 'sink' ? `水槽正在处理${item.label}…` : `磨粉机正在处理${item.label}…`);
    if (this.audioStarted && this.audio.enabled) {
      const now = this.audio.now();
      this.audio.note(station === 'sink' ? 620 : 180, now, 0.2, 0.02, station === 'sink' ? 'sine' : 'triangle');
      for (let i = 0; i < 4; i += 1) this.audio.note(station === 'sink' ? 260 : 120, now + 0.35 + i * 0.42, 0.08, 0.01, 'triangle');
    }
  }

  finishProcessing() {
    if (!this.processing) return;
    const item = this.ingredients.find((entry) => entry.id === this.processing.id);
    const station = this.processing.station;
    const elapsed = (performance.now() - this.processing.startedAt) / 1000;
    this.stageTotals[station === 'sink' ? 'wash' : 'mill'] += elapsed;
    this.processing = null;
    this.phase = 'prep';
    this.world.stations.stopWash();
    if (station === 'mill') {
      this.world.stations.stopMill(false);
      this.world.stations.setPlate('wheat', true);
      this.el.process?.classList.remove('is-visible');
    } else {
      this.world.stations.stopMill(false);
      this.world.stations.setPlate(item.id, true);
      this.el.process?.classList.remove('is-visible');
    }
    if (item) item.processed = true;
    this.updateIngredientUi();
    this.showToast(`备好 · ${item?.processedLabel || ''}`, item?.description || '', 'ready');
    if (this.audioStarted && this.audio.enabled) {
      const now = this.audio.now();
      this.audio.note(523.25, now, 0.25, 0.018, 'sine');
      this.audio.note(783.99, now + 0.08, 0.32, 0.012, 'sine');
    }
    if (this.allReady()) {
      this.updateStep('四样都备好了，点「全部下锅」，火开四秒。');
      this.showToast('四样齐了', '面粉、番茄块、蛋液、葱花都在碟里。把它们一起下锅。', 'ready');
    } else {
      const remaining = this.ingredients.filter((entry) => !entry.processed).map((entry) => entry.label).join('、');
      this.updateStep(`还差：${remaining}。选好后送水槽或磨粉机。`);
    }
  }

  allReady() {
    return this.ingredients.every((item) => item.processed);
  }

  startCooking() {
    this.phase = 'cooking';
    this.cooking = true;
    this.selectedId = null;
    this.cookStartedAt = performance.now();
    this.world.stations.startCook();
    this.audio.setStove(true);
    this.controls.setEnabled(false);
    this.joystick.setEnabled(false);
    this.showProcess('一锅成菜', '四样食材已经下锅，灶火正旺，翻匀收汁，约 4 秒。', KITCHEN_RECIPE.cookSeconds);
    this.updateIngredientUi();
    this.updateStep('灶火正旺，锅里正在收汁…');
  }

  finishDish() {
    if (!this.cooking) return;
    this.cooking = false;
    this.phase = 'done';
    this.stopAt = performance.now();
    const cookElapsed = (this.stopAt - this.cookStartedAt) / 1000;
    this.stageTotals.cook += cookElapsed;
    const total = (this.stopAt - this.startAt) / 1000;
    this.world.stations.stopCook();
    this.audio.setStove(false);
    this.el.process?.classList.remove('is-visible');
    this.el.dish?.classList.add('is-visible');
    if (this.el.dishTotal) this.el.dishTotal.textContent = formatTime(total);
    if (this.el.dishStages) {
      this.el.dishStages.innerHTML = `
        <span><b>洗切</b>${formatStage(this.stageTotals.wash)}</span>
        <span><b>磨粉</b>${formatStage(this.stageTotals.mill)}</span>
        <span><b>烹饪</b>${formatStage(this.stageTotals.cook)}</span>
        <span><b>整道菜</b>${formatTime(total)}</span>
      `;
    }
    this.el.hud?.classList.remove('is-active');
    this.joystick.setEnabled(false);
    this.controls.setEnabled(false);
    if (this.audioStarted && this.audio.enabled) {
      const now = this.audio.now();
      [392, 523.25, 659.25, 783.99].forEach((freq, i) => this.audio.note(freq, now + i * 0.15, 0.6, 0.02, 'sine'));
    }
  }

  resetDish() {
    this.el.dish?.classList.remove('is-visible');
    this.el.hud?.classList.add('is-active');
    this.state = 'playing';
    this.phase = 'prep';
    this.stopAt = 0;
    this.finishAt = 0;
    const spawn = this.mobile ? KITCHEN.mobileSpawn : KITCHEN.spawn;
    this.controls.setStart(spawn.x, spawn.z, spawn.yaw, spawn.pitch);
    this.controls.setEnabled(true);
    this.joystick.setEnabled(this.mobile);
    this.stageTotals = { wash: 0, mill: 0, cook: 0 };
    this.stopAt = 0;
    this.resetIngredients();
    this.showToast('再备一碗', '面团、番茄、葱花都重新备好，这回试试更快一点。', 'intro');
  }

  showProcess(title, text, seconds) {
    if (!this.el.process) return;
    this.el.processTitle.textContent = title;
    this.el.processText.textContent = text;
    this.el.processTime.textContent = `${seconds.toFixed(1)}s`;
    if (this.el.processBar) this.el.processBar.style.width = '0%';
    this.el.process.classList.add('is-visible');
  }

  updateProcess() {
    if (this.phase === 'processing' && this.processing) {
      const elapsed = (performance.now() - this.processing.startedAt) / 1000;
      const progress = Math.min(1, elapsed / (this.processing.durationMs / 1000));
      if (this.el.processBar) this.el.processBar.style.width = `${progress * 100}%`;
      if (this.el.processTime) this.el.processTime.textContent = `${Math.max(0, this.processing.durationMs / 1000 - elapsed).toFixed(1)}s`;
      if (elapsed >= this.processing.durationMs / 1000) this.finishProcessing();
    } else if (this.phase === 'cooking' && this.cooking) {
      const elapsed = (performance.now() - this.cookStartedAt) / 1000;
      const progress = Math.min(1, elapsed / KITCHEN_RECIPE.cookSeconds);
      if (this.el.processBar) this.el.processBar.style.width = `${progress * 100}%`;
      if (this.el.processTime) this.el.processTime.textContent = `${Math.max(0, KITCHEN_RECIPE.cookSeconds - elapsed).toFixed(1)}s`;
      if (elapsed >= KITCHEN_RECIPE.cookSeconds) this.finishDish();
    }
  }

  updateTimer() {
    if (!this.el.timer) return;
    if (!this.startAt) {
      this.el.timer.textContent = '00:00';
      return;
    }
    const end = this.phase === 'done' ? this.stopAt : performance.now();
    this.el.timer.textContent = formatTime((end - this.startAt) / 1000);
  }

  updateStep(text) {
    if (this.el.step) this.el.step.textContent = text;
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
    this.el.sound?.classList.toggle('is-on', this.audio.enabled);
    this.el.sound?.setAttribute('aria-pressed', String(this.audio.enabled));
  }

  showToast(title, body, kind = '') {
    if (!this.el.toast) return;
    window.clearTimeout(this.toastTimer);
    this.el.toast.innerHTML = `<span class="kitchen-toast__seal">${kind === 'intro' ? '火' : kind === 'ready' ? '成' : '味'}</span><div><b>${title}</b><p>${body}</p></div>`;
    this.el.toast.className = `kitchen-toast is-visible ${kind ? `is-${kind}` : ''}`;
    this.toastTimer = window.setTimeout(() => {
      this.el.toast.classList.remove('is-visible');
    }, kind === 'intro' ? 5200 : 3600);
  }

  loop(now) {
    const dt = Math.min(0.05, (now - this.lastFrame) / 1000);
    this.lastFrame = now;
    this.time += dt;
    if (this.state === 'playing' && this.phase !== 'done') {
      this.controls.update(dt, this.time);
    }
    this.joystick.setEnabled(this.mobile && this.state === 'playing' && this.phase !== 'done' && this.controls.enabled);
    this.updateProcess();
    this.updateTimer();
    this.world.update(dt, this.time);
    this.world.render();
    this.frameId = requestAnimationFrame(this.loop);
  }
}
