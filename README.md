# 寻味山河 · 鱼塘篇 / 农场篇

第一人称 3D 中餐食材采集网页游戏 Demo，当前包含**鱼塘**与**林间农场**两个可自由漫游的场景。

> 一篙春水，半日鲜味；一亩林场，九客相闻。

![鱼塘实机画面](screenshots/03-gameplay-desktop.png)

![林间农场实机画面](screenshots/11-farm-gameplay-desktop.png)

## 这个 Demo 能玩什么

- **109 种水产的浅塘**：原有 9 种鱼塘主料之外，新增 100 种可捕捞海鲜——鱼类、贝类、甲壳类、头足类、棘皮类、星虫类与水母类，全塘共 172 个个体。
- **WASD 与透明摇杆**：PC 用 `WASD` 行走；手机显示左下方的透明虚拟摇杆。走路没有脚步声，只保留环境声、撒网声和捕获反馈。
- **反向鼠标视角**：鼠标向左拖镜头向右转，向上拖镜头向下转；触屏保留直接拖拽手感。
- **可缩放视野**：PC 滚轮、手机双指捏合调整 `camera.zoom`；视野大小和远近可以随时改变。
- **随机菜谱**：进入游戏后随机得到一道可做的鱼塘鲜味，查看食材、菜系、烹饪方法、调味与限时。
- **浅塘可涉水**：从草岸直接走进鱼塘，镜头会随水深降低，涉水步速更慢，并溅起水纹。
- **所见皆可入篓**：金色涟漪标出今日所需，但塘里任何一尾水产都可以点击撒网；不在菜谱里的会作为「额外渔获」进入鱼篓，结算时一同展示。
- **居中的第一人称抄网**：竹柄沿网圈中轴垂直向下，位于屏幕中下方；撒网时网圈追踪目标方向，在鱼被捕获的瞬间收网，再回到手边。
- **完整闭环**：完成 → 提示可前往灶房 → 展示用时应季评价与接下来做法 → 随机开启下一道；超时则失败，可原地重试。
- **双端适配**：PC 与手机竖屏/横屏均可游玩；移动端有独立的紧凑 HUD、固定式「开始备菜」按钮和触屏摇杆。
- **第二个场景 · 林间农场**：从鱼塘首页右上角的「农场 →」进入。鸡、鸭、鹅、鸽子、牛、羊、猪、青蛙、兔子九种畜禽在树林围出的空地里活动；走近即可记入「农场见闻」，集齐九种后完成本次漫步。

鱼塘：晴天、浅塘、草坡与环绕的阔叶树林都由程序实时生成；没有木栈桥、凉亭或别的岸上建筑。

农场：没有山，四周是一圈密林、一条土路和小池塘；谷仓、鸡舍、牧场与九种畜禽全部由程序实时生成。

| 食谱揭示 | 移动端实机 |
| --- | --- |
| ![食谱](screenshots/02-recipe-desktop.png) | ![手机鱼塘](screenshots/07-gameplay-mobile.png) |

![撒网时追踪目标](screenshots/09-net-catch-desktop.png)

## 运行

需要 Node.js 18+。

```bash
npm install
npm run dev
```

打开终端中显示的地址（默认 `http://localhost:5178/`）。手机与电脑在同一局域网时，可使用终端打印的 Network 地址访问。

生产构建：

```bash
npm run build
npm run preview
```

## 操作

| 操作 | PC | 手机 |
| --- | --- | --- |
| 鱼塘移动 | `WASD`（也可点击水面/岸边） | 左下透明摇杆（也可轻点水面/岸边） |
| 农场移动 | `WASD` / 拖拽环顾 / 滚轮缩放 | 左下透明摇杆 / 滑动环顾 / 双指缩放 |
| 环顾 | 按住鼠标左键拖动，水平/纵向均反向 | 单指拖动 |
| 缩放视野 | 鼠标滚轮 | 双指捏合 |
| 撒网（仅鱼塘） | 点击鱼获 / 金圈 / 右下角「撒网」 | 轻点鱼获 / 金圈 / 「撒网」 |
| 撒网快捷键 | `Space` | — |
| 暂停与玩法 | `H` / `Esc` / 右上角 `?` | 左下角 `?` |
| 静音 | `M` / 喇叭按钮 | 左下角喇叭按钮 |

