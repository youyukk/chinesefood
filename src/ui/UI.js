import { SPECIES, SPECIES_LIST } from '../data/species.js';
import { catchRequirements } from '../data/recipes.js';
import { composedDishName, localizedSteps, ingredientLabel, unitLabel, seasoningLabel } from '../i18n/ingredients.js';
import { t, locale, sceneLabel, localizeCuisine, localizeMethod } from '../i18n/index.js';
import { dishImage, dishImageSrc, dishImageAlt } from '../data/dishArt.js';
import { formatTime } from '../utils.js';

const $ = (selector) => document.querySelector(selector);
const wait = (ms) => new Promise((resolve) => window.setTimeout(resolve, ms));

const difficultyMarkup = (level) => {
  let out = '<span class="difficulty" aria-label="难度 ' + level + ' 星">';
  for (let i = 1; i <= 3; i += 1) out += `<i class="${i <= level ? 'is-on' : ''}"></i>`;
  return `${out}</span>`;
};

const unique = (items) => [...new Set(items)];

export class UI {
  constructor(callbacks = {}) {
    this.callbacks = callbacks;
    this.el = {
      loading: $('#loading'),
      loadingBar: $('#loadingBar'),
      fallback: $('#webglFallback'),
      landing: $('#landing'),
      speciesCount: $('#speciesCount'),
      startJourney: $('#startJourney'),
      landingHowTo: $('#landingHowTo'),
      landingAudio: $('#landingAudio'),
      briefing: $('#briefing'),
      briefingCard: $('#briefingCard'),
      briefingContent: $('#briefingContent'),
      briefingClose: $('#briefingClose'),
      mobileBriefStart: $('#mobileBriefStart'),
      briefingMobileTime: $('#briefingMobileTime'),
      hud: $('#gameHud'),
      hudDish: $('#hudDish'),
      hudDishMeta: $('#hudDishMeta'),
      timerPill: $('#timerPill'),
      timerValue: $('#timerValue'),
      timerBar: $('#timerBar'),
      questCaught: $('#questCaught'),
      questTotal: $('#questTotal'),
      basketCount: $('#basketCount'),
      ingredientRows: $('#ingredientRows'),
      pantryPreview: $('#pantryPreview'),
      soundToggle: $('#soundToggle'),
      helpToggle: $('#helpToggle'),
      targetReadout: $('#targetReadout'),
      targetText: $('#targetText'),
      catchButton: $('#catchButton'),
      fishTooltip: $('#fishTooltip'),
      controlHint: $('#controlHint'),
      dismissHint: $('#dismissHint'),
      catchFeed: $('#catchFeed'),
      completionWhisper: $('#completionWhisper'),
      toastRoot: $('#toastRoot'),
      helpModal: $('#helpModal'),
      helpClose: $('#helpClose'),
      helpContinue: $('#helpContinue'),
      resultScreen: $('#resultScreen'),
      resultLead: $('#resultLead'),
      resultTime: $('#resultTime'),
      resultCatch: $('#resultCatch'),
      resultGrade: $('#resultGrade'),
      resultCatches: $('#resultCatches'),
      resultSteps: $('#resultSteps'),
      resultDishName: $('#resultDishName'),
      nextDishButton: $('#nextDishButton'),
      fishLeaveButton: $('#fishLeaveButton'),
      resultHome: $('#resultHome'),
      failScreen: $('#failScreen'),
      failLead: $('#failLead'),
      failProgress: $('#failProgress'),
      failTime: $('#failTime'),
      retryButton: $('#retryButton'),
      failHome: $('#failHome'),
      sceneFade: $('#sceneFade'),
      sceneLocation: $('#sceneLocation'),
      depthLabel: $('#depthLabel'),
    };
    this.currentRecipe = null;
    if (this.el.speciesCount) this.el.speciesCount.textContent = String(SPECIES_LIST.length);
    this.requirements = [];
    this.inventory = {};
    this.rows = new Map();
    this.hintDismissed = false;
    this.lastTimerSecond = -1;
    this.toastTimers = new Set();
    this.catchFeedTimers = new Set();
    this.resultTimeout = null;
    this.bindEvents();
  }

