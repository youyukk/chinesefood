# -*- coding: utf-8 -*-
from pathlib import Path
import hashlib
cuisines = {
"川菜": ["麻婆豆腐","回锅肉","宫保鸡丁","水煮鱼","水煮牛肉","夫妻肺片","鱼香肉丝","辣子鸡","口水鸡","蒜泥白肉","酸菜鱼","毛血旺","干煸四季豆","灯影牛肉","陈皮兔丁","泡椒凤爪","豆瓣鲫鱼","香辣蟹","麻辣香锅","开水白菜","甜皮鸭","冷吃兔","干锅肥肠","樟茶鸭"],
"鲁菜": ["葱烧海参","九转大肠","糖醋鲤鱼","德州扒鸡","扒肘子","油焖大虾","糟熘鱼片","四喜丸子","把子肉","奶汤蒲菜","锅塌豆腐","爆炒腰花","芫爆肚丝","清蒸加吉鱼","醋椒鱼","红烧大虾","黄焖鸡块","山东酥肉","油爆双脆","芙蓉鸡片","三不粘","蜜汁山药","布袋鸡","糖醋里脊"],
"粤菜": ["白切鸡","烧鹅","蜜汁叉烧","清蒸石斑鱼","蒜蓉蒸扇贝","豉汁蒸排骨","干炒牛河","艇仔粥","肠粉","虾饺","烧卖","咕噜肉","菠萝咕噜肉","白灼虾","避风塘炒蟹","椒盐濑尿虾","豆豉鲮鱼油麦菜","菠萝包","杨枝甘露","双皮奶","煲仔饭","盐焗鸡","蚝油生菜","叉烧包"],
"苏菜": ["松鼠鳜鱼","响油鳝糊","清炖狮子头","盐水鸭","南京板鸭","叫花鸡","大煮干丝","文思豆腐","东坡肉","无锡排骨","蟹粉狮子头","太湖银鱼炒蛋","白袍虾仁","蟹粉豆腐","碧螺虾仁","莼菜银鱼羹","清蒸大闸蟹","苏式熏鱼","蜜汁火方","母油船鸭","雪花蟹斗","翡翠虾仁","卤鸭","青菜狮子头"],
"浙菜": ["西湖醋鱼","龙井虾仁","叫花童鸡","宋嫂鱼羹","干菜焖肉","三鲜汤","雪菜大黄鱼","油焖春笋","西湖莼菜汤","荷叶粉蒸肉","宁波汤圆","绍兴醉鸡","酱鸭","清汤越鸡","糟烩鞭笋","生爆鳝片","冰糖甲鱼","绍兴臭豆腐","杭椒牛柳","笋干老鸭煲","梅干菜扣肉","醉虾","鱼头豆腐","东坡肘子"],
"闽菜": ["佛跳墙","荔枝肉","醉排骨","海蛎煎","沙茶面","太平燕","七星鱼丸","扁肉燕","沙县拌面","红糟鸡","醉糟鸡","糟菜炒粉","鸡汤汆海蚌","白炒龙虾","八宝红鲟饭","芋泥","南煎肝","蒜香排骨","清蒸加力鱼","佛手排骨","白斩河田鸡","炝糟鸡丝","白灼章鱼","荔枝虾球"],
"湘菜": ["剁椒鱼头","辣椒炒肉","小炒黄牛肉","外婆菜炒蛋","毛氏红烧肉","腊味合蒸","农家小炒肉","血鸭","东安子鸡","子姜鸭","酸辣鸡杂","干锅茶树菇","香辣虾","臭豆腐","糖油粑粑","口味虾","湘西酸肉","擂辣椒皮蛋","紫苏煎黄瓜","剁椒蒸鱼","板栗烧鸡","麻辣子鸡","湘西外婆菜","湘西腊肉"],
"徽菜": ["臭鳜鱼","毛豆腐","徽州一品锅","黄山炖鸽","问政山笋","火腿炖甲鱼","红烧臭鳜鱼","徽州刀板香","李鸿章大杂烩","方腊鱼","鱼咬羊","中和汤","蜜汁红芋","清蒸石鸡","徽州圆子","糯米圆子","笋干烧肉","绩溪炒粉丝","徽州蒸鸡","红烧划水","砂锅鸭","腊肉炒蕨菜","徽州包袱饺","火腿烧冬笋"],
"网红菜": ["螺蛳粉","麻辣烫","椰子鸡","生腌虾","脆皮五花肉","芝士焗龙虾","榴莲鸡煲","泰式柠檬凤爪"],
}
assert sum(len(v) for v in cuisines.values()) == 200
names=[n for v in cuisines.values() for n in v]
assert len(set(names))==200, (len(set(names)), [n for n in names if names.count(n)>1])

