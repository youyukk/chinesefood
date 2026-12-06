// 鱼塘扩展生态：100 种可捕捞的鱼、贝、甲壳、头足、棘皮、星虫与水母。
// 数据只描述“它是什么、长什么样、住在哪”，程序化模型会据此生成个体。
// 基础 9 种仍由 recipes.js 引用，这里新增的物种全部作为可自由入篓的额外渔获。

const COLORS = {
  silver: { back: '#52696e', body: '#c3cec8', belly: '#f7f2e3', fin: '#a8b6b1', accent: '#d9e1da' },
  silverBlue: { back: '#2e4f60', body: '#9eb9c1', belly: '#f1eee0', fin: '#7d9ea9', accent: '#d8d7b7' },
  silverDark: { back: '#2d3c3e', body: '#9ba6a0', belly: '#e9e1ce', fin: '#6d7b76', accent: '#c9c0a6' },
  silverOlive: { back: '#4a5749', body: '#b7bfad', belly: '#ede6d1', fin: '#8b9a84', accent: '#d3cba9' },
  golden: { back: '#8a6426', body: '#dbb85c', belly: '#f6e5b4', fin: '#c49a45', accent: '#e5c56d' },
  gold: { back: '#a77a32', body: '#edc66a', belly: '#f9edc4', fin: '#d9ad55', accent: '#f2d88b' },
  red: { back: '#983b34', body: '#e39a87', belly: '#f8dfcd', fin: '#ce8574', accent: '#f0b9a2' },
  salmon: { back: '#8b5a58', body: '#dc9f9b', belly: '#f7ded1', fin: '#c98b88', accent: '#f0c3b5' },
  trout: { back: '#526757', body: '#c6d2bc', belly: '#f2eedb', fin: '#9aaa91', accent: '#e7a4a0' },
  olive: { back: '#4f5b39', body: '#9e9e69', belly: '#e5dcb8', fin: '#7b8557', accent: '#b9ad7b' },
  darkOlive: { back: '#303b32', body: '#77836d', belly: '#d9d3bd', fin: '#596653', accent: '#a6a17f' },
  brown: { back: '#57483a', body: '#b29b7a', belly: '#eee0c6', fin: '#8f7b62', accent: '#d6c29e' },
  darkBrown: { back: '#3b3029', body: '#796858', belly: '#d8c8ad', fin: '#5b4b3e', accent: '#b7a387' },
  sandy: { back: '#726552', body: '#c7b795', belly: '#f3e8cf', fin: '#9c8d73', accent: '#e1cfaa' },
  catfish: { back: '#3c3e35', body: '#7f7d68', belly: '#ded5bc', fin: '#5f6050', accent: '#b8af93' },
  tuna: { back: '#1d3444', body: '#7c98a6', belly: '#e8e5d4', fin: '#42677a', accent: '#d5c25f' },
  puffer: { back: '#5d533d', body: '#b9a477', belly: '#f0e3c4', fin: '#8c7a5b', accent: '#e0cf9e' },
  grouper: { back: '#53442f', body: '#a37f56', belly: '#e8d6b6', fin: '#7b6144', accent: '#d7b985' },
  mottled: { back: '#4a4a3c', body: '#9b9a76', belly: '#e7dfc3', fin: '#71735a', accent: '#c2b78e' },
  yellowBelly: { back: '#675432', body: '#c5a35c', belly: '#f5df9f', fin: '#a58448', accent: '#e8c879' },
  pink: { back: '#a26f72', body: '#e7b5b4', belly: '#f9e4d9', fin: '#ce9698', accent: '#f4c5bd' },
  koi: { back: '#7d5b32', body: '#d7bd87', belly: '#f5e8c5', fin: '#bf955c', accent: '#eedbaf' },
  shrimp: { back: '#7c4536', body: '#c77e5f', belly: '#f2c5aa', fin: '#b06249', accent: '#e9a080' },
  prawnBlue: { back: '#4e5962', body: '#aeb9b5', belly: '#efe9d4', fin: '#899ca0', accent: '#d5c7a1' },
  crabRed: { back: '#78352d', body: '#bb5e46', belly: '#e8b48b', fin: '#984634', accent: '#d88b68' },
  crabBlue: { back: '#294955', body: '#518190', belly: '#cfe0d0', fin: '#3b6676', accent: '#d3ab64' },
  crabBrown: { back: '#4b342a', body: '#94704f', belly: '#e6c79c', fin: '#705038', accent: '#c59a68' },
  lobster: { back: '#5b3025', body: '#a7553b', belly: '#e2ae82', fin: '#81412f', accent: '#d78d5c' },
  squid: { back: '#8f5e59', body: '#d9aaa0', belly: '#f5dbcd', fin: '#c38f88', accent: '#f0c7b6' },
  cuttle: { back: '#5d5046', body: '#b3a18d', belly: '#eee0c9', fin: '#8d7a69', accent: '#d1b998' },
  octopus: { back: '#6a3d3b', body: '#b9665c', belly: '#edb7a2', fin: '#924d48', accent: '#d88a76' },
  shellCream: { back: '#a3865b', body: '#e0cda5', belly: '#f7ecd0', fin: '#c6aa78', accent: '#b28e5a' },
  shellBrown: { back: '#6e5137', body: '#b58d5f', belly: '#e8d2ad', fin: '#94724c', accent: '#d0b07d' },
  shellGreen: { back: '#4f5c42', body: '#93a378', belly: '#dce2be', fin: '#727f5d', accent: '#b5c08f' },
  shellBlue: { back: '#304957', body: '#718d97', belly: '#dbe4dd', fin: '#55717c', accent: '#b8c8c0' },
  shellRed: { back: '#783c37', body: '#b66e63', belly: '#edc7b2', fin: '#95534b', accent: '#d79b82' },
  shellGray: { back: '#767a70', body: '#b9b9aa', belly: '#e6e1d2', fin: '#97998c', accent: '#cdc6b2' },
  shellWhite: { back: '#a19a86', body: '#e9e2d0', belly: '#fbf4e3', fin: '#c9c0a9', accent: '#cdbfa3' },
  shellBlack: { back: '#2e3430', body: '#707972', belly: '#d5d6c7', fin: '#4f5952', accent: '#afb5a7' },
  shellPurple: { back: '#584e64', body: '#9f8cac', belly: '#e6d8e2', fin: '#7b6a86', accent: '#c3a9c6' },
  urchin: { back: '#3c2f42', body: '#6f4d67', belly: '#b99b9f', fin: '#4f354c', accent: '#d2b28f' },
  starfish: { back: '#a74e35', body: '#d47d4d', belly: '#f0c08f', fin: '#b96136', accent: '#e8ab63' },
  cucumber: { back: '#4b4430', body: '#8d7a50', belly: '#d7be86', fin: '#6b5a3b', accent: '#c6a469' },
  worm: { back: '#a66f6a', body: '#e0a9a1', belly: '#f7d8cd', fin: '#c68a83', accent: '#edc3b5' },
  jelly: { back: '#c4d9d2', body: '#dce9dd', belly: '#f3f1e3', fin: '#b6d3cb', accent: '#e9c3b0' },
};

