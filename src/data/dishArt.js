import { composedDishName } from '../i18n/ingredients.js';

/**
 * 每道菜的程序化插画。
 * 不依赖外部图片：按菜系、主料、配菜、做法和菜谱 id 生成一张 SVG 盘面，
 * 同一道菜每次进入保持同一张图，不同菜之间颜色、摆盘和配料形状不同。
 */

const INGREDIENT_COLORS = {
  bass: ['#aebfb8', '#7e958d', '#e7ddc5'],
  crucian: ['#b6a573', '#7c8358', '#efe0b7'],
  bighead: ['#8f9d93', '#5c716a', '#d8d0b9'],
  shrimp: ['#dc7a57', '#a94832', '#f6c4a2'],
  crab: ['#c2683e', '#873a27', '#edbb85'],
  squid: ['#e0b8aa', '#b27770', '#f8ddce'],
  scallop: ['#ddc99d', '#b08c5b', '#f5e7c8'],
  clam: ['#cdb68b', '#94794f', '#efe2c4'],
  mantis: ['#d59a7e', '#a8644d', '#f0cdb7'],
  chicken: ['#d6a765', '#a97238', '#f0d9a8'],
  duck: ['#a96743', '#7f452a', '#d5a278'],
  goose: ['#c7a178', '#8e6845', '#e7cdae'],
  pigeon: ['#8f6652', '#684538', '#c59c84'],
  cow: ['#8d4434', '#64281f', '#c47d66'],
  sheep: ['#a85b48', '#7b382b', '#d59a84'],
  pig: ['#c97a63', '#9b4e3d', '#e9b09a'],
  frog: ['#7d995e', '#536c3e', '#bfd09b'],
  rabbit: ['#c7ac91', '#96775c', '#ead9c6'],
  wheat: ['#d9bb6d', '#b58c3e', '#f1dfad'],
  rice: ['#eee4c8', '#c9b990', '#fff9e8'],
  corn: ['#e2bd4e', '#b4842d', '#f7df8d'],
  tomato: ['#c34d36', '#8e2c22', '#e98665'],
  pineapple: ['#d4ad42', '#a47623', '#f2d376'],
  potato: ['#cba56e', '#9b7444', '#e8cf9d'],
  eggplant: ['#6a426c', '#452a4b', '#9c6b9b'],
  cabbage: ['#c8d3ae', '#92a47b', '#eaf0d9'],
  cucumber: ['#6f9550', '#486c34', '#a9c785'],
  pumpkin: ['#ce8441', '#9c5624', '#edb777'],
  'green-bean': ['#6e9450', '#4e7238', '#a7c47d'],
  pea: ['#7fa05a', '#5b7d3e', '#bbd08f'],
  carrot: ['#c97d3d', '#974f23', '#eab481'],
  onion: ['#d2b18b', '#a27d56', '#efd9bd'],
  celery: ['#7b9b5b', '#56733f', '#b7cc97'],
  lettuce: ['#8fab68', '#648345', '#c2d6a0'],
  spinach: ['#557f48', '#385f30', '#8fb47a'],
  chili: ['#c14a35', '#8e291f', '#eb7f63'],
  garlic: ['#ded5bb', '#b4a78a', '#f5efe1'],
  ginger: ['#c1a574', '#947743', '#e4d1a9'],
  scallion: ['#6f9a53', '#4b7138', '#b2ca8c'],
  peanut: ['#c29457', '#946730', '#ecc58f'],
  soybean: ['#e7ddc2', '#b8aa86', '#f8f0dc'],
  radish: ['#e4dbc5', '#bfb294', '#f7f0df'],
  'sweet-potato': ['#c27f50', '#94512b', '#e6b78b'],
  taro: ['#9aaa85', '#74845e', '#cbd6b9'],
  sesame: ['#cfbc8c', '#a28a5c', '#efe1bf'],
  apple: ['#b94d3d', '#8b2d25', '#e88a72'],
  grape: ['#79567f', '#52345a', '#b28bae'],
  pear: ['#c9c47b', '#9b9651', '#ece8b2'],
  peach: ['#cf837d', '#9d554f', '#f2b6ae'],
  bamboo: ['#8faf6b', '#5f7c43', '#c9dcae'],
  mushroom: ['#9b6d4f', '#68452f', '#d9b596'],
  strawberry: ['#b9434e', '#8c2734', '#e77d85'],
  'winter-melon': ['#a7b79b', '#7e9074', '#d4dfc8'],
  loofah: ['#6e975a', '#4c703e', '#aacb91'],
  'bitter-melon': ['#6f9956', '#4c723a', '#accb8d'],
  rapeseed: ['#9eaf55', '#758434', '#d2dc93'],
  sugarcane: ['#b7a66a', '#8e7a43', '#ded3a8'],
  sorghum: ['#a55a42', '#7b3928', '#d29578'],
  DEFAULT: ['#b8864e', '#82552f', '#e1bd8e'],
};