fish = [('bass','鲈鱼'),('crucian','鲫鱼'),('bighead','鳙鱼'),('shrimp','大虾'),('crab','螃蟹'),('squid','鱿鱼'),('scallop','扇贝'),('clam','花蛤'),('mantis','皮皮虾')]
farm = [('chicken','鸡肉'),('duck','鸭肉'),('goose','鹅肉'),('pigeon','鸽子'),('cow','牛肉'),('sheep','羊肉'),('pig','猪肉'),('frog','牛蛙'),('rabbit','兔肉')]
crops = [('wheat','小麦'),('rice','水稻'),('corn','玉米'),('sugarcane','甘蔗'),('garlic','蒜'),('ginger','姜'),('scallion','葱'),('soybean','大豆'),('peanut','花生'),('chili','辣椒'),('radish','萝卜'),('cabbage','白菜'),('sweet-potato','红薯'),('potato','土豆'),('sorghum','高粱'),('rapeseed','油菜'),('sesame','芝麻'),('taro','芋头'),('tomato','西红柿'),('apple','苹果'),('pineapple','凤梨'),('cucumber','黄瓜'),('eggplant','茄子'),('pumpkin','南瓜'),('winter-melon','冬瓜'),('loofah','丝瓜'),('bitter-melon','苦瓜'),('green-bean','豆角'),('pea','豌豆'),('carrot','胡萝卜'),('onion','洋葱'),('celery','芹菜'),('lettuce','生菜'),('spinach','菠菜'),('strawberry','草莓'),('grape','葡萄'),('pear','梨'),('peach','桃'),('bamboo','竹笋'),('mushroom','香菇')]
fish_map=dict(fish); farm_map=dict(farm); crop_map=dict(crops)
# explicit crop hints by keyword, longest first
crop_hints = [
 ('西红柿','tomato'),('番茄','tomato'),('菠萝','pineapple'),('凤梨','pineapple'),('土豆','potato'),('茄子','eggplant'),('白菜','cabbage'),('豆腐','soybean'),('毛豆','soybean'),('豆干','soybean'),('豆角','green-bean'),('四季豆','green-bean'),('豌豆','pea'),('黄瓜','cucumber'),('南瓜','pumpkin'),('冬瓜','winter-melon'),('丝瓜','loofah'),('苦瓜','bitter-melon'),('胡萝卜','carrot'),('萝卜','radish'),('洋葱','onion'),('芹菜','celery'),('生菜','lettuce'),('菠菜','spinach'),('草莓','strawberry'),('葡萄','grape'),('梨','pear'),('桃','peach'),('苹果','apple'),('玉米','corn'),('小麦','wheat'),('面','wheat'),('米粉','rice'),('米饭','rice'),('米','rice'),('饭','rice'),('粥','rice'),('粉','rice'),('甘蔗','sugarcane'),('蒜','garlic'),('姜','ginger'),('葱','scallion'),('花生','peanut'),('辣椒','chili'),('青椒','chili'),('杭椒','chili'),('剁椒','chili'),('花椒','pepper'),('芝麻','sesame'),('高粱','sorghum'),('油菜','rapeseed'),('芋','taro'),('红薯','sweet-potato'),('地瓜','sweet-potato'),('笋','radish'),('蕨菜','spinach'),('茶树菇','cabbage'),('莲藕','radish'),('海带','spinach'),('紫苏','spinach'),('栗','taro'),('山药','taro')]