const categoryFor = (kind) => ({
  fish: '鱼类',
  shell: '贝类',
  crustacean: '甲壳类',
  cephalopod: '头足类',
  echinoderm: '棘皮类',
  worm: '星虫类',
  jellyfish: '水母类',
}[kind] || '水产');

const withColors = (entry) => {
  const palette = COLORS[entry.palette] || COLORS.silver;
  const { palette: _palette, ...rest } = entry;
  return {
    ...rest,
    char: entry.name.slice(0, 1),
    category: categoryFor(entry.kind),
    model: 'v2',
    back: palette.back,
    body: palette.body,
    belly: palette.belly,
    fin: palette.fin,
    accent: palette.accent,
    patternColor: entry.patternColor || palette.back,
    active: entry.active || '塘中觅食',
  };
};

const fish = (entry) => withColors({
  kind: 'fish',
  form: 'fusiform',
  pattern: 'plain',
  tail: 'forked',
  school: 1,
  habitat: '浅塘水域',
  motion: 'swim',
  ...entry,
});

const shell = (entry) => withColors({
  kind: 'shell',
  form: 'clam',
  pattern: 'growth',
  school: 1,
  motion: 'settled',
  habitat: '沙底贝床',
  ...entry,
});

const crustacean = (entry) => withColors({
  kind: 'crustacean',
  form: 'shrimp',
  pattern: 'mottle',
  school: 1,
  motion: 'crawl',
  habitat: '水草石缝',
  ...entry,
});

const cephalopod = (entry) => withColors({
  kind: 'cephalopod',
  form: 'cuttlefish',
  pattern: 'spots',
  school: 1,
  motion: 'swim',
  habitat: '清水暗影',
  ...entry,
});

const echinoderm = (entry) => withColors({
  kind: 'echinoderm',
  form: 'starfish',
  pattern: 'mottle',
  school: 1,
  motion: 'crawl',
  habitat: '沙底石砾',
  ...entry,
});

const worm = (entry) => withColors({
  kind: 'worm',
  form: 'sipunculid',
  pattern: 'segments',
  school: 1,
  motion: 'crawl',
  habitat: '潮间沙泥',
  ...entry,
});

const jellyfish = (entry) => withColors({
  kind: 'jellyfish',
  form: 'jelly',
  pattern: 'translucent',
  school: 1,
  motion: 'drift',
  habitat: '塘水上层',
  ...entry,
});

