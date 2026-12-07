# 海鲜模型、视觉参考与许可

## 实际使用的 CC BY 鱼类资产

为了把主要鱼种的质量拉到接近 paprika3d 展示的水平，项目从 paprika3d 资产库选用了 5 个 GLB 模型，共覆盖 7 个鱼种（Bass 同时用于海鲈鱼、Smallmouth Red Horse 同时用于两种鲤鱼）。文件位于 `public/assets/paprika/`，在加载阶段替换对应的程序化模型；其余 102 种水产仍由参数化模型生成。

| 文件 | 来源模型 | 作者 | 许可 | 项目内用途 |
| --- | --- | --- | --- | --- |
| `bass-fish-9bca3b.glb` | [Bass Fish](https://sketchfab.com/3d-models/9bca3ba7d5554df3b52e6a39cfcfd2ca) | Libraries of Life | CC BY 4.0 | 鲈鱼、海鲈鱼 |
| `tuna-fish-c5fad9.glb` | [Tuna Fish](https://sketchfab.com/3d-models/c5fad940863f47f784d792ca95e16b42) | GoldenZtuff | CC BY 4.0 | 金枪鱼 |
| `puffer-fish-f93570.glb` | [Puffer Fish](https://sketchfab.com/3d-models/f935708ddc81406084c6ace1fdb5470f) | vildurr | CC BY 4.0 | 河豚 |
| `smallmouth-red-horse-09b4c4.glb` | [Smallmouth Red Horse Fish](https://sketchfab.com/3d-models/09b4c42be7f148c7996bc68347f719c3) | rkaundinya | CC BY 4.0 | 草鱼、鲮鱼 |
| `koi-fish-f7e2e4.glb` | [Koi Fish](https://sketchfab.com/3d-models/f7e2e4858f2f438aa2832566220199f4) | lesliestowe | CC BY 4.0 | 鲤鱼 |

完整的逐项 credit 文本见 [`public/assets/CREDITS.md`](public/assets/CREDITS.md)。

资产由 paprika3D 做 meshopt 压缩与 WebP 纹理优化，原始作者及许可信息保留在 metadata/credit 中。本项目只做了运行时缩放、旋转、包围盒居中和动画播放，不修改原始纹理或几何。

## 调研过的其他开放资源

- [paprika3d · Free fish 3D models for three.js](https://paprika3d.com/docs/models/fish)：本次高模来源与质量基准；其资产库有 CC BY/CC0 的模型和完整 credit 流程。
- [Quaternius · 3D Cute Fish (CC0)](https://gdevelop.io/ja-jp/asset-store/free/3d-cute-fish-3d-cute-fish)：低多边形鱼类的面数控制、实例化与移动端资产组织参考。
- [Smithsonian Open Access 3D (CC0)](https://3d.si.edu/)：真实鱼类扫描的体形、头部、鳍位参考。
- [Grab3D · Clownfish (CC0)](https://grab3d.com/models/animals/clownfish/)：高细节鱼类的表面、眼睛与鳞片层次参考。
- [FishBase](https://www.fishbase.se/)：物种名称、体长、栖地与形态资料。

## 场景质感参考

[Tidewater](https://github.com/dgreenheck/tidewater) 是一个运行在 WebGPU/WGSL 上的海岛钓鱼游戏，参考了它的整体方向：

- 阳光、雾/海霭、天空与水面之间的统一色温；
- 物理材质、环境反射和湿表面高光；
- 高信息量的鱼模型，而不是只用轮廓色块；
- 低饱和暗部、暖高光的克制调色；
- 通过少量高光泛光/氛围层提升“空气感”。

本项目仍是 Three.js/WebGL，不包含 Tidewater 的 WebGPU 自研渲染器、FFT 海面、体积云、GTAO、时域升采样或完整后处理链。当前采用的是：

- 程序化晴天天空烘焙 PMREM，作为场景 IBL；
- 高角度太阳、指数雾、软阴影；
- 针对低对比场景的 CSS 色彩/对比度微调；
- 精选 CC BY 鱼类 GLB + 其余 102 种参数化模型；
- 移动端优先的轻量渲染预算，无全屏后处理。

## 建模策略

- 鱼类：参数化体形（纺锤、深体、鳗形、带形、鲀形、鲽形等）、鳍位/尾形、程序化皮肤纹理（鳞片、侧线、斑点、横带、渐变）。
- 贝类：闭合双壳、放射肋、生长纹、壳耳、铰合部；腹足类使用螺旋壳、壳口与腹足。
- 甲壳类：分节虾腹、额剑、触须、步足、尾扇；蟹类以甲壳、螯、步足和眼柄组合。
- 头足类、棘皮类、星虫类、水母：按各自门类结构建模。
- 性能：每个个体合并为少量 Mesh；高模鱼类仅用于代表性鱼种，其余物种使用顶点色/程序化皮肤。

## 许可提醒

CC BY 4.0 要求在使用处保留作者与许可信息。若后续继续增加外部模型，请：

1. 在 `public/assets/CREDITS.md` 记录完整 credit；
2. 在 README 或游戏内可见的 credits 入口保留来源链接；
3. 不删除原始许可证和作者信息；
4. 修改模型时注明修改内容。


## 农场篇

农场篇的 260 只动物、谷仓、鸡舍、土路、池塘、树林、灌丛和林缘剪影全部由 Three.js 基础几何与程序化 Canvas 纹理生成，没有新增第三方模型或贴图。没有牛圈、羊圈或猪圈围栏；九种动物包括鸡50、鸭30、鹅20、鸽子60、牛15、羊25、猪15、青蛙25、兔子20，全部自由散布在农场各处；3D 鼠标手与金色线框高亮也由 Three.js 几何生成；场景刻意不生成山体，只用一圈密林和连续的森林剪影收住天际线。动物模型与行为分别见 `src/farm/FarmAnimalModels.js` 和 `src/farm/FarmAnimals.js`。


## 田畴篇

田畴篇的三十八种作物、田埂、灌溉渠、木桥、农具棚、打谷场、防风林、田块色带与作物木牌全部由 Three.js 基础几何和程序化 Canvas 纹理生成，没有新增第三方模型或贴图。作物包括小麦、水稻、玉米、甘蔗、蒜、姜、葱、大豆、花生、辣椒、萝卜、白菜、红薯、土豆、高粱、油菜、芝麻和芋头。田畴不生成山体，远景只用防风林、田块和薄雾收住地平线。作物模型、实例化与风动着色器见 `src/field/FieldCropModels.js` 与 `src/field/FieldCrops.js`。


## 灶房篇

灶房篇的高梁木顶、砖地、青花瓷砖、木窗、窗外院景、一字灶台、水龙头、洗菜池、炉灶、炒锅、磨粉机、3D 调料瓶罐、立体标签与木质托架、碟子以及成品菜肴插画，全部由 Three.js 基础几何、CSS/SVG 与程序化 Canvas 纹理生成。室内环境反射使用 Three.js 自带的 `RoomEnvironment`，没有新增第三方模型、贴图或 HDR。调料架上有酱油、蚝油、花生油、盐、味精、生粉、料酒、辣椒、胡椒粉与香醋。水龙头、水槽与灶台也全部为三维网格。灶台布局与流程见 `src/kitchen/KitchenConfig.js`、`src/kitchen/KitchenRoom.js`、`src/kitchen/KitchenStations.js` 和 `src/kitchen/KitchenGame.js`。

## 田畴白色手形指针与新增蔬果

田畴的新增二十种蔬果（西红柿、苹果、凤梨、黄瓜、茄子、南瓜、冬瓜、丝瓜、苦瓜、豆角、豌豆、胡萝卜、洋葱、芹菜、生菜、菠菜、草莓、葡萄、梨、桃）全部由 Three.js 基础几何、低面数球体/圆柱/叶片和程序化顶点色生成，没有新增第三方模型或贴图。QQ 农场风格小手鼠标指针为内联 SVG（伸出食指与握拳两态），不依赖外部图片；悬停高亮与采摘残影使用程序化 Canvas 径向光晕与 Three.js 基础材质。


## 国际化与寻味旅途（v0.11.0）

五语界面与菜谱翻译为项目内静态文案，不调用翻译服务。自动语言只使用公开 IP 国家查询（api.country.is，失败回退 ipinfo.io / ipwho.is / 浏览器语言），不上传玩家输入。菜谱为结构化程序化数据，200 道菜共用同一套食材、做法与步骤模板生成；跨场景状态、逐场景计时与推荐逻辑保存在本地 localStorage。


## 菜品插画（v0.11.1）

200 道菜的插画全部由 [`src/data/dishArt.js`](src/data/dishArt.js) 用内联 SVG 程序化生成：按菜系背景、主料/配菜颜色、主料形状（鱼、虾、蟹、贝、块、叶、面）、汤汁/盘面、辣椒/葱花/芝麻与菜名印章组合。没有新增外部图片、图库或 AI 生成位图；同一菜谱 id 生成稳定插画。


## 首页弹窗与农场性能（v0.11.2）

首页弹窗复用 `src/data/dishArt.js` 的程序化菜品图；农场 260 只动物的身体、头、腿和尾部在其静止姿势下合批为单 Mesh，材质共享 `ANIMAL_MATERIAL`。农场像素比、阴影贴图、AI 更新频率和鼠标悬停拾取频率均在运行时代码中调整，没有新增外部资源。


## 厨房备料与主食加工（v0.11.3）

面食/米饭的强制主粮由菜谱生成逻辑写入 200 道菜谱数据；厨房复用既有水槽与加工机模型，不新增外部资源。出菜弹窗「再做一道」清理本地旅途状态并回到首页随机推荐。


## 鱼塘停留与田畴手型/性能（v0.11.4）

田畴复用农场 `src/farm/FarmHand.js` 的 3D 手模型；田畴性能调整在 FieldWorld/FieldCrops 运行时完成，没有新增外部资源。鱼塘停留逻辑只改变结算时机，不新增图库资源。


## 菜谱校正与新增作物（v0.11.5）

为保证“菜品—食材”一致，200 道菜使用菜品级 profile 覆盖错误关键词推断；豆腐类统一使用 `field:soybean`，并在厨房加工阶段转为豆腐。田畴新增 `bamboo`（竹笋）和 `mushroom`（香菇）两种程序化作物，复用 5×8 田垄中的最后两块地，不新增外部模型或贴图。菜谱审计脚本位于 `scripts/audit_recipes.mjs`。


## 鱼塘 3D 手型指针（v0.11.6）

鱼塘复用农场 `src/farm/FarmHand.js` 的程序化 3D 手，不新增外部模型或贴图；系统指针仅在鱼塘游戏进行中的画布上隐藏。


## 鱼塘扩展与名称提示（v0.11.7）

第二批 100 种海鲜复用现有程序化生物模型分类与皮肤生成逻辑，不新增外部美术资源。池塘扩大仅调整共享 `LAYOUT` 尺寸、树木环形位置与出生点；名称提示只使用现有 DOM 元素，去掉背景/边框/详情字段。


## 性能保护（v0.11.8）

新增 `src/world/quality.js` 运行时画质探测，不新增外部资源。低画质使用 256×128 程序化鱼皮、降低鱼体网格、关闭实时阴影/MSAA，并限制同屏鱼数与帧率；高画质保留 512×256 鱼皮与 1024 阴影。


## 难度、调味评分与玩家记录（v0.12.0）

新增 `src/data/difficulty.js`、`src/data/seasonings.js`、`src/kitchen/seasoningScore.js` 与 `src/player/profile.js`。全部为程序化逻辑和本地数据，不新增外部美术资产；浏览器指纹只在本机生成哈希，不上传。


## 支付与法务页面（v0.13.0）

新增 `unlock.html`、`pricing.html`、`privacy.html`、`terms.html`、`refund.html`、`acceptable-use.html`、`support.html` 与 `src/payment/`。没有新增外部美术资源；支付配置和 Creem 回调端点见 `src/payment/config.js` 与 `CREEM_INTEGRATION.md`。