# explicit protein hints (order matters)
protein_hints = [
 ('大闸蟹','crab'),('龙虾','crab'),('濑尿虾','mantis'),('皮皮虾','mantis'),('虾','shrimp'),('蟹','crab'),('鱿鱼','squid'),('扇贝','scallop'),('海蚌','clam'),('花蛤','clam'),('蛤','clam'),('蛎','clam'),('螺','clam'),('鲍','scallop'),('海参','scallop'),('鱼','bass'),('鳝','bass'),('甲鱼','bass'),('鳜','bass'),('鲈','bass'),('鲫','crucian'),('鳙','bighead'),('鲤','bass'),('黄鱼','bass'),('银鱼','bass'),('鲟','bass'),('章鱼','squid'),
 ('鸡','chicken'),('鸭','duck'),('鹅','goose'),('鸽','pigeon'),('牛','cow'),('羊','sheep'),('猪','pig'),('排骨','pig'),('五花','pig'),('肘子','pig'),('肥肠','pig'),('腰花','pig'),('肝','pig'),('血','pig'),('肉','pig'),('蛙','frog'),('兔','rabbit'),('蛋','chicken'),('牛奶','cow'),('奶','cow'),
]
# special override where name contains flavor words rather than protein
special = {
 '鱼香肉丝':('pig',None), '鱼香茄子':('pig',None), '蟹粉狮子头':('crab','pig'), '蟹粉豆腐':('crab',None),
 '鱼咬羊':('bass','sheep'), '佛跳墙':('scallop','chicken'), '荔枝肉':('pig',None), '荔枝虾球':('shrimp',None),
 '杨枝甘露':(None,None), '菠萝包':(None,None), '双皮奶':('cow',None), '糖油粑粑':(None,None),
 '宁波汤圆':(None,None), '三不粘':('chicken',None), '蜜汁山药':(None,None), '芋泥':(None,None),
 '文思豆腐':(None,None), '毛豆腐':(None,None), '臭豆腐':(None,None), '绍兴臭豆腐':(None,None),
 '开水白菜':(None,None), '干煸四季豆':(None,None), '油焖春笋':(None,None), '西湖莼菜汤':(None,None),
 '奶汤蒲菜':(None,None), '大煮干丝':(None,None), '青菜狮子头':('pig',None), '螺蛳粉':('clam',None),
 '麻辣烫':(None,None), '生腌虾':('shrimp',None), '芝士焗龙虾':('crab',None), '泰式柠檬凤爪':('chicken',None),
}
method_map=[('清蒸','清蒸'),('蒸','清蒸'),('红烧','红烧'),('烧','红烧'),('焖','焖'),('炖','炖'),('煲','炖'),('烤','烤'),('炸','炸'),('拌','凉拌'),('卤','卤'),('煎','煎'),('炒','爆炒'),('爆','爆炒'),('煮','煮'),('汤','煮'),('羹','煮'),('面','煮'),('粉','煮'),('粥','煮'),('饭','煲'),('饺','蒸'),('包','蒸'),('烧卖','蒸')]
# 菜品级食材校正：覆盖纯关键词推断，避免“臭豆腐→萝卜”这类明显错配。
# (主料, 额外主料, 配菜, 主料显示名可选)
profiles = {
 '麻婆豆腐': (None,None,'soybean',None),
 '回锅肉': ('pig',None,'cabbage',None),
 '宫保鸡丁': ('chicken',None,'peanut',None),
 '水煮鱼': ('bass',None,'cabbage',None),
 '水煮牛肉': ('cow',None,'cabbage',None),
 '夫妻肺片': ('cow',None,'chili',None),
 '鱼香肉丝': ('pig',None,'carrot',None),
 '辣子鸡': ('chicken',None,'chili',None),
 '口水鸡': ('chicken',None,'chili',None),
 '蒜泥白肉': ('pig',None,'garlic',None),
 '酸菜鱼': ('bass',None,'cabbage',None),
 '毛血旺': ('pig',None,'cabbage',None),
 '干煸四季豆': (None,None,'green-bean',None),
 '灯影牛肉': ('cow',None,None,None),
 '陈皮兔丁': ('rabbit',None,'chili',None),
 '泡椒凤爪': ('chicken',None,'chili',None),
 '豆瓣鲫鱼': ('crucian',None,None,None),
 '麻辣香锅': ('chicken',None,'cabbage',None),
 '开水白菜': (None,None,'cabbage',None),
 '甜皮鸭': ('duck',None,None,None),
 '九转大肠': ('pig',None,None,None),
 '四喜丸子': ('pig',None,None,None),
 '奶汤蒲菜': (None,None,'lettuce',None),
 '芫爆肚丝': ('pig',None,'spinach',None),
 '油爆双脆': ('pig',None,None,None),
 '三不粘': ('chicken',None,None,'鸡蛋'),
 '蜜汁山药': (None,None,'taro',None),
 '糖醋里脊': ('pig',None,None,None),
 '蜜汁叉烧': ('pig',None,None,None),
 '豉汁蒸排骨': ('pig',None,None,None),
 '艇仔粥': ('shrimp',None,'rice',None),
 '肠粉': ('shrimp',None,'rice',None),
 '虾饺': ('shrimp',None,'wheat',None),
 '烧卖': ('pig',None,'wheat',None),
 '咕噜肉': ('pig',None,'pineapple',None),
 '避风塘炒蟹': ('crab',None,None,None),
 '椒盐濑尿虾': ('mantis',None,None,None),
 '豆豉鲮鱼油麦菜': ('bass',None,'lettuce',None),
 '菠萝包': (None,None,'pineapple',None),
 '杨枝甘露': (None,None,'pineapple',None),
 '双皮奶': ('cow',None,None,'牛奶'),
 '煲仔饭': ('pig',None,'rice',None),
 '叉烧包': ('pig',None,'wheat',None),
 '清炖狮子头': ('pig',None,'cabbage',None),
 '大煮干丝': (None,None,'soybean',None),
 '文思豆腐': (None,None,'soybean',None),
 '蟹粉狮子头': ('crab','pig',None,None),
 '蟹粉豆腐': ('crab',None,'soybean',None),
 '蜜汁火方': ('pig',None,None,None),
 '三鲜汤': ('shrimp',None,'cabbage',None),
 '油焖春笋': (None,None,'bamboo',None),
 '西湖莼菜汤': (None,None,'spinach',None),
 '宁波汤圆': (None,None,'rice',None),
 '绍兴醉鸡': ('chicken',None,'ginger',None),
 '糟烩鞭笋': (None,None,'bamboo',None),
 '绍兴臭豆腐': (None,None,'soybean',None),
 '笋干老鸭煲': ('duck',None,'bamboo',None),
 '笋干烧肉': ('pig',None,'bamboo',None),
 '梅干菜扣肉': ('pig',None,'cabbage',None),
 '东坡肘子': ('pig',None,None,None),
 '鱼头豆腐': ('bass',None,'soybean',None),
 '八宝红鲟饭': ('crab',None,'rice',None),
 '白斩河田鸡': ('chicken',None,None,None),
 '白灼章鱼': ('squid',None,None,None),
 '碧螺虾仁': ('shrimp',None,None,None),
 '白炒龙虾': ('crab',None,None,None),
 '海蛎煎': ('clam',None,None,None),
 '太平燕': ('pig',None,'wheat',None),
 '芋泥': (None,None,'taro',None),
 '荔枝虾球': ('shrimp',None,None,None),
 '剁椒鱼头': ('bass',None,'chili',None),
 '外婆菜炒蛋': ('chicken',None,'cabbage','鸡蛋'),
 '腊味合蒸': ('pig',None,None,None),
 '农家小炒肉': ('pig',None,'chili',None),
 '血鸭': ('duck',None,None,None),
 '酸辣鸡杂': ('chicken',None,'chili',None),
 '干锅茶树菇': (None,None,'mushroom',None),
 '香辣虾': ('shrimp',None,'chili',None),
 '臭豆腐': (None,None,'soybean',None),
 '糖油粑粑': (None,None,'rice',None),
 '擂辣椒皮蛋': ('chicken',None,'chili','鸡蛋'),
 '湘西外婆菜': (None,None,'cabbage',None),
 '麻辣子鸡': ('chicken',None,'chili',None),
 '板栗烧鸡': ('chicken',None,'taro',None),
 '毛豆腐': (None,None,'soybean',None),
 '徽州一品锅': ('pig',None,'cabbage',None),
 '问政山笋': (None,None,'bamboo',None),
 '火腿炖甲鱼': ('bass','pig',None,None),
 '徽州刀板香': ('pig',None,None,None),
 '李鸿章大杂烩': ('pig',None,'cabbage',None),
 '中和汤': ('bass',None,'cabbage',None),
 '清蒸石鸡': ('frog',None,None,None),
 '徽州圆子': ('pig',None,'rice',None),
 '红烧划水': ('bass',None,None,None),
 '腊肉炒蕨菜': ('pig',None,'spinach',None),
 '徽州包袱饺': ('pig',None,'wheat',None),
 '火腿烧冬笋': ('pig',None,'bamboo',None),
 '螺蛳粉': ('clam',None,'rice',None),
 '麻辣烫': (None,None,'cabbage',None),
 '椰子鸡': ('chicken',None,None,None),
 '鸡汤汆海蚌': ('clam','chicken',None,None),
 '小炒黄牛肉': ('cow',None,'chili',None),
 '芝士焗龙虾': ('crab',None,None,None),
}
default_crop={'川菜':'chili','鲁菜':'scallion','粤菜':'lettuce','苏菜':'cabbage','浙菜':'radish','闽菜':'pea','湘菜':'chili','徽菜':'potato','网红菜':'chili'}
def infer(name, cuisine, idx):
    if name in profiles:
        p = profiles[name]
        return p[0], p[1], p[2], (p[3] if len(p) > 3 else None)
    if name in special:
        m, extra = special[name]
        return m, extra, None, None
    # prefer explicit name keywords, but avoid 鱼香 false fish
    candidates=[]
    for k,pid in protein_hints:
        if k in name:
            if k=='鱼' and '鱼香' in name: continue
            candidates.append((k,pid))
    # unique, preserve longest keyword order
    m=None; extra=None
    for k,pid in candidates:
        if m is None: m=pid
        elif pid!=m and extra is None: extra=pid
    crop=None
    for k,cid in crop_hints:
        if k in name:
            crop=cid; break
    return m, None, crop, None
