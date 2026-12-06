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
  plot: { width: 11, depth: 10 },
  columns: [-45.5, -32.5, -19.5, -6.5, 6.5, 19.5, 32.5, 45.5],
  rows: [-36, -22, -8, 6, 20],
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
  { id: 'garlic', label: '蒜', epithet: '辛白', group: '辛香', order: 5, plot: [2, 1], color: '#b7b797', description: '蒜瓣爆香，蒜苗回锅，是中式灶台的底味。' },
  { id: 'ginger', label: '姜', epithet: '暖辛', group: '辛香', order: 6, plot: [3, 1], color: '#a79a6b', description: '姜片去腥，姜汁暖胃，嫩姜可腌。' },
  { id: 'scallion', label: '葱', epithet: '青白', group: '辛香', order: 7, plot: [4, 1], color: '#5f8b45', description: '葱白爆香，葱叶提鲜，葱油拌面。' },
  { id: 'soybean', label: '大豆', epithet: '豆香', group: '豆类', order: 8, plot: [6, 0], color: '#8f9b58', description: '磨豆浆、点豆腐、酿酱油，也能榨油。' },
  { id: 'peanut', label: '花生', epithet: '落花', group: '豆类', order: 9, plot: [7, 0], color: '#a6a05c', description: '花生油、炒花生、花生酱，花落荚入土。' },
  { id: 'chili', label: '辣椒', epithet: '红火', group: '辛香', order: 10, plot: [0, 1], color: '#b74632', description: '鲜椒炒菜，干椒炝锅，红油与剁椒都靠它。' },
  { id: 'radish', label: '萝卜', epithet: '脆生', group: '蔬菜', order: 11, plot: [1, 2], color: '#d8cbb1', description: '炖汤、腌渍、晒萝卜干，清甜解腻。' },
  { id: 'cabbage', label: '白菜', epithet: '霜白', group: '蔬菜', order: 12, plot: [2, 2], color: '#d6ddc2', description: '霜打后更甜，炒、炖、腌酸菜都合适。' },
  { id: 'sweet-potato', label: '红薯', epithet: '甜根', group: '薯芋', order: 13, plot: [7, 1], color: '#b47752', description: '烤薯流蜜，打粉做粉条，藤叶也能炒。' },
  { id: 'potato', label: '土豆', epithet: '土金', group: '薯芋', order: 14, plot: [0, 2], color: '#c9a56c', description: '切丝、炖肉、压泥，最家常的土里金。' },
  { id: 'sorghum', label: '高粱', epithet: '红粱', group: '谷物', order: 15, plot: [4, 0], color: '#a44f38', description: '杂粮饭、酿酒酿醋，红穗在风里沉甸甸。' },
  { id: 'rapeseed', label: '油菜', epithet: '黄花', group: '油料', order: 16, plot: [5, 0], color: '#d5bb42', description: '籽榨菜籽油，嫩薹清炒，春天一片黄花。' },
  { id: 'sesame', label: '芝麻', epithet: '节节', group: '油料', order: 17, plot: [5, 1], color: '#b6a46c', description: '香油、芝麻酱、烧饼上的那一撮香。' },
  { id: 'taro', label: '芋头', epithet: '软糯', group: '薯芋', order: 18, plot: [6, 1], color: '#7c9860', description: '蒸芋蘸糖，芋头扣肉，糯香绵密。' },
  { id: 'tomato', label: '西红柿', epithet: '红玉', group: '蔬果', order: 19, plot: [6, 4], color: '#b84435', description: '凉拌、炒蛋、熬汤，酸甜多汁，是菜园里的红灯笼。' },
  { id: 'apple', label: '苹果', epithet: '红脆', group: '果树', order: 20, plot: [3, 2], color: '#bd4c3c', description: '脆甜生津，烤苹果与苹果酱都合适。' },
  { id: 'pineapple', label: '凤梨', epithet: '金冠', group: '果树', order: 21, plot: [4, 2], color: '#c7a33c', description: '削皮盐水一泡，酸甜带香，也能入咕咾肉。' },
  { id: 'cucumber', label: '黄瓜', epithet: '青脆', group: '蔬果', order: 22, plot: [5, 2], color: '#5e8b43', description: '拍黄瓜、拌凉菜，清脆解腻。' },
  { id: 'eggplant', label: '茄子', epithet: '紫袍', group: '蔬果', order: 23, plot: [6, 2], color: '#5d3c63', description: '红烧、蒜蓉、鱼香，软糯吸汁。' },
  { id: 'pumpkin', label: '南瓜', epithet: '金瓤', group: '蔬果', order: 24, plot: [7, 2], color: '#c77b38', description: '蒸南瓜、南瓜粥，藤蔓下藏着金瓤。' },
  { id: 'winter-melon', label: '冬瓜', epithet: '霜粉', group: '蔬果', order: 25, plot: [0, 3], color: '#9aaa86', description: '冬瓜汤、冬瓜盅，清润消暑。' },
  { id: 'loofah', label: '丝瓜', epithet: '翠络', group: '蔬果', order: 26, plot: [1, 3], color: '#5f8b48', description: '丝瓜炒蛋、丝瓜汤，嫩时入菜，老时成络。' },
  { id: 'bitter-melon', label: '苦瓜', epithet: '清苦', group: '蔬果', order: 27, plot: [2, 3], color: '#5c8b48', description: '苦瓜炒蛋、酿苦瓜，苦后回甘。' },
  { id: 'green-bean', label: '豆角', epithet: '长荚', group: '豆类', order: 28, plot: [3, 3], color: '#638c49', description: '干煸豆角、豆角焖面，长长一荚。' },
  { id: 'pea', label: '豌豆', epithet: '青珠', group: '豆类', order: 29, plot: [4, 3], color: '#7f9e55', description: '清炒豌豆、豌豆黄，嫩荚里一排青珠。' },
  { id: 'carrot', label: '胡萝卜', epithet: '橙心', group: '蔬果', order: 30, plot: [5, 3], color: '#c47b3e', description: '炖汤、炒丝、腌泡，甜脆的橙色根茎。' },
  { id: 'onion', label: '洋葱', epithet: '层香', group: '辛香', order: 31, plot: [6, 3], color: '#c7a57e', description: '洋葱炒肉、洋葱汤，层层辛香。' },
  { id: 'celery', label: '芹菜', epithet: '水芹', group: '蔬果', order: 32, plot: [7, 3], color: '#6f9553', description: '芹菜炒香干，清脆带一股清香。' },
  { id: 'lettuce', label: '生菜', epithet: '脆叶', group: '蔬果', order: 33, plot: [0, 4], color: '#81a15e', description: '包肉、清炒、涮锅，叶片脆嫩。' },
  { id: 'spinach', label: '菠菜', epithet: '红根', group: '蔬果', order: 34, plot: [1, 4], color: '#4f7c42', description: '菠菜豆腐汤，红根绿叶，柔嫩清甜。' },
  { id: 'strawberry', label: '草莓', epithet: '红珠', group: '果树', order: 35, plot: [2, 4], color: '#b94249', description: '低矮的莓丛，红果点缀，酸甜鲜亮。' },
  { id: 'grape', label: '葡萄', epithet: '紫露', group: '果树', order: 36, plot: [3, 4], color: '#6d4b78', description: '棚架下垂下一串紫露，鲜食或酿酒。' },
  { id: 'pear', label: '梨', epithet: '清润', group: '果树', order: 37, plot: [4, 4], color: '#c8c47b', description: '皮薄汁多，清润甘甜，也能炖梨汤。' },
  { id: 'peach', label: '桃', epithet: '粉腮', group: '果树', order: 38, plot: [5, 4], color: '#cb7d78', description: '初夏的粉腮，鲜食、做酱、酿桃酒。' },
  { id: 'bamboo', label: '竹笋', epithet: '青节', group: '蔬果', order: 39, plot: [1, 1], color: '#6e8d4f', description: '春雨后冒出地面的嫩笋，剥壳切片，清炒或炖汤。' },
  { id: 'mushroom', label: '香菇', epithet: '菌香', group: '菌菇', order: 40, plot: [7, 4], color: '#8b6a4d', description: '林下木桩上长出的香菇，伞盖厚实，晒干后香气更浓。' },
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