const FISH = [
  fish({ id: 'bd-large-yellow-croaker', name: '大黄鱼', latin: 'Larimichthys crocea', length: 0.62, palette: 'golden', pattern: 'spots', school: 2, habitat: '近岸洄游' }),
  fish({ id: 'bd-small-yellow-croaker', name: '小黄鱼', latin: 'Larimichthys polyactis', length: 0.4, palette: 'gold', pattern: 'plain', school: 3, habitat: '近岸沙泥' }),
  fish({ id: 'bd-hairtail', name: '带鱼', latin: 'Trichiurus lepturus', length: 0.95, form: 'ribbon', palette: 'silver', tail: 'point', habitat: '深水带' }),
  fish({ id: 'bd-silver-pomfret', name: '银鲳', latin: 'Pampus argenteus', length: 0.48, form: 'deep', palette: 'silver', tail: 'forked', school: 2, habitat: '近岸洄游' }),
  fish({ id: 'bd-white-pomfret', name: '白鲳', latin: 'Pampus chinensis', length: 0.5, form: 'deep', palette: 'silver', tail: 'forked', habitat: '近岸洄游' }),
  fish({ id: 'bd-orange-grouper', name: '石斑鱼', latin: 'Epinephelus coioides', length: 0.68, form: 'grouper', palette: 'grouper', pattern: 'spots', habitat: '礁石缝隙' }),
  fish({ id: 'bd-giant-grouper', name: '龙胆石斑', latin: 'Epinephelus lanceolatus', length: 0.95, form: 'grouper', palette: 'mottled', pattern: 'mottle', habitat: '深水石穴' }),
  fish({ id: 'bd-turbot', name: '多宝鱼', latin: 'Scophthalmus maximus', length: 0.55, form: 'flatfish', palette: 'sandy', pattern: 'mottle', tail: 'round', motion: 'bottom', habitat: '沙底伏卧' }),
  fish({ id: 'bd-olive-flounder', name: '牙鲆', latin: 'Paralichthys olivaceus', length: 0.55, form: 'flatfish', palette: 'mottled', pattern: 'mottle', tail: 'round', motion: 'bottom', habitat: '沙底伏卧' }),
  fish({ id: 'bd-red-seabream', name: '真鲷', latin: 'Pagrus major', length: 0.52, form: 'deep', palette: 'red', pattern: 'spots', habitat: '礁石沙缘' }),
  fish({ id: 'bd-black-seabream', name: '黑鲷', latin: 'Acanthopagrus schlegelii', length: 0.48, form: 'deep', palette: 'silverDark', pattern: 'bars', habitat: '礁石沙缘' }),
  fish({ id: 'bd-yellowfin-seabream', name: '黄鳍鲷', latin: 'Acanthopagrus latus', length: 0.42, form: 'deep', palette: 'silverOlive', pattern: 'bars', habitat: '河口浅湾' }),
  fish({ id: 'bd-sea-bass', name: '海鲈鱼', latin: 'Lateolabrax japonicus', length: 0.75, palette: 'silver', pattern: 'spots', habitat: '河口咸淡水' }),
  fish({ id: 'bd-pacific-cod', name: '鳕鱼', latin: 'Gadus macrocephalus', length: 0.7, form: 'cod', palette: 'brown', pattern: 'mottle', barbels: 2, habitat: '冷水沙泥' }),
  fish({ id: 'bd-atlantic-salmon', name: '三文鱼', latin: 'Salmo salar', length: 0.8, palette: 'salmon', pattern: 'spots', adipose: true, habitat: '冷水清流' }),
  fish({ id: 'bd-rainbow-trout', name: '虹鳟', latin: 'Oncorhynchus mykiss', length: 0.55, palette: 'trout', pattern: 'lateral', adipose: true, habitat: '冷水清流' }),
  fish({ id: 'bd-yellowfin-tuna', name: '金枪鱼', latin: 'Thunnus albacares', length: 0.95, form: 'tuna', palette: 'tuna', pattern: 'plain', tail: 'lunate', habitat: '深水洄游' }),
  fish({ id: 'bd-skipjack', name: '鲣鱼', latin: 'Katsuwonus pelamis', length: 0.6, form: 'tuna', palette: 'silver', pattern: 'bars', tail: 'lunate', habitat: '深水洄游' }),
  fish({ id: 'bd-pacific-saury', name: '秋刀鱼', latin: 'Cololabis saira', length: 0.35, form: 'ribbon', palette: 'silverBlue', tail: 'forked', school: 3 }),
  fish({ id: 'bd-sardine', name: '沙丁鱼', latin: 'Sardinops sagax', length: 0.22, palette: 'silver', pattern: 'spots', school: 4 }),
  fish({ id: 'bd-anchovy', name: '凤尾鱼', latin: 'Coilia mystus', length: 0.22, form: 'ribbon', palette: 'silver', tail: 'long', school: 4, habitat: '河口浅湾' }),
  fish({ id: 'bd-spanish-mackerel', name: '马鲛鱼', latin: 'Scomberomorus niphonius', length: 0.75, palette: 'silverBlue', pattern: 'spots', habitat: '近岸洄游' }),
  fish({ id: 'bd-narrowbar-mackerel', name: '鲅鱼', latin: 'Scomberomorus commerson', length: 0.85, palette: 'silverBlue', pattern: 'bars', habitat: '近岸洄游' }),
  fish({ id: 'bd-chub-mackerel', name: '鲐鱼', latin: 'Scomber japonicus', length: 0.4, palette: 'silverBlue', pattern: 'bars', school: 2 }),
  fish({ id: 'bd-horse-mackerel', name: '竹荚鱼', latin: 'Trachurus japonicus', length: 0.35, palette: 'silver', pattern: 'stripe', school: 3 }),
  fish({ id: 'bd-white-croaker', name: '白姑鱼', latin: 'Pennahia argentata', length: 0.4, palette: 'silver', pattern: 'plain' }),
  fish({ id: 'bd-conger-eel', name: '海鳗', latin: 'Muraenesox cinereus', length: 0.9, form: 'eel', palette: 'silverDark', pattern: 'plain', tail: 'point', habitat: '石隙暗处' }),
  fish({ id: 'bd-japanese-eel', name: '河鳗', latin: 'Anguilla japonica', length: 0.8, form: 'eel', palette: 'darkOlive', tail: 'point', habitat: '泥底石缝' }),
  fish({ id: 'bd-swamp-eel', name: '黄鳝', latin: 'Monopterus albus', length: 0.55, form: 'eel', palette: 'yellowBelly', pattern: 'mottle', tail: 'point', habitat: '泥底石缝' }),
  fish({ id: 'bd-loach', name: '泥鳅', latin: 'Misgurnus anguillicaudatus', length: 0.22, form: 'eel', palette: 'brown', pattern: 'mottle', barbels: 4, school: 3, motion: 'bottom', habitat: '泥底浅坑' }),
  fish({ id: 'bd-catfish', name: '鲶鱼', latin: 'Silurus asotus', length: 0.7, form: 'catfish', palette: 'catfish', pattern: 'mottle', barbels: 6, motion: 'bottom', habitat: '泥底石穴' }),
  fish({ id: 'bd-yellow-catfish', name: '黄颡鱼', latin: 'Tachysurus fulvidraco', length: 0.28, form: 'catfish', palette: 'yellowBelly', pattern: 'mottle', barbels: 4, motion: 'bottom', habitat: '泥底浅坑' }),
  fish({ id: 'bd-snakehead', name: '黑鱼', latin: 'Channa argus', length: 0.65, form: 'long', palette: 'darkOlive', pattern: 'mottle', tail: 'round', motion: 'bottom', habitat: '水草浓处' }),
  fish({ id: 'bd-mandarin-fish', name: '鳜鱼', latin: 'Siniperca chuatsi', length: 0.42, form: 'deep', palette: 'olive', pattern: 'mottle', tail: 'round', habitat: '石隙水草' }),
  fish({ id: 'bd-tilapia', name: '罗非鱼', latin: 'Oreochromis niloticus', length: 0.42, form: 'deep', palette: 'silverDark', pattern: 'bars' }),
  fish({ id: 'bd-mud-carp', name: '鲮鱼', latin: 'Cirrhinus molitorella', length: 0.4, palette: 'silverOlive', pattern: 'plain' }),
  fish({ id: 'bd-grass-carp', name: '草鱼', latin: 'Ctenopharyngodon idella', length: 0.85, form: 'long', palette: 'silverOlive', pattern: 'scales' }),
  fish({ id: 'bd-black-carp', name: '青鱼', latin: 'Mylopharyngodon piceus', length: 0.9, form: 'long', palette: 'darkOlive', pattern: 'plain', tail: 'forked' }),
  fish({ id: 'bd-silver-carp', name: '鲢鱼', latin: 'Hypophthalmichthys molitrix', length: 0.75, form: 'deep', palette: 'silver', pattern: 'plain' }),
  fish({ id: 'bd-common-carp', name: '鲤鱼', latin: 'Cyprinus carpio', length: 0.65, form: 'deep', palette: 'koi', pattern: 'scales', barbels: 2 }),
  fish({ id: 'bd-bream', name: '鳊鱼', latin: 'Megalobrama amblycephala', length: 0.42, form: 'deep', palette: 'silver', pattern: 'plain', tail: 'forked' }),
  fish({ id: 'bd-topmouth-culter', name: '翘嘴鲌', latin: 'Culter alburnus', length: 0.6, form: 'long', palette: 'silver', pattern: 'plain', tail: 'forked' }),
  fish({ id: 'bd-reeves-shad', name: '鲥鱼', latin: 'Tenualosa reevesii', length: 0.45, form: 'deep', palette: 'silver', pattern: 'spots', patternColor: '#8c6a51' }),
  fish({ id: 'bd-puffer', name: '河豚', latin: 'Takifugu obscurus', length: 0.35, form: 'puffer', palette: 'puffer', pattern: 'spots', spines: true, tail: 'round', habitat: '沙底缓游' }),
  fish({ id: 'bd-golden-pomfret', name: '金鲳', latin: 'Trachinotus ovatus', length: 0.5, form: 'deep', palette: 'gold', pattern: 'plain', tail: 'forked' }),
];

