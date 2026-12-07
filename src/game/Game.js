import * as THREE from 'three';
import { World } from '../world/World.js';
import { NavGrid } from './NavGrid.js';
import { PlayerControls } from './Controls.js';
import { AudioEngine } from './Audio.js';
import { UI } from '../ui/UI.js';
import { RECIPES, getRecipeById, catchRequirements } from '../data/recipes.js';
import { pendingRecipe, rerollPendingRecipe, buildPath, beginJourney, activeRecipe, loadJourney, markSceneComplete, advanceScene, nextScene, currentScene, beginScene, pauseScene, sceneUrl } from '../journey/index.js';
import { composedDishName } from '../i18n/ingredients.js';
import { dishImage } from '../data/dishArt.js';
import { t, sceneLabel, localizeCuisine, locale, LOCALES, setLocale } from '../i18n/index.js';
import { LAYOUT, isInPond } from '../world/layout.js';
import { FarmHand } from '../farm/FarmHand.js';
import { baseCoinsForStars, recipeStars, starLabelText } from '../data/difficulty.js';
import { initPlayerHud, loadPlayer } from '../player/profile.js';
import { completedDishes, isUnlocked, needsUnlock, unlockPageUrl } from '../payment/entitlement.js';
import { PAYMENT } from '../payment/config.js';
import { VirtualJoystick } from './VirtualJoystick.js';
import { clamp } from '../utils.js';

const wait = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms));
const POINTER_COARSE = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches;

/**
 * 游戏总控：场景、状态机、计时、捕捞与 UI 都在这里接起来。
 */
