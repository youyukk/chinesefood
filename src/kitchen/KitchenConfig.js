/**
 * 灶房篇：一间高梁、砖地、柴火与现当代器具并存的中式厨房。
 * 镜头与前面场景保持同一视高，所以厨房做了 4.6m 的高梁顶。
 */
export const KITCHEN = {
  eyeHeight: 3.36,
  walkSpeed: 3.7,
  spawn: { x: 0, z: 4.55, yaw: 0, pitch: -0.055 },
  room: { width: 16, depth: 12, height: 4.6 },
  bounds: { x: 7.25, z: 5.35 },
  stove: { x: 0, z: -5.28 },
  sink: { x: -7.45, z: -0.2 },
  fridge: { x: 7.2, z: 3.55, width: 1.15, depth: 0.9, height: 2.15 },
  island: { x: 0, z: 0.2, width: 4.1, depth: 1.55 },
  table: { x: 4.25, z: 3.4, width: 2.25, depth: 1.2 },
  dishCabinet: { x: -5.35, z: 5.55, width: 2.45, depth: 0.5, height: 2.3 },
  window: { x: -7.92, z: -0.4, width: 3.45, height: 1.8, sill: 1.05 },
};

const DEFS = [
  { id: 'stove', label: '灶台', group: '火候', pos: [0, -4.2], radius: 4.2, description: '双灶眼，一锅炒，一锅炖；灶火一开，屋子就活了。' },
  { id: 'wok', label: '炒锅', group: '锅具', pos: [0, -4.1], radius: 4.0, description: '熟铁圆底锅，受热快，翻勺时锅气最足。' },
  { id: 'hood', label: '抽油烟机', group: '火候', pos: [0, -4.1], radius: 4.5, description: '罩住灶台，吸走油烟，留一屋子饭香。' },
  { id: 'sink', label: '水槽', group: '洗切', pos: [-6.0, -0.2], radius: 4.0, description: '双槽洗菜、淘米、刷锅，旁边就是窗。' },
  { id: 'fridge', label: '冰箱', group: '储存', pos: [6.15, 3.55], radius: 3.6, description: '上下两门，冷藏鲜货，冷冻存粮。' },
  { id: 'microwave', label: '微波炉', group: '火候', pos: [6.25, -0.9], radius: 3.3, description: '热一碗剩饭，解冻一块肉，转盘慢慢转。' },
  { id: 'oven', label: '烤箱', group: '火候', pos: [6.3, -2.0], radius: 3.5, description: '烤鱼、烤鸡、烤红薯，玻璃门里看得见火色。' },
  { id: 'rice-cooker', label: '电饭煲', group: '锅具', pos: [6.2, -3.4], radius: 3.3, description: '淘米下锅，按下煮饭，等汽顶起来。' },
  { id: 'steamer', label: '蒸笼', group: '锅具', pos: [2.5, -4.2], radius: 3.8, description: '竹蒸笼一层层叠起，蒸鱼、蒸糕、蒸一切鲜。' },
  { id: 'pressure-cooker', label: '高压锅', group: '锅具', pos: [4.0, -4.2], radius: 3.6, description: '上汽快，炖肉烂，阀帽一转就是一顿硬菜。' },
  { id: 'stock-pot', label: '汤锅', group: '锅具', pos: [-2.5, -4.2], radius: 3.6, description: '吊高汤、煮面、焯水，厨房里最长情的锅。' },
  { id: 'clay-pot', label: '砂锅', group: '锅具', pos: [-4.9, -5.1], radius: 3.4, description: '小火慢煨，砂锅豆腐与老火汤都靠它。' },
  { id: 'kettle', label: '电水壶', group: '器具', pos: [-6.1, -3.5], radius: 3.2, description: '水开自动跳闸，泡茶、烫刀、和面都用得上。' },
  { id: 'cutting-board', label: '砧板', group: '洗切', pos: [0, 1.3], radius: 3.0, description: '厚木砧板，一面切生，一面切熟。' },
  { id: 'knife', label: '菜刀', group: '洗切', pos: [0.9, 1.3], radius: 3.2, description: '一把片刀、一把斩骨刀，刀架就立在砧板旁。' },
  { id: 'condiments', label: '调味架', group: '调味', pos: [-3.0, -4.35], radius: 3.5, description: '油、盐、酱、醋、料酒、糖与辣椒，一排小瓶子。' },
  { id: 'dish-cabinet', label: '碗柜', group: '储存', pos: [-4.6, 4.55], radius: 3.2, description: '青花碗碟、竹筷与汤勺，吃饭的家伙都在这里。' },
  { id: 'colander', label: '沥水篮', group: '洗切', pos: [-5.7, 1.5], radius: 3.2, description: '洗完菜一倒，水从孔里走，菜叶还带着水珠。' },
  { id: 'rice-bin', label: '米桶', group: '储存', pos: [-6.2, 3.0], radius: 3.2, description: '一桶新米，木盖一掀，米香先出来。' },
  { id: 'trash', label: '垃圾桶', group: '清洁', pos: [-6.0, -4.3], radius: 3.0, description: '带盖脚踏桶，藏在洗切台下。' },
  { id: 'extinguisher', label: '灭火器', group: '清洁', pos: [-2.8, 4.95], radius: 2.35, description: '灶房里的定心物，宁可一辈子不用。' },
  { id: 'scale', label: '厨房秤', group: '器具', pos: [1.65, 1.3], radius: 3.0, description: '几克盐、几两肉，方子要准，手也要熟。' },
];

export const KITCHEN_EQUIPMENT = DEFS.map((item, index) => ({ ...item, index: index + 1 }));

export function kitchenGroundHeight() {
  return 0.08;
}

export function kitchenSurfaceHeight() {
  return 0.08;
}

export function kitchenIsWater() {
  return false;
}