  bindEvents() {
    this.el.startJourney?.addEventListener('click', () => this.callbacks.onStart?.());
    this.el.landingHowTo?.addEventListener('click', () => this.callbacks.onHelp?.('landing'));
    this.el.landingAudio?.addEventListener('click', () => this.callbacks.onToggleSound?.());
    this.el.briefingClose?.addEventListener('click', () => this.callbacks.onBriefingClose?.());
    this.el.mobileBriefStart?.addEventListener('click', () => this.callbacks.onBeginRound?.(this.currentRecipe));
    this.el.briefingContent?.addEventListener('click', (event) => {
      const button = event.target.closest('[data-begin-round]');
      if (button) this.callbacks.onBeginRound?.(this.currentRecipe);
    });
    this.el.soundToggle?.addEventListener('click', () => this.callbacks.onToggleSound?.());
    this.el.helpToggle?.addEventListener('click', () => this.callbacks.onHelp?.('game'));
    this.el.helpClose?.addEventListener('click', () => this.callbacks.onCloseHelp?.());
    this.el.helpContinue?.addEventListener('click', () => this.callbacks.onCloseHelp?.());
    this.el.helpModal?.querySelector('[data-close-help]')?.addEventListener('click', () => this.callbacks.onCloseHelp?.());
    this.el.catchButton?.addEventListener('click', () => this.callbacks.onCatchButton?.());
    this.el.dismissHint?.addEventListener('click', () => this.hideControlHint());
    this.el.nextDishButton?.addEventListener('click', () => this.callbacks.onNextRound?.());
    this.el.fishLeaveButton?.addEventListener('click', () => this.callbacks.onLeaveFish?.());
    this.el.resultHome?.addEventListener('click', () => this.callbacks.onHome?.());
    this.el.retryButton?.addEventListener('click', () => this.callbacks.onRetry?.());
    this.el.failHome?.addEventListener('click', () => this.callbacks.onHome?.());

  }

  setLoadingProgress(progress, text) {
    if (this.el.loadingBar) this.el.loadingBar.style.width = `${Math.max(8, Math.min(100, progress))}%`;
    if (text) {
      const title = this.el.loading.querySelector('.loading-title');
      if (title) title.textContent = text;
    }
  }

  async finishLoading(showLanding = true) {
    await wait(350);
    this.setLoadingProgress(100);
    await wait(280);
    this.el.loading.classList.add('is-done');
    await wait(200);
    if (showLanding) {
      this.el.landing.classList.remove('is-inactive');
      this.el.landing.setAttribute('aria-hidden', 'false');
    }
  }

  showFallback() {
    this.el.fallback.hidden = false;
    this.el.loading.classList.add('is-done');
  }

  showLanding() {
    this.el.landing.classList.remove('is-inactive');
    this.el.landing.setAttribute('aria-hidden', 'false');
    this.el.hud.classList.remove('is-active');
    this.el.hud.setAttribute('aria-hidden', 'true');
  }

  hideLanding() {
    this.el.landing.classList.add('is-inactive');
    this.el.landing.setAttribute('aria-hidden', 'true');
  }

  showBriefing(recipe) {
    this.currentRecipe = recipe;
    this.renderBriefing(recipe);
    this.el.briefing.classList.remove('is-inactive');
    this.el.briefing.setAttribute('aria-hidden', 'false');
    this.el.briefingCard.scrollTop = 0;
    if (this.el.briefingMobileTime) this.el.briefingMobileTime.textContent = formatTime(recipe.timeLimit);
  }

  hideBriefing() {
    this.el.briefing.classList.add('is-inactive');
    this.el.briefing.setAttribute('aria-hidden', 'true');
  }

