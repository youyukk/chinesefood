/**
 * 寻味山河 · 轻量国际化
 * 支持：中文 / English / 日本語 / 한국어 / العربية
 * 优先顺序：?lang= → localStorage 手动选择 → IP 国家 → 浏览器语言 → English
 */
export const LOCALES = [
  { id: 'zh', label: '中文', native: '简体中文', dir: 'ltr' },
  { id: 'en', label: 'English', native: 'English', dir: 'ltr' },
  { id: 'ja', label: '日本語', native: '日本語', dir: 'ltr' },
  { id: 'ko', label: '한국어', native: '한국어', dir: 'ltr' },
  { id: 'ar', label: 'العربية', native: 'العربية', dir: 'rtl' },
];
const SUPPORTED = new Set(LOCALES.map((l) => l.id));
const STORAGE_KEY = 'xunwei-language';
const IP_CACHE_KEY = 'xunwei-ip-locale';
let current = 'zh';
let detectionPromise = null;
const listeners = new Set();

import { STATIC_TEXT } from './static-text.js';

const UI = {
  zh: {
    language: '语言', autoLanguage: '自动（按地区）', scene: '场景', fishpond: '鱼塘', farm: '农场', field: '农田', kitchen: '厨房',
    journey: '今日菜谱', currentScene: '当前场景', nextScene: '前往', ingredients: '备料', collected: '已备', remaining: '还差',
    sceneTime: '本场景用时', totalTime: '总用时', complete: '已备齐', goKitchen: '去厨房', goNext: '前往下一站',
    needThisScene: '在当前场景获取', noNeedHere: '这道菜不需要本场景的食材，可直接前往下一站。',
    startJourney: '开始这趟寻味', enterPond: '入塘寻味', recipeReady: '食材已备齐', cooking: '烹饪中', dishComplete: '出菜完成',
    skipScene: '跳过本场景', required: '所需', anyFish: '任意水产', timer: '计时', paused: '暂停中',
    sceneDone: '本场景食材已齐', notCurrent: '当前应前往：{scene}', returnJourney: '回到今日菜谱',
    recipe: '菜谱', cuisine: '菜系', method: '做法', difficulty: '难度', timeLimit: '限时', ingredientSource: '来源',    seasoning: '调味',
    fish: '鱼塘', farmSource: '农场', fieldSource: '农田', pantry: '厨房常备',
    start: '开始', next: '下一步', back: '返回', close: '关闭', reset: '重来', dontSkip: '不要跳过',
    homeHint: '玩法：根据这道菜需要的食材，自动前往鱼塘、农场或农田；食材备齐后进入厨房出菜。每道菜只去真正需要的场景。', yourDish: '今日为你准备的菜',
    loadingGame: '正在进入游戏，制作中国美食', loadingSub: '正在准备今日菜谱与食材', tofu: '豆腐',
    prepHint: '先把食材洗切；面粉、米饭等主食要先用加工机处理，全部备好后再下锅。', prepShort: '先洗切，再加工主食，最后下锅。', prepFlow: '洗切 → 加工 → 下锅', sink: '水槽 · 洗切', mill: '加工机', cookAll: '全部下锅', washCut: '已洗切', flour: '面粉', cookedRice: '米饭', grainHint: '需要机器加工', washHint: '需要水洗切配', sendSink: '放进水槽洗切', sendMill: '送进加工机', again: '再做一道',
    unlockAll: '解锁全部菜品', freeTrialEnded: '免费体验已结束', unlockPrice: '一次性支付 $10', price: '价格', unlockedAll: '全部菜品已解锁', freeTrialNote: '前 15 道免费 · 之后一次性支付 $10 解锁全部 200 道菜',
    star1: '小鲜', star2: '家常', star3: '讲究', star4: '宴客', star5: '珍馐',
    coins: '金币', baseCoins: '底金', customerScore: '顾客评分', customerCommentPerfect: '顾客非常满意：火候、调味都恰到好处。', customerCommentGreat: '顾客很满意：味道舒服，愿意再点一次。', customerCommentGood: '顾客觉得不错：有模有样，细节还能更准。', customerCommentOkay: '顾客觉得一般：能吃，但调味有些偏。', customerCommentPoor: '顾客皱了眉：这道菜的味道没对上。', customerCommentRefused: '顾客没有收下：调料差得太远，这道菜不可口。',
    seasoningStage: '调味下锅', seasoningHint: '按自己的手感加入调料。顾客会按标准配方评分；偏离越大，得分和金币越少。', seasoningConfirm: '确认下锅', seasoningBack: '再看看', seasoningStandard: '标准', seasoningAdded: '实加', seasoningExact: '准', seasoningLight: '轻', seasoningHeavy: '重', spoon: '勺', rewardBreakdown: '底金 × 满意度', totalCoins: '总金币', dishesDone: '完成菜数', scoreOutOf: '/ 10', coinsEarned: '本菜金币', refusedCoins: '顾客没有收下这道菜，本菜金币为 0', recordSaved: '已记入本地游戏记录', playerProfile: '玩家记录',
    journeyComplete: '这桌菜已经上齐', totalJourneyTime: '整道菜总用时', perSceneBreakdown: '分段用时',
    target: '目标', nearby: '附近', seen: '已记', clickCatch: '点击抓取', harvestBasket: '采摘篮', caught: '捕获', languageChanged: '语言已切换', randomRecipe: '今日为你随机推荐', reroll: '换一道', noPondSkip: '这道菜不需要去鱼塘，已为你跳过。',
  },
  en: {
    language: 'Language', autoLanguage: 'Auto (region)', scene: 'Scene', fishpond: 'Pond', farm: 'Farm', field: 'Field', kitchen: 'Kitchen',
    journey: "Today's Dish", currentScene: 'Current scene', nextScene: 'Go to', ingredients: 'Ingredients', collected: 'Collected', remaining: 'Remaining',
    sceneTime: 'Scene time', totalTime: 'Total time', complete: 'All set', goKitchen: 'Go to kitchen', goNext: 'Next stop',
    needThisScene: 'Collect in this scene', noNeedHere: 'This dish needs nothing here. You can move on.',
    startJourney: 'Start this food journey', enterPond: 'Enter the pond', recipeReady: 'Ingredients ready', cooking: 'Cooking', dishComplete: 'Dish served',
    skipScene: 'Skip this scene', required: 'Needed', anyFish: 'Any catch', timer: 'Timer', paused: 'Paused',
    sceneDone: 'Scene ingredients complete', notCurrent: 'You should go to: {scene}', returnJourney: 'Back to today\'s dish',
    recipe: 'Recipe', cuisine: 'Cuisine', method: 'Method', difficulty: 'Difficulty', timeLimit: 'Time limit', ingredientSource: 'Source',    seasoning: 'Seasoning',
    fish: 'Pond', farmSource: 'Farm', fieldSource: 'Field', pantry: 'Pantry',
    start: 'Start', next: 'Next', back: 'Back', close: 'Close', reset: 'Restart', dontSkip: 'Do not skip',
    homeHint: 'How to play: the game automatically takes you to the pond, farm or field for the ingredients this dish needs, then to the kitchen. Only required scenes are visited.', yourDish: 'Your dish for this journey',
    loadingGame: 'Entering the game, cooking Chinese food', loadingSub: 'Preparing today’s recipe and ingredients', tofu: 'tofu',
    prepHint: 'Wash and cut the ingredients first. Grains for flour or rice must go through the machine before cooking.', prepShort: 'Wash, process the grain, then cook.', prepFlow: 'Wash → Process → Cook', sink: 'Sink · wash & cut', mill: 'Processor', cookAll: 'Cook everything', washCut: 'Washed & cut', flour: 'flour', cookedRice: 'cooked rice', grainHint: 'Needs machine processing', washHint: 'Needs washing & cutting', sendSink: 'Put in the sink', sendMill: 'Put in the processor', again: 'Cook another dish',
    unlockAll: 'Unlock all dishes', freeTrialEnded: 'Your free trial has ended', unlockPrice: 'One-time $10', price: 'Pricing', unlockedAll: 'All dishes unlocked', freeTrialNote: 'First 15 dishes free · one-time $10 unlocks all 200 dishes',
    star1: 'Delicate', star2: 'Homestyle', star3: 'Refined', star4: 'Banquet', star5: 'Rare delicacy',
    coins: 'Coins', baseCoins: 'Base reward', customerScore: 'Customer score', customerCommentPerfect: 'The customer is delighted: the seasoning and timing are just right.', customerCommentGreat: 'The customer is very happy and would order it again.', customerCommentGood: 'The customer likes it; a little more precision would help.', customerCommentOkay: 'The customer finds it average; the seasoning is a bit off.', customerCommentPoor: 'The customer frowns: the flavor is not right.', customerCommentRefused: 'The customer refuses the dish: the seasoning is too far off.',
    seasoningStage: 'Season & cook', seasoningHint: 'Add seasonings by feel. The customer compares your amounts with the standard recipe; bigger deviations mean lower scores and coins.', seasoningConfirm: 'Cook it', seasoningBack: 'Look again', seasoningStandard: 'Standard', seasoningAdded: 'Added', seasoningExact: 'exact', seasoningLight: 'light', seasoningHeavy: 'heavy', spoon: 'spoon', rewardBreakdown: 'Base reward × satisfaction', totalCoins: 'Total coins', dishesDone: 'Dishes completed', scoreOutOf: '/ 10', coinsEarned: 'Coins earned', refusedCoins: 'The customer refused this dish. You earned 0 coins.', recordSaved: 'Saved to local game records', playerProfile: 'Player records',
    journeyComplete: 'The table is complete', totalJourneyTime: 'Total cooking journey', perSceneBreakdown: 'Time by scene',
    target: 'Target', nearby: 'Nearby', seen: 'Seen', clickCatch: 'Click to catch', harvestBasket: 'Harvest basket', caught: 'Caught', languageChanged: 'Language changed', randomRecipe: 'A random dish for you today', reroll: 'Reroll', noPondSkip: 'This dish needs no pond. The pond has been skipped.',
  },
  ja: {
    language: '言語', autoLanguage: '自動（地域）', scene: 'シーン', fishpond: '魚塘', farm: '農場', field: '田畑', kitchen: '台所',
    journey: '本日の献立', currentScene: '現在のシーン', nextScene: '移動先', ingredients: '材料', collected: '準備済み', remaining: '残り',
    sceneTime: 'シーン時間', totalTime: '合計時間', complete: '準備完了', goKitchen: '台所へ', goNext: '次の場所へ',
    needThisScene: 'このシーンで集める', noNeedHere: 'このシーンに必要な材料はありません。次へ進めます。',
    startJourney: 'この味を探しに行く', enterPond: '魚塘へ入る', recipeReady: '材料がそろいました', cooking: '調理中', dishComplete: '完成',
    skipScene: 'このシーンを飛ばす', required: '必要', anyFish: '魚ならどれでも', timer: 'タイマー', paused: '一時停止',
    sceneDone: 'このシーンの材料がそろいました', notCurrent: '移動先：{scene}', returnJourney: '本日の献立に戻る',
    recipe: 'レシピ', cuisine: '料理系統', method: '調理法', difficulty: '難易度', timeLimit: '制限時間', ingredientSource: '入手先',    seasoning: '調味料',
    fish: '魚塘', farmSource: '農場', fieldSource: '田畑', pantry: '常備調味料',
    start: '開始', next: '次へ', back: '戻る', close: '閉じる', reset: 'やり直す', dontSkip: '飛ばさない',
    homeHint: '遊び方：この料理に必要な材料のシーン（魚塘・農場・田畑）へ自動で移動し、そろったら台所で調理します。必要なシーンだけを訪れます。', yourDish: '今回の料理',
    loadingGame: 'ゲームに入り、中国料理を作ります', loadingSub: '本日のレシピと材料を準備中', tofu: '豆腐',
    prepHint: 'まず材料を洗って切ります。小麦粉・ご飯は加工機で処理してから鍋に入れます。', prepShort: '洗って切り、主食を加工してから鍋へ。', prepFlow: '洗う → 加工 → 鍋', sink: '流し · 洗い切り', mill: '加工機', cookAll: 'すべて鍋へ', washCut: '洗い切り済み', flour: '小麦粉', cookedRice: 'ご飯', grainHint: '機械加工が必要', washHint: '水洗い・切り分けが必要', sendSink: '流しで洗う', sendMill: '加工機へ', again: 'もう一品作る',
    unlockAll: '全料理を解放', freeTrialEnded: '無料体験は終了しました', unlockPrice: '一度だけ $10', price: '料金', unlockedAll: '全料理を解放済み', freeTrialNote: '最初の15品は無料 · $10で全200品を解放',
    star1: '繊細', star2: '家庭味', star3: '工夫', star4: '宴席', star5: '珍味',
    coins: 'コイン', baseCoins: '基本報酬', customerScore: 'お客様の評価', customerCommentPerfect: 'お客様は大満足。味付けも火加減も完璧です。', customerCommentGreat: 'お客様はとても満足し、また頼みたいと言っています。', customerCommentGood: 'お客様は「なかなか良い」と好評。あと少しで完璧です。', customerCommentOkay: 'お客様の評価は普通。味付けが少しずれています。', customerCommentPoor: 'お客様は顔をしかめました。味が合っていません。', customerCommentRefused: 'お客様は料理を受け取りませんでした。調味料が大きく外れています。',
    seasoningStage: '味付けして鍋へ', seasoningHint: '自分の感覚で調味料を加えます。お客様は標準レシピと比べて評価し、大きく外れるほど評価とコインが下がります。', seasoningConfirm: '鍋に入れる', seasoningBack: 'もう一度見る', seasoningStandard: '標準', seasoningAdded: '実際', seasoningExact: '適量', seasoningLight: '薄い', seasoningHeavy: '濃い', spoon: '杯', rewardBreakdown: '基本報酬 × 満足度', totalCoins: '合計コイン', dishesDone: '完成した料理', scoreOutOf: '/ 10', coinsEarned: '今回のコイン', refusedCoins: 'お客様は受け取らず、コインは 0 です。', recordSaved: '端末のゲーム記録に保存しました', playerProfile: 'プレイヤー記録',
    journeyComplete: '一卓そろいました', totalJourneyTime: '料理全体の時間', perSceneBreakdown: 'シーン別時間',
    target: '対象', nearby: '近く', seen: '記録済み', clickCatch: 'クリックで捕獲', harvestBasket: '収穫かご', caught: '捕獲', languageChanged: '言語を変更しました', randomRecipe: '本日のランダム献立', reroll: '別の料理', noPondSkip: 'この料理に魚塘は不要です。魚塘を飛ばしました。',
  },
  ko: {
    language: '언어', autoLanguage: '자동(지역)', scene: '장면', fishpond: '연못', farm: '농장', field: '밭', kitchen: '부엌',
    journey: '오늘의 요리', currentScene: '현재 장면', nextScene: '다음 장소', ingredients: '재료', collected: '준비됨', remaining: '남음',
    sceneTime: '장면 시간', totalTime: '총 시간', complete: '준비 완료', goKitchen: '부엌으로', goNext: '다음 장소로',
    needThisScene: '이 장면에서 구하기', noNeedHere: '이 장면에 필요한 재료가 없습니다. 다음으로 넘어가세요.',
    startJourney: '이 맛을 찾아 떠나기', enterPond: '연못으로', recipeReady: '재료가 준비되었습니다', cooking: '조리 중', dishComplete: '완성',
    skipScene: '이 장면 건너뛰기', required: '필요', anyFish: '아무 물고기', timer: '타이머', paused: '일시정지',
    sceneDone: '이 장면의 재료가 준비되었습니다', notCurrent: '이동할 곳: {scene}', returnJourney: '오늘의 요리로 돌아가기',
    recipe: '레시피', cuisine: '요리 계열', method: '조리법', difficulty: '난이도', timeLimit: '제한 시간', ingredientSource: '출처',    seasoning: '양념',
    fish: '연못', farmSource: '농장', fieldSource: '밭', pantry: '상비 양념',
    start: '시작', next: '다음', back: '뒤로', close: '닫기', reset: '다시', dontSkip: '건너뛰지 않기',
    homeHint: '게임 방법: 이 요리에 필요한 재료가 있는 연못·농장·밭으로 자동 이동하고, 준비가 끝나면 부엌에서 요리합니다. 필요한 장면만 방문합니다.', yourDish: '이번 여정의 요리',
    loadingGame: '게임에 들어가 중국 요리를 만듭니다', loadingSub: '오늘의 레시피와 재료를 준비 중', tofu: '두부',
    prepHint: '먼저 재료를 씻고 썰어야 합니다. 밀가루·밥은 가공기로 처리한 뒤에 넣으세요.', prepShort: '씻고 썰고, 곡물을 가공한 뒤 조리하세요.', prepFlow: '씻기 → 가공 → 조리', sink: '싱크대 · 씻기', mill: '가공기', cookAll: '모두 넣기', washCut: '씻고 썰기 완료', flour: '밀가루', cookedRice: '밥', grainHint: '기계 가공 필요', washHint: '씻고 썰기 필요', sendSink: '싱크대에 넣기', sendMill: '가공기에 넣기', again: '한 접시 더',
    unlockAll: '모든 요리 잠금 해제', freeTrialEnded: '무료 체험이 종료되었습니다', unlockPrice: '1회 $10', price: '가격', unlockedAll: '모든 요리 잠금 해제됨', freeTrialNote: '처음 15개 요리 무료 · $10로 200개 요리 모두 잠금 해제',
    star1: '섬세', star2: '가정식', star3: '정교', star4: '연회', star5: '진미',
    coins: '코인', baseCoins: '기본 보상', customerScore: '고객 점수', customerCommentPerfect: '고객이 매우 만족합니다. 간과 불 조절이 완벽합니다.', customerCommentGreat: '고객이 아주 만족하며 다시 주문하고 싶어 합니다.', customerCommentGood: '고객이 좋다고 합니다. 조금만 더 정확하면 좋겠습니다.', customerCommentOkay: '고객은 보통이라고 생각합니다. 간이 조금 어긋났습니다.', customerCommentPoor: '고객이 눈살을 찌푸립니다. 맛이 맞지 않습니다.', customerCommentRefused: '고객이 음식을 받지 않았습니다. 양념이 너무 크게 어긋났습니다.',
    seasoningStage: '양념 후 조리', seasoningHint: '자신의 감각으로 양념을 넣으세요. 고객이 표준 레시피와 비교하며, 차이가 클수록 점수와 코인이 줄어듭니다.', seasoningConfirm: '조리 시작', seasoningBack: '다시 보기', seasoningStandard: '표준', seasoningAdded: '실제', seasoningExact: '정확', seasoningLight: '약함', seasoningHeavy: '강함', spoon: '숟가락', rewardBreakdown: '기본 보상 × 만족도', totalCoins: '총 코인', dishesDone: '완성한 요리', scoreOutOf: '/ 10', coinsEarned: '이번 코인', refusedCoins: '고객이 받지 않아 코인이 0입니다.', recordSaved: '기기에 게임 기록 저장됨', playerProfile: '플레이어 기록',
    journeyComplete: '한 상이 완성되었습니다', totalJourneyTime: '요리 총 시간', perSceneBreakdown: '장면별 시간',
    target: '대상', nearby: '근처', seen: '기록됨', clickCatch: '클릭해 잡기', harvestBasket: '수확 바구니', caught: '포획', languageChanged: '언어가 변경되었습니다', randomRecipe: '오늘의 무작위 추천', reroll: '다른 요리', noPondSkip: '이 요리는 연못이 필요 없어 연못을 건너뛰었습니다.',
  },
  ar: {
    language: 'اللغة', autoLanguage: 'تلقائي (المنطقة)', scene: 'المشهد', fishpond: 'البركة', farm: 'المزرعة', field: 'الحقل', kitchen: 'المطبخ',
    journey: 'طبق اليوم', currentScene: 'المشهد الحالي', nextScene: 'الانتقال إلى', ingredients: 'المكونات', collected: 'تم جمعها', remaining: 'المتبقي',
    sceneTime: 'وقت المشهد', totalTime: 'الوقت الكلي', complete: 'اكتمل التحضير', goKitchen: 'إلى المطبخ', goNext: 'المحطة التالية',
    needThisScene: 'اجمعها في هذا المشهد', noNeedHere: 'لا يحتاج هذا الطبق إلى مكونات هنا. يمكنك المتابعة.',
    startJourney: 'ابدأ رحلة النكهة', enterPond: 'ادخل البركة', recipeReady: 'المكونات جاهزة', cooking: 'قيد الطهي', dishComplete: 'تم تقديم الطبق',
    skipScene: 'تخطَّ هذا المشهد', required: 'مطلوب', anyFish: 'أي صيد', timer: 'المؤقت', paused: 'متوقف مؤقتاً',
    sceneDone: 'اكتملت مكونات المشهد', notCurrent: 'انتقل إلى: {scene}', returnJourney: 'العودة إلى طبق اليوم',
    recipe: 'الوصفة', cuisine: 'المطبخ', method: 'طريقة الطهي', difficulty: 'الصعوبة', timeLimit: 'الوقت المحدد', ingredientSource: 'المصدر',    seasoning: 'التوابل',
    fish: 'البركة', farmSource: 'المزرعة', fieldSource: 'الحقل', pantry: 'مؤن المطبخ',
    start: 'ابدأ', next: 'التالي', back: 'رجوع', close: 'إغلاق', reset: 'إعادة', dontSkip: 'لا تتخطَّ',
    homeHint: 'طريقة اللعب: تنتقل تلقائياً إلى البركة أو المزرعة أو الحقل حسب مكونات الطبق، ثم إلى المطبخ. تزور فقط المشاهد المطلوبة.', yourDish: 'طبق رحلتك اليوم',
    loadingGame: 'ندخل اللعبة لطهي الطعام الصيني', loadingSub: 'نحضّر وصفة اليوم والمكونات', tofu: 'توفو',
    prepHint: 'اغسل المكونات وقطّعها أولاً. يجب معالجة الحبوب لصنع الطحين أو الأرز في الآلة قبل الطهي.', prepShort: 'اغسل، عالج الحبوب، ثم اطهُ.', prepFlow: 'غسل → معالجة → طهي', sink: 'الحوض · غسل وتقطيع', mill: 'آلة المعالجة', cookAll: 'اطهِ الكل', washCut: 'مغسول ومقطع', flour: 'طحين', cookedRice: 'أرز مطهو', grainHint: 'يحتاج معالجة بالآلة', washHint: 'يحتاج غسلاً وتقطيعاً', sendSink: 'ضعها في الحوض', sendMill: 'ضعها في الآلة', again: 'اطهِ طبقاً آخر',
    unlockAll: 'افتح كل الأطباق', freeTrialEnded: 'انتهت التجربة المجانية', unlockPrice: 'دفعة واحدة 10 دولارات', price: 'السعر', unlockedAll: 'كل الأطباق مفتوحة', freeTrialNote: 'أول 15 طبقاً مجاناً · 10 دولارات تفتح كل الأطباق الـ200',
    star1: 'رقيق', star2: 'منزلي', star3: 'متقن', star4: 'مأدبة', star5: 'طبق نادر',
    coins: 'عملات', baseCoins: 'المكافأة الأساسية', customerScore: 'تقييم الزبون', customerCommentPerfect: 'الزبون مسرور جداً: التوابل والنار في أفضل حال.', customerCommentGreat: 'الزبون راضٍ جداً وسيطلب الطبق مرة أخرى.', customerCommentGood: 'الزبون يحبه، ويمكن تحسين الدقة قليلاً.', customerCommentOkay: 'الزبون يراه عادياً؛ التوابل منحرفة قليلاً.', customerCommentPoor: 'الزبون عبس: النكهة غير مناسبة.', customerCommentRefused: 'الزبون رفض الطبق: التوابل بعيدة جداً عن المطلوب.',
    seasoningStage: 'التوابل والطهي', seasoningHint: 'أضف التوابل حسب حسّك. يقارن الزبون كمياتك بالوصفة القياسية؛ كلما زاد الفارق انخفض التقييم والعملات.', seasoningConfirm: 'ابدأ الطهي', seasoningBack: 'انظر مرة أخرى', seasoningStandard: 'القياسي', seasoningAdded: 'المضاف', seasoningExact: 'دقيق', seasoningLight: 'خفيف', seasoningHeavy: 'ثقيل', spoon: 'ملعقة', rewardBreakdown: 'المكافأة الأساسية × الرضا', totalCoins: 'إجمالي العملات', dishesDone: 'الأطباق المكتملة', scoreOutOf: '/ 10', coinsEarned: 'عملات هذا الطبق', refusedCoins: 'رفض الزبون الطبق؛ حصلت على 0 عملة.', recordSaved: 'تم الحفظ في سجلات اللعبة المحلية', playerProfile: 'سجلات اللاعب',
    journeyComplete: 'اكتملت المائدة', totalJourneyTime: 'إجمالي رحلة الطهي', perSceneBreakdown: 'الوقت حسب المشهد',
    target: 'الهدف', nearby: 'قريب', seen: 'مسجل', clickCatch: 'اضغط للإمساك', harvestBasket: 'سلة الحصاد', caught: 'تم الصيد', languageChanged: 'تم تغيير اللغة', randomRecipe: 'طبق عشوائي لليوم', reroll: 'طبق آخر', noPondSkip: 'لا يحتاج هذا الطبق إلى البركة، تم تخطيها.',
  },
};