SPECIES_ZH=dict(fish); FARM_ZH=dict(farm); CROP_ZH=dict(crops)
PANTRY_ZH={'ginger':'姜','scallion':'葱','garlic':'蒜','soy-sauce':'酱油','cooking-wine':'料酒','sugar':'糖','vinegar':'醋','chili':'辣椒','starch':'生粉','sesame-oil':'香油'}
def ingredient(src,id,amount=1,unit='份'):
    key=f'{src}:{id}'
    if src=='fish': name=SPECIES_ZH[id]; return f"{{ key: '{key}', name: '{name}', amount: {amount}, unit: '{unit}', source: 'pond', species: '{id}' }}"
    if src=='farm': name=FARM_ZH[id]; return f"{{ key: '{key}', name: '{name}', amount: {amount}, unit: '{unit}', source: 'farm', animal: '{id}' }}"
    if src=='field': name=CROP_ZH[id]; return f"{{ key: '{key}', name: '{name}', amount: {amount}, unit: '{unit}', source: 'field', crop: '{id}' }}"
    return f"{{ key: '{key}', name: '{name}', amount: {amount}, unit: '{unit}', source: 'pantry' }}"
SEASONING_ZH = {
    'salt': '盐', 'soy': '生抽', 'sugar': '白糖',
    'vinegar': '香醋', 'wine': '料酒', 'chili': '辣椒',
}
SEASONING_RANGE = {
    'salt': 5, 'soy': 6, 'sugar': 4, 'vinegar': 4, 'wine': 4, 'chili': 5,
}