  renderBriefing(recipe) {
    const mainIngredient = recipe.ingredients.find((ingredient) => ingredient.source === 'pond')
      || recipe.ingredients.find((ingredient) => ingredient.source !== 'pantry')
      || recipe.ingredients[0];
    const mainSpecies = mainIngredient?.species ? SPECIES[mainIngredient.species] : null;
    const sourceText = (ingredient) => ingredient.source === 'pond' ? t('fish')
      : ingredient.source === 'farm' ? t('farmSource') : ingredient.source === 'field' ? t('fieldSource') : t('pantry');
    const glyphFor = (ingredient) => mainSpecies?.char && ingredient.source === 'pond'
      ? mainSpecies.char : (ingredientLabel(ingredient) || ingredient.name || '膳').slice(0, 1);
    const ingredients = recipe.ingredients.map((ingredient) => {
      const isPantry = ingredient.source === 'pantry';
      return `
        <li class="${isPantry ? 'is-pantry' : ''}">
          <span class="ingredient-glyph">${glyphFor(ingredient)}</span>
          <div class="ingredient-info">
            <strong>${ingredientLabel(ingredient) || ingredient.name}</strong>
            <span>${isPantry ? t('pantry') : sourceText(ingredient)}</span>
            <i class="ingredient-sep"></i>
            <span>${ingredient.amount} ${unitLabel(ingredient.unit)}</span>
          </div>
          <span class="ingredient-source ${isPantry ? 'is-pantry' : ''}">${isPantry ? t('pantry') : t('required')}</span>
        </li>`;
    }).join('');

    const seasonings = recipe.seasonings.map((item) => `<span>${seasoningLabel(item)}</span>`).join('');
    const steps = localizedSteps(recipe).map((step, index) => `
      <li><b>${String(index + 1).padStart(2, '0')}</b><p>${step}</p></li>
    `).join('');
    const dishName = composedDishName(recipe);
    const hasPond = recipe.ingredients.some((ingredient) => ingredient.source === 'pond');

    this.el.briefingContent.innerHTML = `
      <div class="brief-hero">
        <div class="brief-hero__left">
          <span class="eyebrow eyebrow--paper">${t('journey')}</span>
          <h2 class="brief-name">${dishName}</h2>
          <p class="brief-pinyin">${locale() === 'zh' ? recipe.pinyin : `${localizeCuisine(recipe.cuisine)} · ${localizeMethod(recipe.cookingMethod)}`}</p>
          <p class="brief-story">${locale() === 'zh' ? (hasPond ? recipe.story : t('noPondSkip')) : (hasPond ? `${t('journey')} · ${localizeCuisine(recipe.cuisine)}` : t('noPondSkip'))}</p>
          <div class="brief-meta">
            <div class="brief-meta__item"><span>${t('cuisine')}</span><strong>${localizeCuisine(recipe.cuisine)}</strong></div>
            <div class="brief-meta__item"><span>${t('method')}</span><strong>${localizeMethod(recipe.cookingMethod)}</strong></div>
            <div class="brief-meta__item"><span>${t('difficulty')}</span><strong>${difficultyMarkup(recipe.difficulty)}<em style="font-style:normal;margin-left:8px;font-size:11px;color:rgba(77,88,72,.5)">${locale() === 'zh' ? recipe.difficultyLabel : ''}</em></strong></div>
            <div class="brief-meta__item"><span>${t('timeLimit')}</span><strong>${formatTime(recipe.timeLimit)}</strong></div>
          </div>
        </div>
        <div class="dish-plate has-photo">
          ${dishImage(recipe, 'dish-plate__image')}
          <p class="dish-plate__caption">${localizeCuisine(recipe.cuisine)} · ${localizeMethod(recipe.cookingMethod)}</p>
        </div>
      </div>
      <div class="brief-body">
        <section class="brief-block">
          <header class="brief-block__head"><h3>${t('ingredients')}</h3><span>INGREDIENTS</span></header>
          <ul class="ingredient-list">${ingredients}</ul>
          <p class="sauce-label">${t('seasoning')}</p>
          <div class="seasoning-row">${seasonings}</div>
        </section>
        <section class="brief-block">
          <header class="brief-block__head"><h3>${t('method')}</h3><span>${localizeMethod(recipe.cookingMethod)}</span></header>
          <ol class="method-list">${steps}</ol>
          ${locale() === 'zh' ? `<p class="brief-plating">「${recipe.plating}」</p>` : ''}
        </section>
      </div>
      <footer class="brief-footer">
        <div class="brief-time">
          <span class="brief-time__ring">${recipe.timeLimit}</span>
          <p>${hasPond ? t('sceneTime') : t('noPondSkip')}<strong>${t('journey')}</strong></p>
        </div>
        <div>
          <button class="brush-button" type="button" data-begin-round>
            <span class="brush-button__ink"></span>
            <span class="brush-button__text">${t('startJourney')}</span>
            <span class="brush-button__arrow">→</span>
          </button>
          <p class="brief-note">${hasPond ? t('needThisScene') : t('noPondSkip')}</p>
        </div>
      </footer>
    `;
  }