const METHODS = {
  '清蒸': { en: 'Steamed', ja: '蒸し', ko: '찜', ar: 'مطهو على البخار' },
  '红烧': { en: 'Braised', ja: '煮込み', ko: '조림', ar: 'مطهو ببطء' },
  '爆炒': { en: 'Stir-fried', ja: '強火炒め', ko: '센 불 볶음', ar: 'مقلي سريع' },
  '小炒': { en: 'Stir-fried', ja: '炒め', ko: '볶음', ar: 'مقلي' },
  '炖': { en: 'Stewed', ja: 'とろとろ煮', ko: '탕', ar: 'مطهو' },
  '煮': { en: 'Boiled', ja: '茹で', ko: '삶음', ar: 'مسلوق' },
  '烤': { en: 'Roasted', ja: '焼き', ko: '구이', ar: 'مشوي' },
  '炸': { en: 'Deep-fried', ja: '揚げ', ko: '튀김', ar: 'مقلي عميق' },
  '凉拌': { en: 'Chilled salad', ja: '和え物', ko: '무침', ar: 'سلطة باردة' },
  '蒸': { en: 'Steamed', ja: '蒸し', ko: '찜', ar: 'مطهو على البخار' },
  '焖': { en: 'Braised', ja: '蒸し煮', ko: '조림', ar: 'مطهو مغطى' },
  '煎': { en: 'Pan-fried', ja: '焼き', ko: '팬구이', ar: 'مقلي بالمقلاة' },
  '卤': { en: 'Braised in soy', ja: '煮込み', ko: '조림', ar: 'مطهو بالصويا' },
  '拌': { en: 'Mixed', ja: '和え', ko: '무침', ar: 'مخلوط' },
  '煲': { en: 'Clay-pot stew', ja: '土鍋煮', ko: '뚝배기', ar: 'طاجن' },
};

