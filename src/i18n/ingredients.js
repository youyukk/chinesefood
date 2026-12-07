import { locale, localizeMethod } from './index.js';

const FISH = {
  bass: { zh: '鲈鱼', en: 'sea bass', ja: 'スズキ', ko: '농어', ar: 'سمك القاروص' },
  crucian: { zh: '鲫鱼', en: 'crucian carp', ja: 'フナ', ko: '붕어', ar: 'سمك الكارب' },
  bighead: { zh: '鳙鱼', en: 'bighead carp', ja: 'コクレン', ko: '큰머리 잉어', ar: 'كارب كبير الرأس' },
  shrimp: { zh: '大虾', en: 'prawn', ja: 'エビ', ko: '새우', ar: 'جمبري' },
  crab: { zh: '螃蟹', en: 'crab', ja: 'カニ', ko: '게', ar: 'سلطعون' },
  squid: { zh: '鱿鱼', en: 'squid', ja: 'イカ', ko: '오징어', ar: 'حبار' },
  scallop: { zh: '扇贝', en: 'scallop', ja: 'ホタテ', ko: '가리비', ar: 'إسكالوب' },
  clam: { zh: '花蛤', en: 'clam', ja: 'アサリ', ko: '바지락', ar: 'محار' },
  mantis: { zh: '皮皮虾', en: 'mantis shrimp', ja: 'シャコ', ko: '갯가재', ar: 'جمبري السرعوف' },
};
const FARM = {
  chicken: { zh: '鸡肉', en: 'chicken', ja: '鶏肉', ko: '닭고기', ar: 'دجاج' },
  duck: { zh: '鸭肉', en: 'duck', ja: '鴨肉', ko: '오리고기', ar: 'بط' },
  goose: { zh: '鹅肉', en: 'goose', ja: 'ガチョウ肉', ko: '거위고기', ar: 'أوز' },
  pigeon: { zh: '鸽子', en: 'pigeon', ja: '鳩', ko: '비둘기', ar: 'حمام' },
  cow: { zh: '牛肉', en: 'beef', ja: '牛肉', ko: '소고기', ar: 'لحم بقري' },
  sheep: { zh: '羊肉', en: 'mutton', ja: '羊肉', ko: '양고기', ar: 'لحم غنم' },
  pig: { zh: '猪肉', en: 'pork', ja: '豚肉', ko: '돼지고기', ar: 'لحم خنزير' },
  frog: { zh: '牛蛙', en: 'bullfrog', ja: '牛蛙', ko: '황소개구리', ar: 'ضفدع الثور' },
  rabbit: { zh: '兔肉', en: 'rabbit', ja: 'ウサギ肉', ko: '토끼고기', ar: 'أرنب' },
  egg: { zh: '鸡蛋', en: 'egg', ja: '卵', ko: '달걀', ar: 'بيض' },
  milk: { zh: '牛奶', en: 'milk', ja: '牛乳', ko: '우유', ar: 'حليب' },
};
const CROPS = {
  wheat: { zh: '小麦', en: 'wheat', ja: '小麦', ko: '밀', ar: 'قمح' },
  rice: { zh: '水稻', en: 'rice', ja: '米', ko: '쌀', ar: 'أرز' },
  corn: { zh: '玉米', en: 'corn', ja: 'トウモロコシ', ko: '옥수수', ar: 'ذرة' },
  sugarcane: { zh: '甘蔗', en: 'sugarcane', ja: 'サトウキビ', ko: '사탕수수', ar: 'قصب السكر' },
  garlic: { zh: '蒜', en: 'garlic', ja: 'ニンニク', ko: '마늘', ar: 'ثوم' },
  ginger: { zh: '姜', en: 'ginger', ja: 'ショウガ', ko: '생강', ar: 'زنجبيل' },
  scallion: { zh: '葱', en: 'scallion', ja: 'ネギ', ko: '파', ar: 'بصل أخضر' },
  soybean: { zh: '大豆', en: 'soybean', ja: '大豆', ko: '대두', ar: 'فول الصويا' },
  peanut: { zh: '花生', en: 'peanut', ja: 'ピーナッツ', ko: '땅콩', ar: 'فول سوداني' },
  chili: { zh: '辣椒', en: 'chili', ja: '唐辛子', ko: '고추', ar: 'فلفل حار' },
  radish: { zh: '萝卜', en: 'radish', ja: '大根', ko: '무', ar: 'فجل' },
  cabbage: { zh: '白菜', en: 'cabbage', ja: '白菜', ko: '배추', ar: 'ملفوف صيني' },
  'sweet-potato': { zh: '红薯', en: 'sweet potato', ja: 'サツマイモ', ko: '고구마', ar: 'بطاطا حلوة' },
  potato: { zh: '土豆', en: 'potato', ja: 'ジャガイモ', ko: '감자', ar: 'بطاطس' },
  sorghum: { zh: '高粱', en: 'sorghum', ja: 'モロコシ', ko: '수수', ar: 'ذرة رفيعة' },
  rapeseed: { zh: '油菜', en: 'rapeseed greens', ja: '菜の花', ko: '유채', ar: 'زيتونية' },
  sesame: { zh: '芝麻', en: 'sesame', ja: 'ゴマ', ko: '참깨', ar: 'سمسم' },
  taro: { zh: '芋头', en: 'taro', ja: '里芋', ko: '토란', ar: 'قلقاس' },
  tomato: { zh: '西红柿', en: 'tomato', ja: 'トマト', ko: '토마토', ar: 'طماطم' },
  apple: { zh: '苹果', en: 'apple', ja: 'リンゴ', ko: '사과', ar: 'تفاح' },
  pineapple: { zh: '凤梨', en: 'pineapple', ja: 'パイナップル', ko: '파인애플', ar: 'أناناس' },
  cucumber: { zh: '黄瓜', en: 'cucumber', ja: 'キュウリ', ko: '오이', ar: 'خيار' },
  eggplant: { zh: '茄子', en: 'eggplant', ja: 'ナス', ko: '가지', ar: 'باذنجان' },
  pumpkin: { zh: '南瓜', en: 'pumpkin', ja: 'カボチャ', ko: '단호박', ar: 'قرع' },
  'winter-melon': { zh: '冬瓜', en: 'winter melon', ja: '冬瓜', ko: '동아', ar: 'شمام شتوي' },
  loofah: { zh: '丝瓜', en: 'loofah', ja: 'ヘチマ', ko: '수세미', ar: 'لوف' },
  'bitter-melon': { zh: '苦瓜', en: 'bitter melon', ja: 'ゴーヤ', ko: '여주', ar: 'قرع مر' },
  'green-bean': { zh: '豆角', en: 'green beans', ja: 'サヤインゲン', ko: '강낭콩', ar: 'فاصوليا خضراء' },
  pea: { zh: '豌豆', en: 'peas', ja: 'エンドウ', ko: '완두콩', ar: 'بازلاء' },
  carrot: { zh: '胡萝卜', en: 'carrot', ja: 'ニンジン', ko: '당근', ar: 'جزر' },
  onion: { zh: '洋葱', en: 'onion', ja: 'タマネギ', ko: '양파', ar: 'بصل' },
  celery: { zh: '芹菜', en: 'celery', ja: 'セロリ', ko: '셀러리', ar: 'كرفس' },
  lettuce: { zh: '生菜', en: 'lettuce', ja: 'レタス', ko: '상추', ar: 'خس' },
  spinach: { zh: '菠菜', en: 'spinach', ja: 'ほうれん草', ko: '시금치', ar: 'سبانخ' },
  strawberry: { zh: '草莓', en: 'strawberry', ja: 'イチゴ', ko: '딸기', ar: 'فراولة' },
  grape: { zh: '葡萄', en: 'grape', ja: 'ブドウ', ko: '포도', ar: 'عنب' },
  pear: { zh: '梨', en: 'pear', ja: '梨', ko: '배', ar: 'كمثرى' },
  peach: { zh: '桃', en: 'peach', ja: '桃', ko: '복숭아', ar: 'خوخ' },
  bamboo: { zh: '竹笋', en: 'bamboo shoots', ja: 'タケノコ', ko: '죽순', ar: 'براعم الخيزران' },
  mushroom: { zh: '香菇', en: 'shiitake mushroom', ja: 'シイタケ', ko: '표고버섯', ar: 'فطر شيتاكي' },
};
const PANTRY = {
  ginger: { zh: '姜', en: 'ginger', ja: 'ショウガ', ko: '생강', ar: 'زنجبيل' },
  scallion: { zh: '葱', en: 'scallion', ja: 'ネギ', ko: '파', ar: 'بصل أخضر' },
  garlic: { zh: '蒜', en: 'garlic', ja: 'ニンニク', ko: '마늘', ar: 'ثوم' },
  chili: { zh: '辣椒', en: 'chili', ja: '唐辛子', ko: '고추', ar: 'فلفل حار' },
  'soy-sauce': { zh: '酱油', en: 'soy sauce', ja: '醤油', ko: '간장', ar: 'صلصة الصويا' },
  'cooking-wine': { zh: '料酒', en: 'cooking wine', ja: '料理酒', ko: '요리주', ar: 'نبيذ الطهي' },
  sugar: { zh: '糖', en: 'sugar', ja: '砂糖', ko: '설탕', ar: 'سكر' },
  vinegar: { zh: '醋', en: 'vinegar', ja: '酢', ko: '식초', ar: 'خل' },
  pepper: { zh: '花椒', en: 'Sichuan pepper', ja: '花椒', ko: '화자오', ar: 'فلفل سيتشوان' },
  starch: { zh: '生粉', en: 'starch', ja: '片栗粉', ko: '전분', ar: 'نشا' },
  'sesame-oil': { zh: '香油', en: 'sesame oil', ja: 'ごま油', ko: '참기름', ar: 'زيت السمسم' },
  'peanut-oil': { zh: '花生油', en: 'peanut oil', ja: 'ピーナッツ油', ko: '땅콩기름', ar: 'زيت الفول السوداني' },
};
const SOURCE = { fish: 'fish', farm: 'farmSource', field: 'fieldSource', pantry: 'pantry' };

