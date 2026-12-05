import { getRecipeById } from '../data/recipes.js';
import { initI18n, t, locale, sceneLabel, onLocaleChange } from '../i18n/index.js';
import { ingredientLabel, composedDishName } from '../i18n/ingredients.js';
import { dishImageSrc, dishImageAlt } from '../data/dishArt.js';
import {
  loadJourney, activeRecipe, currentScene, nextScene, sceneRequirements, sceneCollected,
  isSceneComplete, beginScene, pauseScene, sceneElapsed, totalElapsed, formatDuration,
  advanceScene, sceneHref, sceneUrl,
} from './index.js';

let mounted = null;

function injectStyle() {
  if (document.querySelector('#xunwei-journey-style')) return;
  const style = document.createElement('style');
  style.id = 'xunwei-journey-style';
  style.textContent = `
    .journey-hud { position:fixed; z-index:70; right:18px; top:76px; width:min(360px,calc(100vw - 28px)); color:#f2e6cc; font-family:"Noto Serif SC","Songti SC",serif; filter:drop-shadow(0 12px 30px rgba(0,0,0,.22)); }
    .journey-hud details { background:rgba(20,35,30,.82); border:1px solid rgba(220,190,133,.32); border-radius:4px; backdrop-filter:blur(12px); overflow:hidden; }
    .journey-hud summary { list-style:none; cursor:pointer; display:flex; align-items:center; gap:8px; padding:9px 12px; }
    .journey-hud summary::-webkit-details-marker { display:none; }
    .journey-hud__thumb { width:32px; height:24px; object-fit:cover; border-radius:2px; flex:none; box-shadow:0 2px 6px rgba(0,0,0,.25); }
    .journey-hud__kicker { font-size:8px; letter-spacing:.16em; color:#cdb27a; text-transform:uppercase; white-space:nowrap; }
    .journey-hud__dish { flex:1; font-size:14px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
    .journey-hud__timer { font-family:"SFMono-Regular",Menlo,monospace; font-size:11px; color:#f1d391; }
    .journey-hud__body { border-top:1px solid rgba(220,190,133,.16); padding:10px 12px 12px; }
    .journey-hud__scene { display:flex; justify-content:space-between; gap:8px; font-size:10px; color:#cdb27a; letter-spacing:.08em; }
    .journey-hud__scene b { color:#f2dfb8; font-weight:500; }
    .journey-hud__list { list-style:none; margin:9px 0 0; padding:0; display:grid; gap:5px; max-height:160px; overflow:auto; }
    .journey-hud__list li { display:flex; align-items:center; gap:7px; font-size:11px; color:rgba(242,230,204,.82); }
    .journey-hud__list li i { width:9px; height:9px; border:1px solid rgba(220,190,133,.5); border-radius:50%; flex:none; }
    .journey-hud__list li.is-done { color:#a8c48f; }
    .journey-hud__list li.is-done i { background:#9dbd80; border-color:#9dbd80; box-shadow:0 0 10px rgba(157,189,128,.45); }
    .journey-hud__list li em { margin-left:auto; font-style:normal; font-size:9px; color:rgba(242,230,204,.5); }
    .journey-hud__progress { height:3px; background:rgba(242,230,204,.14); margin:10px 0 8px; overflow:hidden; }
    .journey-hud__progress span { display:block; height:100%; background:linear-gradient(90deg,#b78e4c,#f2d391); transition:width .25s; }
    .journey-hud__note { font-size:9px; color:rgba(242,230,204,.55); line-height:1.5; margin:0 0 8px; }
    .journey-hud__actions { display:flex; gap:7px; align-items:center; }
    .journey-hud__action { border:1px solid rgba(220,190,133,.45); background:rgba(220,190,133,.1); color:#f6e7c6; font:inherit; font-size:10px; padding:7px 10px; border-radius:2px; cursor:pointer; }
    .journey-hud__action:hover { background:rgba(220,190,133,.2); }
    .journey-hud__action.is-primary { background:#d9b46c; color:#2b1e12; border-color:#d9b46c; }
    .journey-hud__action:disabled { opacity:.4; cursor:default; }
    .journey-hud__link { color:#d9b46c; font-size:10px; text-decoration:none; margin-left:auto; }
    @media (max-width:820px) {
      .journey-hud { top:78px; right:10px; width:min(310px,calc(100vw - 20px)); }
      .journey-hud__body { max-height:42vh; overflow:auto; }
    }
    [dir="rtl"] .journey-hud { right:auto; left:18px; }
    [dir="rtl"] .journey-hud__list li em { margin-left:0; margin-right:auto; }
  `;
  document.head.append(style);
}

function progressFor(journey, recipe, scene) {
  if (scene === 'kitchen') return { done: 0, total: 0, percent: 100 };
  const reqs = sceneRequirements(recipe, scene);
  const got = sceneCollected(journey, scene);
  let done = 0; let total = 0;
  for (const req of reqs) { total += req.required; done += Math.min(req.required, got[req.id] || 0); }
  return { done, total, percent: total ? Math.round((done / total) * 100) : 100 };
}

function navigate(scene) {
  if (!scene) return;
  window.location.href = sceneUrl(scene);
}