## 鱼塘篇内容

### 109 种水产

- **基础可做菜水产 9 种**：鲈鱼、鲫鱼、鳙鱼、大虾、螃蟹、鱿鱼、扇贝、花蛤、皮皮虾。
- **新增 100 种**：45 种鱼类、24 种贝类与腹足类、14 种甲壳类、4 种头足类、6 种棘皮类、4 种星虫/沙蚕类、3 种水母类。
- 新增物种不作为菜谱必需主料，但全部可以捕捞并计入鱼篓与结算的「额外渔获」。
- 物种数据集中在 [`src/data/biodiversity.js`](src/data/biodiversity.js)，基础数据在 [`src/data/species.js`](src/data/species.js)。

### 鲜味菜谱

- 14 道鱼塘向鲜味：清蒸鲈鱼、油焖大虾、香辣蟹、蒜蓉粉丝蒸扇贝、爆炒花蛤、椒盐皮皮虾、葱爆鱿鱼、鲫鱼豆腐汤、剁椒蒸鱼头、龙井虾仁、虾蟹一锅鲜、渔家小炒、海鲜豆腐煲、干烧鲫鱼。
- 每道菜包含所需食材、厨房常备辅料、调味料、难度、限时与三步做法。
- 菜谱在 [`src/data/recipes.js`](src/data/recipes.js)，新增菜品不需要改游戏逻辑。

### 高模与程序化模型