def make_seasoning_profile(name, cuisine, method, idx, has_protein):
    """每道菜 4 味调料的标准投量，值域 1-8，供厨房阶段自由添加。"""
    seed = int(hashlib.md5(f'{name}|{idx}'.encode('utf-8')).hexdigest()[:8], 16)
    spicy = cuisine in ('川菜', '湘菜') or any(k in name for k in ('辣', '椒', '麻', '剁椒', '泡椒'))
    sweet = cuisine in ('粤菜', '苏菜', '浙菜', '徽菜') or any(k in name for k in ('糖', '甜', '蜜', '咕噜', '叉烧', '拔丝'))
    braise = any(k in name for k in ('烧', '炖', '焖', '卤', '烤', '煲', '醉', '糟')) or method in ('炖', '焖', '烤', '卤', '蒸')
    third = 'chili' if spicy else ('sugar' if sweet else 'vinegar')
    fourth = 'wine' if (has_protein or braise) else ('sugar' if third != 'sugar' else 'vinegar')
    ids = ['salt', 'soy', third]
    if fourth not in ids:
        ids.append(fourth)
    else:
        for candidate in ('sugar', 'vinegar', 'wine', 'chili'):
            if candidate not in ids:
                ids.append(candidate)
                break
    profile = []
    for i, sid in enumerate(ids[:4]):
        span = SEASONING_RANGE[sid]
        amount = 2 + ((seed >> (i * 5)) % span)
        profile.append((sid, amount))
    return profile

