import { t } from '../i18n/index.js';

export const MAX_STARS = 5;
export const STAR_LABELS = ['小鲜', '家常', '讲究', '宴客', '珍馐'];

export function recipeStars(recipe) {
  return Math.max(1, Math.min(MAX_STARS, Number(recipe?.stars) || Number(recipe?.difficulty) || 1));
}

export function baseCoinsForStars(stars) {
  return Math.max(1, Math.min(MAX_STARS, Number(stars) || 1)) * 10;
}

export function starLabelText(stars) {
  const level = Math.max(1, Math.min(MAX_STARS, Number(stars) || 1));
  return t(`star${level}`);
}

export function starMarkup(stars, className = '') {
  const level = Math.max(1, Math.min(MAX_STARS, Number(stars) || 1));
  let out = `<span class="difficulty ${className}" aria-label="${t('difficulty')} ${level}/5">`;
  for (let i = 1; i <= MAX_STARS; i += 1) out += `<i class="${i <= level ? 'is-on' : ''}" aria-hidden="true">★</i>`;
  return `${out}</span>`;
}