const CUISINE_BG = {
  '川菜': ['#3a160f', '#7a2f1d', '#b9572f'],
  '鲁菜': ['#2f2417', '#6f5733', '#b58a4d'],
  '粤菜': ['#20312b', '#4d6b5a', '#b79a68'],
  '苏菜': ['#35251f', '#755044', '#c79a72'],
  '浙菜': ['#1e2f2a', '#49645a', '#a8a679'],
  '闽菜': ['#33231d', '#724936', '#c3885e'],
  '湘菜': ['#3a1510', '#852c1e', '#c64c2e'],
  '徽菜': ['#262b20', '#596045', '#a89a6a'],
  '网红菜': ['#362018', '#7a4731', '#d08a52'],
};

function hash(text) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function rng(seed) {
  let state = seed >>> 0;
  return () => {
    state ^= state << 13; state >>>= 0;
    state ^= state >>> 17; state >>>= 0;
    state ^= state << 5; state >>>= 0;
    return state / 4294967296;
  };
}

function colorFor(key) {
  if (!key) return INGREDIENT_COLORS.DEFAULT;
  const id = key.split(':')[1] || key;
  return INGREDIENT_COLORS[id] || INGREDIENT_COLORS.DEFAULT;
}

function svgCircle(cx, cy, r, fill, opacity = 1, extra = '') {
  return `<circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r.toFixed(1)}" fill="${fill}" opacity="${opacity}" ${extra}/>`;
}

function svgEllipse(cx, cy, rx, ry, fill, opacity = 1, extra = '') {
  return `<ellipse cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" rx="${rx.toFixed(1)}" ry="${ry.toFixed(1)}" fill="${fill}" opacity="${opacity}" ${extra}/>`;
}

function steam(x, y, id, opacity = 0.28) {
  return `<path d="M${x} ${y} C${x - 20} ${y - 28}, ${x + 24} ${y - 44}, ${x - 4} ${y - 74} C${x - 22} ${y - 96}, ${x + 10} ${y - 116}, ${x - 6} ${y - 146}" fill="none" stroke="url(#steamGrad${id})" stroke-width="10" stroke-linecap="round" opacity="${opacity}" filter="url(#blur${id})"/>`;
}

