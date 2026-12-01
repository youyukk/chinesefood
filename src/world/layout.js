// 场地尺寸是所有 3D 物件与导航网格的共同约定。
export const LAYOUT = {
  pond: { rx: 26, rz: 18 },
  waterY: 0,
  walkY: 0.48,
  eyeHeight: 1.68,
  netRange: 12.3,
  spawn: { x: 0, z: 10.1, yaw: 0, pitch: -0.26 },
  outer: { rx: 45, rz: 37 },
  shoreMargin: 1.45,
  // 栈桥平面。它们既是场景几何，也是可行走区域。
  walkRects: [
    { id: 'south-main', x0: -2.2, x1: 2.2, z0: 6.8, z1: 28.8 },
    { id: 'south-end', x0: -4.25, x1: 4.25, z0: 6.8, z1: 12.6 },
    { id: 'south-entry', x0: -5.2, x1: 5.2, z0: 23.8, z1: 29.4 },
    { id: 'north-main', x0: -2.2, x1: 2.2, z0: -28.8, z1: -6.8 },
    { id: 'north-end', x0: -4.25, x1: 4.25, z0: -12.6, z1: -6.8 },
    { id: 'north-entry', x0: -4.4, x1: 4.4, z0: -29.4, z1: -23.8 },
    { id: 'east-main', x0: 10.8, x1: 27.2, z0: -2.2, z1: 2.2 },
    { id: 'west-main', x0: -27.2, x1: -10.8, z0: -2.2, z1: 2.2 },
  ],
  navBlockers: [
    { x: 0, z: -34.5, rx: 6.1, rz: 5.6 }, // 对岸凉亭
    { x: 33, z: 15, rx: 1.1, rz: 1.1 }, // 水柳
  ],
  pavilion: { x: 0, z: -34.5, floorY: 0.48 },
  spots: {
    start: { x: 0, z: 10.1 },
    southEnd: { x: 0, z: 9.6 },
    northEnd: { x: 0, z: -9.6 },
    eastEnd: { x: 12.8, z: 0 },
    westEnd: { x: -12.8, z: 0 },
  },
};

export const inRect = (x, z, rect, pad = 0) =>
  x >= rect.x0 + pad && x <= rect.x1 - pad && z >= rect.z0 + pad && z <= rect.z1 - pad;

export function isInPond(x, z, margin = 0) {
  const rx = LAYOUT.pond.rx + margin;
  const rz = LAYOUT.pond.rz + margin;
  return (x * x) / (rx * rx) + (z * z) / (rz * rz) <= 1;
}

export function isOnDock(x, z, pad = 0) {
  return LAYOUT.walkRects.some((rect) => inRect(x, z, rect, pad));
}