export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.mobile = Boolean(POINTER_COARSE) || window.innerWidth < 820;
    this.debug = new URLSearchParams(window.location.search).get('debug') === '1';
    const params = new URLSearchParams(window.location.search);
    this.autoStart = params.get('autostart') === '1';
    this.forcedRecipeId = params.get('recipe');
    this.state = 'loading';
    this.cameraMode = 'cinematic';
    this.introTime = 0;
    this.time = 0;
    this.lastFrame = performance.now();
    this.currentRecipe = null;
    this.lastRecipeId = null;
    this.inventory = {};
    this.caughtLog = [];
    this.roundElapsed = 0;
    this.roundLimit = 90;
    this.netBusy = false;
    this.transitioning = false;
    this.transitionId = 0;
    this.roundNumber = 0;
    this.helpOpen = false;
    this.helpReturn = null;
    this.hintTimer = null;
    this.unlockTimer = null;
    this.completionTimer = null;
    this.failTimer = null;
    this.hover = { active: false, x: 0, y: 0, ndc: new THREE.Vector2() };
    this.hoverAccumulator = 0;
    this.requirementsMet = false;
    this.hintAccumulator = 0;
    this.lastInWater = null;
    this.hasShownWadeTip = false;
    this.tempForward = new THREE.Vector3();
    this.tempTarget = new THREE.Vector3();

    this.ui = new UI({
      onStart: () => this.handleStartJourney(),
      onBriefingClose: () => this.handleBriefingClose(),
      onBeginRound: (recipe) => this.startRound(recipe),
      onToggleSound: () => this.toggleSound(),
      onHelp: (context) => this.openHelp(context),
      onCloseHelp: () => this.closeHelp(),
      onCatchButton: () => this.handleCatchButton(),
      onNextRound: () => this.handleNextRound(),
      onLeaveFish: () => this.handleLeaveFish(),
      onRetry: () => this.handleRetry(),
      onHome: () => this.goHome(),
    });
    this.ui.syncSound(false);
    this.ui.setLoadingProgress(16);
    this.renderLandingRecommend();
    initPlayerHud();
    this.renderHomeRecipeModal();

    this.audio = new AudioEngine();

    try {
      this.world = new World(this.canvas, { mobile: this.mobile });
    } catch (error) {
      console.error('鱼塘初始化失败：', error);
      this.ui.showFallback();
      this.world = null;
      return;
    }

    this.nav = new NavGrid();
    this.controls = new PlayerControls({
      camera: this.world.camera,
      canvas: this.canvas,
      nav: this.nav,
      callbacks: {
        onTap: (info) => this.handleTap(info),
        onHover: (info) => {
          this.hover.active = true;
          this.hover.x = info.clientX;
          this.hover.y = info.clientY;
          this.hover.ndc.copy(info.ndc);
        },
        onHoverEnd: () => {
          this.hover.active = false;
          this.ui.hideTooltip();
        },
        onLookStart: () => {
          this.hover.active = false;
          this.ui.hideTooltip();
          this.world.hideMoveMarker();
        },
        onWalkStart: () => {
          this.ui.hideControlHint();
        },
        onWalkEnd: () => {
          this.world.hideMoveMarker();
        },
        onWalkCancel: () => {
          this.world.hideMoveMarker();
        },
        onArrive: () => {
          this.world.hideMoveMarker();
        },
        onFootstep: (info) => this.handleFootstep(info),
      },
    });

    this.joystick = new VirtualJoystick({
      element: document.querySelector('#virtualJoystick'),
      onChange: (x, z) => this.controls.setJoystickMove(x, z),
      onStart: () => this.ui.hideControlHint(),
    });

    this.controls.setEnabled(false);
    this.ui.setLoadingProgress(74);
    this.updateCinematic(0);
    this.bindKeys();
    window.addEventListener('resize', () => this.handleResize());
    this.setupFishHand();
    this.setupDebugHandle();
    this.startLoop();

    this.boot();
  }

  setupFishHand() {
    this.hand = new FarmHand(this.world.camera, { scale: 0.2 });
    this.hand.setVisible(false);
    this.handPointerInside = false;
    if (this.mobile) return;
    this.onHandMove = (event) => {
      if (event.pointerType === 'touch') return;
      if (this.state !== 'playing' || event.target !== this.canvas) {
        this.hideFishHand();
        return;
      }
      const rect = this.canvas.getBoundingClientRect();
      const nx = ((event.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -((event.clientY - rect.top) / rect.height) * 2 + 1;
      this.handPointerInside = true;
      this.hand.setVisible(true);
      this.hand.setScreen(nx, ny);
      document.body.classList.add('fish-hand-active');
    };
    this.onHandLeave = () => this.hideFishHand();
    window.addEventListener('pointermove', this.onHandMove, { passive: true });
    document.addEventListener('pointerleave', this.onHandLeave);
  }

  hideFishHand() {
    this.handPointerInside = false;
    this.hand?.setVisible(false);
    document.body.classList.remove('fish-hand-active');
  }

  setupDebugHandle() {
    window.__XUNWEI__ = {
      game: this,
      get world() { return this.game.world; },
      get controls() { return this.game.controls; },
      get nav() { return this.game.nav; },
    };
  }

  renderHomeRecipeModal() {
    if (document.querySelector('#homeRecipeModal')) return;
    const journey = loadJourney();
    const recipe = this.forcedRecipeId
      ? (getRecipeById(this.forcedRecipeId) || pendingRecipe())
      : (journey && !journey.completed ? getRecipeById(journey.recipeId) : pendingRecipe());
    if (!recipe) return;
    const modal = document.createElement('section');
    modal.id = 'homeRecipeModal';
    modal.className = 'home-recipe-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    const path = buildPath(recipe).map((scene) => sceneLabel(scene)).join(' → ');
    const stars = recipeStars(recipe);
    const locked = needsUnlock();
    const done = completedDishes();
    const starText = '★'.repeat(stars) + '☆'.repeat(5 - stars);
    modal.innerHTML = `<div class="home-recipe-modal__scrim"></div>
      <article class="home-recipe-modal__card">
        <p class="home-recipe-modal__kicker">${t('yourDish')}</p>
        <div class="home-recipe-modal__art">${dishImage(recipe, 'home-recipe-modal__image')}</div>
        <p class="home-recipe-modal__meta">${localizeCuisine(recipe.cuisine)} · ${path} · <span class="home-recipe-modal__stars">${starText}</span> ${starLabelText(stars)} · ${baseCoinsForStars(stars)} ${t('coins')}</p>
        <h1>${composedDishName(recipe)}</h1>
        <p class="home-recipe-modal__hint">${t('homeHint')}</p>
        <p class="home-recipe-modal__price">${locked ? `${t('freeTrialEnded')} · ${t('unlockPrice')}` : `${t('freeTrialNote')}${isUnlocked() ? ` · ${t('unlockedAll')}` : ''}`} · <a href="${PAYMENT.pricingPath}">${t('price')}</a></p>
        <label class="home-recipe-modal__lang"><span>${t('language')}</span><select>${LOCALES.map((item) => `<option value="${item.id}" ${item.id === locale() ? 'selected' : ''}>${item.label}</option>`).join('')}</select></label>
        <button type="button" class="home-recipe-modal__start">${locked ? `${t('unlockAll')} · ${t('unlockPrice')}` : t('start')} →</button>
      </article>`;
    document.body.append(modal);
    modal.querySelector('.home-recipe-modal__start').addEventListener('click', () => this.startFromHomeModal(recipe));
    modal.querySelector('.home-recipe-modal__lang select')?.addEventListener('change', (event) => {
      if (!loadJourney()) {
        const url = new URL(window.location.href);
        url.searchParams.set('recipe', recipe.id);
        window.history.replaceState(null, '', url);
      }
      setLocale(event.target.value, { reload: true });
    });
    if (!document.querySelector('#home-recipe-modal-style')) {
      const style = document.createElement('style');
      style.id = 'home-recipe-modal-style';
      style.textContent = `.home-recipe-modal{position:fixed;inset:0;z-index:90;display:grid;place-items:center;padding:22px;font-family:"Noto Serif SC","Songti SC",serif}.home-recipe-modal__scrim{position:absolute;inset:0;background:radial-gradient(circle at 50% 30%,rgba(30,44,35,.38),rgba(8,13,11,.86) 74%);backdrop-filter:blur(5px)}.home-recipe-modal__card{position:relative;width:min(520px,100%);padding:28px 30px 24px;display:flex;flex-direction:column;align-items:center;text-align:center;background:linear-gradient(155deg,#f2e7d1,#dfcfb0);border:1px solid rgba(123,93,48,.3);box-shadow:0 35px 110px rgba(0,0,0,.52);animation:homeModalRise .7s cubic-bezier(.2,.8,.2,1) both}.home-recipe-modal__kicker{margin:0 0 14px;color:rgba(81,67,42,.6);font-size:9px;letter-spacing:.24em;text-transform:uppercase}.home-recipe-modal__art{width:100%;aspect-ratio:800/430;overflow:hidden;border-radius:2px;box-shadow:0 12px 30px rgba(66,46,22,.22)}.home-recipe-modal__image{display:block;width:100%;height:100%;object-fit:cover}.home-recipe-modal__meta{margin:15px 0 3px;color:#a07842;font-size:9px;letter-spacing:.16em}.home-recipe-modal h1{margin:4px 0 12px;color:#25382d;font-size:clamp(25px,3.4vw,38px);font-weight:500;line-height:1.16;letter-spacing:.04em}.home-recipe-modal__price{margin:10px 0 0;color:#8a6a3e;font-family:"Noto Sans SC",sans-serif;font-size:9px;line-height:1.6}.home-recipe-modal__price a{color:#6b4d28;text-decoration:underline;text-underline-offset:2px}.home-recipe-modal__hint{margin:0;max-width:410px;color:rgba(48,48,37,.62);font-family:"Noto Sans SC",sans-serif;font-size:10px;line-height:1.8}.home-recipe-modal__lang{display:flex;align-items:center;gap:8px;margin-top:14px;color:rgba(55,49,35,.55);font-family:"Noto Sans SC",sans-serif;font-size:9px;letter-spacing:.08em}.home-recipe-modal__lang select{border:1px solid rgba(89,72,43,.28);background:rgba(255,255,255,.28);color:#3b3425;font:inherit;font-size:10px;padding:5px 8px;border-radius:2px}.home-recipe-modal__start{margin:22px auto 0;min-width:148px;border:0;border-radius:1px;padding:12px 26px;background:#263f32;color:#f2e3c2;font:inherit;font-size:15px;letter-spacing:.18em;cursor:pointer;box-shadow:0 8px 22px rgba(28,44,35,.22);transition:background .2s,transform .2s}.home-recipe-modal__start:hover{background:#345743;transform:translateY(-1px)}@keyframes homeModalRise{from{opacity:0;transform:translateY(18px) scale(.985)}to{opacity:1;transform:none}}@media(max-width:600px){.home-recipe-modal{padding:12px}.home-recipe-modal__card{padding:20px 18px 18px}.home-recipe-modal__art{aspect-ratio:800/500}.home-recipe-modal__hint{font-size:9px}.home-recipe-modal__start{margin-top:16px;width:100%}}`;
      document.head.append(style);
    }
  }

  async startFromHomeModal(recipe) {
    if (this.transitioning) return;
    if (needsUnlock()) {
      window.location.href = unlockPageUrl();
      return;
    }
    const modal = document.querySelector('#homeRecipeModal');
    const journey = loadJourney();
    if (journey && !journey.completed) {
      const scene = currentScene(journey);
      if (scene !== 'fish') {
        window.location.href = sceneUrl(scene);
        return;
      }
      modal?.remove();
      await this.startRound(getRecipeById(journey.recipeId) || recipe);
      return;
    }
    beginJourney(recipe);
    modal?.remove();
    if (recipe.ingredients.some((i) => i.source === 'pond')) {
      await this.startRound(recipe);
      return;
    }
    const first = buildPath(recipe)[0] || 'kitchen';
    window.location.href = sceneUrl(first);
  }

  renderLandingRecommend() {
    const content = document.querySelector('.landing-content');
    if (!content || content.querySelector('.landing-recommend')) return;
    const box = document.createElement('div');
    box.className = 'landing-recommend';
    content.insertBefore(box, content.querySelector('.landing-actions'));
    const render = () => {
      const forced = this.forcedRecipeId ? getRecipeById(this.forcedRecipeId) : null;
      const recipe = forced || pendingRecipe();
      const path = buildPath(recipe).map((scene) => sceneLabel(scene)).join(' → ');
    const stars = recipeStars(recipe);
    const locked = needsUnlock();
    const done = completedDishes();
    const starText = '★'.repeat(stars) + '☆'.repeat(5 - stars);
      const reroll = forced ? '' : `<button type="button">${t('reroll')}</button>`;
      box.innerHTML = `${dishImage(recipe, 'landing-recommend__image')}<span class="landing-recommend__kicker">${t('randomRecipe')}</span>
        <strong>${composedDishName(recipe)}</strong>
        <small>${localizeCuisine(recipe.cuisine)} · ${recipe.scenes.map((s) => sceneLabel(s)).join(' · ')}</small>
        <em>${path}</em>
        ${reroll}`;
      const startLabel = document.querySelector('#startJourney .brush-button__text');
      if (startLabel) {
        const first = buildPath(recipe)[0];
        startLabel.textContent = recipe.ingredients.some((i) => i.source === 'pond') ? t('enterPond') : `${t('nextScene')} · ${sceneLabel(first)}`;
      }
      box.querySelector('button')?.addEventListener('click', () => { rerollPendingRecipe(); render(); });
    };
    render();
    if (!document.querySelector('#landing-recommend-style')) {
      const style = document.createElement('style');
      style.id = 'landing-recommend-style';
      style.textContent = `.landing-recommend{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin:0 0 16px;padding:9px 12px;max-width:560px;border:1px solid rgba(213,183,126,.35);background:rgba(16,28,24,.42);backdrop-filter:blur(8px);color:#e9d8b6;font-size:11px}.landing-recommend__kicker{font-size:8px;letter-spacing:.16em;color:#c8ad77;text-transform:uppercase}.landing-recommend strong{font-family:"Songti SC",serif;font-size:15px;color:#f2dfb8}.landing-recommend small{color:rgba(233,216,182,.6)}.landing-recommend em{color:#cdb27a;font-style:normal;font-size:9px;letter-spacing:.08em}.landing-recommend button{margin-left:auto;border:0;background:transparent;color:#d9b46c;font:inherit;font-size:10px;cursor:pointer;text-decoration:underline;text-underline-offset:3px}@media(max-width:820px){.landing-recommend{margin-bottom:12px}.landing-recommend strong{font-size:13px}.landing-recommend small,.landing-recommend em{width:100%}}`;
      document.head.append(style);
    }
  }

  async boot() {
    this.ui.setLoadingProgress(92, t('loadingGame'));
    this.state = 'landing';
    await wait(360);
    // 本地打包的 paprika3d 精选鱼类资产；失败时退回程序化模型。
    this.ui.setLoadingProgress(95, t('loadingGame'));
    await this.world.fish.loadExternalFishAssets();
    this.ui.setLoadingProgress(98);
    await this.ui.finishLoading(!this.autoStart);
    this.ui.syncSound(false);
    if (this.autoStart) {
      const recipe = getRecipeById(this.forcedRecipeId) || this.pickRecipe();
      this.startRound(recipe, { fromBoot: true });
    }
    window.__XUNWEI_READY__ = true;
  }

  pickRecipe(forceId = null) {
    if (forceId) {
      const forced = getRecipeById(forceId);
      if (forced) return forced;
    }
    let pool = RECIPES.filter((recipe) => recipe.id !== this.lastRecipeId && recipe.ingredients.some((i) => i.source === 'pond'));
    if (this.roundNumber === 0) {
      const easy = pool.filter((recipe) => recipe.difficulty === 1);
      if (easy.length) pool = easy;
    }
    if (!pool.length) pool = RECIPES.filter((recipe) => recipe.ingredients.some((i) => i.source === 'pond'));
    return pool[Math.floor(Math.random() * pool.length)];
  }

  getRequirements() {
    return this.currentRecipe ? catchRequirements(this.currentRecipe) : [];
  }

  getInventoryTotal() {
    return Object.values(this.inventory).reduce((sum, value) => sum + value, 0);
  }

  getRemainingMap() {
    const remaining = {};
    for (const req of this.getRequirements()) {
      remaining[req.species] = Math.max(0, req.count - (this.inventory[req.species] || 0));
    }
    return remaining;
  }

  getTotalRequired() {
    return this.getRequirements().reduce((sum, req) => sum + req.count, 0);
  }

  getTotalCaught() {
    return this.getRequirements().reduce(
      (sum, req) => sum + Math.min(req.count, this.inventory[req.species] || 0),
      0,
    );
  }

  isRecipeComplete() {
    return this.getRequirements().every((req) => (this.inventory[req.species] || 0) >= req.count);
  }

  async handleStartJourney() {
    if (this.state !== 'landing' || this.transitioning) return;
    const activeJourney = loadJourney();
    if (activeJourney && !activeJourney.completed && currentScene(activeJourney) !== 'fish') {
      window.location.href = sceneUrl(currentScene(activeJourney));
      return;
    }
    this.startAmbience();
    this.transitioning = true;
    const recipe = this.forcedRecipeId ? (getRecipeById(this.forcedRecipeId) || pendingRecipe()) : pendingRecipe();
    this.currentRecipe = recipe;
    this.ui.hideLanding();
    this.ui.showBriefing(recipe);
    this.state = 'briefing';
    this.transitioning = false;
    if (this.audio.enabled) this.audio.recipeReveal();
  }

  handleBriefingClose() {
    if (this.state !== 'briefing') return;
    this.ui.hideBriefing();
    this.ui.showLanding();
    this.state = 'landing';
  }

  async startAmbience() {
    try {
      await this.audio.start();
      this.ui.syncSound(this.audio.enabled);
    } catch (error) {
      console.warn('环境声未能开启：', error);
      this.ui.syncSound(false);
    }
  }

  async startRound(recipe, { fromBoot = false } = {}) {
    this.hideFishHand();
    if (!recipe || this.transitioning) return;
    const journey = beginJourney(recipe);
    if (!recipe.ingredients.some((i) => i.source === 'pond')) {
      const first = journey?.path?.[0] || 'kitchen';
      window.location.href = sceneUrl(first);
      return;
    }
    beginScene('fish');
    this.transitioning = true;
    const token = ++this.transitionId;
    this.clearGameTimers();
    this.ui.clearResultTimeout();
    this.netBusy = false;
    this.world.fishingNet.cancel();
    this.world.hideMoveMarker();
    this.ui.hideTooltip();
    this.ui.setCatchBusy(false);
    this.world.fish.setMarkersEnabled(false);
    this.state = 'transition';
    if (!this.audio.started) this.startAmbience();

    await this.ui.fadeCover();
    if (token !== this.transitionId) {
      this.transitioning = false;
      return;
    }

    this.currentRecipe = recipe;
    this.requirementsMet = false;
    this.ui.hideFishLeave();
    this.lastRecipeId = recipe.id;
    this.roundNumber += 1;
    this.inventory = {};
    this.caughtLog = [];
    this.roundElapsed = 0;
    this.roundLimit = recipe.timeLimit;
    this.lastInWater = null;
    this.hasShownWadeTip = false;
    this.helpOpen = false;
    this.helpReturn = null;
    this.world.fish.configureRecipe(recipe);
    this.world.fish.resetRound();
    const remaining = this.getRemainingMap();
    this.world.fish.setRemaining(remaining);
    this.world.fish.setMarkersEnabled(false);

    this.ui.hideLanding();
    this.ui.hideBriefing();
    this.ui.hideResult();
    this.ui.hideFail();
    this.controls.setStart(LAYOUT.spawn.x, LAYOUT.spawn.z, 0, -0.15);
    this.cameraMode = 'firstPerson';
    this.controls.setEnabled(false);

    // 鱼群第一次 update 时才会游到各自轨道上；先让它们落位，再对准镜头，
    // 否则窄屏上金圈会偏到视野一侧。
    this.world.fish.update(1 / 60, this.world.clock, this.world.camera);
    const nearest = this.world.fish.findNearestNeeded(this.world.camera);
    if (nearest) {
      const dx = nearest.fish.root.position.x - this.controls.position.x;
      const dz = nearest.fish.root.position.z - this.controls.position.z;
      const horizontal = Math.max(2, Math.hypot(dx, dz));
      const targetYaw = Math.atan2(-dx, -dz);
      const targetPitch = -Math.atan2(this.world.camera.position.y - 0.02, horizontal);
      // 不把镜头死死锁在鱼身上：保留一点湖面和远山的呼吸感，
      // 金色涟漪仍然完整落在视野里。
      const aimFactor = this.mobile ? 1 : 0.72;
      this.controls.setLook(
        clamp(targetYaw * aimFactor, -0.62, 0.62),
        clamp(targetPitch * 0.58, -0.34, -0.07),
      );
      this.world.camera.rotation.set(this.controls.pitch, this.controls.yaw, 0, 'YXZ');
    }

    this.ui.startGameHud(recipe, this.inventory);
    this.ui.updateBasketCount(0);
    this.ui.setSceneContext(false);
    this.ui.updateTimer(this.roundLimit, this.roundLimit);
    this.ui.syncSound(this.audio.started ? this.audio.enabled : false);
    this.ui.setTargetInfo('循着金色涟漪，寻找今日鲜味');
    this.hintAccumulator = 99;
    this.hoverAccumulator = 99;

    await this.ui.fadeReveal();
    if (token !== this.transitionId) {
      this.transitioning = false;
      return;
    }

    this.state = 'playing';
    this.controls.setEnabled(true);
    this.world.fish.setMarkersEnabled(true);
    this.transitioning = false;
    this.ui.showToast(`今日鲜味 · ${recipe.name}。沿草岸下水，所见鱼获皆可入篓。`, { duration: 3400 });
    this.updateTargetHints();
    this.hintTimer = window.setTimeout(() => this.ui.hideControlHint(), 13000);
    if (fromBoot) window.__XUNWEI_STARTED__ = true;
  }

  async handleNextRound() {
    if (this.state !== 'result' || this.transitioning) return;
    if (activeRecipe()) {
      markSceneComplete('fish');
      const updated = advanceScene();
      const destination = updated ? currentScene(updated) : null;
      if (destination) {
        window.location.href = sceneUrl(destination);
        return;
      }
    }
    this.transitioning = true;
    const token = ++this.transitionId;
    this.clearGameTimers();
    this.ui.clearResultTimeout();
    await this.ui.fadeCover(true);
    if (token !== this.transitionId) {
      this.transitioning = false;
      return;
    }
    const recipe = this.pickRecipe();
    this.currentRecipe = recipe;
    this.ui.hideResult();
    this.ui.hideHud();
    this.world.fish.setMarkersEnabled(false);
    this.world.fishingNet.cancel();
    this.cameraMode = 'cinematic';
    this.introTime = 0;
    this.controls.setEnabled(false);
    this.state = 'briefing';
    this.ui.hideLanding();
    this.ui.showBriefing(recipe);
    this.transitioning = false;
    if (this.audio.enabled) this.audio.recipeReveal();
    await this.ui.fadeReveal(true);
  }

  async handleRetry() {
    if (this.state !== 'fail' || this.transitioning) return;
    this.state = 'landing';
    await this.startRound(this.currentRecipe);
  }

  async goHome() {
    if (!['result', 'fail'].includes(this.state) || this.transitioning) return;
    this.transitioning = true;
    const token = ++this.transitionId;
    this.clearGameTimers();
    this.ui.clearResultTimeout();
    this.ui.hideTooltip();
    this.world.hideMoveMarker();
    await this.ui.fadeCover(true);
    if (token !== this.transitionId) {
      this.transitioning = false;
      return;
    }
    this.state = 'landing';
    this.cameraMode = 'cinematic';
    this.introTime = 0;
    this.controls.setEnabled(false);
    this.world.fish.setMarkersEnabled(false);
    this.world.fishingNet.cancel();
    this.ui.hideResult();
    this.ui.hideFail();
    this.ui.hideBriefing();
    this.ui.hideHud();
    this.ui.showLanding();
    this.transitioning = false;
    await this.ui.fadeReveal(true);
  }

  handleResize() {
    if (this.world) this.world.resize();
  }

  bindKeys() {
    this.onKeyDown = (event) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      const tag = event.target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (event.code === 'Escape') {
        if (this.helpReturn === 'landing') {
          this.closeHelp();
          event.preventDefault();
        } else if (this.helpReturn === 'playing') {
          this.closeHelp();
          event.preventDefault();
        } else if (this.state === 'playing') {
          this.openHelp('game');
          event.preventDefault();
        } else if (this.state === 'briefing') {
          this.handleBriefingClose();
          event.preventDefault();
        }
        return;
      }

      if (event.code === 'Space' && this.state === 'playing') {
        event.preventDefault();
        this.handleCatchButton();
        return;
      }

      if (event.key === 'h' || event.key === 'H') {
        if (this.helpReturn === 'playing' || this.helpReturn === 'landing') this.closeHelp();
        else if (this.state === 'playing') this.openHelp('game');
        else if (this.state === 'landing') this.openHelp('landing');
        return;
      }

      if (event.key === 'm' || event.key === 'M') {
        this.toggleSound();
      }
    };
    window.addEventListener('keydown', this.onKeyDown);
  }

  async toggleSound() {
    try {
      if (!this.audio.started) {
        await this.audio.start();
        this.audio.enabled = true;
        this.audio.applyMute();
      } else {
        await this.audio.toggle();
      }
      this.ui.syncSound(this.audio.enabled);
    } catch (error) {
      console.warn(error);
      this.ui.syncSound(false);
    }
  }

  openHelp(context = 'game') {
    if (this.helpOpen) return;
    if (context === 'landing') {
      if (this.state !== 'landing') return;
      this.helpOpen = true;
      this.helpReturn = 'landing';
      this.ui.showHelp();
      return;
    }
    if (this.state !== 'playing' || this.netBusy) return;
    this.helpOpen = true;
    this.helpReturn = 'playing';
    this.state = 'help';
    this.controls.setEnabled(false);
    this.world.hideMoveMarker();
    this.ui.hideTooltip();
    this.ui.showHelp();
  }

  closeHelp() {
    if (!this.helpOpen) return;
    this.helpOpen = false;
    this.ui.hideHelp();
    if (this.helpReturn === 'playing' && this.state === 'help') {
      this.state = 'playing';
      this.controls.setEnabled(true);
    }
    this.helpReturn = null;
    this.hintAccumulator = 99;
  }

  handleTap({ ndc, clientX, clientY, pointerType }) {
    if (this.state !== 'playing' || this.netBusy) return;
    this.hover.x = clientX;
    this.hover.y = clientY;
    this.hover.ndc.copy(ndc);
    const fish = this.world.fish.findFishAtScreen(
      this.world.camera,
      ndc,
      window.innerWidth,
      window.innerHeight,
      { mobile: pointerType === 'touch' || this.mobile },
    );
    if (fish) {
      this.handleFishTap(fish);
      return;
    }

    const point = this.controls.pickGround(ndc);
    if (!point) return;
    const walkable = this.nav.isWalkable(point.x, point.z);
    if (!walkable) {
      const inOuter = (point.x / LAYOUT.outer.rx) ** 2 + (point.z / LAYOUT.outer.rz) ** 2 <= 1;
      this.ui.showToast(
        inOuter ? '树根挡住了路，绕开些走。' : '塘外林深，先回到岸边。',
        { type: 'error' },
      );
      return;
    }
    const result = this.controls.moveTo(point);
    if (result.ok) {
      this.ui.hideTooltip();
    } else {
      this.ui.showToast('这一段路走不过去，换个落点试试。', { type: 'error' });
    }
  }

  handleFishTap(fish) {
    const distance = this.world.camera.position.distanceTo(fish.root.position);
    if (distance > LAYOUT.netRange) {
      this.ui.showToast(`网长莫及，再向水里走近 ${Math.max(1, Math.ceil(distance - LAYOUT.netRange))} 米。`, { type: 'error' });
      this.ui.setTargetInfo(`太远了 · 还差 ${Math.max(1, Math.ceil(distance - LAYOUT.netRange))} 米`, { error: true });
      this.world.ambient.ripples.spawn(fish.root.position.x, fish.root.position.z, {
        color: '#e3e8c5',
        scale: 0.6,
        opacity: 0.22,
        life: 1.1,
      });
      return;
    }
    this.beginCatch(fish);
  }

  handleCatchButton() {
    if (this.state !== 'playing' || this.netBusy) return;
    const target = this.world.fish.findTargetInView(this.world.camera, LAYOUT.netRange);
    if (target) {
      this.beginCatch(target);
      return;
    }
    const nearest = this.world.fish.findNearestNeeded(this.world.camera);
    if (nearest && nearest.distance > LAYOUT.netRange) {
      this.ui.showToast(`最近的${nearest.fish.species.name}还在 ${nearest.distance.toFixed(1)} 米外，向水中再走几步。`, { type: 'error' });
    } else {
      this.ui.showToast('水面还没看见鱼影，转动视角再寻一寻。', { type: 'error' });
    }
    this.ui.setTargetInfo('此处无网可落 · 先靠近鱼群', { error: true });
    this.audio.ui();
  }

  beginCatch(fish) {
    if (this.state !== 'playing' || this.netBusy) return;
    this.hand?.grab();
    this.netBusy = true;
    this.controls.stop();
    this.controls.setEnabled(false);
    this.world.hideMoveMarker();
    this.ui.hideTooltip();
    this.ui.setCatchBusy(true, `撒网 · ${fish.species.name}`);
    const started = this.world.fishingNet.play(() => this.resolveCatch(fish), fish.root);
    this.audio.cast();
    if (!started) {
      this.netBusy = false;
      this.controls.setEnabled(true);
      this.ui.setCatchBusy(false);
    }
  }

  resolveCatch(fish) {
    if (this.state !== 'playing') {
      this.endCatchLock();
      return;
    }
    const wasNeeded = this.world.fish.isNeeded(fish);
    const started = this.world.fish.startCatch(fish);
    if (!started) {
      this.endCatchLock();
      return;
    }

    const species = fish.species;
    this.inventory[species.id] = (this.inventory[species.id] || 0) + 1;
    this.caughtLog.push(species.id);
    this.world.fish.setRemaining(this.getRemainingMap());
    this.ui.inventory = { ...this.inventory };
    this.ui.refreshInventory(false);
    this.ui.updateBasketCount(this.getInventoryTotal());
    if (wasNeeded) this.ui.flashIngredient(species.id);
    this.ui.showCatchFeed(species, !wasNeeded);
    const onScreen = this.controls.projectToScreen(fish.root.position);
    this.ui.showCatchBurst(species, onScreen.x, onScreen.y, !wasNeeded);
    this.world.ambient.ripples.spawn(fish.root.position.x, fish.root.position.z, {
      color: '#f0d596',
      scale: 1.8,
      opacity: 0.7,
      life: 1.5,
    });
    this.world.ambient.ripples.spawn(fish.root.position.x, fish.root.position.z, {
      color: '#e8e2c4',
      scale: 1.0,
      opacity: 0.5,
      life: 1.8,
      delay: 0.16,
    });
    this.world.ambient.splash.burst(fish.root.position.x, fish.root.position.z, 26, new THREE.Color('#d9eee6'), 1);
    this.audio.splash(1);
    window.setTimeout(() => this.audio.catchSound(), 90);

    if (this.isRecipeComplete() && !this.requirementsMet) {
      this.requirementsMet = true;
      this.ui.setTargetInfo('食材已齐 · 可继续捕捞，或前往下一站', { ready: true });
      this.ui.showCompletionWhisper('食材已齐 · 继续玩一会儿，或点击右下角前往下一站');
      const upcoming = activeRecipe() ? nextScene() : null;
      this.ui.showFishLeave(upcoming ? `${t('recipeReady')} · ${t('goNext')} ${sceneLabel(upcoming)}` : t('goNext'));
      this.endCatchLock();
    } else {
      this.unlockTimer = window.setTimeout(() => {
        if (this.state === 'playing') this.endCatchLock();
      }, 1180);
    }
  }

  endCatchLock() {
    this.netBusy = false;
    this.ui.setCatchBusy(false);
    if (this.state === 'playing') {
      this.controls.setEnabled(true);
      this.hintAccumulator = 99;
      this.hoverAccumulator = 99;
    }
  }

  handleLeaveFish() {
    if (!this.requirementsMet || this.state !== 'playing') return;
    this.ui.hideFishLeave();
    this.completeRound();
  }

  completeRound() {
    if (this.state !== 'playing') return;
    this.hideFishHand();
    this.ui.hideFishLeave();
    this.state = 'completing';
    this.netBusy = false;
    this.controls.setEnabled(false);
    this.world.fish.setMarkersEnabled(false);
    this.ui.hideTooltip();
    this.ui.setCatchBusy(false);
    this.ui.setTargetInfo('鲜材已齐 · 可往灶房', { ready: true });
    this.ui.showCompletionWhisper('鲜材已齐 · 可往灶房');
    window.clearTimeout(this.unlockTimer);
    const completedElapsed = this.roundElapsed;
    const ratio = (this.roundLimit - completedElapsed) / this.roundLimit;
    const grade = ratio >= 0.5 ? '上品' : ratio >= 0.25 ? '鲜美' : '及时';
    this.completionTimer = window.setTimeout(() => {
      if (this.state !== 'completing') return;
      this.state = 'result';
      markSceneComplete('fish');
      pauseScene('fish');
      this.ui.showResult({
        recipe: this.currentRecipe,
        elapsed: completedElapsed,
        inventory: this.inventory,
        grade,
      });
      const upcoming = activeRecipe() ? nextScene() : null;
      if (upcoming) {
        const label = document.querySelector('#nextDishButton .brush-button__text');
        if (label) label.textContent = `${t('goNext')} · ${sceneLabel(upcoming)}`;
        const lead = document.querySelector('.result-lead');
        if (lead && upcoming !== 'kitchen') lead.textContent = `${t('sceneDone')} · ${sceneLabel(upcoming)}`;
      }
      this.audio.success();
    }, 1450);
  }

  failRound() {
    if (this.state !== 'playing' || this.requirementsMet) return;
    this.hideFishHand();
    this.state = 'fail';
    this.roundElapsed = this.roundLimit;
    this.ui.updateTimer(0, this.roundLimit);
    this.netBusy = false;
    this.controls.setEnabled(false);
    this.world.fish.setMarkersEnabled(false);
    this.world.fishingNet.cancel();
    this.world.hideMoveMarker();
    this.ui.hideTooltip();
    this.ui.setCatchBusy(false);
    this.ui.setTargetInfo('暮色漫上来了 · 时辰已到', { error: true });
    this.audio.fail();
    window.clearTimeout(this.unlockTimer);
    window.clearTimeout(this.completionTimer);
    const total = this.getTotalRequired();
    const progress = this.getTotalCaught();
    this.failTimer = window.setTimeout(() => {
      if (this.state !== 'fail') return;
      this.ui.showFail({
        recipe: this.currentRecipe,
        elapsed: this.roundLimit,
        progress,
        total,
      });
    }, 520);
  }

  clearGameTimers() {
    window.clearTimeout(this.hintTimer);
    window.clearTimeout(this.unlockTimer);
    window.clearTimeout(this.completionTimer);
    window.clearTimeout(this.failTimer);
    this.hintTimer = null;
    this.unlockTimer = null;
    this.completionTimer = null;
    this.failTimer = null;
  }

  updateCinematic(dt) {
    this.introTime += dt;
    const t = this.introTime;
    const camera = this.world.camera;
    camera.position.set(
      -7.2 + Math.sin(t * 0.065) * 1.15,
      3.55 + Math.sin(t * 0.11) * 0.09,
      31.0 + Math.sin(t * 0.045) * 0.7,
    );
    this.tempTarget.set(
      1.2 + Math.sin(t * 0.038) * 1.0,
      1.0,
      -17,
    );
    camera.lookAt(this.tempTarget);
  }

  startLoop() {
    this.loop = () => {
      this.frameId = requestAnimationFrame(this.loop);
      if (!this.world) return;
      const now = performance.now();
      // Intel 集显/移动端主动把渲染节流到 30fps，避免长时间满载发热。
      const frameInterval = this.world.quality?.low ? 1000 / 30 : 0;
      if (frameInterval && now - this.lastFrame < frameInterval) return;
      const dt = clamp((now - this.lastFrame) / 1000, 0, 0.05);
      this.lastFrame = now;
      this.time += dt;
      this.update(dt, this.time);
      this.world.render();
    };
    this.frameId = requestAnimationFrame(this.loop);
  }

  update(dt, time) {
    this.hand?.update(dt, time);
    const world = this.world;
    if (this.cameraMode === 'cinematic') {
      this.updateCinematic(dt);
    } else if (['playing', 'help', 'transition', 'completing'].includes(this.state)) {
      this.controls.update(dt, time);
    }

    if (this.controls && this.cameraMode === 'firstPerson') this.updateWaterState();
    this.joystick?.setEnabled(
      this.mobile && this.controls.enabled && this.state === 'playing',
    );

    if (this.state === 'playing' && !document.hidden && !this.requirementsMet) {
      this.roundElapsed += dt;
      this.ui.updateTimer(this.roundLimit - this.roundElapsed, this.roundLimit);
      if (this.roundElapsed >= this.roundLimit) {
        this.failRound();
      }
    }

    // 撒网动作本身要继续，即使最后一尾鱼让游戏进入了结算前摇。
    world.fishingNet.setHeld(
      this.cameraMode === 'firstPerson' && (this.state === 'playing' || this.state === 'help'),
    );
    world.fishingNet.update(dt);
    const anchor = this.cameraMode === 'firstPerson' ? this.controls.position : world.camera.position;
    world.update(dt, world.camera, anchor);
    world.fish.update(dt, time, world.camera);

    if (this.state === 'playing') {
      this.hintAccumulator += dt;
      if (this.hintAccumulator > 0.12) {
        this.hintAccumulator = 0;
        this.updateTargetHints();
      }
      this.hoverAccumulator += dt;
      if (this.hoverAccumulator > 0.07) {
        this.hoverAccumulator = 0;
        this.updateHover();
      }
    } else {
      this.ui.hideTooltip();
    }

    if (this.state === 'playing' && this.roundElapsed >= this.roundLimit) {
      this.ui.updateTimer(0, this.roundLimit);
    }
  }

  handleFootstep({ inWater } = {}) {
    const inWaterNow = inWater ?? isInPond(this.controls.position.x, this.controls.position.z);
    // 行走本身不发声；只在水里留下涟漪，环境声和撒网声不受影响。
    if (inWaterNow) {
      this.world.ambient.ripples.spawn(
        this.controls.position.x + (Math.random() - 0.5) * 0.5,
        this.controls.position.z + (Math.random() - 0.5) * 0.5,
        { color: '#e8f2df', scale: 0.46, opacity: 0.32, life: 1.15 },
      );
    }
  }

  updateWaterState() {
    if (!this.controls) return;
    const inWater = isInPond(this.controls.position.x, this.controls.position.z);
    if (inWater === this.lastInWater) return;
    this.lastInWater = inWater;
    this.ui.setSceneContext(inWater);
    if (inWater) {
      this.world.ambient.ripples.spawn(
        this.controls.position.x,
        this.controls.position.z,
        { color: '#e8f2df', scale: 1.2, opacity: 0.45, life: 1.6 },
      );
      if (!this.hasShownWadeTip && this.state === 'playing') {
        this.hasShownWadeTip = true;
        this.ui.showToast('已踏入鱼塘 · 水光及膝，鱼群就在脚边。', { duration: 2500 });
      }
    }
  }

  updateTargetHints() {
    if (this.state !== 'playing' || this.netBusy) return;
    const target = this.world.fish.findTargetInView(this.world.camera, LAYOUT.netRange);
    if (target) {
      const distance = this.world.camera.position.distanceTo(target.root.position);
      const needed = this.world.fish.isNeeded(target);
      this.ui.setTargetInfo(
        `${target.species.name} · ${distance.toFixed(1)}m · ${needed ? '可撒网' : '额外可捕'}`,
        { ready: true },
      );
      return;
    }
    const nearest = this.world.fish.findNearestNeeded(this.world.camera);
    if (nearest) {
      const distance = nearest.distance;
      if (distance <= LAYOUT.netRange) {
        this.ui.setTargetInfo(`金圈已在网边 · 对准${nearest.fish.species.name}再撒网`, { ready: false });
      } else {
        this.ui.setTargetInfo(`循着金圈 · ${nearest.fish.species.name} 最近 ${distance.toFixed(0)}m`, { ready: false });
      }
    } else {
      this.ui.setTargetInfo('塘水清清 · 环顾水面寻找鱼影', { ready: false });
    }
  }

  updateHover() {
    if (this.mobile || !this.hover.active || this.netBusy || this.state !== 'playing') {
      this.ui.hideTooltip();
      return;
    }
    if (this.controls.pointerDown || this.controls.moving) {
      this.ui.hideTooltip();
      return;
    }
    const fish = this.world.fish.findFishAtScreen(
      this.world.camera,
      this.hover.ndc,
      window.innerWidth,
      window.innerHeight,
      { mobile: false },
    );
    if (!fish) {
      this.ui.hideTooltip();
      return;
    }
    const distance = this.world.camera.position.distanceTo(fish.root.position);
    const inRange = distance <= LAYOUT.netRange;
    const needed = this.world.fish.isNeeded(fish);
    const status = needed ? (inRange ? 'ready' : 'far') : (inRange ? 'extra' : 'far');
    this.ui.showTooltip(fish, distance, this.hover.x, this.hover.y, status);
  }

  destroy() {
    cancelAnimationFrame(this.frameId);
    window.removeEventListener('keydown', this.onKeyDown);
    window.clearTimeout(this.hintTimer);
    window.clearTimeout(this.unlockTimer);
    window.clearTimeout(this.completionTimer);
    window.clearTimeout(this.failTimer);
    this.joystick?.destroy();
    this.controls?.destroy();
    this.world?.renderer?.dispose();
  }
}