function pick(entry) {
  if (!entry) return '';
  return entry[locale()] || entry.en || entry.zh;
}

export function ingredientLabel(ingredient) {
  if (!ingredient) return '';
  if (ingredient.key) {
    const [source, id] = ingredient.key.split(':');
    const table = source === 'fish' ? FISH : source === 'farm' ? FARM : source === 'field' ? CROPS : PANTRY;
    if (table[id]) return pick(table[id]);
  }
  const source = ingredient.source;
  const table = source === 'pond' ? FISH : source === 'farm' ? FARM : source === 'field' ? CROPS : PANTRY;
  if (table[ingredient.species || ingredient.animal || ingredient.crop || ingredient.pantry]) {
    return pick(table[ingredient.species || ingredient.animal || ingredient.crop || ingredient.pantry]);
  }
  return ingredient.name || '';
}

export function ingredientSourceLabel(source) {
  return SOURCE[source] ? t(SOURCE[source]) : '';
}

export function composedDishName(recipe) {
  if (locale() === 'zh') return recipe.name;
  const lang = locale();
  const method = localizeMethod(recipe.cookingMethod);
  const main = recipe.mainKey ? ingredientLabel({ key: recipe.mainKey }) : '';
  const crop = recipe.cropKeys?.[0] ? ingredientLabel({ key: `field:${recipe.cropKeys[0]}` }) : '';
  if (lang === 'en') return `${method} ${main || crop}${main && crop ? ` with ${crop}` : ''}`;
  if (lang === 'ja') return main ? `${main}${crop ? `と${crop}` : ''}の${method}` : `${crop}の${method}`;
  if (lang === 'ko') return `${main || crop} ${crop && main ? crop + ' ' : ''}${method}`;
  if (lang === 'ar') return `${main || crop} ${method}${main && crop ? ` مع ${crop}` : ''}`;
  return recipe.name;
}