  startGameHud(recipe, inventory) {
    this.currentRecipe = recipe;
    this.requirements = catchRequirements(recipe);
    this.inventory = { ...inventory };
    this.rows.clear();
    this.el.hudDish.textContent = composedDishName(recipe);
    this.el.hudDishMeta.textContent = `${localizeCuisine(recipe.cuisine)} · ${localizeMethod(recipe.cookingMethod)}`;
    const rows = this.requirements.map((req) => {
      const species = SPECIES[req.species];
      return `
        <div class="ingredient-row" data-species="${req.species}">
          <span class="ingredient-icon">${species.char}</span>
          <div class="ingredient-copy">
            <strong>${ingredientLabel({ key: `fish:${req.species}`, source: 'pond', species: req.species }) || req.name}</strong>
            <span>${t('fish')} · ${t('required')}</span>
          </div>
          <div class="ingredient-count"><b data-count>0</b><span>/${req.count}</span></div>
        </div>`;
    }).join('');
    this.el.ingredientRows.innerHTML = rows;
    this.requirements.forEach((req) => {
      this.rows.set(req.species, this.el.ingredientRows.querySelector(`[data-species="${req.species}"]`));
    });

    const pantryNames = recipe.ingredients
      .filter((ingredient) => ingredient.source === 'pantry')
      .map((ingredient) => ingredient.name);
    const pantry = unique([...pantryNames, ...recipe.seasonings.slice(0, 2)]);
    this.el.pantryPreview.textContent = pantry.slice(0, 4).map((name) => seasoningLabel(name)).join(' · ') + (pantry.length > 4 ? ' …' : '');

    this.refreshInventory(false);
    if (this.el.basketCount) this.el.basketCount.textContent = '0';
    this.el.timerValue.textContent = formatTime(recipe.timeLimit);
    this.el.timerBar.style.width = '100%';
    this.el.timerPill.classList.remove('is-urgent');
    this.lastTimerSecond = -1;
    this.el.targetText.textContent = '循着金色涟漪，寻找今日鲜味';
    this.el.targetReadout.classList.remove('is-ready', 'is-error');
    this.el.hud.classList.remove('has-target', 'is-near-fish');
    this.el.catchButton.classList.remove('is-casting');
    this.el.catchButton.removeAttribute('disabled');
    this.el.catchFeed.innerHTML = '';
    this.el.completionWhisper.classList.remove('is-visible');
    this.el.toastRoot.innerHTML = '';
    this.el.controlHint.classList.remove('is-dismissed');
    this.hintDismissed = false;
    this.el.hud.classList.add('is-active');
    this.el.hud.setAttribute('aria-hidden', 'false');
  }

