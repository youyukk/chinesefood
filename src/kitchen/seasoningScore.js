import { getSeasoningProfile, seasoningWeight } from '../data/seasonings.js';

const round1 = (value) => Math.round(value * 10) / 10;
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

/**
 * 顾客评分：
 * 1. 四味调料分别计算与标准值的偏差，按味型权重汇总；
 * 2. 精确度映射到 1-10 分，最差偏差额外扣分；
 * 3. 最终金币 = 星级底金 × 满意度；严重失手则顾客拒收，金币为 0。
 */
export function evaluateSeasoning({ recipe, stars, additions }) {
  const profile = getSeasoningProfile(recipe);
  const details = profile.map((entry) => {
    const target = Number(entry.standard) || 0;
    const added = clamp(Number(additions?.[entry.id] ?? 5), 0, 10);
    const error = Math.abs(added - target) / 10;
    return {
      id: entry.id,
      target,
      added,
      error,
      weight: seasoningWeight(entry.id),
      tone: added === target ? 'exact' : added < target ? 'light' : 'heavy',
    };
  });
  const totalWeight = details.reduce((sum, item) => sum + item.weight, 0);
  const weightedError = details.reduce((sum, item) => sum + item.error * item.weight, 0) / totalWeight;
  const accuracy = clamp(1 - weightedError, 0, 1);
  const worstError = details.reduce((max, item) => Math.max(max, item.error), 0);
  const totalAdded = details.reduce((sum, item) => sum + item.added, 0);
  const totalTarget = details.reduce((sum, item) => sum + item.target, 0);
  // 只要有一味偏差过大，顾客就会明显皱眉。
  const harshPenalty = Math.max(0, worstError - 0.55) * 0.18;
  const bonus = accuracy >= 0.95 ? 0.03 : 0;
  const quality = clamp(accuracy * 1.04 - harshPenalty + bonus, 0, 1);
  let satisfaction = round1(1 + quality * 9);
  const refused = (totalAdded === 0 && totalTarget > 0) || accuracy < 0.2 || worstError >= 0.7 || satisfaction <= 1;
  if (refused) satisfaction = 1;
  const baseCoins = Math.max(1, Number(stars) || 1) * 10;
  const coins = refused ? 0 : Math.round(baseCoins * satisfaction);
  const comment = satisfaction >= 9.5 ? 'perfect'
    : satisfaction >= 8.5 ? 'great'
      : satisfaction >= 7 ? 'good'
        : satisfaction >= 5.5 ? 'okay'
          : satisfaction >= 3 ? 'poor' : 'refused';
  return {
    profile,
    details,
    accuracy: Math.round(accuracy * 1000) / 1000,
    weightedError: Math.round(weightedError * 1000) / 1000,
    satisfaction,
    baseCoins,
    coins,
    refused,
    comment,
  };
}