export async function mountJourneyHud(scene) {
  if (mounted) return mounted;
  await initI18n();
  injectStyle();
  const journey = loadJourney();
  if (!journey) return null;
  const recipe = getRecipeById(journey.recipeId);
  if (!recipe) return null;
  beginScene(scene);

  const el = document.createElement('aside');
  el.className = 'journey-hud';
  el.id = 'journeyHud';
  el.setAttribute('aria-live', 'polite');
  el.innerHTML = `<details open>
    <summary>
      <img class="journey-hud__thumb" alt="" />
      <span class="journey-hud__kicker"></span>
      <span class="journey-hud__dish"></span>
      <span class="journey-hud__timer"></span>
    </summary>
    <div class="journey-hud__body">
      <div class="journey-hud__scene"><span></span><b></b></div>
      <ul class="journey-hud__list"></ul>
      <div class="journey-hud__progress"><span></span></div>
      <p class="journey-hud__note"></p>
      <div class="journey-hud__actions"></div>
    </div>
  </details>`;
  document.body.append(el);

  const render = () => {
    const current = loadJourney();
    const curRecipe = current ? getRecipeById(current.recipeId) : null;
    if (!current || !curRecipe) { el.remove(); return; }
    const curScene = currentScene(current);
    const next = nextScene(current);
    const onCurrent = curScene === scene;
    const reqs = sceneRequirements(curRecipe, scene);
    const got = sceneCollected(current, scene);
    const complete = isSceneComplete(curRecipe, current, scene);
    const p = progressFor(current, curRecipe, scene);
    const summary = el.querySelector('summary');
    const kicker = el.querySelector('.journey-hud__kicker');
    const dish = el.querySelector('.journey-hud__dish');
    const timer = el.querySelector('.journey-hud__timer');
    const thumb = el.querySelector('.journey-hud__thumb');
    const sceneLine = el.querySelector('.journey-hud__scene');
    const list = el.querySelector('.journey-hud__list');
    const bar = el.querySelector('.journey-hud__progress span');
    const note = el.querySelector('.journey-hud__note');
    const actions = el.querySelector('.journey-hud__actions');
    summary.title = t('journey');
    kicker.textContent = t('journey');
    dish.textContent = composedDishName(recipe);
    // 本地化菜名由 recipe 卡负责；这里保持信息稳定，语言切换会重载。
    timer.textContent = formatDuration(totalElapsed(current));
    if (thumb) { thumb.src = dishImageSrc(curRecipe); thumb.alt = dishImageAlt(curRecipe); }
    sceneLine.innerHTML = `<span>${scene === 'kitchen' ? t('recipeReady') : (complete ? t('sceneDone') : t('needThisScene'))}</span><b>${sceneLabel(scene)} · ${formatDuration(sceneElapsed(scene, current))}</b>`;
    if (!onCurrent) {
      list.innerHTML = '';
      bar.style.width = '100%';
      note.textContent = t('notCurrent', { scene: sceneLabel(curScene) });
      actions.innerHTML = `<button class="journey-hud__action is-primary" data-go-current>${t('nextScene')} · ${sceneLabel(curScene)}</button>`;
      actions.querySelector('[data-go-current]').addEventListener('click', () => navigate(curScene));
      return;
    }
    if (scene === 'kitchen') {
      list.innerHTML = `<li class="is-done"><i></i>${t('recipeReady')}<em>${curRecipe.ingredients.filter((i) => i.source !== 'pantry').length}</em></li>`;
      bar.style.width = '100%';
      note.textContent = t('cooking');
      actions.innerHTML = `<span class="journey-hud__link">${t('sceneTime')} ${formatDuration(sceneElapsed('kitchen', current))}</span>`;
      return;
    }
    list.innerHTML = reqs.length
      ? reqs.map((req) => {
        const gotCount = Math.min(req.required, got[req.id] || 0);
        return `<li class="${gotCount >= req.required ? 'is-done' : ''}"><i></i>${req.label}<em>${gotCount}/${req.required}</em></li>`;
      }).join('')
      : `<li class="is-done"><i></i>${t('complete')}</li>`;
    bar.style.width = `${p.percent}%`;
    const missing = reqs.filter((req) => (got[req.id] || 0) < req.required).map((req) => req.label).join(' · ');
    note.textContent = complete ? t('sceneDone') : `${t('remaining')}: ${missing || '—'}`;
    if (complete && next) {
      actions.innerHTML = `<button class="journey-hud__action is-primary" data-next>${next === 'kitchen' ? t('goKitchen') : t('goNext')} · ${sceneLabel(next)} →</button>`;
      actions.querySelector('[data-next]').addEventListener('click', () => {
        advanceScene();
        navigate(next);
      });
    } else if (!complete) {
      actions.innerHTML = `<span class="journey-hud__link">${t('collected')} ${p.done}/${p.total}</span>`;
    }
  };

  render();
  mounted = el;
  const timer = window.setInterval(() => {
    // 每秒一起刷新总计时与当前场景计时；之前只刷总计时，场景时间会停在 00:00。
    render();
  }, 1000);
  const onUpdate = () => render();
  window.addEventListener('xunwei:journey-update', onUpdate);
  const onUnload = () => pauseScene(scene);
  window.addEventListener('beforeunload', onUnload);
  document.addEventListener('visibilitychange', () => { if (document.hidden) pauseScene(scene); else beginScene(scene); });
  const offLocale = onLocaleChange(() => render());
  return { el, render, destroy() { window.clearInterval(timer); offLocale(); window.removeEventListener('xunwei:journey-update', onUpdate); window.removeEventListener('beforeunload', onUnload); } };
}

export function findJourneyRecipe() {
  return activeRecipe();
}