const CUISINES = {
  '川菜': { en: 'Sichuan', ja: '四川', ko: '쓰촨', ar: 'سيتشوان' },
  '鲁菜': { en: 'Shandong', ja: '山東', ko: '산둥', ar: 'شاندونغ' },
  '粤菜': { en: 'Cantonese', ja: '広東', ko: '광둥', ar: 'كانتون' },
  '苏菜': { en: 'Jiangsu', ja: '江蘇', ko: '장쑤', ar: 'جيانغسو' },
  '浙菜': { en: 'Zhejiang', ja: '浙江', ko: '저장', ar: 'تشجيانغ' },
  '闽菜': { en: 'Fujian', ja: '福建', ko: '푸젠', ar: 'فوجيان' },
  '湘菜': { en: 'Hunan', ja: '湖南', ko: '후난', ar: 'هونان' },
  '徽菜': { en: 'Anhui', ja: '安徽', ko: '안후이', ar: 'آنهوي' },
  '网红菜': { en: 'Trending', ja: '話題の味', ko: '인기 요리', ar: 'طبق رائج' },
};

const SCENE_IDS = ['fish', 'farm', 'field', 'kitchen'];
const SCENE_KEYS = { fish: 'fish', farm: 'farm', field: 'field', kitchen: 'kitchen' };