lines=[]
lines.append("// 200 道菜的完整菜谱表：八大菜系各 24 道 + 8 道网红菜。")
lines.append("// 每道菜的主料只来自鱼塘/农场/田畴/常备调料，供跨场景寻味系统判断路径。")
lines.append("import { composedDishName, localizedSteps } from '../i18n/ingredients.js';")
lines.append("")
lines.append("export const RECIPES = [")
idx=0
for cuisine, dishes in cuisines.items():
    for local_i, name in enumerate(dishes):
        idx+=1
        m, extra, crop, protein_label = infer(name,cuisine,idx)
        method='爆炒'
        for k,meth in method_map:
            if k in name:
                method=meth; break
        ings=[]
        main_key = None
        if m:
            if protein_label and m in farm_map:
                custom_key = 'farm:milk' if protein_label == '牛奶' else 'farm:egg'
                main_key = custom_key
                ings.append(f"{{ key: '{custom_key}', name: '{protein_label}', source: 'farm', animal: '{m}' }}")
            elif m in fish_map:
                main_key = f'fish:{m}'
                ings.append(ingredient('fish',m,1,'尾' if m in ('bass','crucian','bighead') else '份'))
            else:
                main_key = f'farm:{m}'
                ings.append(ingredient('farm',m,1,'份'))
        if extra:
            if extra in fish_map: ings.append(ingredient('fish',extra,1,'份'))
            else: ings.append(ingredient('farm',extra,1,'份'))
        grain = None
        rice_tokens = ('饭', '粥', '米粉', '河粉', '牛河', '炒河', '米线', '汤圆', '粽', '糯米', '八宝饭', '米')
        wheat_tokens = ('面', '饺', '包', '烧卖', '馍', '饼', '馄饨', '春卷', '油条')
        if any(tok in name for tok in rice_tokens):
            grain = 'rice'
        elif any(tok in name for tok in wheat_tokens):
            grain = 'wheat'
        crop_list = [crop] if crop else []
        if grain and grain not in crop_list:
            # 面食/米饭必须有小麦/水稻，不能只靠其他配菜绕过主食。
            crop_list.append(grain)
        if crop is None and crop_list:
            crop = crop_list[0]
        for crop_id in crop_list:
            ings.append(ingredient('field',crop_id,1,'份'))
        core_count = sum(1 for item in ings if "source: 'pantry'" not in item)
        # pantry seasonings (not required scene)
        pantry = ['ginger','scallion','garlic','soy-sauce','cooking-wine','sugar','vinegar','chili','starch','sesame-oil']
        chosen = pantry[idx%3:idx%3+2]
        for p in chosen:
            ings.append(f"{{ key: 'pantry:{p}', name: {PANTRY_ZH.get(p,p)!r}, amount: 1, unit: '份', source: 'pantry' }}")
        # unique keys
        seen=set(); uniq=[]
        for ing in ings:
            key=ing.split("key: '")[1].split("'")[0]
            if key in seen: continue
            seen.add(key); uniq.append(ing)
        scenes=[]
        for ing in uniq:
            if "source: 'pond'" in ing and 'fish' not in scenes: scenes.append('fish')
            elif "source: 'farm'" in ing and 'farm' not in scenes: scenes.append('farm')
            elif "source: 'field'" in ing and 'field' not in scenes: scenes.append('field')
        scenes.append('kitchen')
        if not any(sc in scenes for sc in ('fish','farm','field')):
            raise SystemExit(f'No collection scene for {name}')
        # main/crop metadata for composed names
        mainarg=f"'{main_key}'" if main_key else 'null'
        croparg="[" + ",".join(f"'{c}'" for c in crop_list) + "]"
        # Chinese generic story/steps
        mainlabel = protein_label or SPECIES_ZH.get(m) or FARM_ZH.get(m) or CROP_ZH.get(crop) or '时蔬'
        croplabel = CROP_ZH.get(crop,'') if crop else ''
        story=f"{name}，取{cuisine}的{method}法。先把{mainlabel}{('与'+croplabel) if croplabel and croplabel!=mainlabel else ''}备好，再让火候把味道收进一盘。"
        steps=[f"将{mainlabel}{('和'+croplabel) if croplabel and croplabel!=mainlabel else ''}治净、切配，调料备好。", f"热锅下油，按{method}的火候把主料烹至断生。", "调味收汁，起锅装盘，趁热上桌。"]
        plating=f"{cuisine}一席，{name}刚好。"
        difficulty=1 if idx%5==0 else (3 if idx%7==0 else 2)
        timeLimit=75 + (idx%5)*12
        complexity = (1 if core_count >= 4 else 0) + (1 if timeLimit >= 111 else 0) + (1 if method in ('炖','焖','烤','卤','蒸') else 0)
        stars = max(1, min(5, difficulty + complexity))
        if difficulty == 3 and complexity >= 1:
            stars = min(5, stars + 1)
        starLabel = ['小鲜','家常','讲究','宴客','珍馐'][stars-1]
        baseCoins = stars * 10
        seasoningProfile = make_seasoning_profile(name, cuisine, method, idx, bool(m))
        seasoningNames = [SEASONING_ZH[sid] for sid, _ in seasoningProfile]
        lines.append("  {")
        lines.append(f"    id: 'recipe-{idx:03d}-{m or crop or 'veg'}',")
        lines.append(f"    name: {name!r},")
        lines.append(f"    pinyin: '{cuisine} · {method}',")
        lines.append(f"    cuisine: {cuisine!r},")
        lines.append(f"    cookingMethod: {method!r},")
        lines.append(f"    difficulty: {difficulty},")
        lines.append(f"    difficultyLabel: {starLabel!r},")
        lines.append(f"    stars: {stars},")
        lines.append(f"    starLabel: {starLabel!r},")
        lines.append(f"    baseCoins: {baseCoins},")
        lines.append(f"    timeLimit: {timeLimit},")
        lines.append(f"    story: {story!r},")
        lines.append(f"    mainKey: {mainarg},")
        lines.append(f"    cropKeys: {croparg},")
        lines.append(f"    scenes: {scenes!r},")
        lines.append("    ingredients: [")
        for ing in uniq:
            lines.append(f"      {ing},")
        lines.append("    ],")
        lines.append(f"    seasonings: {seasoningNames!r},")
        lines.append("    seasoningProfile: [")
        for sid, amount in seasoningProfile:
            lines.append(f"      {{ id: '{sid}', standard: {amount} }},")
        lines.append("    ],")
        lines.append("    steps: [")
        for st in steps: lines.append(f"      {st!r},")
        lines.append("    ],")
        lines.append(f"    plating: {plating!r},")
        lines.append("  },")
lines.append("];")
lines.append("")
lines.append("export const getRecipeById = (id) => RECIPES.find((recipe) => recipe.id === id);")
lines.append("export const ponderableIngredients = (recipe) => recipe.ingredients.filter((ingredient) => ingredient.source === 'pond');")
lines.append("export const catchRequirements = (recipe) => {")
lines.append("  const map = new Map();")
lines.append("  ponderableIngredients(recipe).forEach((ingredient) => {")
lines.append("    const entry = map.get(ingredient.species) || { species: ingredient.species, name: ingredient.name, count: 0, unit: ingredient.unit };")
lines.append("    entry.count += ingredient.amount;")
lines.append("    map.set(ingredient.species, entry);")
lines.append("  });")
lines.append("  return [...map.values()];")
lines.append("};")
lines.append("")
lines.append("export const localizedRecipeName = (recipe) => composedDishName(recipe);")
lines.append("export const localizedRecipeSteps = (recipe) => localizedSteps(recipe);")
Path('src/data/recipes.js').write_text('\n'.join(lines)+'\n')
print('written', idx, 'recipes')