const BIVALVES = [
  shell({ id: 'bd-bay-scallop', name: '海湾扇贝', latin: 'Argopecten irradians', length: 0.16, form: 'scallop', palette: 'shellCream', pattern: 'radial', school: 2 }),
  shell({ id: 'bd-farrer-scallop', name: '栉孔扇贝', latin: 'Chlamys farreri', length: 0.15, form: 'scallop', palette: 'shellBrown', pattern: 'radial' }),
  shell({ id: 'bd-hard-clam', name: '文蛤', latin: 'Meretrix meretrix', length: 0.13, form: 'clam', palette: 'shellBrown', pattern: 'growth', school: 2 }),
  shell({ id: 'bd-oriental-clam', name: '青蛤', latin: 'Cyclina sinensis', length: 0.11, form: 'clam', palette: 'shellGreen', pattern: 'growth', school: 2 }),
  shell({ id: 'bd-undulate-clam', name: '波纹巴非蛤', latin: 'Paphia undulata', length: 0.1, form: 'clam', palette: 'shellCream', pattern: 'radial' }),
  shell({ id: 'bd-razor-clam', name: '缢蛏', latin: 'Sinonovacula constricta', length: 0.14, form: 'razor', palette: 'shellCream', pattern: 'growth', motion: 'burrow', school: 2 }),
  shell({ id: 'bd-bamboo-razor', name: '竹蛏', latin: 'Solen strictus', length: 0.16, form: 'razor', palette: 'shellGreen', pattern: 'growth', motion: 'burrow' }),
  shell({ id: 'bd-pacific-oyster', name: '太平洋牡蛎', latin: 'Crassostrea gigas', length: 0.17, form: 'oyster', palette: 'shellGray', pattern: 'mottle' }),
  shell({ id: 'bd-rock-oyster', name: '岩牡蛎', latin: 'Crassostrea nippona', length: 0.2, form: 'oyster', palette: 'shellWhite', pattern: 'growth' }),
  shell({ id: 'bd-blue-mussel', name: '紫贻贝', latin: 'Mytilus edulis', length: 0.12, form: 'mussel', palette: 'shellBlue', pattern: 'growth', school: 2 }),
  shell({ id: 'bd-green-mussel', name: '翡翠贻贝', latin: 'Perna viridis', length: 0.14, form: 'mussel', palette: 'shellGreen', pattern: 'growth', school: 2 }),
  shell({ id: 'bd-ark-shell', name: '毛蚶', latin: 'Scapharca subcrenata', length: 0.09, form: 'cockle', palette: 'shellBrown', pattern: 'radial', school: 2 }),
  shell({ id: 'bd-blood-cockle', name: '血蚶', latin: 'Tegillarca granosa', length: 0.08, form: 'cockle', palette: 'shellRed', pattern: 'radial', school: 2 }),
  shell({ id: 'bd-red-ark', name: '赤贝', latin: 'Anadara broughtonii', length: 0.11, form: 'cockle', palette: 'shellRed', pattern: 'radial' }),
  shell({ id: 'bd-pen-shell', name: '鸟贝', latin: 'Atrina pectinata', length: 0.25, form: 'penshell', palette: 'shellBrown', pattern: 'growth', motion: 'burrow' }),
  shell({ id: 'bd-abalone', name: '鲍鱼', latin: 'Haliotis discus hannai', length: 0.12, form: 'abalone', palette: 'shellPurple', pattern: 'iridescent' }),
];