export function locale() { return current; }
export function localeDir() { return LOCALES.find((l) => l.id === current)?.dir || 'ltr'; }
export function onLocaleChange(fn) { listeners.add(fn); return () => listeners.delete(fn); }

export function t(key, vars = {}) {
  let value = UI[current]?.[key] ?? UI.en[key] ?? key;
  for (const [k, v] of Object.entries(vars)) value = value.replaceAll(`{${k}}`, v);
  return value;
}

export function sceneLabel(sceneId) {
  return t(SCENE_KEYS[sceneId] || sceneId);
}

export function localizeMethod(method) {
  if (current === 'zh') return method;
  const entry = METHODS[method];
  if (!entry) return method;
  return entry[current] || method;
}

export function localizeCuisine(cuisine) {
  if (current === 'zh') return cuisine;
  return CUISINES[cuisine]?.[current] || cuisine;
}

function applyDirAndLang() {
  const meta = LOCALES.find((l) => l.id === current) || LOCALES[0];
  document.documentElement.lang = meta.id === 'zh' ? 'zh-CN' : meta.id;
  document.documentElement.dir = meta.dir;
  document.documentElement.dataset.locale = meta.id;
  document.body?.classList.toggle('is-rtl', meta.dir === 'rtl');
}

export function setLocale(id, { persist = true, reload = false } = {}) {
  if (!SUPPORTED.has(id)) return;
  current = id;
  if (persist) localStorage.setItem(STORAGE_KEY, id);
  // 手动选择优先于地址栏里旧的 ?lang=，避免刷新后被旧参数改回去。
  try {
    const url = new URL(window.location.href);
    if (url.searchParams.has('lang')) {
      url.searchParams.set('lang', id);
      window.history.replaceState(null, '', url);
    }
  } catch { /* ignore */ }
  applyDirAndLang();
  listeners.forEach((fn) => { try { fn(id); } catch (error) { console.warn(error); } });
  if (reload) window.location.reload();
}

