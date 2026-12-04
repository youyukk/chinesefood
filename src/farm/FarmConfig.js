/**
 * 林间农场的共享尺度。全部使用米，农场地面平坦，镜头高度与鱼塘篇一致。
 * 这里不生成山体：四周只有一圈密林，天空留给云和光。
 */
export const FARM = {
  groundY: 0,
  eyeHeight: 3.36,
  walkRadius: 33,
  forestInner: 34,
  forestOuter: 76,
  spawn: { x: 0, z: 24, yaw: 0, pitch: -0.09 },
  barn: { x: 0, z: -25, width: 14, depth: 8, height: 5.2 },
  coop: { x: -12.5, z: -18.5, width: 5.2, depth: 3.8, height: 2.45 },
  pond: { x: 17.5, z: 16.5, rx: 7.2, rz: 5.2 },
  pastures: {
    cows: { x: 16.5, z: -7.5, rx: 11.5, rz: 8.2, fence: true },
    sheep: { x: -16.5, z: -7.5, rx: 10.8, rz: 8.0, fence: true },
    pigs: { x: -19.5, z: 11.2, rx: 8.4, rz: 6.0, fence: true },
  },
  // 导航阻挡：建筑、池塘、主要干草垛。
  navBlockers: [
    { x: 0, z: -25, rx: 7.8, rz: 4.8 },
    { x: -12.5, z: -18.5, rx: 3.2, rz: 2.5 },
    { x: 17.5, z: 16.5, rx: 7.35, rz: 5.35 },
    { x: -19.5, z: 2.8, rx: 1.4, rz: 1.1 },
    { x: 22.5, z: -16.5, rx: 1.6, rz: 1.2 },
  ],
};

export const FARM_ANIMALS = [
  {
    id: 'chicken',
    label: '鸡',
    latin: 'Gallus gallus domesticus',
    epithet: '司晨',
    description: '爱在草垛边啄食，清晨最先醒。',
    discoveryRadius: 8,
    color: '#c68b62',
  },
  {
    id: 'duck',
    label: '鸭',
    latin: 'Anas platyrhynchos domesticus',
    epithet: '知水',
    description: '摇摇摆摆，偏爱池塘与阴凉。',
    discoveryRadius: 8,
    color: '#d8c88e',
  },
  {
    id: 'goose',
    label: '鹅',
    latin: 'Anser cygnoides domesticus',
    epithet: '守院',
    description: '警觉、嗓门大，是农场最早的看门人。',
    discoveryRadius: 9,
    color: '#e6dfc9',
  },
  {
    id: 'pigeon',
    label: '鸽子',
    latin: 'Columba livia domestica',
    epithet: '归巢',
    description: '绕屋三匝，总认得自己的檐口。',
    discoveryRadius: 8,
    color: '#9daab7',
  },
  {
    id: 'cow',
    label: '牛',
    latin: 'Bos taurus',
    epithet: '反刍',
    description: '慢条斯理地嚼草，尾巴不停赶着牛虻。',
    discoveryRadius: 10,
    color: '#7c7367',
  },
  {
    id: 'sheep',
    label: '羊',
    latin: 'Ovis aries',
    epithet: '云朵',
    description: '成群贴地吃草，像落在坡上的云。',
    discoveryRadius: 10,
    color: '#d7d0ba',
  },
  {
    id: 'pig',
    label: '猪',
    latin: 'Sus scrofa domesticus',
    epithet: '拱土',
    description: '用鼻子翻找泥土里的根茎与果实。',
    discoveryRadius: 9,
    color: '#cf9e94',
  },
  {
    id: 'frog',
    label: '青蛙',
    latin: 'Rana nigromaculata',
    epithet: '雨后',
    description: '藏在池塘边的草叶下，雨后会叫成一片。',
    discoveryRadius: 7,
    color: '#6f9a52',
  },
  {
    id: 'rabbit',
    label: '兔',
    latin: 'Oryctolagus cuniculus',
    epithet: '机警',
    description: '耳朵先动，再轻轻一蹦钻进林缘。',
    discoveryRadius: 8,
    color: '#b9a58a',
  },
];

export function farmGroundHeight() {
  return FARM.groundY;
}

export function farmSurfaceHeight() {
  return FARM.groundY;
}

export function farmIsWater(x, z) {
  return false;
}

// 群牧数量：家禽 10 倍，牛/羊/猪/兔/蛙 5 倍。
export const FARM_ANIMAL_COUNTS = {
  chicken: 50,
  duck: 30,
  goose: 20,
  pigeon: 60,
  cow: 15,
  sheep: 25,
  pig: 15,
  frog: 25,
  rabbit: 20,
};

export const FARM_TOTAL_ANIMALS = Object.values(FARM_ANIMAL_COUNTS).reduce((sum, n) => sum + n, 0);
