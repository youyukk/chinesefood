// 场地尺寸是 3D 场景、导航与移动共同遵循的约定。
// 池水是浅塘：玩家可以涉水走到塘中任何地方。
export const LAYOUT = {
  pond: { rx: 39, rz: 27 },
  waterY: 0,
  walkY: 0.48,
  // 视线高度约为原先的两倍，便于俯瞰整片浅塘。
  eyeHeight: 3.36,
  netRange: 12.3,
  // 站在南岸的草地上，面向塘心。往前几步就能踩进浅水。
  spawn: { x: 0, z: 31.4, yaw: 0, pitch: -0.14 },
  outer: { rx: 58, rz: 48 },
};

// 环绕鱼塘的树。位置同时用于实例化树冠、树干碰撞和点击寻路。
// s 是树木尺寸倍率，用于让树林高低错落。
export const TREES = [
  { x: -33.60, z: 27.30, s: 1.18 },
  { x: 34.30, z: 28.70, s: 1.02 },
  { x: -44.80, z: 11.20, s: 1.12 },
  { x: -46.20, z: -12.60, s: 0.94 },
  { x: -33.60, z: -30.80, s: 1.16 },
  { x: -15.40, z: -38.50, s: 0.9 },
  { x: 9.80, z: -37.80, s: 1.08 },
  { x: 30.80, z: -32.20, s: 1.15 },
  { x: 44.80, z: -16.80, s: 0.96 },
  { x: 47.60, z: 7.00, s: 1.2 },
  { x: 39.20, z: 25.20, s: 1.0 },
  { x: 21.00, z: 36.40, s: 0.84 },
  { x: -21.00, z: 36.40, s: 0.95 },
  { x: -53.20, z: 0.00, s: 0.9 },
  { x: 53.20, z: -1.40, s: 0.82 },
  { x: 28.00, z: 44.80, s: 1.02 },
  { x: -35.00, z: 16.80, s: 0.76 },
  { x: 35.00, z: 12.60, s: 0.72 },
];

// 树干周围的圆形不可通行区域。
LAYOUT.navBlockers = TREES.map((tree) => ({
  x: tree.x,
  z: tree.z,
  rx: 0.52 + tree.s * 0.22,
  rz: 0.52 + tree.s * 0.22,
}));

export function isInPond(x, z, margin = 0) {
  const rx = LAYOUT.pond.rx + margin;
  const rz = LAYOUT.pond.rz + margin;
  return (x * x) / (rx * rx) + (z * z) / (rz * rz) <= 1;
}

export function pondNormalizedRadius(x, z) {
  return Math.sqrt(
    (x * x) / (LAYOUT.pond.rx * LAYOUT.pond.rx) +
    (z * z) / (LAYOUT.pond.rz * LAYOUT.pond.rz),
  );
}