export function localizedSteps(recipe) {
  if (locale() === 'zh') return recipe.steps;
  const main = recipe.mainKey ? ingredientLabel({ key: recipe.mainKey }) : '';
  const crop = recipe.cropKeys?.[0] ? ingredientLabel({ key: `field:${recipe.cropKeys[0]}` }) : '';
  const method = localizeMethod(recipe.cookingMethod);
  const lang = locale();
  const templates = {
    en: [
      `Prepare the ${main || crop} and cut the ${crop || 'vegetables'} into even pieces.`,
      `Heat the wok, add the aromatics, then add the ${main || crop} and ${method.toLowerCase()}.`,
      `Season, cook until the ingredients are tender and glossy, then plate.`,
    ],
    ja: [
      `${main || crop}を下ごしらえし、${crop || '野菜'}を食べやすい大きさに切る。`,
      `中華鍋を熱して香味野菜を炒め、${main || crop}を加えて${method}。`,
      `味を調え、全体になじんだら器に盛る。`,
    ],
    ko: [
      `${main || crop}을 손질하고 ${crop || '채소'}를 먹기 좋게 썬다.`,
      `웍을 달군 뒤 향신채를 볶고 ${main || crop}을 넣어 ${method}.`,
      `간을 맞추고 재료가 잘 어우러지면 그릇에 담는다.`,
    ],
    ar: [
      `جهّز ${main || crop} وقطّع ${crop || 'الخضار'} إلى قطع متساوية.`,
      `سخّن المقلاة، أضف البهارات ثم ${main || crop} واطهه ${method}.`,
      `تبّل المكونات واطهها حتى تنضج ثم قدّمها.`,
    ],
  };
  return templates[lang] || templates.en;
}

