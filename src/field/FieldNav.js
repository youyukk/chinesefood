import { FIELD } from './FieldConfig.js';

/**
 * 农田是一块方形地块。灌溉渠只允许从中央木桥通过；
 * 农具棚和打谷场上的大件杂物不可穿越，作物田本身可以走进去细看。
 */
export class FieldNav {
  constructor() {
    this.bounds = FIELD.bounds;
    this.canal = FIELD.canal;
  }

  isWalkable(x, z) {
    if (Math.abs(x) > this.bounds.x || Math.abs(z) > this.bounds.z) return false;

    // 灌溉渠：中央木桥可通行，其余水面不可涉。
    if (Math.abs(z - this.canal.z) < this.canal.width * 0.5 + 0.25) {
      if (Math.abs(x) > this.canal.bridgeWidth * 0.5) return false;
    }

    // 农具棚
    const shed = FIELD.shed;
    if (
      Math.abs(x - shed.x) < shed.width * 0.5 + 0.35 &&
      Math.abs(z - shed.z) < shed.depth * 0.5 + 0.35
    ) return false;

    // 水车底座
    if (Math.hypot(x - FIELD.waterwheel.x, z - FIELD.waterwheel.z) < 1.4) return false;

    return true;
  }
}
