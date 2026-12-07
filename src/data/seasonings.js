import { locale } from '../i18n/index.js';

// 调料参数使用 0-10 的“勺”，标准值由菜谱数据给出。
export const SEASONING_DEFS = {
  salt: {
    zh: '盐', en: 'salt', ja: '塩', ko: '소금', ar: 'ملح',
    weight: 1.35,
  },
  soy: {
    zh: '生抽', en: 'light soy sauce', ja: '薄口醤油', ko: '맑은 간장', ar: 'صلصة صويا خفيفة',
    weight: 1.15,
  },
  sugar: {
    zh: '白糖', en: 'sugar', ja: '砂糖', ko: '설탕', ar: 'سكر',
    weight: 0.8,
  },
  vinegar: {
    zh: '香醋', en: 'aged vinegar', ja: '香酢', ko: '향초', ar: 'خل عتيق',
    weight: 0.75,
  },
  wine: {
    zh: '料酒', en: 'cooking wine', ja: '料理酒', ko: '요리주', ar: 'نبيذ الطهي',
    weight: 0.7,
  },
  chili: {
    zh: '辣椒', en: 'chili', ja: '唐辛子', ko: '고추', ar: 'فلفل حار',
    weight: 0.7,
  },
};

export const SEASONING_IDS = Object.keys(SEASONING_DEFS);
export const DEFAULT_SEASONING_PROFILE = [
  { id: 'salt', standard: 5 },
  { id: 'soy', standard: 4 },
  { id: 'sugar', standard: 3 },
  { id: 'vinegar', standard: 3 },
];

export function seasoningName(id) {
  const def = SEASONING_DEFS[id];
  if (!def) return id;
  return def[locale()] || def.zh;
}

export function seasoningWeight(id) {
  return SEASONING_DEFS[id]?.weight || 1;
}

export function getSeasoningProfile(recipe) {
  const profile = recipe?.seasoningProfile;
  if (Array.isArray(profile) && profile.length) return profile;
  return DEFAULT_SEASONING_PROFILE;
}

export function defaultSeasoningValues(profile) {
  return Object.fromEntries(profile.map((entry) => [entry.id, 5]));
}
