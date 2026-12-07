import * as THREE from 'three';
import { KITCHEN, KITCHEN_INGREDIENTS, KITCHEN_INGREDIENT_BY_ID, KITCHEN_RECIPE, kitchenGroundHeight, kitchenSurfaceHeight, kitchenIsWater } from './KitchenConfig.js';
import { KitchenNav } from './KitchenNav.js';
import { KitchenWorld } from './KitchenWorld.js';
import { KitchenAudio } from './KitchenAudio.js';
import { PlayerControls } from '../game/Controls.js';
import { VirtualJoystick } from '../game/VirtualJoystick.js';
import { mountJourneyHud } from '../journey/hud.js';
import { completeJourney, clearJourney, loadJourney, currentScene, sceneElapsed, formatDuration } from '../journey/index.js';
import { getRecipeById } from '../data/recipes.js';
import { composedDishName, ingredientLabel } from '../i18n/ingredients.js';
import { dishImageSrc, dishImageAlt } from '../data/dishArt.js';
import { t, locale } from '../i18n/index.js';
import { baseCoinsForStars, recipeStars, starLabelText, starMarkup } from '../data/difficulty.js';
import { DEFAULT_SEASONING_PROFILE, defaultSeasoningValues, getSeasoningProfile, seasoningName } from '../data/seasonings.js';
import { evaluateSeasoning } from './seasoningScore.js';
import { addDishRecord, initPlayerHud, loadPlayer, refreshPlayerHud } from '../player/profile.js';
import { isUnlocked, needsUnlock, unlockPageUrl } from '../payment/entitlement.js';
import { PAYMENT } from '../payment/config.js';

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
    this.seasoningProfile = DEFAULT_SEASONING_PROFILE;
    this.seasoningValues = {};
    this.lastScore = null;
    this.toastTimer = null;
    this.pointerStart = null;
    this.raycaster = new THREE.Raycaster();
    this.audio = new KitchenAudio();
    this.audioStarted = false;
    this.ingredients = this.localizedKitchenItems();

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
      dishAgain: document.querySelector('#kitchenDishAgain'),
      sound: document.querySelector('#kitchenSound'),
      joystick: document.querySelector('#kitchenJoystick'),
      seasoning: document.querySelector('#kitchenSeasoning'),
      seasoningStars: document.querySelector('#kitchenSeasoningStars'),
      seasoningRows: document.querySelector('#kitchenSeasoningRows'),
      seasoningConfirm: document.querySelector('#kitchenSeasoningConfirm'),
      seasoningBack: document.querySelector('#kitchenSeasoningBack'),
      dishScore: document.querySelector('#kitchenDishScore'),
    };

    this.journey = loadJourney();
    this.journeyRecipe = this.journey && !this.journey.completed && currentScene(this.journey) === 'kitchen'
      ? getRecipeById(this.journey.recipeId) : null;
    if (this.journeyRecipe) this.setupJourneyKitchen();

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
    mountJourneyHud('kitchen');
    initPlayerHud();
    window.addEventListener('resize', () => this.world.resize());
    this.loop = this.loop.bind(this);
    this.frameId = requestAnimationFrame(this.loop);
    this.boot();
  }

  setupJourneyKitchen() {
    const recipe = this.journeyRecipe;
    this.journeyMode = true;
    const dish = composedDishName(recipe);
    const nonPantry = recipe.ingredients.filter((ingredient) => ingredient.source !== 'pantry');
    this.ingredients = nonPantry.map((ingredient, index) => {
      const id = ingredient.species || ingredient.animal || ingredient.crop || `journey-${index}`;
      const label = ingredientLabel(ingredient) || ingredient.name;
      const grain = id === 'wheat' || id === 'rice' || id === 'soybean';
      return {
        id,
        label,
        short: label.slice(0, 1),
        group: ingredient.source,
        color: grain ? (id === 'rice' ? '#e9dfc1' : id === 'soybean' ? '#e6dcc1' : '#d9bb6d') : '#b8864e',
        station: grain ? 'mill' : 'sink',
        processedLabel: grain ? (id === 'rice' ? t('cookedRice') : id === 'soybean' ? t('tofu') : t('flour')) : `${label} · ${t('washCut')}`,
        rawHint: grain ? t('grainHint') : t('washHint'),
        selectedHint: grain ? t('sendMill') : t('sendSink'),
        description: '',
        duration: grain ? 2.6 : 2.1,
        processed: false,
        ready: false,
      };
    });
    const cook = this.el.hud?.querySelector('.kitchen-cook');
    const intro = this.el.intro;
    if (intro) {
      const sub = intro.querySelector('.kitchen-intro__sub');
      const desc = intro.querySelector('.kitchen-intro__desc');
      const hint = intro.querySelector('.kitchen-intro__hint');
      if (sub) sub.textContent = dish;
      if (desc) desc.textContent = `${t('prepHint')} · ${nonPantry.map((ingredient) => ingredientLabel(ingredient) || ingredient.name).join(' · ')}`;
      if (hint) hint.textContent = t('prepHint');
      const start = intro.querySelector('#kitchenIntroStart .brush-button__text');
      if (start) start.textContent = t('goKitchen');
    }
    if (cook) {
      const h2 = cook.querySelector('h2');
      if (h2) h2.textContent = dish;
      const step = cook.querySelector('#kitchenStep');
      if (step) step.textContent = t('prepHint');
      const note = cook.querySelector('.kitchen-cook__note');
      if (note) note.textContent = nonPantry.map((ingredient) => ingredientLabel(ingredient) || ingredient.name).join(' · ');
      const headSpan = cook.querySelector('.kitchen-cook__head span');
      if (headSpan) headSpan.textContent = t('journey');
      const headSmall = cook.querySelector('.kitchen-cook__head small');
      if (headSmall) headSmall.textContent = t('sceneTime');
      this.renderIngredients();
      const actions = cook.querySelector('#kitchenActions');
      if (actions) {
        actions.innerHTML = `<button type="button" data-station="sink"><span>洗</span>${t('sink')}</button>
          <button type="button" data-station="mill"><span>磨</span>${t('mill')}</button>
          <button id="kitchenCookButton" class="is-cook" type="button" disabled><span>火</span>${t('cookAll')}</button>`;
        this.el.actions = actions;
        this.el.cookButton = actions.querySelector('#kitchenCookButton');
      }
    }
    // 成品卡：用菜名首字做简洁的通用盘面，避免继续显示番茄面插画。
    const dishCard = this.el.dish?.querySelector('.kitchen-dish__card');
    if (dishCard) {
      const art = dishCard.querySelector('.kitchen-dish__art');
      if (art) art.style.display = 'none';
      const h2 = dishCard.querySelector('h2');
      if (h2) h2.textContent = dish;
      const lead = dishCard.querySelector('.kitchen-dish__lead');
      if (lead) lead.textContent = `${nonPantry.map((ingredient) => ingredientLabel(ingredient) || ingredient.name).join(' · ')}`;
      const eyebrow = dishCard.querySelector('.kitchen-eyebrow');
      if (eyebrow) eyebrow.textContent = `${t('dishComplete')} · ${recipe.cuisine}`;
      const restart = dishCard.querySelector('#kitchenDishRestart');
      if (restart) restart.style.display = 'none';
      const again = dishCard.querySelector('#kitchenDishAgain .brush-button__text');
      if (again) again.textContent = t('again');
      this.el.dishAgain = dishCard.querySelector('#kitchenDishAgain');
      if (this.el.dishAgain) this.el.dishAgain.classList.remove('is-visible');
      const generic = document.createElement('div');
      generic.className = 'journey-dish-art';
      generic.innerHTML = `<img src="${dishImageSrc(recipe)}" alt="${dishImageAlt(recipe).replaceAll('"', '&quot;')}" />`;
      dishCard.insertBefore(generic, h2 || dishCard.firstChild);
      if (!document.querySelector('#journey-dish-style')) {
        const style = document.createElement('style');
        style.id = 'journey-dish-style';
        style.textContent = `.journey-dish-art{width:100%;height:230px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;background:radial-gradient(circle at 50% 45%,#7b5a3a,#3b2819 62%,#21150e);border-radius:3px;color:#f1dfbc}.journey-dish-art span{width:110px;height:110px;border:1px solid rgba(233,201,141,.55);border-radius:50%;display:grid;place-items:center;font-family:"Songti SC",serif;font-size:58px;background:rgba(20,12,8,.35)}.journey-dish-art small{font-size:11px;letter-spacing:.18em;color:#d8c39d}`;
        document.head.append(style);
      }
    }
  }

  restartWithNewDish() {
    clearJourney();
    const url = new URL('./index.html', window.location.href);
    const params = new URLSearchParams(window.location.search);
    params.delete('recipe');
    params.delete('autostart');
    url.search = params.toString();
    window.location.href = url.toString();
  }

  localizedKitchenItems() {
    const keys = { wheat: 'field:wheat', tomato: 'field:tomato', egg: 'farm:egg', scallion: 'field:scallion' };
    return KITCHEN_INGREDIENTS.map((item) => {
      const label = ingredientLabel({ key: keys[item.id] }) || item.label;
      return {
        ...item,
        label,
        processedLabel: locale() === 'zh' ? item.processedLabel : label,
        rawHint: t('recipeReady'),
        selectedHint: t('recipeReady'),
        processed: Boolean(item.ready),
      };
    });
  }

  refreshJourneyKitchenUi() {
    if (!this.journeyMode || !this.el.cookButton) return;
    const allReady = this.allReady();
    this.el.cookButton.disabled = !allReady || this.phase === 'cooking' || this.phase === 'done';
    this.el.cookButton.classList.toggle('is-ready', allReady && this.phase === 'prep');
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
    this.el.dishAgain?.addEventListener('click', () => this.restartWithNewDish());
    this.el.ingredientList?.addEventListener('click', (event) => {
      const row = event.target.closest('[data-ingredient]');
      if (row) this.selectIngredient(row.dataset.ingredient);
    });
    for (const button of this.el.actions?.querySelectorAll('[data-station]') || []) {
      button.addEventListener('click', () => this.handleStation(button.dataset.station));
    }
    this.el.cookButton?.addEventListener('click', () => this.handleStation('stove'));
    this.el.seasoningConfirm?.addEventListener('click', () => this.confirmSeasoning());
    this.el.seasoningBack?.addEventListener('click', () => this.closeSeasoning());
    this.el.seasoning?.querySelector('[data-seasoning-close]')?.addEventListener('click', () => this.closeSeasoning());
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
    if (needsUnlock()) {
      window.location.href = unlockPageUrl();
      return;
    }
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
    if (this.journeyMode) {
      this.phase = 'prep';
      this.updateIngredientUi();
      this.refreshJourneyKitchenUi();
      this.updateStep(t('prepHint'));
    } else {
      this.resetIngredients({ keepStart: true });
    }
    try {
      await this.audio.start();
      this.audioStarted = true;
      this.el.sound?.classList.add('is-on');
      this.el.sound?.setAttribute('aria-pressed', 'true');
    } catch {
      this.audioStarted = false;
    }
    this.showToast(this.journeyMode ? composedDishName(this.journeyRecipe) : '一碗面 · 开始备菜', this.journeyMode ? t('prepShort') : '选小麦送进磨粉机；西红柿、小葱放进水槽洗切；四样备齐后一起下锅。', 'intro');
  }

  resetIngredients({ keepStart = false } = {}) {
    this.ingredients = this.localizedKitchenItems();
    this.selectedId = null;
    this.processing = null;
    this.cooking = false;
    this.phase = 'prep';
    this.world.stations.reset();
    this.world.stations.setPlate('egg', true);
    if (!keepStart) this.startAt = performance.now();
    this.el.process?.classList.remove('is-visible');
    this.el.dish?.classList.remove('is-visible');
    if (this.el.dishScore) { this.el.dishScore.hidden = true; this.el.dishScore.innerHTML = ''; }
    this.seasoningValues = {};
    this.lastScore = null;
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
      if (this.allReady()) this.openSeasoning();
      else if (this.journeyMode) this.showToast(t('prepHint'), t('prepHint'), 'reach');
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
      this.showToast(t('grainHint'), t('sendMill'), 'reach');
      return;
    }
    if (station === 'mill' && item.station !== 'mill') {
      this.showToast(t('washHint'), t('sendSink'), 'reach');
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
      station === 'sink' ? t('sink') : t('mill'),
      station === 'sink' ? `${item.label} · ${t('washHint')}` : `${item.label} · ${t('grainHint')}`,
      item.duration,
    );
    this.updateIngredientUi();
    this.updateStep(station === 'sink' ? `${t('sink')} · ${item.label}` : `${t('mill')} · ${item.label}`);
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
    this.showToast(`${t('complete')} · ${item?.processedLabel || ''}`, item?.description || '', 'ready');
    if (this.audioStarted && this.audio.enabled) {
      const now = this.audio.now();
      this.audio.note(523.25, now, 0.25, 0.018, 'sine');
      this.audio.note(783.99, now + 0.08, 0.32, 0.012, 'sine');
    }
    if (this.allReady()) {
      this.updateStep(t('prepHint'));
      this.showToast(t('recipeReady'), t('cookAll'), 'ready');
    } else {
      const remaining = this.ingredients.filter((entry) => !entry.processed).map((entry) => entry.label).join('、');
      this.updateStep(`还差：${remaining}。选好后送水槽或磨粉机。`);
    }
  }

  allReady() {
    return this.ingredients.every((item) => item.processed);
  }

  startCooking() {
    this.el.seasoning?.classList.remove('is-visible');
    this.el.seasoning?.setAttribute('aria-hidden', 'true');
    this.phase = 'cooking';
    this.cooking = true;
    this.selectedId = null;
    this.cookStartedAt = performance.now();
    this.world.stations.startCook();
    this.audio.setStove(true);
    this.controls.setEnabled(false);
    this.joystick.setEnabled(false);
    this.showProcess('一锅成菜', this.journeyMode ? `${composedDishName(this.journeyRecipe)} ${t('cooking')}…` : '四样食材已经下锅，灶火正旺，翻匀收汁，约 4 秒。', KITCHEN_RECIPE.cookSeconds);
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
    if (this.journeyMode) {
      const done = completeJourney();
      this.el.dishAgain?.classList.add('is-visible');
      window.dispatchEvent(new CustomEvent('xunwei:journey-update'));
      const totalMs = done?.totalMs || this.journey?.startedAt ? (done?.totalMs || 0) : 0;
      if (this.el.dishTotal) this.el.dishTotal.textContent = formatDuration(totalMs || total * 1000);
      if (this.el.dishStages) {
        const names = { fish: t('fish'), farm: t('farm'), field: t('field'), kitchen: t('kitchen') };
        this.el.dishStages.innerHTML = (done?.path || []).map((scene) => `<span><b>${names[scene] || scene}</b>${formatDuration(done?.sceneTimes?.[scene] || 0)}</span>`).join('')
          + `<span><b>${t('totalTime')}</b>${formatDuration(totalMs || total * 1000)}</span>`;
      }
      const eyebrow = this.el.dish?.querySelector('.kitchen-eyebrow');
      if (eyebrow) eyebrow.textContent = t('dishComplete');
    } else {
      if (this.el.dishTotal) this.el.dishTotal.textContent = formatTime(total);
      if (this.el.dishStages) {
        this.el.dishStages.innerHTML = `
          <span><b>洗切</b>${formatStage(this.stageTotals.wash)}</span>
          <span><b>磨粉</b>${formatStage(this.stageTotals.mill)}</span>
          <span><b>烹饪</b>${formatStage(this.stageTotals.cook)}</span>
          <span><b>整道菜</b>${formatTime(total)}</span>
        `;
      }
    }
    this.applyDishScore(total);
    this.el.hud?.classList.remove('is-active');
    this.joystick.setEnabled(false);
    this.controls.setEnabled(false);
    if (this.audioStarted && this.audio.enabled) {
      const now = this.audio.now();
      [392, 523.25, 659.25, 783.99].forEach((freq, i) => this.audio.note(freq, now + i * 0.15, 0.6, 0.02, 'sine'));
    }
  }

  currentDishRecipe() {
    if (this.journeyMode && this.journeyRecipe) return this.journeyRecipe;
    return {
      ...KITCHEN_RECIPE,
      id: KITCHEN_RECIPE.id,
      name: KITCHEN_RECIPE.name,
      stars: KITCHEN_RECIPE.stars || 2,
      baseCoins: KITCHEN_RECIPE.baseCoins || 20,
      seasoningProfile: DEFAULT_SEASONING_PROFILE,
    };
  }

  currentDishName() {
    return this.journeyMode && this.journeyRecipe ? composedDishName(this.journeyRecipe) : KITCHEN_RECIPE.name;
  }

  openSeasoning() {
    if (this.state !== 'playing' || !this.allReady() || this.phase === 'cooking' || this.phase === 'done') return;
    const recipe = this.currentDishRecipe();
    this.seasoningProfile = getSeasoningProfile(recipe);
    if (!Object.keys(this.seasoningValues).length) {
      this.seasoningValues = defaultSeasoningValues(this.seasoningProfile);
    }
    this.phase = 'seasoning';
    this.controls.setEnabled(false);
    this.joystick.setEnabled(false);
    if (this.el.seasoningStars) {
      const stars = recipeStars(recipe);
      this.el.seasoningStars.innerHTML = `${starMarkup(stars)} <small>${starLabelText(stars)} · ${t('baseCoins')} ${baseCoinsForStars(stars)} ${t('coins')}</small>`;
    }
    const eyebrow = this.el.seasoning?.querySelector('#kitchenSeasoningEyebrow');
    if (eyebrow) eyebrow.textContent = t('seasoningStage');
    const heading = this.el.seasoning?.querySelector('h2');
    if (heading) heading.textContent = this.currentDishName();
    if (this.el.seasoningRows) {
      this.el.seasoningRows.innerHTML = this.seasoningProfile.map((entry) => {
        const value = this.seasoningValues[entry.id] ?? 5;
        return `<label class="kitchen-seasoning__row" data-seasoning-row="${entry.id}">
          <b>${seasoningName(entry.id)}</b>
          <input type="range" min="0" max="10" step="1" value="${value}" aria-label="${seasoningName(entry.id)}" />
          <output>${value} ${t('spoon')}</output>
        </label>`;
      }).join('');
      for (const input of this.el.seasoningRows.querySelectorAll('input[type="range"]')) {
        input.addEventListener('input', () => {
          const row = input.closest('[data-seasoning-row]');
          const id = row?.dataset.seasoningRow;
          if (!id) return;
          this.seasoningValues[id] = Number(input.value);
          const output = row.querySelector('output');
          if (output) output.textContent = `${input.value} ${t('spoon')}`;
        });
      }
    }
    const hint = this.el.seasoning?.querySelector('.kitchen-seasoning__hint');
    if (hint) hint.textContent = t('seasoningHint');
    const back = this.el.seasoning?.querySelector('#kitchenSeasoningBack');
    if (back) back.textContent = t('seasoningBack');
    const confirmText = this.el.seasoning?.querySelector('#kitchenSeasoningConfirm .brush-button__text');
    if (confirmText) confirmText.textContent = t('seasoningConfirm');
    this.el.seasoning?.classList.add('is-visible');
    this.el.seasoning?.setAttribute('aria-hidden', 'false');
    if (this.audioStarted && this.audio.enabled) {
      const now = this.audio.now();
      this.audio.note(440, now, 0.12, 0.008, 'sine');
    }
  }

  closeSeasoning() {
    if (this.phase !== 'seasoning') return;
    this.phase = 'prep';
    this.el.seasoning?.classList.remove('is-visible');
    this.el.seasoning?.setAttribute('aria-hidden', 'true');
    this.controls.setEnabled(true);
    this.joystick.setEnabled(this.mobile);
    this.updateStep(t('prepHint'));
  }

  confirmSeasoning() {
    if (this.phase !== 'seasoning') return;
    this.startCooking();
  }

  applyDishScore(total) {
    const recipe = this.currentDishRecipe();
    const stars = recipeStars(recipe);
    const score = evaluateSeasoning({ recipe, stars, additions: this.seasoningValues });
    this.lastScore = score;
    const dishName = this.currentDishName();
    const record = addDishRecord({
      recipeId: recipe.id,
      dishName,
      stars,
      baseCoins: score.baseCoins,
      satisfaction: score.satisfaction,
      coins: score.coins,
      refused: score.refused,
      accuracy: score.accuracy,
      seasonings: score.details.map((detail) => ({
        id: detail.id,
        target: detail.target,
        added: detail.added,
        tone: detail.tone,
      })),
      cookSeconds: Math.round(total),
    });
    refreshPlayerHud();
    if (!this.el.dishScore) return;
    const comment = score.comment === 'perfect' ? t('customerCommentPerfect')
      : score.comment === 'great' ? t('customerCommentGreat')
        : score.comment === 'good' ? t('customerCommentGood')
          : score.comment === 'okay' ? t('customerCommentOkay')
            : score.comment === 'poor' ? t('customerCommentPoor') : t('customerCommentRefused');
    const details = score.details.map((detail) => {
      const tone = detail.tone === 'exact' ? t('seasoningExact') : detail.tone === 'light' ? t('seasoningLight') : t('seasoningHeavy');
      return `<span>${seasoningName(detail.id)} <i>${t('seasoningStandard')} ${detail.target}</i> / <b>${detail.added}</b> · ${tone}</span>`;
    }).join('');
    this.el.dishScore.hidden = false;
    this.el.dishScore.innerHTML = `
      <div class="kitchen-dish__score-stars">${starMarkup(stars)}<small>${starLabelText(stars)} · ${t('baseCoins')} ${score.baseCoins} ${t('coins')}</small></div>
      <div class="kitchen-dish__judge"><span>${t('customerScore')}</span><b>${score.satisfaction.toFixed(1)}</b><small>${t('scoreOutOf')}</small></div>
      <p class="kitchen-dish__score-comment">${comment}</p>
      <div class="kitchen-dish__reward${score.refused ? ' is-refused' : ''}">${score.refused
        ? `<span>${t('refusedCoins')}</span>`
        : `<span>${t('coinsEarned')}</span><b>+${score.coins}</b><small>${t('coins')}</small>`}</div>
      <p class="kitchen-dish__wallet">${t('rewardBreakdown')} · ${t('totalCoins')} ${record.player.coins} · ${t('dishesDone')} ${record.player.records.length}</p>
      <div class="kitchen-dish__seasoning-review">${details}</div>
      ${needsUnlock() ? `<a class="kitchen-dish__unlock" href="${unlockPageUrl()}">${t('freeTrialEnded')} · ${t('unlockPrice')} ${t('unlockAll')} →</a>` : isUnlocked() ? `<p class="kitchen-dish__unlock-note">${t('unlockedAll')}</p>` : ''}`;
  }

  resetDish() {
    this.el.dish?.classList.remove('is-visible');
    if (this.el.dishScore) { this.el.dishScore.hidden = true; this.el.dishScore.innerHTML = ''; }
    this.el.seasoning?.classList.remove('is-visible');
    this.el.seasoning?.setAttribute('aria-hidden', 'true');
    this.seasoningValues = {};
    this.lastScore = null;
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
