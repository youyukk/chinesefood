import { LAYOUT, pondNormalizedRadius } from './layout.js';

const smoothstep = (min, max, value) => {
  const t = Math.max(0, Math.min(1, (value - min) / (max - min)));
  return t * t * (3 - 2 * t);
};

/**
 * 池塘底是浅浅的碗形：塘心约 58cm 深，靠近岸边长成缓坡，
 * 玩家可以走进塘里，水只到膝盖附近。
 */
export function pondBedHeightAt(x, z) {
  const r = Math.min(1, pondNormalizedRadius(x, z));
  const shelf = smoothstep(0.76, 1, r);
  const floorRipple = Math.sin(x * 0.31 + 0.7) * Math.cos(z * 0.27) * 0.025 * (1 - shelf);
  return -0.58 + shelf * 0.52 + floorRipple;
}

/** 岸坡：从水线下的 -0.06m 抬升到草地 0.48m。 */
export function groundHeightAt(x, z) {
  const r = pondNormalizedRadius(x, z);
  if (r <= 1) return pondBedHeightAt(x, z);
  if (r >= 1.085) return LAYOUT.walkY;
  const t = smoothstep(1, 1.085, r);
  return -0.06 + t * (LAYOUT.walkY + 0.06);
}

/**
 * 玩家点地移动时使用的“可踩表面”：水面之上踩水/岸，水下以塘底为准。
 * 这样点击水面时，落点就在看得见的水面附近，而不是被水下的坡带跑。
 */
export function walkSurfaceHeightAt(x, z) {
  const ground = groundHeightAt(x, z);
  return Math.max(LAYOUT.waterY, ground);
}

/** 塘内水深，单位米。 */
export function waterDepthAt(x, z) {
  const r = pondNormalizedRadius(x, z);
  if (r > 1) return 0;
  return Math.max(0, LAYOUT.waterY - pondBedHeightAt(x, z));
}

export { smoothstep };
