import { KITCHEN } from './KitchenConfig.js';

/** 灶房的可行走区域：绕开 U 形台面、岛台、冰箱、餐桌和碗柜。 */
export class KitchenNav {
  constructor() {
    this.bounds = KITCHEN.bounds;
  }

  isWalkable(x, z) {
    if (Math.abs(x) > this.bounds.x || Math.abs(z) > this.bounds.z) return false;

    // 北侧灶台与水槽台面
    if (z < -4.45 && x > -4.2 && x < 4.2) return false;
    // 西侧洗切台
    if (x < -6.45 && z > -4.3 && z < 2.65) return false;
    // 东侧烤箱台
    if (x > 6.3 && z > -4.4 && z < 1.35) return false;
    // 中央岛台
    if (Math.abs(x) < 2.25 && z > -0.78 && z < 1.12) return false;
    // 冰箱
    const f = KITCHEN.fridge;
    if (Math.abs(x - f.x) < f.width * 0.5 + 0.15 && Math.abs(z - f.z) < f.depth * 0.5 + 0.15) return false;
    // 餐桌
    const t = KITCHEN.table;
    if (Math.abs(x - t.x) < t.width * 0.5 + 0.12 && Math.abs(z - t.z) < t.depth * 0.5 + 0.12) return false;
    // 碗柜
    const c = KITCHEN.dishCabinet;
    if (Math.abs(x - c.x) < c.width * 0.5 + 0.1 && Math.abs(z - c.z) < c.depth * 0.5 + 0.18) return false;

    return true;
  }
}
