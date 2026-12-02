/**
 * 田畴篇：一块被防风林围住的方格农田。
 * 南岸是入口、农具棚和打谷场；一条灌溉渠横过田前，中央木桥通往十八块作物田。
 * 场景不生成山，只用防风林、田埂、远处田块和薄雾收住地平线。
 */
export const FIELD = {
  eyeHeight: 3.36,
  walkSpeed: 4.4,
  spawn: { x: 0, z: 27, yaw: 0, pitch: -0.045 },
  bounds: { x: 53, z: 42 },
  plot: { width: 14, depth: 11 },
  columns: [-42.5, -25.5, -8.5, 8.5, 25.5, 42.5],
  rows: [-26, -6, 14],
  canal: { z: 31, width: 3.2, bridgeWidth: 3.4, length: 108 },
  shed: { x: -34, z: 36, width: 8, depth: 6 },
  waterwheel: { x: -21.5, z: 31.2 },
  scarecrow: { x: 28.5, z: 23.2 },
  outerForest: { x: 60, z: 49 },
};

const CROP_DEFS = [
  { id: 'wheat', label: '小麦', epithet: '麦浪', group: '谷物', order: 1, plot: [0, 0], color: '#cba95b', description: '磨成面粉，做馒头、面条与面筋。' },
  { id: 'rice', label: '水稻', epithet: '水田', group: '谷物', order: 2, plot: [1, 0], color: '#9cad62', description: '水田里抽穗，脱壳成米，煮饭熬粥。' },
  { id: 'corn', label: '玉米', epithet: '金穗', group: '谷物', order: 3, plot: [2, 0], color: '#d4ad52', description: '嫩穗可煮可烤，老粒磨粉、榨油。' },
  { id: 'sugarcane', label: '甘蔗', epithet: '甘甜', group: '糖料', order: 4, plot: [3, 0], color: '#7d8d4f', description: '榨汁熬糖，也是清甜的零嘴。' },
  { id: 'garlic', label: '蒜', epithet: '辛白', group: '辛香', order: 5, plot: [4, 1], color: '#b7b797', description: '蒜瓣爆香，蒜苗回锅，是中式灶台的底味。' },
  { id: 'ginger', label: '姜', epithet: '暖辛', group: '辛香', order: 6, plot: [5, 1], color: '#a79a6b', description: '姜片去腥，姜汁暖胃，嫩姜可腌。' },
  { id: 'scallion', label: '葱', epithet: '青白', group: '辛香', order: 7, plot: [0, 2], color: '#5f8b45', description: '葱白爆香，葱叶提鲜，葱油拌面。' },
  { id: 'soybean', label: '大豆', epithet: '豆香', group: '豆类', order: 8, plot: [0, 1], color: '#8f9b58', description: '磨豆浆、点豆腐、酿酱油，也能榨油。' },
  { id: 'peanut', label: '花生', epithet: '落花', group: '豆类', order: 9, plot: [1, 1], color: '#a6a05c', description: '花生油、炒花生、花生酱，花落荚入土。' },
  { id: 'chili', label: '辣椒', epithet: '红火', group: '辛香', order: 10, plot: [3, 1], color: '#b74632', description: '鲜椒炒菜，干椒炝锅，红油与剁椒都靠它。' },
  { id: 'radish', label: '萝卜', epithet: '脆生', group: '蔬菜', order: 11, plot: [1, 2], color: '#d8cbb1', description: '炖汤、腌渍、晒萝卜干，清甜解腻。' },
  { id: 'cabbage', label: '白菜', epithet: '霜白', group: '蔬菜', order: 12, plot: [2, 2], color: '#d6ddc2', description: '霜打后更甜，炒、炖、腌酸菜都合适。' },
  { id: 'sweet-potato', label: '红薯', epithet: '甜根', group: '薯芋', order: 13, plot: [3, 2], color: '#b47752', description: '烤薯流蜜，打粉做粉条，藤叶也能炒。' },
  { id: 'potato', label: '土豆', epithet: '土金', group: '薯芋', order: 14, plot: [4, 2], color: '#c9a56c', description: '切丝、炖肉、压泥，最家常的土里金。' },
  { id: 'sorghum', label: '高粱', epithet: '红粱', group: '谷物', order: 15, plot: [4, 0], color: '#a44f38', description: '杂粮饭、酿酒酿醋，红穗在风里沉甸甸。' },
  { id: 'rapeseed', label: '油菜', epithet: '黄花', group: '油料', order: 16, plot: [5, 0], color: '#d5bb42', description: '籽榨菜籽油，嫩薹清炒，春天一片黄花。' },
  { id: 'sesame', label: '芝麻', epithet: '节节', group: '油料', order: 17, plot: [2, 1], color: '#b6a46c', description: '香油、芝麻酱、烧饼上的那一撮香。' },
  { id: 'taro', label: '芋头', epithet: '软糯', group: '薯芋', order: 18, plot: [5, 2], color: '#7c9860', description: '蒸芋蘸糖，芋头扣肉，糯香绵密。' },
];

export const FIELD_CROPS = CROP_DEFS
  .map((crop) => {
    const [col, row] = crop.plot;
    const x = FIELD.columns[col];
    const z = FIELD.rows[row];
    return {
      ...crop,
      plotCenter: { x, z },
      sign: { x, z: z + FIELD.plot.depth / 2 + 0.8 },
      discoveryRadius: 7.2,
    };
  })
  .sort((a, b) => a.order - b.order);

export const FIELD_CROP_BY_ID = Object.fromEntries(FIELD_CROPS.map((crop) => [crop.id, crop]));

export function fieldGroundHeight() {
  return 0;
}

export function fieldSurfaceHeight() {
  return 0;
}

export function fieldIsWater() {
  return false;
}
