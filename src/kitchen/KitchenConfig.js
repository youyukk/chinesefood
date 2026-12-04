/**
 * 灶房篇：只保留靠北墙的一字灶台。
 * 洗菜池在左、炉灶居中、磨粉机在右，调料全部上墙。
 */
export const KITCHEN = {
  eyeHeight: 3.36,
  walkSpeed: 3.7,
  spawn: { x: 0, z: 1.15, yaw: 0, pitch: -0.16 },
  mobileSpawn: { x: 0, z: 3.05, yaw: 0, pitch: -0.11 },
  room: { width: 16, depth: 12, height: 4.6 },
  bounds: { x: 7.25, z: 5.35 },
  counter: { x: 0, z: -5.28, width: 10.4, depth: 0.98, height: 0.88 },
  stove: { x: 0, z: -5.28 },
  sink: { x: -3.62, z: -5.22 },
  mill: { x: 3.62, z: -5.16 },
  window: { x: -7.92, z: -0.4, width: 3.45, height: 1.8, sill: 1.05 },
};

export const KITCHEN_RECIPE = {
  id: 'tomato-egg-noodles',
  name: '番茄鸡蛋手擀面',
  eyebrow: '今日一菜 · 一碗面',
  subtitle: '小麦磨粉，番茄小葱洗切，鸡蛋打散，四样下锅。',
  cookSeconds: 4,
  ingredients: ['wheat', 'tomato', 'egg', 'scallion'],
  condiments: ['酱油', '蚝油', '花生油', '盐', '味精', '生粉', '料酒', '辣椒', '胡椒粉', '香醋'],
};

export const KITCHEN_INGREDIENTS = [
  {
    id: 'wheat', label: '小麦', short: '麦', group: '主食', color: '#d9bb6d',
    station: 'mill', processedLabel: '面粉', duration: 2.6,
    rawHint: '需要磨成面粉', selectedHint: '送进磨粉机，磨成面粉',
    description: '麦粒倒进磨粉机，石轮转两圈半，磨出一碟新面粉。',
  },
  {
    id: 'tomato', label: '西红柿', short: '柿', group: '蔬果', color: '#b84435',
    station: 'sink', processedLabel: '番茄块', duration: 2.4,
    rawHint: '需要水洗切块', selectedHint: '放进水槽，水洗后切块',
    description: '水龙头冲净泥土，刀起刀落，切成入口大小的番茄块。',
  },
  {
    id: 'egg', label: '鸡蛋', short: '蛋', group: '鲜蛋', color: '#e0b85c',
    station: null, processedLabel: '蛋液', duration: 0, ready: true,
    rawHint: '已经打散', selectedHint: '蛋液已经在碗里',
    description: '两枚鸡蛋提前打散，蛋液金黄，等着一锅热汤。',
  },
  {
    id: 'scallion', label: '小葱', short: '葱', group: '辛香', color: '#5f8b45',
    station: 'sink', processedLabel: '葱花', duration: 2.2,
    rawHint: '需要水洗切花', selectedHint: '放进水槽，洗净切葱花',
    description: '小葱冲净，甩干水，切成细细的葱花。',
  },
];

export const KITCHEN_INGREDIENT_BY_ID = Object.fromEntries(KITCHEN_INGREDIENTS.map((item) => [item.id, item]));

export const KITCHEN_STATIONS = [
  { id: 'sink', label: '水槽', action: '洗切', hint: '洗菜池 · 水洗切配' },
  { id: 'mill', label: '磨粉机', action: '磨粉', hint: '石磨 · 小麦磨粉' },
  { id: 'stove', label: '灶台', action: '下锅', hint: '炉灶 · 一锅成菜' },
];

export function kitchenGroundHeight() {
  return 0.08;
}

export function kitchenSurfaceHeight() {
  return 0.08;
}

export function kitchenIsWater() {
  return false;
}
