import { FARM } from './FarmConfig.js';

/** 农场是一块圆形林间空地；建筑、池塘和干草垛不可穿越。 */
export class FarmNav {
  constructor() {
    this.radius = FARM.walkRadius;
    this.blockers = FARM.navBlockers;
  }

  isWalkable(x, z) {
    if (x * x + z * z > this.radius * this.radius) return false;
    for (const blocker of this.blockers) {
      const dx = (x - blocker.x) / blocker.rx;
      const dz = (z - blocker.z) / blocker.rz;
      if (dx * dx + dz * dz < 1) return false;
    }
    return true;
  }
}