const GASTROPODS = [
  shell({ id: 'bd-sea-snail', name: '海螺', latin: 'Rapana venosa', length: 0.2, form: 'conch', palette: 'shellBrown', pattern: 'growth', habitat: '沙底礁缘' }),
  shell({ id: 'bd-fragrant-snail', name: '香螺', latin: 'Neptunea cumingii', length: 0.18, form: 'conchLong', palette: 'shellCream', pattern: 'growth', habitat: '冷水沙泥' }),
  shell({ id: 'bd-flower-snail', name: '花螺', latin: 'Babylonia areolata', length: 0.1, form: 'whelk', palette: 'shellCream', pattern: 'spots', school: 2, habitat: '沙底礁缘' }),
  shell({ id: 'bd-trumpet-snail', name: '响螺', latin: 'Hemifusus tuba', length: 0.3, form: 'conchLong', palette: 'shellBrown', pattern: 'growth', habitat: '深水沙泥' }),
  shell({ id: 'bd-river-snail', name: '田螺', latin: 'Cipangopaludina chinensis', length: 0.06, form: 'spiral', palette: 'shellGreen', pattern: 'growth', school: 3, habitat: '水草泥底' }),
  shell({ id: 'bd-mud-snail', name: '泥螺', latin: 'Bullacta exarata', length: 0.05, form: 'slug', palette: 'shellBrown', pattern: 'mottle', school: 2, habitat: '潮间泥滩' }),
  shell({ id: 'bd-turret-snail', name: '锥螺', latin: 'Turritella terebra', length: 0.12, form: 'spiralTall', palette: 'shellBrown', pattern: 'growth', school: 2, habitat: '沙泥浅滩' }),
  shell({ id: 'bd-sesame-snail', name: '芝麻螺', latin: 'Monodonta labio', length: 0.04, form: 'spiral', palette: 'shellBlack', pattern: 'spots', school: 3, habitat: '石面藻丛' }),
];