// 兼容某些静态 UI 的 t() 导入
import { t } from './index.js';
export { FISH, FARM, CROPS, PANTRY };

const UNITS = {
  '份': { en: 'portion', ja: '人前', ko: '인분', ar: 'حصة' },
  '根': { en: 'stalk', ja: '本', ko: '대', ar: 'عود' },
  '片': { en: 'slice', ja: '枚', ko: '장', ar: 'شريحة' },
  '只': { en: 'piece', ja: '匹', ko: '마리', ar: 'قطعة' },
  '尾': { en: 'fish', ja: '尾', ko: '마리', ar: 'سمكة' },
  '把': { en: 'bunch', ja: '束', ko: '단', ar: 'حزمة' },
  '碟': { en: 'dish', ja: '皿', ko: '접시', ar: 'طبق' },
  '段': { en: 'segment', ja: '節', ko: '토막', ar: 'قطعة' },
  '小把': { en: 'small bunch', ja: '小さじ束', ko: '작은 단', ar: 'حزمة صغيرة' },
};
const SEASONINGS = {
  '生抽': { en: 'light soy sauce', ja: '薄口醤油', ko: '맑은 간장', ar: 'صلصة صويا خفيفة' },
  '盐': { en: 'salt', ja: '塩', ko: '소금', ar: 'ملح' },
  '食用油': { en: 'cooking oil', ja: '食用油', ko: '식용유', ar: 'زيت طهي' },
  '蒸鱼豉油': { en: 'steamed-fish soy sauce', ja: '蒸し魚醤油', ko: '찜 생선 간장', ar: 'صلصة صويا للسمك' },
  '料酒': { en: 'cooking wine', ja: '料理酒', ko: '요리주', ar: 'نبيذ الطهي' },
  '白糖': { en: 'sugar', ja: '砂糖', ko: '설탕', ar: 'سكر' },
  '香醋': { en: 'aged vinegar', ja: '香酢', ko: '향초', ar: 'خل عتيق' },
  '辣椒': { en: 'chili', ja: '唐辛子', ko: '고추', ar: 'فلفل حار' },
  '豆瓣酱': { en: 'broad-bean paste', ja: '豆板醤', ko: '두반장', ar: 'معجون الفول' },
  '蚝油': { en: 'oyster sauce', ja: 'オイスターソース', ko: '굴소스', ar: 'صلصة المحار' },
};
export function unitLabel(unit) {
  if (!unit) return '';
  if (locale() === 'zh') return unit;
  return UNITS[unit]?.[locale()] || unit;
}
export function seasoningLabel(name) {
  if (locale() === 'zh') return name;
  return SEASONINGS[name]?.[locale()] || name;
}