function foodShape(kind, x, y, scale, colors, rotation, id) {
  const [main, dark, light] = colors;
  if (kind === 'fish') {
    return `<g transform="translate(${x} ${y}) rotate(${rotation}) scale(${scale})">
      <path d="M-58 0 C-34 -34, 22 -38, 60 0 C22 38, -34 34, -58 0 Z" fill="${main}" stroke="${dark}" stroke-width="2"/>
      <path d="M58 0 L94 -26 L88 0 L94 26 Z" fill="${dark}" opacity=".9"/>
      ${svgCircle(-20, -8, 3, '#24211b')}
      <path d="M-30 8 C-8 22, 22 18, 42 4" fill="none" stroke="${light}" stroke-width="4" opacity=".55"/>
    </g>`;
  }
  if (kind === 'shrimp') {
    return `<g transform="translate(${x} ${y}) rotate(${rotation}) scale(${scale})">
      <path d="M-55 10 C-24 -35, 34 -34, 58 4 C32 -8, -6 -4, -32 16 C-46 24, -58 20, -55 10 Z" fill="${main}" stroke="${dark}" stroke-width="2"/>
      ${svgCircle(56, 3, 5, dark)}${svgCircle(-52, 8, 3, dark)}
    </g>`;
  }
  if (kind === 'crab') {
    return `<g transform="translate(${x} ${y}) rotate(${rotation}) scale(${scale})">
      ${svgEllipse(0, 2, 42, 29, main, 1, `stroke="${dark}" stroke-width="2"`)}
      <path d="M-38 -4 C-72 -30, -82 -6, -58 12 M38 -4 C72 -30, 82 -6, 58 12" fill="none" stroke="${dark}" stroke-width="8" stroke-linecap="round"/>
      ${svgCircle(-18, -6, 4, dark)}${svgCircle(18, -6, 4, dark)}
    </g>`;
  }
  if (kind === 'shell') {
    return `<g transform="translate(${x} ${y}) rotate(${rotation}) scale(${scale})">
      <path d="M0 -42 C42 -42 58 -6 42 20 C22 48 -22 48 -42 20 C-58 -6 -42 -42 0 -42 Z" fill="${main}" stroke="${dark}" stroke-width="2"/>
      <path d="M0 -38 L-26 20 M0 -38 L0 28 M0 -38 L26 20" stroke="${light}" stroke-width="3" opacity=".65"/>
    </g>`;
  }
  if (kind === 'leaf') {
    return `<g transform="translate(${x} ${y}) rotate(${rotation}) scale(${scale})">
      <path d="M0 0 C-36 -18, -52 -52, -8 -60 C34 -54, 38 -22, 0 0 Z" fill="${main}"/>
      <path d="M-2 -4 C-4 -26, 2 -44, 8 -52" fill="none" stroke="${dark}" stroke-width="2" opacity=".55"/>
    </g>`;
  }
  if (kind === 'ring') {
    return `<g transform="translate(${x} ${y}) rotate(${rotation}) scale(${scale})">
      <circle cx="0" cy="0" r="28" fill="none" stroke="${main}" stroke-width="12"/>
      <circle cx="0" cy="0" r="28" fill="none" stroke="${light}" stroke-width="3" opacity=".5"/>
    </g>`;
  }
  if (kind === 'noodle') {
    return `<g transform="translate(${x} ${y}) rotate(${rotation}) scale(${scale})">
      <path d="M-80 -16 C-40 -44, 16 8, 64 -20 M-78 2 C-34 -24, 10 22, 68 -4 M-70 20 C-22 -2, 20 34, 64 14" fill="none" stroke="${main}" stroke-width="9" stroke-linecap="round"/>
      <path d="M-78 2 C-34 -24, 10 22, 68 -4" fill="none" stroke="${light}" stroke-width="2" opacity=".6"/>
    </g>`;
  }
  // 块状主料/配菜
  return `<g transform="translate(${x} ${y}) rotate(${rotation}) scale(${scale})">
    <path d="M-34 -24 L18 -32 L38 -8 L24 28 L-26 32 L-42 4 Z" fill="${main}" stroke="${dark}" stroke-width="2"/>
    <path d="M-20 -16 L12 -20 L22 -4" fill="none" stroke="${light}" stroke-width="5" opacity=".55" stroke-linecap="round"/>
  </g>`;
}