const CRUSTACEANS = [
  crustacean({ id: 'bd-chinese-prawn', name: '对虾', latin: 'Fenneropenaeus chinensis', length: 0.22, form: 'prawn', palette: 'prawnBlue', pattern: 'bands', school: 2, habitat: '沙泥浅湾' }),
  crustacean({ id: 'bd-greasyback', name: '基围虾', latin: 'Metapenaeus ensis', length: 0.16, form: 'prawn', palette: 'shrimp', pattern: 'dots', school: 2, habitat: '河口浅湾' }),
  crustacean({ id: 'bd-white-shrimp', name: '白虾', latin: 'Exopalaemon modestus', length: 0.08, form: 'shrimp', palette: 'shellWhite', pattern: 'plain', school: 3, habitat: '水草根际' }),
  crustacean({ id: 'bd-crayfish', name: '小龙虾', latin: 'Procambarus clarkii', length: 0.14, form: 'crayfish', palette: 'crabRed', pattern: 'mottle', habitat: '泥底石穴' }),
  crustacean({ id: 'bd-american-lobster', name: '波士顿龙虾', latin: 'Homarus americanus', length: 0.55, form: 'lobster', palette: 'lobster', pattern: 'mottle', school: 1, habitat: '深水石缝' }),
  crustacean({ id: 'bd-redclaw', name: '澳洲龙虾', latin: 'Cherax quadricarinatus', length: 0.45, form: 'lobster', palette: 'crabBlue', pattern: 'mottle', habitat: '深水石缝' }),
  crustacean({ id: 'bd-mud-crab', name: '青蟹', latin: 'Scylla paramamosain', length: 0.28, form: 'crabBroad', palette: 'crabBlue', pattern: 'mottle', habitat: '泥底石穴' }),
  crustacean({ id: 'bd-swimming-crab', name: '梭子蟹', latin: 'Portunus trituberculatus', length: 0.3, form: 'crabSwim', palette: 'crabBlue', pattern: 'spots', habitat: '沙泥浅湾' }),
  crustacean({ id: 'bd-king-crab', name: '帝王蟹', latin: 'Paralithodes camtschaticus', length: 0.55, form: 'crabLongLeg', palette: 'crabRed', pattern: 'spines', habitat: '冷水沙泥' }),
  crustacean({ id: 'bd-snow-crab', name: '雪蟹', latin: 'Chionoecetes opilio', length: 0.35, form: 'crabLongLeg', palette: 'shellCream', pattern: 'plain', habitat: '冷水沙泥' }),
  crustacean({ id: 'bd-brown-crab', name: '面包蟹', latin: 'Cancer pagurus', length: 0.3, form: 'crabRound', palette: 'crabBrown', pattern: 'mottle', habitat: '礁石沙缘' }),
  crustacean({ id: 'bd-tiger-crab', name: '老虎蟹', latin: 'Orithyia sinica', length: 0.28, form: 'crabFlat', palette: 'crabBrown', pattern: 'spots', habitat: '沙底浅湾' }),
  crustacean({ id: 'bd-langoustine', name: '海螯虾', latin: 'Nephrops norvegicus', length: 0.25, form: 'lobsterSmall', palette: 'shrimp', pattern: 'bands', habitat: '深水沙泥' }),
  crustacean({ id: 'bd-spider-crab', name: '蜘蛛蟹', latin: 'Macrocheira kaempferi', length: 0.8, form: 'crabSpider', palette: 'crabRed', pattern: 'spines', habitat: '深水沙泥' }),
];

const CEPHALOPODS = [
  cephalopod({ id: 'bd-cuttlefish', name: '乌贼', latin: 'Sepia esculenta', length: 0.35, form: 'cuttlefish', palette: 'cuttle', pattern: 'spots', habitat: '清水暗影' }),
  cephalopod({ id: 'bd-octopus', name: '章鱼', latin: 'Octopus vulgaris', length: 0.35, form: 'octopus', palette: 'octopus', pattern: 'mottle', motion: 'bottom', habitat: '石缝洞穴' }),
  cephalopod({ id: 'bd-small-octopus', name: '八爪鱼', latin: 'Octopus minor', length: 0.22, form: 'octopus', palette: 'octopus', pattern: 'spots', motion: 'bottom', habitat: '石缝洞穴' }),
  cephalopod({ id: 'bd-inkfish', name: '墨鱼', latin: 'Sepiella maindroni', length: 0.3, form: 'cuttlefish', palette: 'cuttle', pattern: 'spots', habitat: '清水暗影' }),
];

const ECHINODERMS = [
  echinoderm({ id: 'bd-sea-cucumber', name: '海参', latin: 'Apostichopus japonicus', length: 0.22, form: 'seaCucumber', palette: 'cucumber', pattern: 'papillae', habitat: '沙底石砾' }),
  echinoderm({ id: 'bd-pineapple-cucumber', name: '梅花参', latin: 'Thelenota ananas', length: 0.35, form: 'seaCucumber', palette: 'cucumber', pattern: 'papillae', habitat: '礁石沙缘' }),
  echinoderm({ id: 'bd-sea-urchin', name: '海胆', latin: 'Strongylocentrotus nudus', length: 0.08, form: 'urchin', palette: 'urchin', pattern: 'spines', motion: 'settled', habitat: '礁石缝隙' }),
  echinoderm({ id: 'bd-purple-urchin', name: '紫海胆', latin: 'Anthocidaris crassispina', length: 0.07, form: 'urchin', palette: 'urchin', pattern: 'spines', motion: 'settled', habitat: '礁石缝隙' }),
  echinoderm({ id: 'bd-starfish', name: '海星', latin: 'Asterias amurensis', length: 0.18, form: 'starfish', palette: 'starfish', pattern: 'mottle', habitat: '沙底石砾' }),
  echinoderm({ id: 'bd-spiny-starfish', name: '多棘海盘车', latin: 'Asterias rollestoni', length: 0.2, form: 'starfish', palette: 'starfish', pattern: 'spines', habitat: '沙底石砾' }),
];

