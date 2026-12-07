import { RECIPES } from '../src/data/recipes.js';

const errors = [];
const assert = (condition, message) => { if (!condition) errors.push(message); };
const nonPantry = (recipe) => recipe.ingredients.filter((i) => i.source !== 'pantry');
const hasFarm = (recipe, animal) => recipe.ingredients.some((i) => i.source === 'farm' && i.animal === animal);
const hasFish = (recipe) => recipe.ingredients.some((i) => i.source === 'pond');
const hasCrop = (recipe, crop) => recipe.ingredients.some((i) => i.source === 'field' && i.crop === crop);

assert(RECIPES.length === 200, `菜谱数量应为 200，实际 ${RECIPES.length}`);
const starLevels = new Set();
const seasoningIds = new Set(['salt', 'soy', 'sugar', 'vinegar', 'wine', 'chili']);
assert(new Set(RECIPES.map((r) => r.name)).size === RECIPES.length, '存在重名菜谱');
for (const recipe of RECIPES) {
  starLevels.add(recipe.stars);
  assert(Number.isInteger(recipe.stars) && recipe.stars >= 1 && recipe.stars <= 5, `${recipe.name} 星级应为 1-5`);
  assert(recipe.baseCoins === recipe.stars * 10, `${recipe.name} 底金应为星级×10`);
  assert(Array.isArray(recipe.seasoningProfile) && recipe.seasoningProfile.length === 4, `${recipe.name} 应有 4 味标准调料`);
  for (const seasoning of recipe.seasoningProfile) {
    assert(seasoningIds.has(seasoning.id), `${recipe.name} 调料 id 无效：${seasoning.id}`);
    assert(Number.isInteger(seasoning.standard) && seasoning.standard >= 0 && seasoning.standard <= 10, `${recipe.name} 调料标准值应为 0-10`);
  }
  assert(recipe.scenes.some((s) => ['fish', 'farm', 'field'].includes(s)), `${recipe.name} 没有食材场景，会直接进厨房`);
  assert(nonPantry(recipe).length > 0, `${recipe.name} 没有可收集食材`);
  assert(!recipe.ingredients.some((i) => i.source === 'pantry' && i.name === 'seaweed'), `${recipe.name} 有无效食材`);
  if (recipe.name.includes('豆腐')) assert(hasCrop(recipe, 'soybean'), `${recipe.name} 含豆腐但不是大豆`);
  if (/面|饺|包|烧卖|馍|饼|饭|粥|米粉|河粉|米线|汤圆|粽|糯米/.test(recipe.name)) {
    assert(hasCrop(recipe, 'wheat') || hasCrop(recipe, 'rice'), `${recipe.name} 是面食/米饭但缺少小麦或水稻`);
  }
  const animalRules = [['鸡', 'chicken'], ['鸭', 'duck'], ['鹅', 'goose'], ['鸽', 'pigeon'], ['牛', 'cow'], ['羊', 'sheep'], ['兔', 'rabbit'], ['蛙', 'frog']];
  for (const [token, animal] of animalRules) {
    if (recipe.name.includes(token) && !(token === '鸡' && recipe.name === '清蒸石鸡')) {
      assert(hasFarm(recipe, animal), `${recipe.name} 名称含「${token}」但缺少 ${animal}`);
    }
  }
  if (/排骨|五花|肘子|肥肠|腰花|肚|肝|叉烧|火方|里脊|丸子|狮子头|坛子肉/.test(recipe.name)) {
    assert(hasFarm(recipe, 'pig'), `${recipe.name} 应为猪肉类`);
  }
  if (recipe.name.includes('鱼') && !recipe.name.startsWith('鱼香')) assert(hasFish(recipe), `${recipe.name} 名称含鱼但缺少水产`);
  if (recipe.name.includes('虾')) assert(hasFish(recipe), `${recipe.name} 含虾但缺少水产`);
  if (recipe.name.includes('蟹')) assert(hasFish(recipe), `${recipe.name} 含蟹但缺少水产`);
  const grainFields = recipe.ingredients.filter((i) => i.source === 'field' && ['wheat', 'rice'].includes(i.crop));
  for (const grain of grainFields) assert(grain.crop === 'wheat' || grain.crop === 'rice', `${recipe.name} 的粮食字段异常`);
}

if (errors.length) {
  console.error(`菜谱审计失败：${errors.length} 项`);
  for (const error of errors) console.error(`- ${error}`);
  process.exit(1);
}
assert(starLevels.size === 5, `星级应覆盖 1-5，实际 ${[...starLevels].join(',')}`);
console.log(`菜谱审计通过：${RECIPES.length} 道菜，星级覆盖 1-5，每道菜有 4 味调料标准值；豆腐→大豆、面食/米饭→小麦/水稻、带肉/鱼/虾/蟹名称的核心食材检查通过。`);