function mainKind(recipe) {
  const key = recipe.mainKey || recipe.ingredients?.find((i) => i.source !== 'pantry')?.key || '';
  const id = key.split(':')[1] || '';
  if (['bass', 'crucian', 'bighead'].includes(id)) return { kind: 'fish', colors: colorFor(key) };
  if (id === 'shrimp') return { kind: 'shrimp', colors: colorFor(key) };
  if (id === 'crab') return { kind: 'crab', colors: colorFor(key) };
  if (['scallop', 'clam'].includes(id)) return { kind: 'shell', colors: colorFor(key) };
  if (id === 'squid') return { kind: 'ring', colors: colorFor(key) };
  if (id === 'mantis') return { kind: 'shrimp', colors: colorFor(key) };
  if (['wheat'].includes(id)) return { kind: 'noodle', colors: colorFor(key) };
  if (['rice'].includes(id)) return { kind: 'rice', colors: colorFor(key) };
  if (['cabbage', 'lettuce', 'spinach', 'celery', 'green-bean', 'pea', 'loofah', 'bitter-melon'].includes(id)) return { kind: 'leaf', colors: colorFor(key) };
  return { kind: 'chunk', colors: colorFor(key) };
}

export function dishSvg(recipe) {
  const seed = hash(recipe.id || recipe.name || 'dish');
  const rand = rng(seed);
  const [bg0, bg1, accent] = CUISINE_BG[recipe.cuisine] || CUISINE_BG['网红菜'];
  const main = mainKind(recipe);
  const cropKeys = recipe.cropKeys?.length ? recipe.cropKeys : (recipe.ingredients || []).filter((i) => i.source === 'field').map((i) => i.crop).filter(Boolean);
  const crop = cropKeys[0] ? `field:${cropKeys[0]}` : null;
  const cropColors = colorFor(crop);
  const isSoup = ['煮', '炖', '煲'].includes(recipe.cookingMethod) || /汤|羹|粥|面|粉/.test(recipe.name || '');
  const isSteam = recipe.cookingMethod === '蒸' || recipe.cookingMethod === '清蒸';
  const isCold = recipe.cookingMethod === '凉拌' || recipe.cookingMethod === '拌';
  const spicy = ['川菜', '湘菜'].includes(recipe.cuisine) || (recipe.ingredients || []).some((i) => i.crop === 'chili');
  const sauce = spicy ? '#9f3823' : ['鲁菜', '苏菜', '徽菜'].includes(recipe.cuisine) ? '#80502d' : ['浙菜', '闽菜'].includes(recipe.cuisine) ? '#6c7d4a' : '#b77b3f';
  const id = seed % 100000;
  const cx = 400; const cy = isSoup ? 330 : 318;
  const rx = isSoup ? 245 : 282; const ry = isSoup ? 120 : 172;
  const pieces = [];
  // 主料：一块大的或几块小的
  if (main.kind === 'fish' && isSteam) {
    pieces.push(foodShape('fish', cx, cy - 4, 1.45, main.colors, 0, id));
  } else if (main.kind === 'fish') {
    pieces.push(foodShape('fish', cx - 20, cy - 6, 1.0, main.colors, (rand() - 0.5) * 24, id));
    pieces.push(foodShape('chunk', cx + 150, cy + 36, 0.55, cropColors, 20, id));
  } else {
    if (main.kind === 'chunk') pieces.push(foodShape('chunk', cx - 8, cy + 4, 1.15, main.colors, (rand() - 0.5) * 30, id));
    const count = 6 + Math.floor(rand() * 4);
    for (let i = 0; i < count; i += 1) {
      const a = rand() * Math.PI * 2;
      const rr = Math.sqrt(rand()) * (isSoup ? 150 : 172);
      pieces.push(foodShape(main.kind, cx + Math.cos(a) * rr * 1.16, cy + Math.sin(a) * rr * 0.64, 0.58 + rand() * 0.44, main.colors, (rand() - 0.5) * 80, id));
    }
  }
  // 配菜
  const crops = crop ? Math.max(6, 8 + Math.floor(rand() * 6)) : 0;
  for (let i = 0; i < crops; i += 1) {
    const a = rand() * Math.PI * 2;
    const rr = Math.sqrt(rand()) * (isSoup ? 168 : 196);
    const leaf = ['cabbage', 'lettuce', 'spinach', 'celery', 'green-bean', 'pea', 'loofah', 'bitter-melon'].includes((crop || '').split(':')[1]);
    pieces.push(foodShape(leaf ? 'leaf' : 'chunk', cx + Math.cos(a) * rr * 1.26, cy + Math.sin(a) * rr * 0.68, 0.4 + rand() * 0.4, cropColors, (rand() - 0.5) * 120, id));
  }
  // 辣椒/葱花/芝麻
  const garnish = [];
  const garnishCount = 16 + Math.floor(rand() * 12);
  for (let i = 0; i < garnishCount; i += 1) {
    const a = rand() * Math.PI * 2;
    const rr = Math.sqrt(rand()) * (isSoup ? 185 : 220);
    const x = cx + Math.cos(a) * rr * 1.2;
    const y = cy + Math.sin(a) * rr * 0.72;
    const kind = rand();
    if (kind < 0.35) garnish.push(svgEllipse(x, y, 5 + rand() * 8, 2 + rand() * 3, '#c74631', 0.92, `transform="rotate(${rand() * 180} ${x} ${y})"`));
    else if (kind < 0.75) garnish.push(svgCircle(x, y, 2.4 + rand() * 3, '#8fb46c', 0.9));
    else garnish.push(svgCircle(x, y, 1.6 + rand() * 2, '#f0dfae', 0.8));
  }
  const bowl = isSoup
    ? `<ellipse cx="${cx}" cy="${cy + 62}" rx="${rx + 28}" ry="${ry + 42}" fill="#17110d" opacity=".45"/>
       <path d="M${cx - rx - 22} ${cy - 36} C${cx - rx + 20} ${cy + 210}, ${cx + rx - 20} ${cy + 210}, ${cx + rx + 22} ${cy - 36} Z" fill="url(#bowl${id})" stroke="#2e2118" stroke-width="3"/>
       <ellipse cx="${cx}" cy="${cy - 34}" rx="${rx + 14}" ry="${ry - 28}" fill="#30231a"/>
       <ellipse cx="${cx}" cy="${cy - 30}" rx="${rx}" ry="${ry - 40}" fill="url(#broth${id})"/>`
    : `<ellipse cx="${cx}" cy="${cy + 84}" rx="${rx + 34}" ry="${ry + 24}" fill="#100b08" opacity=".5"/>
       <ellipse cx="${cx}" cy="${cy + 18}" rx="${rx + 48}" ry="${ry + 38}" fill="#e4d5b8"/>
       <ellipse cx="${cx}" cy="${cy + 8}" rx="${rx + 30}" ry="${ry + 24}" fill="#f6edd9"/>
       <ellipse cx="${cx}" cy="${cy + 2}" rx="${rx}" ry="${ry}" fill="#d9c6a2" opacity=".45"/>`;
  const sauceBed = isSoup ? '' : `<ellipse cx="${cx}" cy="${cy + 8}" rx="205" ry="112" fill="${sauce}" opacity=".36" filter="url(#soft${id})"/>
       <ellipse cx="${cx}" cy="${cy + 2}" rx="178" ry="92" fill="${main.colors[0]}" opacity=".17"/>
       <ellipse cx="${cx}" cy="${cy + 18}" rx="150" ry="72" fill="${sauce}" opacity=".22"/>`;
  const steamMarks = (!isCold) ? steam(300, 170, id, 0.22) + steam(410, 190, id, 0.18) + steam(520, 165, id, 0.2) : '';
  const gloss = `<path d="M${cx - 180} ${cy - 20} C${cx - 120} ${cy - 80}, ${cx + 80} ${cy - 92}, ${cx + 190} ${cy - 16}" fill="none" stroke="#fff8e8" stroke-width="5" opacity=".35" stroke-linecap="round"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="560" viewBox="0 0 800 560" role="img">
    <defs>
      <radialGradient id="bg${id}" cx="50%" cy="38%" r="84%">
        <stop offset="0" stop-color="${bg1}"/><stop offset=".6" stop-color="${bg0}"/><stop offset="1" stop-color="#160e0a"/>
      </radialGradient>
      <linearGradient id="bowl${id}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#f3e7cf"/><stop offset=".5" stop-color="#d9c7a6"/><stop offset="1" stop-color="#8e7352"/>
      </linearGradient>
      <radialGradient id="broth${id}" cx="48%" cy="36%" r="68%">
        <stop offset="0" stop-color="${accent}" stop-opacity=".92"/><stop offset="1" stop-color="${bg0}"/>
      </radialGradient>
      <linearGradient id="steamGrad${id}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stop-color="#fff8e8" stop-opacity="0"/><stop offset=".5" stop-color="#fff8e8"/><stop offset="1" stop-color="#fff8e8" stop-opacity="0"/>
      </linearGradient>
      <filter id="blur${id}"><feGaussianBlur stdDeviation="7"/></filter>
      <filter id="soft${id}"><feGaussianBlur stdDeviation="22"/></filter>
    </defs>
    <rect width="800" height="560" fill="url(#bg${id})"/>
    <path d="M0 440 C180 414, 620 414, 800 440 L800 560 L0 560 Z" fill="#16100c" opacity=".35"/>
    <g opacity=".14" stroke="#f5e8ce" stroke-width="2">
      <path d="M40 100 C150 80, 190 140, 300 116"/><path d="M520 70 C610 50, 690 90, 760 72"/>
      <path d="M90 484 C200 462, 260 502, 390 486"/>
    </g>
    ${bowl}
    ${sauceBed}
    <g>${pieces.join('')}</g>
    ${gloss}
    ${garnish.join('')}
    ${steamMarks}
    <g transform="translate(684 474)">
      <circle r="34" fill="#20150f" opacity=".8" stroke="${accent}" stroke-width="2"/>
      <circle r="27" fill="none" stroke="#f1dfba" stroke-width="1" opacity=".55"/>
    </g>
    <g opacity=".78">
      <path d="M48 460 L176 414" stroke="#d1b27b" stroke-width="5" stroke-linecap="round"/>
      <path d="M62 476 L190 430" stroke="#b28d58" stroke-width="3" stroke-linecap="round"/>
      <path d="M48 460 C70 484, 96 492, 116 488" fill="none" stroke="#e4c998" stroke-width="3"/>
    </g>
    <g transform="translate(690 486)">
      <circle r="38" fill="#1d130e" opacity=".82" stroke="${accent}" stroke-width="2"/>
      <circle r="30" fill="none" stroke="#f1dfba" stroke-width="1" opacity=".5"/>
      <text x="0" y="11" text-anchor="middle" font-family="Songti SC,STSong,serif" font-size="30" fill="#f1dfba" opacity=".88">${(recipe.name || '膳').slice(0, 1)}</text>
    </g>
  </svg>`;
}

const cache = new Map();
export function dishImageSrc(recipe) {
  if (!recipe) return '';
  const key = recipe.id || recipe.name;
  if (cache.has(key)) return cache.get(key);
  const src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(dishSvg(recipe))}`;
  cache.set(key, src);
  return src;
}

export function dishImageAlt(recipe) {
  return composedDishName(recipe) || recipe?.name || '';
}

export function dishImage(recipe, className = 'dish-art-img') {
  if (!recipe) return '';
  return `<img class="${className}" src="${dishImageSrc(recipe)}" alt="${dishImageAlt(recipe).replaceAll('"', '&quot;')}" loading="lazy" />`;
}