const WORMS = [
  worm({ id: 'bd-peanut-worm', name: '星虫', latin: 'Sipunculus nudus', length: 0.2, form: 'sipunculid', palette: 'worm', pattern: 'segments', habitat: '潮间沙泥' }),
  worm({ id: 'bd-sea-intestine', name: '海肠', latin: 'Urechis unicinctus', length: 0.25, form: 'worm', palette: 'worm', pattern: 'segments', habitat: '潮间沙泥' }),
  worm({ id: 'bd-edible-sipunculid', name: '土笋', latin: 'Phascolosoma esculenta', length: 0.08, form: 'sipunculid', palette: 'worm', pattern: 'segments', school: 2, habitat: '潮间沙泥' }),
  worm({ id: 'bd-ragworm', name: '沙蚕', latin: 'Alitta virens', length: 0.15, form: 'worm', palette: 'shellGreen', pattern: 'segments', motion: 'bottom', habitat: '潮间沙泥' }),
];

const JELLYFISH = [
  jellyfish({ id: 'bd-edible-jellyfish', name: '海蜇', latin: 'Rhopilema esculentum', length: 0.35, form: 'jelly', palette: 'jelly', pattern: 'translucent', habitat: '塘水上层' }),
  jellyfish({ id: 'bd-sand-jellyfish', name: '沙海蜇', latin: 'Nemopilema nomurai', length: 0.55, form: 'jellyLarge', palette: 'jelly', pattern: 'translucent', habitat: '塘水上层' }),
  jellyfish({ id: 'bd-spotted-jellyfish', name: '黄斑海蜇', latin: 'Rhopilema hispidum', length: 0.3, form: 'jelly', palette: 'jelly', pattern: 'translucent', habitat: '塘水上层' }),
];


/* ------------------------- 第二批：再扩 100 种 ------------------------- */
// 这一批全部作为额外渔获，不改变任何菜谱的必需主料。
// 前 74 种各有 2 个个体，后 26 种各 1 个，总计新增 174 个个体。

let moreIndex = 0;
const moreSchool = () => (moreIndex++ < 74 ? 2 : 1);
const morePalette = ['silverBlue', 'silverOlive', 'golden', 'red', 'trout', 'olive', 'brown', 'sandy', 'grouper', 'catfish'];
const morePattern = ['plain', 'spots', 'mottle', 'scales', 'bars'];

const MORE_FISH_NAMES = [
  '红鳍笛鲷', '星斑', '东星斑', '老鼠斑', '苏眉鱼', '鹦嘴鱼', '蝴蝶鱼', '关刀鱼', '蓝子鱼', '金鼓鱼',
  '弹涂鱼', '虾虎鱼', '鳚鱼', '狮子鱼', '箱鲀', '刺鲀', '翻车鱼', '剑鱼', '旗鱼', '鬼头刀',
  '鲯鳅', '飞鱼', '针鱼', '颌针鱼', '海龙', '海马', '油追鱼', '青衣鱼', '红衣鱼', '石头鱼',
  '老虎斑', '芝麻斑', '青斑', '油斑', '杉斑', '花尾龙趸', '金目鲈', '盲曹鱼', '笋壳鱼', '沙塘鳢',
  '红尾鲶', '鸭嘴鱼', '珍珠龙胆', '蓝魔鬼鱼', '小丑鱼', '天狗鲷', '雀鲷', '六线鱼', '蓝圆鲹', '黄鸡鱼', '黑毛鱼',
];
const MORE_SHELL_NAMES = [
  '北极贝', '象拔蚌', '西施舌', '贵妃蚌', '海瓜子', '黄蚬', '白蚬', '沙白', '刀蚬', '带子',
  '日月贝', '圆贝', '蝴蝶贝', '虎斑贝', '宝螺', '骨螺', '玉螺', '织纹螺', '荔枝螺', '鼻管螺',
];
const MORE_CRUSTACEAN_NAMES = [
  '斑节虾', '竹节虾', '甜虾', '牡丹虾', '阿根廷红虾', '北极甜虾', '龙虾仔', '青龙虾', '花龙虾', '锦绣龙虾',
  '招潮蟹', '椰子蟹', '溪蟹', '石蟹', '珊瑚蟹',
];
const MORE_CEPHALOPOD_NAMES = ['蓝环章鱼', '长蛸', '短蛸', '鱿鱼仔', '柔鱼', '枪乌贼'];
const MORE_ECHINODERM_NAMES = ['蛇尾', '海苹果', '海地瓜', '马粪海胆'];
const MORE_JELLY_NAMES = ['海月水母', '霞水母', '僧帽水母'];
const MORE_WORM_NAMES = ['沙虫'];