  refreshInventory(animate = true) {
    let caughtTotal = 0;
    let requiredTotal = 0;
    for (const req of this.requirements) {
      const got = Math.min(this.inventory[req.species] || 0, req.count);
      caughtTotal += got;
      requiredTotal += req.count;
      const row = this.rows.get(req.species);
      if (row) {
        const countEl = row.querySelector('[data-count]');
        countEl.textContent = got;
        row.classList.toggle('is-complete', got >= req.count);
        const previous = Number(row.dataset.lastCount || 0);
        if (animate && got > previous) {
          row.classList.remove('is-flash');
          void row.offsetWidth;
          row.classList.add('is-flash');
        }
        row.dataset.lastCount = String(got);
      }
    }
    this.el.questCaught.textContent = caughtTotal;
    this.el.questTotal.textContent = requiredTotal;
    return { caughtTotal, requiredTotal };
  }

  updateBasketCount(count) {
    if (this.el.basketCount) this.el.basketCount.textContent = String(count);
  }

  setSceneContext(inWater) {
    if (this.el.sceneLocation) this.el.sceneLocation.textContent = inWater ? '塘中 · 浅水' : '鱼塘 · 南岸';
    if (this.el.depthLabel) this.el.depthLabel.textContent = inWater ? '水光及膝 · 晴' : '晴天 · 微风';
  }

  flashIngredient(species) {
    const row = this.rows.get(species);
    if (!row) return;
    row.classList.remove('is-flash');
    void row.offsetWidth;
    row.classList.add('is-flash');
  }

  updateTimer(remaining, limit) {
    const second = Math.max(0, Math.ceil(remaining));
    if (second !== this.lastTimerSecond) {
      this.lastTimerSecond = second;
      this.el.timerValue.textContent = formatTime(second);
      this.el.timerPill.classList.toggle('is-urgent', second <= 20);
    }
    const pct = Math.max(0, Math.min(100, (remaining / limit) * 100));
    this.el.timerBar.style.width = `${pct}%`;
  }

  setTargetInfo(text, { ready = false, error = false } = {}) {
    this.el.targetText.textContent = text;
    this.el.targetReadout.classList.toggle('is-ready', ready);
    this.el.targetReadout.classList.toggle('is-error', error);
    this.el.hud.classList.toggle('has-target', ready);
    this.el.hud.classList.toggle('is-near-fish', ready);
  }

  showTooltip(fish, distance, screenX, screenY, status) {
    if (!fish) {
      this.hideTooltip();
      return;
    }
    const species = fish.species;
    const statusClass = status === 'ready' ? '' : 'is-far';
    const verdict = status === 'ready'
      ? '可撒网'
      : status === 'far'
        ? '再靠近些'
        : status === 'extra'
          ? '额外可入篓'
          : '可入篓';
    this.el.fishTooltip.innerHTML = `
      <strong>${species.name}</strong>
      <span>${species.category || '水产'} · ${species.habitat} · ${distance.toFixed(1)}m · <b class="${statusClass}">${verdict}</b></span>
    `;
    const width = window.innerWidth;
    const tooltipWidth = 170;
    const clampedX = Math.min(width - tooltipWidth - 14, Math.max(8, screenX));
    const clampedY = Math.min(window.innerHeight - 70, Math.max(58, screenY));
    this.el.fishTooltip.style.left = `${clampedX}px`;
    this.el.fishTooltip.style.top = `${clampedY}px`;
    this.el.fishTooltip.classList.toggle('is-flipped', screenX > width - tooltipWidth - 30);
    this.el.fishTooltip.classList.add('is-visible');
  }

  hideTooltip() {
    this.el.fishTooltip.classList.remove('is-visible');
  }

  setCatchBusy(busy, text = '撒网中…') {
    this.el.catchButton.classList.toggle('is-casting', busy);
    if (busy) {
      this.el.catchButton.setAttribute('disabled', 'disabled');
      this.setTargetInfo(text);
    } else {
      this.el.catchButton.removeAttribute('disabled');
    }
  }

