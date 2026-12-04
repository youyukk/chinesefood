import { KITCHEN } from './KitchenConfig.js';

/** 只保留一字灶台后的可行走区域。 */
export class KitchenNav {
  constructor() {
    this.bounds = KITCHEN.bounds;
  }

  isWalkable(x, z) {
    if (Math.abs(x) > this.bounds.x || Math.abs(z) > this.bounds.z) return false;
    // 北墙一字灶台、水槽、磨粉机
    if (z < -4.58 && x > -5.55 && x < 5.55) return false;
    return true;
  }
}