function normalizeLang(value) {
  if (!value) return null;
  const lang = String(value).toLowerCase().split('-')[0];
  if (SUPPORTED.has(lang)) return lang;
  if (lang === 'zh' || lang === 'cn') return 'zh';
  return null;
}

function fromCountry(code) {
  const country = String(code || '').toUpperCase();
  if (['CN', 'TW', 'HK', 'MO', 'SG'].includes(country)) return 'zh';
  if (country === 'JP') return 'ja';
  if (country === 'KR') return 'ko';
  if (['SA', 'AE', 'EG', 'DZ', 'MA', 'TN', 'LY', 'JO', 'KW', 'QA', 'BH', 'OM', 'YE', 'IQ', 'SY', 'LB', 'PS', 'SD', 'MR', 'SO', 'DJ', 'KM'].includes(country)) return 'ar';
  return 'en';
}

async function detectFromIp() {
  const cached = sessionStorage.getItem(IP_CACHE_KEY);
  if (cached && SUPPORTED.has(cached)) return cached;
  const endpoints = [
    { url: 'https://api.country.is/', code: (data) => data.country },
    { url: 'https://ipinfo.io/json', code: (data) => data.country },
    { url: 'https://ipwho.is/', code: (data) => data.country_code },
  ];
  for (const endpoint of endpoints) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 1400);
      const res = await fetch(endpoint.url, { signal: controller.signal, cache: 'no-store' });
      clearTimeout(timer);
      if (!res.ok) continue;
      const data = await res.json();
      const country = endpoint.code(data);
      if (!country) continue;
      const lang = fromCountry(country);
      sessionStorage.setItem(IP_CACHE_KEY, lang);
      return lang;
    } catch {
      // 下一个服务；全部失败则回退浏览器语言。
    }
  }
  return null;
}