  showToast(message, { type = 'info', duration = 2600 } = {}) {
    const toast = document.createElement('div');
    toast.className = `toast${type === 'success' ? ' is-success' : type === 'error' ? ' is-error' : ''}`;
    toast.textContent = message;
    this.el.toastRoot.appendChild(toast);
    while (this.el.toastRoot.children.length > 3) {
      this.el.toastRoot.firstElementChild?.remove();
    }
    const timer = window.setTimeout(() => {
      toast.classList.add('is-leaving');
      const cleanup = window.setTimeout(() => {
        toast.remove();
        this.toastTimers.delete(timer);
        this.toastTimers.delete(cleanup);
      }, 380);
      this.toastTimers.add(cleanup);
    }, duration);
    this.toastTimers.add(timer);
  }

  showCatchBurst(species, screenX, screenY, isExtra = false) {
    const burst = document.createElement('div');
    burst.className = 'catch-burst';
    const x = Math.min(window.innerWidth - 30, Math.max(30, screenX || window.innerWidth / 2));
    const y = Math.min(window.innerHeight - 80, Math.max(80, screenY || window.innerHeight / 2));
    burst.style.left = `${x}px`;
    burst.style.top = `${y}px`;
    burst.innerHTML = `
      <span class="catch-burst__ring"></span>
      <span class="catch-burst__char">${species.char}</span>
      <span class="catch-burst__label">${species.name} <em>${isExtra ? '额外 +1' : '+1'}</em></span>
    `;
    document.body.appendChild(burst);
    window.setTimeout(() => burst.remove(), 1100);
  }

  showCatchFeed(species, isExtra = false) {
    const item = document.createElement('div');
    item.className = 'catch-feed__item';
    item.innerHTML = `<span>${species.char}</span>${species.name} ${isExtra ? '额外入篓' : '入篓'} <em>+1</em>`;
    this.el.catchFeed.appendChild(item);
    while (this.el.catchFeed.children.length > 4) {
      this.el.catchFeed.firstElementChild?.remove();
    }
    const timer = window.setTimeout(() => {
      item.classList.add('is-leaving');
      const cleanup = window.setTimeout(() => {
        item.remove();
        this.catchFeedTimers.delete(cleanup);
      }, 440);
      this.catchFeedTimers.add(cleanup);
      this.catchFeedTimers.delete(timer);
    }, 2100);
    this.catchFeedTimers.add(timer);
  }

  showCompletionWhisper(text = '鲜材已齐 · 可往灶房') {
    this.el.completionWhisper.textContent = text;
    this.el.completionWhisper.classList.add('is-visible');
  }

  hideControlHint() {
    this.hintDismissed = true;
    this.el.controlHint.classList.add('is-dismissed');
  }

  hideHud() {
    this.el.hud.classList.remove('is-active', 'is-near-fish', 'has-target');
    this.el.hud.setAttribute('aria-hidden', 'true');
    this.hideTooltip();
  }

  showFishLeave(label) {
    if (!this.el.fishLeaveButton) return;
    this.el.fishLeaveButton.textContent = label || t('goNext');
    this.el.fishLeaveButton.hidden = false;
  }

  hideFishLeave() {
    if (this.el.fishLeaveButton) this.el.fishLeaveButton.hidden = true;
  }