const MORE_FISH = MORE_FISH_NAMES.map((name, i) => fish({
  id: `bd2-fish-${i}`,
  name,
  latin: 'Marine species',
  length: 0.28 + (i % 7) * 0.09,
  form: ['fusiform', 'deep', 'long', 'ribbon', 'flatfish', 'grouper'][i % 6],
  palette: morePalette[i % morePalette.length],
  pattern: morePattern[i % morePattern.length],
  tail: i % 5 === 0 ? 'round' : 'forked',
  school: moreSchool(),
  habitat: i % 3 === 0 ? '礁石缝隙' : '扩展浅水',
}));
const MORE_SHELLS = MORE_SHELL_NAMES.map((name, i) => shell({
  id: `bd2-shell-${i}`,
  name,
  latin: 'Marine species',
  length: 0.05 + (i % 5) * 0.035,
  form: ['clam', 'conch', 'whelk', 'spiral', 'spiralTall', 'slug'][i % 6],
  palette: ['shellBrown', 'shellCream', 'shellGreen', 'shellBlack'][i % 4],
  pattern: i % 2 ? 'growth' : 'spots',
  school: moreSchool(),
  habitat: '扩展贝床',
}));
const MORE_CRUSTACEANS = MORE_CRUSTACEAN_NAMES.map((name, i) => crustacean({
  id: `bd2-crustacean-${i}`,
  name,
  latin: 'Marine species',
  length: 0.14 + (i % 6) * 0.06,
  form: ['prawn', 'shrimp', 'crabBroad', 'crabSwim', 'crabLongLeg', 'crabRound', 'crabFlat', 'lobster'][i % 8],
  palette: ['shrimp', 'crabRed', 'crabBlue', 'crabBrown', 'prawnBlue'][i % 5],
  pattern: i % 2 ? 'mottle' : 'bands',
  school: moreSchool(),
  habitat: '扩展石缝',
}));
const MORE_CEPHALOPODS = MORE_CEPHALOPOD_NAMES.map((name, i) => cephalopod({
  id: `bd2-cephalopod-${i}`,
  name,
  latin: 'Marine species',
  length: 0.18 + i * 0.035,
  form: ['squid', 'cuttlefish', 'octopus'][i % 3],
  palette: ['cuttle', 'octopus'][i % 2],
  pattern: 'spots',
  school: moreSchool(),
  habitat: '扩展清水暗影',
}));
const MORE_ECHINODERMS = MORE_ECHINODERM_NAMES.map((name, i) => echinoderm({
  id: `bd2-echinoderm-${i}`,
  name,
  latin: 'Marine species',
  length: 0.09 + i * 0.035,
  form: ['starfish', 'seaCucumber', 'urchin', 'starfish'][i % 4],
  palette: ['starfish', 'cucumber', 'urchin'][i % 3],
  pattern: 'mottle',
  school: moreSchool(),
  habitat: '扩展沙底石砾',
}));
const MORE_JELLYFISH = MORE_JELLY_NAMES.map((name, i) => jellyfish({
  id: `bd2-jellyfish-${i}`,
  name,
  latin: 'Marine species',
  length: 0.24 + i * 0.12,
  form: i === 1 ? 'jellyLarge' : 'jelly',
  palette: 'jelly',
  school: moreSchool(),
  habitat: '扩展水面上层',
}));
const MORE_WORMS = MORE_WORM_NAMES.map((name, i) => worm({
  id: `bd2-worm-${i}`,
  name,
  latin: 'Marine species',
  length: 0.18,
  form: i === 0 ? 'worm' : 'sipunculid',
  palette: 'worm',
  pattern: 'segments',
  school: moreSchool(),
  habitat: '扩展潮间沙泥',
}));

export const BIODIVERSE_SPECIES = [
  ...FISH,
  ...MORE_FISH,
  ...BIVALVES,
  ...GASTROPODS,
  ...MORE_SHELLS,
  ...CRUSTACEANS,
  ...MORE_CRUSTACEANS,
  ...CEPHALOPODS,
  ...MORE_CEPHALOPODS,
  ...ECHINODERMS,
  ...MORE_ECHINODERMS,
  ...WORMS,
  ...MORE_WORMS,
  ...JELLYFISH,
  ...MORE_JELLYFISH,
];

if (BIODIVERSE_SPECIES.length !== 200) {
  throw new Error(`扩展海鲜应为 200 种，当前 ${BIODIVERSE_SPECIES.length} 种`);
}

export const BIODIVERSE_COUNTS = {
  fish: FISH.length + MORE_FISH.length,
  shell: BIVALVES.length + GASTROPODS.length + MORE_SHELLS.length,
  crustacean: CRUSTACEANS.length + MORE_CRUSTACEANS.length,
  cephalopod: CEPHALOPODS.length + MORE_CEPHALOPODS.length,
  echinoderm: ECHINODERMS.length + MORE_ECHINODERMS.length,
  worm: WORMS.length + MORE_WORMS.length,
  jellyfish: JELLYFISH.length + MORE_JELLYFISH.length,
};