export async function detectLocale() {
  if (detectionPromise) return detectionPromise;
  detectionPromise = (async () => {
    const params = new URLSearchParams(window.location.search);
    const fromQuery = normalizeLang(params.get('lang'));
    if (fromQuery) { current = fromQuery; localStorage.setItem(STORAGE_KEY, fromQuery); applyDirAndLang(); return current; }
    const stored = normalizeLang(localStorage.getItem(STORAGE_KEY));
    if (stored) { current = stored; applyDirAndLang(); return current; }
    const ip = await detectFromIp();
    if (ip) { current = ip; applyDirAndLang(); return current; }
    const browser = normalizeLang(navigator.language || navigator.languages?.[0]);
    current = browser || 'en';
    applyDirAndLang();
    return current;
  })();
  return detectionPromise;
}

export function injectLocaleStyles() {
  if (document.querySelector('#xunwei-lang-style')) return;
  const style = document.createElement('style');
  style.id = 'xunwei-lang-style';
  style.textContent = `
    .xunwei-lang { display:flex;flex-wrap:wrap;gap:4px;padding:10px 8px 6px;border-top:1px solid rgba(233,211,166,.18);margin-top:6px; }
    .xunwei-lang__label { width:100%;font-size:9px;letter-spacing:.16em;color:rgba(233,211,166,.55);text-transform:uppercase;margin-bottom:2px; }
    .xunwei-lang button { border:0;background:transparent;color:#e8d6b2;font:inherit;font-size:11px;padding:5px 7px;border-radius:3px;cursor:pointer; }
    .xunwei-lang button:hover { background:rgba(222,195,143,.12); }
    .xunwei-lang button.is-active { color:#301f10;background:#e4c589; }
    .xunwei-lang__float { position:fixed;z-index:80;right:22px;top:72px;display:flex;gap:4px;padding:5px;background:rgba(15,28,24,.74);border:1px solid rgba(222,195,143,.28);border-radius:4px;backdrop-filter:blur(10px); }
    .xunwei-lang__float button { border:0;background:transparent;color:#e8d6b2;font:inherit;font-size:10px;padding:5px 7px;cursor:pointer;border-radius:2px; }
    .xunwei-lang__float button.is-active { color:#2b1e10;background:#e4c589; }
    @media (max-width:820px) { .xunwei-lang__float { top:auto;bottom:14px;right:12px; } }
    [dir="rtl"] body { direction:rtl; }
    [dir="rtl"] .farm-top, [dir="rtl"] .field-top, [dir="rtl"] .kitchen-top { direction:rtl; }
  `;
  document.head.append(style);
}