  showResult({ recipe, elapsed, inventory, grade }) {
    this.hideFishLeave();
    const requirements = catchRequirements(recipe);
    const requiredIds = new Set(requirements.map((req) => req.species));
    const caughtEntries = Object.entries(inventory).filter(([, count]) => count > 0);
    const total = caughtEntries.reduce((sum, [, count]) => sum + count, 0);
    this.el.resultLead.textContent = `一篓水灵鲜货已经备好。今日这味「${composedDishName(recipe)}」，只差灶上那一把火。`;
    this.el.resultTime.textContent = formatTime(Math.max(0, elapsed));
    this.el.resultCatch.textContent = `${total} 件`;
    this.el.resultGrade.textContent = grade;
    this.el.resultDishName.textContent = composedDishName(recipe);
    const chips = [];
    for (const req of requirements) {
      const species = SPECIES[req.species];
      const caught = inventory[req.species] || req.count;
      const count = Math.min(caught, req.count);
      chips.push(`<span class="result-catch-chip"><span>${species.char}</span>${species.name} × ${count}</span>`);
      // 同一种水产多捞了也算额外渔获，不能只显示今日所需的份额。
      const surplus = caught - req.count;
      if (surplus > 0) {
        chips.push(`<span class="result-catch-chip is-extra"><span>${species.char}</span>额外 · ${species.name} × ${surplus}</span>`);
      }
    }
    for (const [speciesId, count] of caughtEntries) {
      if (requiredIds.has(speciesId)) continue;
      const species = SPECIES[speciesId];
      if (!species) continue;
      chips.push(`<span class="result-catch-chip is-extra"><span>${species.char}</span>额外 · ${species.name} × ${count}</span>`);
    }
    this.el.resultCatches.innerHTML = chips.join('');
    this.el.resultSteps.innerHTML = localizedSteps(recipe).map((step) => `<li>${step}</li>`).join('');
    const nextHead = this.el.resultDishName?.closest('.result-next__head');
    if (nextHead) {
      let img = nextHead.querySelector('.result-dish-image');
      if (!img) {
        img = document.createElement('img');
        img.className = 'result-dish-image';
        nextHead.prepend(img);
      }
      img.src = dishImageSrc(recipe);
      img.alt = dishImageAlt(recipe);
    }
    this.el.resultScreen.classList.remove('is-inactive');
    this.el.resultScreen.setAttribute('aria-hidden', 'false');
    this.hideHud();
    window.setTimeout(() => this.el.nextDishButton?.focus({ preventScroll: true }), 500);
  }

  hideResult() {
    this.el.resultScreen.classList.add('is-inactive');
    this.el.resultScreen.setAttribute('aria-hidden', 'true');
  }

  showFail({ recipe, elapsed, progress, total }) {
    this.el.failLead.textContent = `暮色漫过塘面，今日这味「${composedDishName(recipe)}」终究没赶上晚饭。`;
    this.el.failProgress.textContent = `${progress} / ${total}`;
    this.el.failTime.textContent = formatTime(elapsed);
    this.el.failScreen.classList.remove('is-inactive');
    this.el.failScreen.setAttribute('aria-hidden', 'false');
    this.hideHud();
    window.setTimeout(() => this.el.retryButton?.focus({ preventScroll: true }), 500);
  }

  hideFail() {
    this.el.failScreen.classList.add('is-inactive');
    this.el.failScreen.setAttribute('aria-hidden', 'true');
  }

  showHelp() {
    this.el.helpModal.classList.remove('is-inactive');
    this.el.helpModal.setAttribute('aria-hidden', 'false');
  }

  hideHelp() {
    this.el.helpModal.classList.add('is-inactive');
    this.el.helpModal.setAttribute('aria-hidden', 'true');
  }

  syncSound(enabled) {
    [this.el.landingAudio, this.el.soundToggle].forEach((button) => {
      if (!button) return;
      button.setAttribute('aria-pressed', String(enabled));
      button.setAttribute('aria-label', enabled ? '关闭环境声' : '开启环境声');
    });
  }

  async fadeCover(quick = false) {
    this.el.sceneFade.classList.toggle('is-quick', quick);
    this.el.sceneFade.classList.add('is-active');
    await wait(quick ? 230 : 470);
  }

  async fadeReveal(quick = false) {
    this.el.sceneFade.classList.remove('is-active');
    await wait(quick ? 230 : 500);
  }

  clearResultTimeout() {
    if (this.resultTimeout) window.clearTimeout(this.resultTimeout);
    this.resultTimeout = null;
  }
}