为提升主要鱼种的质感，项目接入了 5 个来自 [paprika3d](https://paprika3d.com/docs/models/fish) 的 CC BY 鱼类 GLB，覆盖 7 个鱼种（共 9 个池塘个体）：

- Bass Fish — Libraries of Life
- Tuna Fish — GoldenZtuff
- Puffer Fish — vildurr
- Smallmouth Red Horse Fish — rkaundinya
- Koi Fish — lesliestowe

这些高模只替换代表性鱼种；其余 102 种水产继续使用单 Mesh 的参数化模型，以控制移动端面数和纹理内存。完整 credit、来源和许可证见 [`public/assets/CREDITS.md`](public/assets/CREDITS.md) 与 [`ASSET_REFERENCES.md`](ASSET_REFERENCES.md)。

## 农场篇

从鱼塘首页右上角的「农场 →」进入 [`farm.html`](farm.html)。农场是一个独立的可漫游场景，当前以**探索与见闻收集**为主，不设限时做菜：

- **九种畜禽**：鸡、鸭、鹅、鸽子、牛、羊、猪、青蛙、兔子，共 36 个个体。
- **各自的行为**：鸡在土路与鸡舍边啄食，鸭鹅在池塘边游走，鸽子在谷仓鸽楼与地面活动，牛羊在围栏里吃草，猪拱土，青蛙在池边跳，兔子在林缘蹦跳。
- **没有山**：四周是一圈密林与低矮林缘灌丛，远处用连续的森林剪影收住天际线；天空只有云、日光和薄雾。
- **农场见闻**：走近任意一种动物，左上角的见闻册会点亮；集齐九种后会出现「九客皆已相识」的完成卡，可以继续漫步或回鱼塘。
- **同一套手感**：复用鱼塘的 WASD / 透明摇杆、双轴反向鼠标、滚轮/双指缩放；走路仍然没有脚步声，只保留风声、鸟鸣、水声与见闻提示音。
- **场景入口**：鱼塘首页 →「农场」；农场内 →「回鱼塘」。两页都支持直接访问。

| 农场入口 | 手机端漫游 |
| --- | --- |
| ![农场入口](screenshots/10-farm-intro-desktop.png) | ![手机农场](screenshots/12-farm-mobile.png) |

![九客皆已相识](screenshots/13-farm-complete.png)

农场动物与建筑全部使用 Three.js 基础几何 + 顶点色程序化生成，没有新增第三方模型；完整场景尺度与动物分布见 [`src/farm/FarmConfig.js`](src/farm/FarmConfig.js)，模型与行为见 [`src/farm/FarmAnimalModels.js`](src/farm/FarmAnimalModels.js) 和 [`src/farm/FarmAnimals.js`](src/farm/FarmAnimals.js)。

## 技术选择：为什么用 Three.js，而不是 Unity

本项目是“网页优先、快速验证玩法”的 Demo，因此选择 **Three.js + Vite + 原生 JavaScript**：

- 浏览器打开即玩，构建体积和首屏等待远小于同等 Unity WebGL 场景；
- 当前以程序化场景 + 少量 CC BY 高模为主，不需要 Unity 的重型编辑器与资源管线；
- DOM 更适合实现这套宣纸/水墨风的复杂 HUD、菜谱、透明摇杆与移动端响应式布局；
- 若后续扩展到四个大场景、复杂动物骨骼动画、物理与跨端原生发行，Unity 仍然可以是正式版本的候选。

### 实现要点

- **场景与程序化水产**：除 5 个 CC BY 高模鱼外，水面 Shader、晴天天空、远山、草坡、野花、树林、荷叶、芦苇、其余水产、灯光与粒子都没有外部美术资源；农场的九种动物、谷仓、围栏、池塘与密林也全部为程序化几何。
- **共享浅塘地形**：`terrainMath.js` 同时为地形网格、第一人称高度、点击落点和鱼群提供同一套塘底/岸坡高度。
- **109 种、172 个体**：每个物种的几何与材质按物种缓存；每个个体合并为少量 Mesh。高模鱼使用 GLTFLoader + MeshoptDecoder，其余鱼使用 512×256 程序化皮肤（鳞片、侧线、斑点、横带、眼与鳍色）。
- **第二代海鲜模型**：鱼体形、尾形、鳍位；双壳的铰合部、放射肋、生长纹与壳耳；虾蟹的分节、额剑、触须、螯足；头足类、棘皮类、星虫和水母各有独立解剖结构。
- **环境反射与质感**：把程序化晴天天空烘焙成 PMREM 环境图，给高模鱼鳞、贝壳和湿润表面提供环境高光；使用高角度太阳、软阴影、指数雾和克制的 CSS 色调。
- **移动输入**：`Controls.js` 支持 WASD、透明摇杆、点击寻路（鱼塘）与可注入的平地/池塘高度；两篇共用反向视角和 `camera.zoom`。农场的移动输入不播放脚步声。
- **渔网追踪**：`FishingNet.js` 将手持网挂在相机下方；撒网时将目标屏幕方向映射到镜头前 1.35m 的网圈位置，手柄沿中轴位于屏幕中央。
- **视角缩放**：`camera.zoom` 由滚轮/双指捏合控制；窗口尺寸变化不会重置缩放。
- **性能控制**：手机限制 DPR、降低阴影贴图分辨率；鱼塘篇此前在 Chrome headless 实测桌面 1440×900 约 47 FPS、手机 390×844 约 60 FPS。农场把密林、草地与动物分别做 InstancedMesh / 单 Mesh 组合，画幅与阴影预算与鱼塘同量级；具体帧率随设备与当前负载变化。

## 视觉参考：Tidewater

场景质感参考了 [dgreenheck/tidewater](https://github.com/dgreenheck/tidewater) 的整体方向：明亮海岛光线、环境反射、克制的暖高光/冷暗部、高信息量鱼模型，以及让人感觉“空气中有水汽”的画面层次。

Tidewater 是自研 WebGPU/WGSL 引擎，包含 FFT 海面、体积云、GTAO、时域升采样等重型技术；当前项目保持 Three.js/WebGL 与移动端性能预算，只借用可迁移的部分：高模鱼类、PMREM 环境高光、晴天/水面色调、雾与软阴影。没有声称复刻其完整渲染管线。

模型资产参考了 paprika3d 的 CC BY 鱼模型和质量基准；额外参考与许可见 [`ASSET_REFERENCES.md`](ASSET_REFERENCES.md)。

## 目录结构

```text
chinesefood/
├── index.html                  # 鱼塘入口
├── farm.html                   # 农场入口
├── public/assets/              # paprika3d CC BY 鱼模型 + CREDITS.md
├── src/
│   ├── main.js                 # 鱼塘启动与 WebGL 降级
│   ├── farm-main.js            # 农场启动与 WebGL 降级
│   ├── styles.css              # 共用 UI、透明摇杆、响应式布局
│   ├── farm/farm.css           # 农场 HUD、见闻册、入口页
│   ├── data/
│   │   ├── recipes.js          # 14 道菜谱
│   │   ├── species.js          # 基础 9 种 + 合并 109 种
│   │   └── biodiversity.js     # 新增 100 种物种数据
│   ├── game/
│   │   ├── Game.js             # 状态机、计时、结算、交互编排
│   │   ├── Controls.js         # WASD/摇杆/点击移动、反向视角、缩放
│   │   ├── VirtualJoystick.js  # 手机透明虚拟摇杆
│   │   ├── NavGrid.js          # 浅塘 + 草地全场 A* 寻路
│   │   ├── FishSystem.js       # 鱼群行为、目标金圈、任意鱼获捕捉
│   │   ├── FishingNet.js       # 居中手持追踪抄网
│   │   └── Audio.js            # Web Audio 环境声与音效
│   ├── ui/UI.js                # 鱼塘页面、HUD、菜谱与反馈
│   ├── farm/                   # 农场配置、地形、森林、建筑、动物与交互
│   └── world/
│       ├── World.js            # 场景与渲染器组装、PMREM 环境
│       ├── Water.js  Sky.js    # 水面、晴天天空与远山
│       ├── Terrain.js          # 地面、浅水塘底与岸石
│       ├── terrainMath.js      # 塘底、岸坡和水面高度
│       ├── Flora.js  Trees.js  # 草丛、野花、芦苇、荷叶与树林
│       ├── creaturesV2.js      # 100+ 种程序化海鲜模型
│       ├── paprikaFish.js      # CC BY 高模加载与替换
│       └── Ambient.js          # 涟漪、水花、飞鸟、蜻蜓、浮尘
├── ASSET_REFERENCES.md
├── CHANGELOG.md
├── screenshots/
└── vite.config.js
```

## 版本控制

- GitHub：`git@github.com:youyukk/chinesefood.git`
- 主分支：`master`
- 版本记录：[CHANGELOG.md](CHANGELOG.md)
- 已打标签：`v0.1.0`、`v0.2.0`、`v0.3.0`、`v0.4.0`、`v0.5.0`
- 回滚示例：

```bash
git tag --list
git checkout v0.4.0
# 或只查看某版本
git show v0.5.0 --stat
```

## Demo 边界与下一步

当前版本包含**鱼塘**与**林间农场**两个可玩场景。农场这一版把范围收在“自由漫游 → 认识九种畜禽 → 集齐见闻”，还没有把农场产物接入做菜循环。以下尚未实现：

1. **农田、厨房两个独立场景**：厨房目前只在鱼塘完成界面以菜谱步骤的形式出现；农场的蛋、奶、肉、毛等产物尚未与菜谱打通。
2. **完整 200 道中华菜谱库**：当前内置 14 道可玩的鱼塘菜谱。
3. **Tidewater 级渲染**：WebGPU、FFT 海面、体积云、GTAO、时域升采样不在当前 Three.js Demo 的范围内；当前只接入可迁移的环境反射、高模和色调。
4. 更丰富的捕捞/农场玩法：鱼的警觉、渔网时机/准星判定、不同鱼种的捕捉策略；农场动物互动、喂养与产物收集。
5. 存档、图鉴、音量设置、成就，以及正式版 UI 动效与美术。

## 调试参数

开发时可用：

```text
?recipe=steamed-bass        # 固定首道菜
&autostart=1                # 跳过开场与菜谱页，直接开局
&debug=1                    # 暴露 window.__XUNWEI__ 调试句柄
```

农场调试参数：

```text
http://localhost:5178/farm.html?debug=1&autostart=1
```

鱼塘示例：`http://localhost:5178/?recipe=steamed-bass&autostart=1&debug=1`
