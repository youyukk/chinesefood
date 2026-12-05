import { RECIPES, getRecipeById } from '../data/recipes.js';
import { ingredientLabel, composedDishName } from '../i18n/ingredients.js';

const STORAGE_KEY = 'xunwei-journey-v2';
const LAST_RECIPE_KEY = 'xunwei-last-recipe';
const PENDING_RECIPE_KEY = 'xunwei-pending-recipe';
export const SCENE_ORDER = ['fish', 'farm', 'field', 'kitchen'];
export const SCENE_LABELS_ZH = { fish: '鱼塘', farm: '农场', field: '农田', kitchen: '厨房' };

function safeParse(value) {
  try { return value ? JSON.parse(value) : null; } catch { return null; }
}

export function loadJourney() {
  const data = safeParse(localStorage.getItem(STORAGE_KEY));
  if (!data || !data.recipeId || !getRecipeById(data.recipeId)) return null;
  return data;
}

export function saveJourney(data) {
  if (!data) return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export function clearJourney() {
  localStorage.removeItem(STORAGE_KEY);
}

export function activeRecipe() {
  const journey = loadJourney();
  return journey && !journey.completed ? getRecipeById(journey.recipeId) : null;
}

export function pickRandomRecipe(excludeId = null) {
  const pool = RECIPES.filter((recipe) => recipe.id !== excludeId);
  return (pool.length ? pool : RECIPES)[Math.floor(Math.random() * (pool.length || RECIPES.length))];
}

let sessionPending = null;
export function pendingRecipe() {
  const journey = loadJourney();
  if (journey && !journey.completed) return getRecipeById(journey.recipeId);
  if (sessionPending) return sessionPending;
  const recipe = pickRandomRecipe(localStorage.getItem(LAST_RECIPE_KEY));
  sessionPending = recipe;
  localStorage.setItem(PENDING_RECIPE_KEY, recipe.id);
  localStorage.setItem(LAST_RECIPE_KEY, recipe.id);
  return recipe;
}

export function rerollPendingRecipe() {
  const old = sessionPending?.id || localStorage.getItem(PENDING_RECIPE_KEY);
  const recipe = pickRandomRecipe(old);
  sessionPending = recipe;
  localStorage.setItem(PENDING_RECIPE_KEY, recipe.id);
  localStorage.setItem(LAST_RECIPE_KEY, recipe.id);
  return recipe;
}

export function buildPath(recipe) {
  return SCENE_ORDER.filter((scene) => scene === 'kitchen' || (recipe.scenes || []).includes(scene));
}

export function sceneRequirements(recipe, scene) {
  const map = new Map();
  for (const ingredient of recipe.ingredients || []) {
    if (ingredient.source === 'pantry') continue;
    const sceneForIngredient = ingredient.source === 'pond' ? 'fish' : ingredient.source === 'farm' ? 'farm' : ingredient.source === 'field' ? 'field' : null;
    if (sceneForIngredient !== scene) continue;
    const id = ingredient.species || ingredient.animal || ingredient.crop;
    if (!id) continue;
    const entry = map.get(id) || { id, key: ingredient.key, source: scene, label: ingredientLabel(ingredient), required: 0, collected: 0 };
    entry.required += ingredient.amount || 1;
    map.set(id, entry);
  }
  return [...map.values()];
}

export function recipeSceneList(recipe) {
  return SCENE_ORDER.filter((scene) => scene === 'kitchen' || (recipe.scenes || []).includes(scene));
}

export function beginJourney(recipe) {
  if (!recipe) return null;
  const existing = loadJourney();
  if (existing && existing.recipeId === recipe.id && !existing.completed) return existing;
  const path = buildPath(recipe);
  const data = {
    version: 2,
    recipeId: recipe.id,
    path,
    step: 0,
    scene: path[0],
    collected: {},
    sceneTimes: {},
    sceneStartedAt: null,
    startedAt: Date.now(),
    completed: false,
    completedAt: null,
    totalMs: 0,
  };
  for (const scene of path) {
    if (scene !== 'kitchen') data.collected[scene] = {};
    data.sceneTimes[scene] = 0;
  }
  saveJourney(data);
  localStorage.setItem(PENDING_RECIPE_KEY, recipe.id);
  localStorage.setItem(LAST_RECIPE_KEY, recipe.id);
  return data;
}

export function currentScene(journey = loadJourney()) {
  if (!journey) return null;
  return journey.path[journey.step] || null;
}

export function nextScene(journey = loadJourney()) {
  if (!journey) return null;
  return journey.path[journey.step + 1] || null;
}

export function beginScene(scene) {
  const journey = loadJourney();
  if (!journey || journey.completed) return journey;
  const current = currentScene(journey);
  if (current !== scene) return journey;
  if (!journey.sceneStartedAt) {
    journey.sceneStartedAt = Date.now();
    saveJourney(journey);
  }
  return journey;
}

export function pauseScene(scene = null) {
  const journey = loadJourney();
  if (!journey || !journey.sceneStartedAt) return journey;
  if (scene && currentScene(journey) !== scene) return journey;
  const activeScene = currentScene(journey);
  const elapsed = Date.now() - journey.sceneStartedAt;
  journey.sceneTimes[activeScene] = (journey.sceneTimes[activeScene] || 0) + elapsed;
  journey.sceneStartedAt = null;
  saveJourney(journey);
  return journey;
}

export function sceneElapsed(scene, journey = loadJourney()) {
  if (!journey) return 0;
  const base = journey.sceneTimes?.[scene] || 0;
  if (currentScene(journey) === scene && journey.sceneStartedAt) return base + (Date.now() - journey.sceneStartedAt);
  return base;
}

export function totalElapsed(journey = loadJourney()) {
  if (!journey) return 0;
  if (journey.completed) return journey.totalMs || 0;
  return journey.path.reduce((sum, scene) => sum + sceneElapsed(scene, journey), 0);
}

export function sceneCollected(journey, scene) {
  return journey?.collected?.[scene] || {};
}

export function isSceneComplete(recipe, journey, scene) {
  if (!recipe || !journey) return false;
  if (scene === 'kitchen') return Boolean(journey.completed);
  const reqs = sceneRequirements(recipe, scene);
  if (!reqs.length) return true;
  const got = sceneCollected(journey, scene);
  return reqs.every((req) => (got[req.id] || 0) >= req.required);
}

export function markCollected(scene, id, count = 1) {
  const journey = loadJourney();
  if (!journey || journey.completed) return { journey, changed: false };
  const recipe = getRecipeById(journey.recipeId);
  if (!recipe) return { journey, changed: false };
  const reqs = sceneRequirements(recipe, scene);
  const req = reqs.find((item) => item.id === id);
  if (!req) return { journey, changed: false };
  journey.collected[scene] = journey.collected[scene] || {};
  const prev = journey.collected[scene][id] || 0;
  if (prev >= req.required) return { journey, changed: false };
  journey.collected[scene][id] = Math.min(req.required, prev + count);
  saveJourney(journey);
  window.dispatchEvent(new CustomEvent('xunwei:journey-update', { detail: { journey, scene, id } }));
  return { journey, changed: true, completed: journey.collected[scene][id] >= req.required };
}

export function markSceneComplete(scene) {
  const journey = loadJourney();
  if (!journey) return journey;
  const recipe = getRecipeById(journey.recipeId);
  if (!recipe) return journey;
  for (const req of sceneRequirements(recipe, scene)) {
    journey.collected[scene] = journey.collected[scene] || {};
    journey.collected[scene][req.id] = req.required;
  }
  saveJourney(journey);
  window.dispatchEvent(new CustomEvent('xunwei:journey-update', { detail: { journey, scene } }));
  return journey;
}

export function advanceScene() {
  const journey = loadJourney();
  if (!journey || journey.completed) return journey;
  const scene = currentScene(journey);
  const recipe = getRecipeById(journey.recipeId);
  if (!isSceneComplete(recipe, journey, scene)) return journey;
  pauseScene(scene);
  const updated = loadJourney();
  if (!updated) return null;
  if (updated.step >= updated.path.length - 1) return updated;
  updated.step += 1;
  updated.scene = updated.path[updated.step];
  updated.sceneStartedAt = null;
  saveJourney(updated);
  return updated;
}

export function completeJourney() {
  const journey = loadJourney();
  if (!journey) return null;
  pauseScene();
  const updated = loadJourney();
  if (!updated) return null;
  updated.completed = true;
  updated.completedAt = Date.now();
  updated.totalMs = updated.path.reduce((sum, scene) => sum + (updated.sceneTimes?.[scene] || 0), 0);
  saveJourney(updated);
  localStorage.setItem(LAST_RECIPE_KEY, updated.recipeId);
  return updated;
}

export function recipeDisplayName(recipe) {
  return composedDishName(recipe);
}

export function formatDuration(ms) {
  const total = Math.max(0, Math.floor((ms || 0) / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function nextScenePath(scene) {
  return scene;
}

export function sceneHref(scene, extra = '') {
  const base = scene === 'fish' ? './index.html' : `./${scene}.html`;
  return `${base}${extra}`;
}

export function sceneUrl(scene) {
  const params = new URLSearchParams(window.location.search);
  const keep = new URLSearchParams();
  for (const key of ['lang', 'debug']) {
    if (params.has(key)) keep.set(key, params.get(key));
  }
  const journey = loadJourney();
  if (journey && !journey.completed && currentScene(journey) === scene) keep.set('autostart', '1');
  const saved = localStorage.getItem('xunwei-language');
  if (!keep.has('lang') && saved) keep.set('lang', saved);
  const qs = keep.toString();
  return sceneHref(scene, qs ? `?${qs}` : '');
}
