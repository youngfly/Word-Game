# Word-Game · 探索世界

[在线试玩](https://youngfly.github.io/Word-Game/) · [海岛巡览](https://youngfly.github.io/Word-Game/architecture.html) · [模型预览](https://youngfly.github.io/Word-Game/Preview.html)

一款用 Three.js 和 Blender 制作的海岛探索游戏。你可以从机场起飞，沿雪山和河谷滑翔，在镜湖看霸王龙散步，或到中式园林看十二生肖喷水。游戏是纯前端静态项目，无需后端或构建步骤。

## 快速开始

| 想做什么 | 打开哪个文件 | 怎么操作 |
| --- | --- | --- |
| 在岛上自由探索 | [index.html](index.html) | 点击开始，在机场出生。按 `M` 传送，按 `B` 召唤载具 |
| 近看建筑和地貌 | [architecture.html](architecture.html) | 选择视角，拖动旋转，滚轮缩放 |
| 查看自己的模型 | [Preview.html](Preview.html) | 拖入本地 `.glb` 或点击「打开 GLB」。页面不会自动加载示例 |

本地游玩时，下载并解压整个项目，保留 HTML 文件旁的 `js/` 和 `models/` 目录，用支持 WebGL 的现代浏览器打开页面。游戏默认以 **60 FPS** 为渲染目标，实际帧率取决于设备性能和场景复杂度。

**第一次游玩可以先去镜湖。** 按 `B`，选择「动物 → 霸王龙 → 前往观察」，人物会落在它附近的安全陆地上。小地图和全岛地图不显示动物传送点。沿岸可以看到它交替迈步、转弯和摆尾。按 `H` 还能切换到火箭发射镜头，按 `Esc` 返回。

## 操作指南

WASD 和方向键可以混用。靠近载具按 `F`，也可以按 `B` 打开图鉴。飞机在跑道上，汽车、摩托车、直升机和马在跑道东侧，轮船和摩托快艇分别停在港口中间和东侧栈桥。

| 状态 | 移动与转向 | 加速、制动和特殊操作 |
| --- | --- | --- |
| 步行 | W/S 前进和后退，A/D 转向 | Shift 跑步，空格跳跃。平地步行约 12 km/h，跑步约 40 km/h |
| 汽车、摩托车、马 | W 前进，S 减速后倒退，A/D 转向 | Shift 加速，空格刹停。摩托车向前加速时排气管会喷出尾焰 |
| 轮船、摩托快艇 | W 前进，S 减速后倒艇，A/D 转向 | Shift 加速，空格制动，靠岸停稳后按 F 下船 |
| 小飞机 | 登机后自动起飞，W/S 抬头和低头，A/D 转向 | Shift 加速，空格减速，F 降落 |
| 直升机 | W/S 垂直升降，A/D 转向 | Shift 前进，空格后退，F 垂直降落 |
| 滑翔伞 | W/S 加速和减速，A/D 转向 | 空格快速下降，落地自动收伞 |
| 滑雪板 | W 蹬板，A/D 压刃转向 | S 或空格刹车，F 穿板或收板 |

- **视角**　按住鼠标左键拖动环视，松开后平滑回到跟随视角。
- **地图和图鉴**　按 `M` 或 `B` 打开，再按一次关闭。打开期间游戏暂停。图鉴左侧依次为载具、建筑、地貌、天气、植物、动物和衣服。选择植物后点击「前往观察」，可以到对应植株、农田或草地附近。点击卡片查看详情，可召唤载具或传送到标有「前往」的地点。按 Esc 也能关闭图鉴。
- **跳伞**　小飞机或直升机离地面或水面至少 15 米时，按 `P` 跳伞。
- **换装**　按 `B` 打开「衣服」，点击正反面预览卡片即可换装。八套新衣为竹影侠客、白浪水手、赤焰车手、极光雪客、暮野牛仔、夜樱和服、爱琴月桂和星轨远征，选择海岛旅行者可恢复原装。骑马、摩托车、摩托快艇和滑雪板同步外观，换装不改变操作和速度。浏览器允许本地存储时会记住最后穿戴的套装。
- **时间与事件**　点击左上角时钟调整时间，按 `E` 触发火山喷发，按 `H` 观测火箭发射。

### 通行与探索

**通行**　行人、汽车、摩托车和马按各自的宽度和高度判断通道。桥上按桥面行走，轮船和摩托快艇按水深和船体轮廓判断能否通过。飞机和直升机可以在建筑区的平坦空地降落，需为机翼或旋翼留足空间。

**[摩托快艇](architecture.html#jetboat)**　按 `M` 传送到「快艇码头」，按 `F` 登艇。在海岸、湖边或河边也可以按 `B` 召唤，附近需要有足够深的水域。`W` 前进，`A` 和 `D` 转向，`S` 减速或倒艇，也可以使用方向键。按住 `Shift` 配合前进加速，按空格制动。减速靠岸后按 `F` 下艇。

**滑雪**　按 `M` 选择云霁雪山、白峰山或白笠山的雪坡。步行站在积雪上按 `F` 穿板，也可在 `B` 图鉴选择滑雪板。顺坡会自然加速，按 `↑` 蹬板，`←` `→` 压刃转向，`↓` 或空格刹车。再按 `F` 可收板，离开雪区会自动恢复步行。风会吹散滑行、转弯时溅起的雪粉。山坡偶尔会出现雪崩，雪块沿地形下滑，玩家不会受伤。

**调整时间**　点击左上角时钟，顺时针拖动橙色时针，每圈前进 12 小时，逆时针可减小已选时长。方向键每次微调 5 分钟，也可直接选择 6、12、24 或 48 小时。确认前按 `Esc` 可取消。点击「开始加速」后，镜头逐渐拉远，人物和载具停在原位，时针、云层、风雨与昼夜同步推进。到达目标时间后镜头自动复位。

**步行跳跃**　按一次 `空格` 原地起跳，也可以用 `W` 或 `↑` 配合 `Shift` 助跑。下落时，脚下到地面、水面或障碍物的净空达到 8 米会自动展开滑翔伞。从高台或陡坡向前跳时，游戏还会检查前方落差。用 WASD 或方向键控制滑翔，松开空格再按可快速下降。落地后自动收伞，恢复步行。

**飞行器跳伞**　开伞后飞行器立即回到机场原停机位。用 `←` `→` 转向，`↑` 加速滑翔，`↓` 减速，空格快速下降。接近建筑或水面时会寻找安全陆地，落地后恢复步行。想驾驶飞行器正常降落时仍用 `F`。

**地图传送**　点击右上角小地图任意位置或按 `M` 展开全岛地图，再点击地名或圆点传送。共 35 个目的地，包含快艇码头、祈年殿和狮身人面像等独立落点。传送后以步行状态到达。地面载具和船留在出发地，飞行器返回机场。

**天气与风**　全岛每隔 38 至 88 秒重新抽取一次天气，每次有 36% 概率进入雨天。雨林仍有局地雷暴。左上角时间下方会显示雨天状态，雨丝、草叶、树冠和降落伞会受风影响。

**海上天气**　从港口驶入深水区可以遇到海上阵雨、大风暴和水龙卷。外海平静 32 至 80 秒后开始降雨，随后风浪增强，约 65% 的风暴具备水龙卷生成条件。雷声按距离延迟传来。轮船和摩托快艇随浪起伏，横风会将船吹偏，靠近水龙卷时还会受到旋转气流影响。驶回浅水区可减弱风浪。按 B 打开天气图鉴查看说明。

**沙漠风沙**　吉萨和神庙周边的沙面有颗粒和风积纹。干燥时，阵风会卷起贴地浮沙，强风下会形成沙尘暴，远景逐渐隐入尘幕。下雨、飞高或离开沙区时风沙消退。

## 海岛导览

按 `M` 查看全岛地图。沿主岛北岸可以看到云霁冰原和峡湾。火山岛位于主岛东北方，北岸有摩艾石像群。

| 方位         | 建筑与地貌                                                                                                 |
| ------------ | ---------------------------------------------------------------------------------------------------------- |
| 西北 | 从湖畔小屋进入集镇，向北经过云杉林和山地城堡，向南通往罗马古城 |
| 东北 | 高地草原上的马丘比丘、山下的寺院、中式园林、圆明园西洋楼、天守阁和千本鸟居。园林北面的白笠山以富士山为原型 |
| 西南 | 港口、机场、农场、雨林中的库库尔坎金字塔、赤岩峡谷的台地石城 |
| 东南 | 吉萨金字塔群、卡纳克、卢克索和阿布辛贝神庙，向南过稀树草原和村寨到海滩 |

### 镜湖与火箭发射场

镜湖东岸的[火箭发射塔](architecture.html#launch)可从地图直接传送，也可以沿山寺西南的道路抵达。火箭和塔架参考 [NASA 阿波罗 11 号发射场照片](https://www.nasa.gov/history/50-years-ago-apollo-11-rolls-out-to-the-launch-pad/)，保留土星五号的外形，箭身改为 CHINA 和五星红旗涂装。巡览中可切换全景、登舱廊桥和发动机近景。

**火箭发射**　在游戏中按 `H` 即可从任意地点观测发射。吊机和连接臂先撤离，五台发动机依次点火，底部压紧臂松开后火箭升空。演示约 34 秒，离塔后逐渐加速播放。观测时人物或载具停在原地。按 `Esc` 可提前返回，发射结束后可再按 `H` 重放。建筑巡览中的三个发射场视角也支持 `H` 发射，`Esc` 会复位。

全岛地表按区域和坡度混合草叶、岩层、细沙与风积雪纹。农场分区种植小麦、玉米和南瓜。河水从北部雪山流入镜湖，穿过赤岩峡谷汇入翡翠湖，最后注入南部海湾。各区内有道路连接主要聚落，跨区可以驾驶飞机或直升机。

## 建筑与地貌巡览

[吉萨三大金字塔](architecture.html#desert)的塔高依次约为 350.8 米、343.6 米和 155.6 米。胡夫金字塔高为人物站立高度的 100 倍，三座塔的底边与塔高等比放大，塔心间距在此基础上缩短 28%。

打开 [海岛巡览](architecture.html)，可以切换 104 个建筑、雕塑、载具与地貌视角。拖动旋转，滚轮缩放，按 A、D 或左右方向键切换，点击“复位”回到当前地点的默认视角。巡览使用固定日光，与游戏共用模型和地形。“峡谷河流 · 近水视角”会持续播放水流动画。选择“近看风积沙纹”可查看沙粒和波纹，切到“吉萨 · 沙尘暴”可直接预览强风扬沙。选择“云霁雪山 · 雪崩”能直接观看雪崩。

[高地草甸 · 雪山与野花](architecture.html#meadow)可近看随风摇曳的草叶和野花。全岛适宜的绿地按地形和气候成片生长，草丛随距离逐步抽稀，远景以草皮纹理衔接。草和花不参与碰撞。

穹顶大殿参考了阿布扎比谢赫扎耶德大清真寺的[穹顶](<https://www.szgmc.gov.ae/en/islamic-architecture/The%20Domes>)和[宣礼塔](https://www.szgmc.gov.ae/en/islamic-architecture/the-minarets)。海晏堂旁的大水法依据[复原示意](https://www.visitbeijing.com.cn/article/47QsMYnsQMy)和[北京市政府介绍](https://www.beijing.gov.cn/renwen/sy/whkb/202007/t20200723_1956970.html)设计，以完整喷水状态呈现。两处建筑均按游戏尺度取舍。

以下三处遗迹和稀树草原村寨都可以从地图直接传送。造型参考实景照片，尺寸和布局按游戏地形与角色步幅调整。

- 火山岛北岸的摩艾石像群参考[汤加里基群像照片](https://www.lightroom-plugins.com/WebEngineExample/bin/images/LargeImages/5DM36090.jpg)。石台上有 15 尊摩艾，面向岛内，其中一尊戴红色石冠。
- 热带雨林的[库库尔坎金字塔](https://upload.wikimedia.org/wikipedia/commons/1/11/Chichen_Norte.JPG)有九层台基，每面有 91 级台阶。从蛇头之间沿中轴向上就能进入顶层神庙。
- 高地草原上的[马丘比丘](https://www.touropia.com/gfx/b/2025/08/Machu_Picchu.jpg)坐落在双峰前。沿梯田中央的石阶登上广场，向西上行经过太阳神殿，可抵达三窗神庙和拴日石。
- 选择“稀树草原 · 风吹草浪”可近看风吹草叶。草原村寨外的草丛根据相机位置分块加载，远处逐渐过渡为地表纹理。

在地图选“天守阁”可抵达御道。过南桥进城，沿白樱、粉樱之间的石路走到天守阁台阶。西侧有池泉、太鼓桥、茶屋和苔庭，东侧有枯山水和神社。城郭造型参考[大阪城天守阁](https://osakacastle.net/exhibition/)，按岛上空间重新布局。

在天守阁前向西转，沿池塘北侧小路到路口，再向北过桥就能到达“千本鸟居”，也可从地图直接传送。参道参考[伏见稻荷大社](https://inari.jp/trip/map01/)，沿白笠山南坡折返约 700 米，穿过 182 座鸟居可到达石狐守候的山腰奥社。

巡览从阿布辛贝大神庙开始。前四个视角分别展示正立面、巨像、残像和日神龛。造型参考 Francisco Anzola 的[大神庙正面照片](https://commons.wikimedia.org/wiki/File:Abu_Simbel_Main_Temple_%282346939149%29.jpg)。砂岩肌理由程序生成，铭文为装饰性仿刻。

吉萨三塔按[测量表 I、II](https://gizamedia.rc.fas.harvard.edu/documents/legon_de_10_1988.pdf#page=12)的底边与中心间距缩至一半。为方便游览，三座神庙集中在塔群南面。[卡纳克](https://egymonuments.gov.eg/en/archaeological-sites/karnak/)多柱厅的中轴线通向狮身像大道，沿大道向南可到[卢克索](https://egymonuments.gov.eg/monuments/luxor-temple)的塔门，途中向西转可到[阿布辛贝](https://egymonuments.gov.eg/en/archaeological-sites/abu-simbel/)。

[祈年殿](architecture.html#qiniandian)位于中式园林东北侧。按 `M` 点击「祈年殿」可传送到南侧御路，沿正面石阶可登上三层坛台。建筑巡览另有和玺彩画与匾额近景。

[中式建筑群](architecture.html#garden)由四座门楼和粉墙围合。中式园林居中，西院是山寺，东院是祈年殿。小地图统一显示「中式建筑群」，全岛地图保留五个独立传送点。

从中式园林的月洞门出发，沿路向南走约 58 米到西洋楼海晏堂前庭，沿南侧环路向西可到大水法。模型参考[故宫博物院《海晏堂西面》](https://www.dpm.org.cn/collection/paint/370850.html)，按游戏尺度设计。十二生肖每两个游戏小时轮换喷水，正午 12:00 到 12:15 齐喷。巡览默认展示齐喷时刻，可在下拉框中逐尊查看。

## 模型资源与部署

祈年殿由游戏和建筑巡览共用的建筑代码生成。发布时保留三个 HTML 入口、`js/` 和下列霸王龙模型资源的相对路径。GitHub Pages 可直接发布这些静态文件。

| 资源 | 使用位置 | 加载方式 |
| --- | --- | --- |
| `js/buildings/qiniandian_v1.0.js` | 游戏及建筑巡览中的祈年殿 | 相机首次进入 670 米内生成精细构件，之后重复使用 |
| `models/trex_walk.glb.js` | 游戏中的镜湖霸王龙 | 玩家进入 340 米内开始加载，280 米内显示 |

霸王龙使用 `TRex_Walk_InPlace` 动画和 20 根骨骼。模型按人物站立高度的 4.1 倍等比缩放，站高约 14.4 米，体长约 41.5 米。游戏按沿岸行进距离推进动画，并根据脚掌位置调整落地高度。吉萨的狮身人面像由代码生成，不依赖外部模型。

### 更新模型

1. 将 Blender 导出的源文件放到本地 `models/`。Git 忽略 `blender/` 和原始 `*.glb`，克隆仓库后可以直接运行游戏。重新打包时才需要相应的源文件。
2. 在项目根目录用 Node.js 运行下面的命令。省略模型名时默认打包霸王龙。
3. 提交生成的 `.glb.js`。新增模型还需在 [模型管理器](js/models/models_v1.0.js) 的 `ids` 中登记，并在场景代码中调用 `await GameModels.load('模型名')`。

```sh
node js/models/pack-hall.cjs trex_walk
node tests/models.cjs
```

**预览器与游戏的格式支持不同。** 独立的 [Preview.html](Preview.html) 可以单独分享，支持内嵌贴图、动画和 Meshopt 压缩的 GLB 2.0，不支持 Draco、KTX2 或外部资源。游戏的轻量加载器支持无贴图、未压缩、顶点属性连续存储的三角网格，以及部分骨骼和形变动画。打包只做 Gzip 压缩和 Base64 编码，不会转换模型的材质或动画格式。

## 本地验证

在项目根目录运行以下命令。测试使用仓库自带的 Three.js，无需安装 npm 依赖。

| 命令 | 检查内容 |
| --- | --- |
| `node tests/architecture.cjs` | 海岛面积、地形、水系、道路、建筑碰撞和通行、祈年殿构件及远近切换 |
| `node tests/gameplay.cjs` | 帧率控制、移动与制动、传送、跳伞、滑雪、霸王龙路线、天气与火箭发射 |
| `node tests/models.cjs` | 模型解压、缓存与重试、霸王龙尺寸和步态、建筑巡览依赖。有源文件时还会核对打包结果 |

要检查部署后的相对路径，可在项目根目录运行 `python -m http.server 8000 --bind 127.0.0.1`，访问 [本地游戏](http://127.0.0.1:8000/)。传送到祈年殿和霸王龙附近，确认精细模型与行走动画正常。自动化玩法测试模拟了浏览器输入和绘图接口，画面效果需在浏览器中检查。

## 源码索引

页面通过普通脚本按顺序加载模块。修改入口时保留依赖顺序，游戏主程序 `js/core/game_v1.0.js` 最后加载。

| 文件 | 职责 |
| --- | --- |
| [js/buildings/architecture_v1.0.js](js/buildings/architecture_v1.0.js) | 建筑装配、台地石城与草原村寨、门窗与曲面屋顶 |
| [js/buildings/buildingParts_v1.0.js](js/buildings/buildingParts_v1.0.js) | 住宅、旗帜、行道树、路灯、长椅与通用四棱台 |
| [js/buildings/castle_v1.0.js](js/buildings/castle_v1.0.js) | 山城城堡、城门和塔楼 |
| [js/buildings/town_v1.0.js](js/buildings/town_v1.0.js) | 小镇街区与教堂 |
| [js/buildings/village_v1.0.js](js/buildings/village_v1.0.js) | 村庄与湖畔小屋 |
| [js/buildings/pagoda_v1.0.js](js/buildings/pagoda_v1.0.js) | 山寺与多层宝塔 |
| [js/buildings/boats_v1.0.js](js/buildings/boats_v1.0.js) | 海上帆船与镜湖游船 |
| [js/buildings/farm_v1.0.js](js/buildings/farm_v1.0.js) | 农场、农田与作物 |
| [js/buildings/windmills_v1.0.js](js/buildings/windmills_v1.0.js) | 风车与旋转叶片 |
| [js/buildings/harbor_v1.0.js](js/buildings/harbor_v1.0.js) | 港口、仓库与栈桥 |
| [js/buildings/beach_v1.0.js](js/buildings/beach_v1.0.js) | 沙滩、贝壳与海滨设施 |
| [js/buildings/lighthouse_v1.0.js](js/buildings/lighthouse_v1.0.js) | 灯塔 |
| [js/buildings/runway_v1.0.js](js/buildings/runway_v1.0.js) | 机场、跑道与机库 |
| [js/buildings/japanCastle_v1.0.js](js/buildings/japanCastle_v1.0.js) | 天守阁、石灯笼、拱桥与日本园区装配 |
| [js/buildings/giza_v1.0.js](js/buildings/giza_v1.0.js) | 吉萨金字塔、狮身人面像、骆驼与绿洲 |
| [js/buildings/volcano_v1.0.js](js/buildings/volcano_v1.0.js) | 火山岛村落、熔岩湖与喷发动画 |
| [js/buildings/rome_v1.0.js](js/buildings/rome_v1.0.js) | 古罗马神庙、凯旋门、斗兽场与水道桥 |
| [js/buildings/chinaGarden_v1.0.js](js/buildings/chinaGarden_v1.0.js) | 中式园林、庭院水景、竹林与建筑群装配 |
| [js/buildings/courtLandscape_v1.0.js](js/buildings/courtLandscape_v1.0.js) | 中式建筑群铺地、园林水池、假山与配植 |
| [js/buildings/mosque_v1.0.js](js/buildings/mosque_v1.0.js) | 清真寺、穹顶、宣礼塔与喷泉 |
| [js/buildings/dashuifa_v1.0.js](js/buildings/dashuifa_v1.0.js) | 远瀛观、大水法、喷水双塔和铜鹿猎犬 |
| [js/buildings/egypt_v1.0.js](js/buildings/egypt_v1.0.js) | 卡纳克神庙、卢克索神庙和狮身像大道 |
| [js/buildings/karnakArt_v1.0.js](js/buildings/karnakArt_v1.0.js) | 卡纳克神庙外墙、塔门与浮雕 |
| [js/buildings/grottoes_v1.0.js](js/buildings/grottoes_v1.0.js) | 赤岩峡谷三座石窟、主佛与崖壁造像 |
| [js/buildings/metro_v1.0.js](js/buildings/metro_v1.0.js) | 镜湖新城街区、公共建筑、公园与街道设施 |
| [js/buildings/metroTowers_v1.0.js](js/buildings/metroTowers_v1.0.js) | 新城地标广场、埃菲尔铁塔、东京塔与哈利法塔 |
| [js/buildings/liberty_v1.0.js](js/buildings/liberty_v1.0.js) | 自由女神像、火炬与星形基座 |
| [js/buildings/haiyan_v1.0.js](js/buildings/haiyan_v1.0.js) | 海晏堂、贝壳水景和十二生肖水力钟 |
| [js/buildings/heritage_v1.0.js](js/buildings/heritage_v1.0.js) | 摩艾群像、库库尔坎金字塔、马丘比丘和石材纹理 |
| [js/buildings/japan_v1.0.js](js/buildings/japan_v1.0.js) | 城郭、庭园、神社、樱花和千本鸟居 |
| [js/buildings/castleTown_v1.0.js](js/buildings/castleTown_v1.0.js) | 天守阁三岸城下町、木格民宅、茶屋、旅笼、钱汤、工坊、番所与沿街陈列 |
| [js/buildings/launch_v1.0.js](js/buildings/launch_v1.0.js) | 镜湖发射场、土星五号、脐带塔与廊桥 |
| [js/buildings/launchFlight_v1.0.js](js/buildings/launchFlight_v1.0.js) | 发射时序、升空运动、烟气、尾焰与观测镜头 |
| [js/buildings/qiniandian_v1.0.js](js/buildings/qiniandian_v1.0.js) | 祈年殿、御路、坛台通行和远近模型切换 |
| [js/buildings/simbel_v1.0.js](js/buildings/simbel_v1.0.js) | 阿布辛贝岩窟、拉美西斯二世巨像和砂岩材质 |
| [js/characters/travel_v1.0.js](js/characters/travel_v1.0.js) | 安全落点搜索和降落伞模型 |
| [js/characters/trex_v1.0.js](js/characters/trex_v1.0.js) | 镜湖霸王龙的巡游路线、骨骼动画和脚掌贴地 |
| [js/characters/outfits_v1.0.js](js/characters/outfits_v1.0.js) | 服装建模、正反面预览、同步换装和本地存储 |
| [js/characters/walker_v1.0.js](js/characters/walker_v1.0.js) | 行人步行、跳跃、落地和滑翔姿势 |
| [js/core/guide_v1.0.js](js/core/guide_v1.0.js) | 海岛图鉴、载具召唤和地点导航 |
| [js/core/game_v1.0.js](js/core/game_v1.0.js) | 主程序：渲染器、键盘操控、自动起飞、飞行、镜头、界面 |
| [js/core/map_v1.0.js](js/core/map_v1.0.js) | 全岛地图（`M` 键）与右上角圆形小地图 |
| [js/core/motion_v1.0.js](js/core/motion_v1.0.js) | 速度、阻力、坡度、制动和转向 |
| [js/core/sand_v1.0.js](js/core/sand_v1.0.js) | 沙面材质、局地阵风、沙粒与尘幕 |
| [js/core/marine_v1.0.js](js/core/marine_v1.0.js) | 海上天气周期、风场、水龙卷与闪电 |
| [js/core/scene_v1.0.js](js/core/scene_v1.0.js) | 场景几何、道路、地形、水面、天空、灯光和植被 |
| [js/core/time_v1.0.js](js/core/time_v1.0.js) | 调时表盘、加速播放与镜头过渡 |
| [js/core/world_v1.0.js](js/core/world_v1.0.js) | 地形高度、雪线、水系、道路和站点布局 |
| [js/lib/three.min.js](js/lib/three.min.js) | three.js 运行库 |
| [js/models/GLTFLoader.js](js/models/GLTFLoader.js) | 解析无贴图 GLB、骨骼动画及形变动画 |
| [js/models/models_v1.0.js](js/models/models_v1.0.js) | 模型登记、按需加载与缓存 |
| [js/models/pack-hall.cjs](js/models/pack-hall.cjs) | 把指定的 GLB 打包为游戏运行资源 |
| [js/vehicles/car_v1.0.js](js/vehicles/car_v1.0.js) | 地面载具：汽车与摩托车、碰撞检测、车灯和加速尾焰 |
| [js/vehicles/heli_v1.0.js](js/vehicles/heli_v1.0.js) | 直升机：可垂直起降 |
| [js/vehicles/horse_v1.0.js](js/vehicles/horse_v1.0.js) | 马匹：地面载具，骑手仅在玩家骑马时出现 |
| [js/vehicles/jetboat_v1.0.js](js/vehicles/jetboat_v1.0.js) | 摩托快艇、骑乘姿态、加速侧倾与喷泵尾浪 |
| [js/vehicles/plane_v1.0.js](js/vehicles/plane_v1.0.js) | 小飞机模型（机头朝 +Z） |
| [js/vehicles/ship_v1.0.js](js/vehicles/ship_v1.0.js) | 轮船：仅水面行驶，浅水搁浅，码头 / 栈桥 / 礁石阻挡 |
| [js/vehicles/snowboard_v1.0.js](js/vehicles/snowboard_v1.0.js) | 雪坡、滑雪板、雪崩和飞雪 |