export function installLocaleSwitcher() {
  injectLocaleStyles();
  if (document.querySelector('.xunwei-lang, .xunwei-lang__float')) return;
  const build = (className) => {
    const wrap = document.createElement('div');
    wrap.className = className;
    const label = document.createElement('span');
    label.className = 'xunwei-lang__label';
    label.textContent = t('language');
    if (className === 'xunwei-lang') wrap.append(label);
    for (const item of LOCALES) {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.lang = item.id;
      button.textContent = item.label;
      button.classList.toggle('is-active', item.id === current);
      button.addEventListener('click', () => setLocale(item.id, { reload: true }));
      wrap.append(button);
    }
    return wrap;
  };
  const panel = document.querySelector('.scene-menu__panel');
  if (panel) panel.append(build('xunwei-lang'));
  else document.body.append(build('xunwei-lang__float'));
}


export function translateStaticDom(root = document) {
  if (current === 'zh') return;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      if (!node.nodeValue || !node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
      const parent = node.parentElement;
      if (!parent || ['SCRIPT', 'STYLE', 'NOSCRIPT'].includes(parent.tagName)) return NodeFilter.FILTER_REJECT;
      if (parent.closest('.xunwei-lang, .xunwei-lang__float, .journey-hud')) return NodeFilter.FILTER_REJECT;
      return NodeFilter.FILTER_ACCEPT;
    },
  });
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  for (const node of nodes) {
    const raw = node.nodeValue;
    const trimmed = raw.trim();
    const entry = STATIC_TEXT[trimmed];
    if (!entry || !entry[current]) continue;
    const lead = raw.slice(0, raw.indexOf(trimmed));
    const tail = raw.slice(raw.indexOf(trimmed) + trimmed.length);
    node.nodeValue = lead + entry[current] + tail;
  }
  const title = STATIC_TEXT[document.title];
  if (title?.[current]) document.title = title[current];
  for (const el of root.querySelectorAll('[placeholder],[aria-label],[title]')) {
    for (const attr of ['placeholder', 'aria-label', 'title']) {
      const value = el.getAttribute(attr);
      if (!value) continue;
      const entry = STATIC_TEXT[value.trim()];
      if (entry?.[current]) el.setAttribute(attr, entry[current]);
    }
  }
}

export async function initI18n() {
  await detectLocale();
  applyDirAndLang();
  installLocaleSwitcher();
  translateStaticDom();
  window.__XUNWEI_LOCALE__ = current;
  return current;
}
