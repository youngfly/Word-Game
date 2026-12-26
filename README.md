# Word-Game · 探索世界

[在线试玩](https://youngfly.github.io/Word-Game/) · [海岛巡览](https://youngfly.github.io/Word-Game/architecture.html) · [模型预览](https://youngfly.github.io/Word-Game/Preview.html)

一款用 Three.js 制作的海岛探索游戏。你可以从机场起飞，沿雪山和河谷滑翔，到星梦影城乐园坐过山车，或在镜湖综合体育中心和电脑打一场网球。游戏是纯前端静态项目，无需后端或构建步骤。

[操作指南](#操作指南) · [乐园与球场](#乐园与球场) · [海岛导览](#海岛导览) · [建筑高度一览](#建筑高度一览) · [模型资源与部署](#模型资源与部署) · [本地验证](#本地验证) · [源码索引](#源码索引)

## 快速开始

| 想做什么 | 打开哪个文件 | 怎么操作 |
| --- | --- | --- |
| 在岛上自由探索 | [index.html](index.html) | 从镜湖新城西侧住宅区出发。按 `M` 传送，按 `B` 召唤载具 |
| 近看建筑和地貌 | [architecture.html](architecture.html) | 选择视角，拖动旋转，滚轮缩放 |
| 查看自己的模型 | [Preview.html](Preview.html) | 拖入本地 `.glb` 或点击「打开 GLB」。页面不会自动加载示例 |

本地游玩时，下载并解压项目，保留 `index.html` 旁的完整 `js/` 和 `fonts/` 目录，用现代浏览器打开 `index.html`。等进度到达 100% 后点击开始。加载期间可以切换标签页，浏览器冻结或休眠页面时仍可能暂停。游戏以 **60 FPS** 为渲染目标，实际帧率取决于设备性能和场景复杂度。

主游戏默认优先使用 **Three.js r182 + WebGPU**。推荐从 HTTPS 或本机回环地址打开。若页面没有 WebGPU 权限或设备初始化失败，会自动使用 WebGL 兼容版。设备运行中丢失时，会重新加载页面并切换到兼容版，当前局内状态会重置。可用 `index.html?renderer=webgl` 强制使用旧版。进入游戏后在控制台查看 `window.__dbg.renderer.domElement.dataset.renderer`，结果为 `webgpu` 或 `webgl`。独立建筑巡览页沿用 WebGL。

**第一次游玩可以先去镜湖。** 按 `B` 搜索「镜湖」，选中地貌条目后点击「前往」。沿岸可以看到游船和湖心漩涡。按 `H` 切换到火箭发射镜头，按 `Esc` 返回。

## 操作指南

WASD 和方向键可以混用。靠近载具按 `F`。小飞机在西南机场跑道上，轮船和摩托快艇分别停在港口中间和东侧栈桥。汽车、摩托车、直升机和马需要按 `B` 打开图鉴召唤。

| 状态 | 移动与转向 | 加速、制动和特殊操作 |
| --- | --- | --- |
| 步行 | W/S 前进和后退，A/D 转向 | Shift 跑步，空格跳跃。平地步行约 12 km/h，跑步约 40 km/h |
| 汽车、摩托车、马 | W 前进，S 减速后倒退，A/D 转向 | Shift 加速，空格刹停。摩托车向前加速时排气管会喷出尾焰 |
| 轮船、摩托快艇 | W 前进，S 减速后倒艇，A/D 转向 | Shift 加速，空格制动，靠岸停稳后按 F 下船 |
| 小飞机 | 登机后自动起飞，W/S 抬头和低头，A/D 转向 | Shift 加速，空格减速。飞到距地面 30 米以内，按 F 尝试降落 |
| 直升机 | W/S 垂直升降，A/D 转向 | Shift 前进，空格后退，F 垂直降落 |
| 滑翔伞 | W/S 加速和减速，A/D 转向 | 空格快速下降，落地自动收伞 |
| 滑雪板 | W 蹬板，A/D 压刃转向 | S 或空格刹车，F 穿板或收板 |
| 苍隼动力甲 | W/S 前后移动，A/D 转向 | 空格起飞或上升，松开悬停，Shift 加速，按住 C 下降着陆 |

- **视角**　按住鼠标左键拖动环视，松开后平滑回到跟随视角。
- **地图和图鉴**　按 `M` 打开地图，按 `B` 打开图鉴，再按相同按键关闭。打开期间游戏暂停。图鉴可跨分类搜索载具、建筑、地貌、天气、植物、动物、衣服和娱乐项目。点击「☆ 收藏」保存常用条目，在「收藏」页集中查看。植物条目可通过「前往观察」到达附近。
- **跳伞**　小飞机或直升机离地面或水面至少 15 米时，按 `P` 跳伞。
- **换装**　按 `B` 打开「衣服」，点击正反面预览卡片即可换装。选择「海岛旅行者」恢复原装。浏览器允许本地存储时会记住最后穿戴的套装和图鉴收藏。
- **动力甲飞行**　穿上「苍隼动力甲」，步行到头顶无遮挡的地方，按空格起飞。穿这套衣服时空格用于飞行，换回普通服装后恢复跳跃。
- **时间与事件**　点击左上角时钟调整时间，按 `E` 触发火山喷发，按 `H` 观测火箭发射。

### 乐园与球场

**[星梦影城乐园](architecture.html#starlight)**　从北门进入电影街，绕过喷泉，到站牌旁按 `F` 进入第一视角。乐园有极速彗星过山车、云端摩天轮、旋转木马、午夜钟楼鬼屋、云霄跳楼机和彩虹旋转茶杯。体验结束后自动回到上客区，也可按 `F` 或 `Esc` 提前返回。去鬼屋可沿中央横街向东，再向南转入正门，摩天轮在更东侧。

**[镜湖综合体育中心](architecture.html#sports)**　步行进入网球场或羽毛球场，按 `F` 挑战电脑。用 WASD 或方向键移动和瞄准。比赛结束按 `R` 再来一局，按 `F` 或 `Esc` 退出。

| 项目 | 空格 | J | K | 规则 |
| --- | --- | --- | --- | --- |
| 网球 | 发球、抽球或截击 | 切削 | 强击 | 抢七，须领先两分。接发球要等球先落地 |
| 羽毛球 | 发球或高远球 | 网前吊球 | 扣杀 | 先得 7 分且领先两分获胜，11 分封顶 |

足球和射击目前只在娱乐图鉴中展示，尚未开放比赛。

### 通行与探索

**通行**　行人、汽车、摩托车和马按各自的宽度和高度判断通道。桥上按桥面行走，轮船和摩托快艇按水深和船体轮廓判断能否通过。飞机和直升机可以在建筑区的平坦空地降落，需为机翼或旋翼留足空间。

**[摩托快艇](architecture.html#jetboat)**　按 `M` 传送到「快艇码头」，按 `F` 登艇。在海岸、湖边或河边也可以按 `B` 召唤，附近需要有足够深的水域。`W` 前进，`A` 和 `D` 转向，`S` 减速或倒艇，也可以使用方向键。按住 `Shift` 配合前进加速，按空格制动。减速靠岸后按 `F` 下艇。

**滑雪**　按 `M` 选择云霁雪山、白峰山或白笠山的雪坡。步行站在积雪上按 `F` 穿板，也可在 `B` 图鉴选择滑雪板。顺坡会自然加速，按 `↑` 蹬板，`←` `→` 压刃转向，`↓` 或空格刹车。再按 `F` 可收板，离开雪区会自动恢复步行。风会吹散滑行、转弯时溅起的雪粉。山坡偶尔会出现雪崩，雪块沿地形下滑，玩家不会受伤。

**调整时间**　点击左上角时钟，顺时针拖动橙色时针，每圈前进 12 小时，逆时针可减小已选时长。方向键每次微调 5 分钟，也可直接选择 6、12、24 或 48 小时。确认前按 `Esc` 可取消。点击「开始加速」后，镜头逐渐拉远，人物和载具停在原位，时针、云层、风雨与昼夜同步推进。到达目标时间后镜头自动复位。

**步行跳跃**　按一次 `空格` 原地起跳，也可以用 `W` 或 `↑` 配合 `Shift` 助跑。下落时，脚下到地面、水面或障碍物的净空达到 8 米会自动展开滑翔伞。从高台或陡坡向前跳时，游戏还会检查前方落差。用 WASD 或方向键控制滑翔，松开空格再按可快速下降。落地后自动收伞，恢复步行。

**飞行器跳伞**　开伞后飞行器立即回到机场原停机位。用 `←` `→` 转向，`↑` 加速滑翔，`↓` 减速，空格快速下降。接近建筑或水面时会寻找安全陆地，落地后恢复步行。想驾驶飞行器正常降落时仍用 `F`。

**地图传送**　两种地图默认隐藏传送点名称，鼠标悬停圆点时显示地名。点击右上角小地图只会展开全岛地图，也可按 `M` 展开。点击全岛地图上的圆点即可传送，红箭头表示当前位置。传送后以步行状态到达，地面载具和船留在出发地，飞行器返回机场。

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

### 镜湖新城与两座机场

| 地点 | 可以做什么 |
| --- | --- |
| [镜湖新城](architecture.html#metro) | 沿街区寻找医院、学校和公园，登高俯瞰埃菲尔铁塔、东京塔、哈利法塔、自由女神像和东方明珠塔 |
| [镜湖北机场](architecture.html#northAirport) | 从北郊公路抵达航站楼，观察 A01、A03 机位的旅客、廊桥和地勤车辆。两架客机轮流滑行、起飞和返场，开放维修位可步行或驾车进入 |
| [星环核电站](architecture.html#nuclear) | 从新城东南郊进入，沿北门大道看反应堆穹顶和冷却塔上方随风飘散的水汽 |
| [星梦影城乐园](architecture.html#starlight) 与 [镜湖综合体育中心](architecture.html#sports) | 到城南体验游乐设施，或进入网球场、羽毛球场参加单打 |

想自己开飞机，请在地图上选主岛西南的「机场」，这里是飞行器返航点。也可以在平坦开阔处按 `B` 召唤小飞机。镜湖北机场的大型客机由程序控制，穿越停机坪时请留意滑行路线。

### 镜湖与火箭发射场

发射塔东侧是[航天研究中心](architecture.html#research)。两翼实验楼通过空中连廊连接飞控大厅，从双天线之间向西可望见火箭。

镜湖东岸的[火箭发射塔](architecture.html#launch)可从地图直接传送，也可以沿山寺西南的道路抵达。火箭和塔架参考 [NASA 阿波罗 11 号发射场照片](https://www.nasa.gov/history/50-years-ago-apollo-11-rolls-out-to-the-launch-pad/)，保留土星五号的外形，箭身改为 CHINA 和五星红旗涂装。巡览中可切换全景、登舱廊桥和发动机近景。

**火箭发射**　在游戏中按 `H` 即可从任意地点观测发射。吊机和连接臂先撤离，五台发动机依次点火，底部压紧臂松开后火箭升空。演示约 34 秒，离塔后逐渐加速播放。观测时人物或载具停在原地。按 `Esc` 可提前返回，发射结束后可再按 `H` 重放。建筑巡览中的三个发射场视角也支持 `H` 发射，`Esc` 会复位。

全岛地表按区域和坡度混合草叶、岩层、细沙与风积雪纹。农场分区种植小麦、玉米和南瓜。河水从北部雪山流入镜湖，穿过赤岩峡谷汇入翡翠湖，最后注入南部海湾。各区内有道路连接主要聚落，跨区可以驾驶飞机或直升机。

## 建筑与地貌巡览

[吉萨三大金字塔](architecture.html#desert)的塔高依次约为 350.8 米、343.6 米和 155.6 米。胡夫金字塔高为人物站立高度的 100 倍，三座塔的底边与塔高等比放大，塔心间距在此基础上缩短 28%。

打开[海岛巡览](architecture.html)，在下拉菜单选择地点和视角。拖动旋转，滚轮缩放，按 `A`、`D` 或左右方向键切换，点击「复位」回到当前视角。巡览与游戏共用模型和地形，可以直接查看客机起降、东方明珠塔夜景、雪崩和沙尘暴。

沿北岸可看[云霁冰原与峡湾](architecture.html#icefield)。镜湖北机场以北有[五彩池](architecture.html#terraces)，切换到[层池叠水](architecture.html#spill)可近看水流。山寺后方是[青溪峰林](architecture.html#karst)，再往北是[武陵峰林](architecture.html#wuling)。想看风蚀长垄和石窗，可直接打开[雅丹魔鬼城](architecture.html#yardang)。

[高地草甸 · 雪山与野花](architecture.html#meadow)可近看随风摇曳的草叶和野花。全岛适宜的绿地按地形和气候成片生长，草丛随距离逐步抽稀，远景以草皮纹理衔接。草和花不参与碰撞。

穹顶大殿参考了阿布扎比谢赫扎耶德大清真寺的[穹顶](<https://www.szgmc.gov.ae/en/islamic-architecture/The%20Domes>)和[宣礼塔](https://www.szgmc.gov.ae/en/islamic-architecture/the-minarets)。海晏堂旁的大水法依据[复原示意](https://www.visitbeijing.com.cn/article/47QsMYnsQMy)和[北京市政府介绍](https://www.beijing.gov.cn/renwen/sy/whkb/202007/t20200723_1956970.html)设计，以完整喷水状态呈现。两处建筑均按游戏尺度取舍。

以下三处遗迹和稀树草原村寨都可以从地图直接传送。造型参考实景照片，尺寸和布局按游戏地形与角色步幅调整。

- 火山岛北岸的摩艾石像群参考[汤加里基群像照片](https://www.lightroom-plugins.com/WebEngineExample/bin/images/LargeImages/5DM36090.jpg)。石台上有 15 尊摩艾，面向岛内，其中一尊戴红色石冠。
- 热带雨林的[库库尔坎金字塔](https://upload.wikimedia.org/wikipedia/commons/1/11/Chichen_Norte.JPG)有九层台基，每面有 91 级台阶。从蛇头之间沿中轴向上就能进入顶层神庙。
- 高地草原上的[马丘比丘](https://www.touropia.com/gfx/b/2025/08/Machu_Picchu.jpg)坐落在双峰前。沿梯田中央的石阶登上广场，向西上行经过太阳神殿，可抵达三窗神庙和拴日石。 在[石城巡览](architecture.html#machu)中切换至守望屋和东侧石巷，可近看梯形门窗、凿石山墙和茅顶屋架。
- 选择“稀树草原 · 风吹草浪”可近看风吹草叶。草原村寨外的草丛根据相机位置分块加载，远处逐渐过渡为地表纹理。

在地图选“天守阁”可抵达御道。过南桥进城，沿白樱、粉樱之间的石路走到天守阁台阶。西侧有池泉、太鼓桥、茶屋和苔庭，东侧有枯山水和神社。城郭造型参考[大阪城天守阁](https://osakacastle.net/exhibition/)，按岛上空间重新布局。

在天守阁前向西转，沿池塘北侧小路到路口，再向北过桥就能到达“千本鸟居”，也可从地图直接传送。参道参考[伏见稻荷大社](https://inari.jp/trip/map01/)，沿白笠山南坡折返约 700 米，穿过 182 座鸟居可到达石狐守候的山腰奥社。

巡览从阿布辛贝大神庙开始。前四个视角分别展示正立面、巨像、残像和日神龛。造型参考 Francisco Anzola 的[大神庙正面照片](https://commons.wikimedia.org/wiki/File:Abu_Simbel_Main_Temple_%282346939149%29.jpg)。砂岩肌理由程序生成，铭文为装饰性仿刻。

吉萨三塔的布局参考[测量表 I、II](https://gizamedia.rc.fas.harvard.edu/documents/legon_de_10_1988.pdf#page=12)。为方便游览，三座神庙集中在塔群南面。[卡纳克](https://egymonuments.gov.eg/en/archaeological-sites/karnak/)多柱厅的中轴线通向狮身像大道，沿大道向南可到[卢克索](https://egymonuments.gov.eg/monuments/luxor-temple)的塔门，途中向西转可到[阿布辛贝](https://egymonuments.gov.eg/en/archaeological-sites/abu-simbel/)。

[祈年殿](architecture.html#qiniandian)位于中式园林东北侧。按 `M` 点击「祈年殿」可传送到南侧御路，沿正面石阶可登上三层坛台。建筑巡览另有和玺彩画与匾额近景。

[中式建筑群](architecture.html#garden)由四座门楼和粉墙围合。中式园林居中，西院是山寺，东院是祈年殿。右上角小地图将院落合并为一个圆点，全岛地图保留各建筑的独立传送点。

从中式园林的月洞门出发，沿路向南走约 58 米到西洋楼海晏堂前庭，沿南侧环路向西可到大水法。模型参考[故宫博物院《海晏堂西面》](https://www.dpm.org.cn/collection/paint/370850.html)，按游戏尺度设计。十二生肖每两个游戏小时轮换喷水，正午 12:00 到 12:15 齐喷。巡览默认展示齐喷时刻，可在下拉框中逐尊查看。

## 建筑高度一览

单位为游戏内的米，海平面为 0。按当前模型整理，数值保留两位小数。地图配置中的 `clear` 表示预留净空，楼高取自模型。

- **建筑高度**从场地基准面量至建筑或建筑群的最高点，包含台基、顶饰、天线等。主体和附属构件有明显高差时，在末列拆开说明。
- **顶部海拔**为场地标高加建筑高度。比较单体比例看建筑高度，比较远处天际线看顶部海拔。斜坡和多级台地上的数值包含场地内部高差。
- 翡翠湖水面海拔 9.00，清真寺平台高出水面 1.80。主穹顶含月牙高出水面 89.36，宣礼塔高出水面 99.14。

### 主要地标与聚落

| 建筑或地标 | 建筑高度 | 场地标高 | 顶部海拔 | 主体与最高点 |
|---|---:|---:|---:|---|
| 哈利法塔 | 828.00 | 24.00 | 852.00 | 塔身 714，塔尖 114 |
| 东京塔 | 333.00 | 24.00 | 357.00 | 上层观景台 246，天线从 257 开始 |
| 埃菲尔铁塔 | 330.00 | 24.00 | 354.00 | 高层观景台 273，天线从 279 开始 |
| 新城西侧阶梯尖顶塔 | 254.00 | 24.00 | 278.00 | 主体 194，塔冠和天线合计 60 |
| 胡夫金字塔 | 233.87 | 32.00 | 265.87 | 约为游戏角色身高的 66.67 倍 |
| 哈夫拉金字塔 | 229.08 | 32.00 | 261.08 | — |
| 新城东北阶梯尖顶塔 | 211.00 | 24.00 | 235.00 | 主体 151，塔冠和天线合计 60 |
| 新城弧幕金融楼 | 191.41 | 24.00 | 215.41 | 玻璃幕墙到 168，上方为金属塔冠 |
| 发射场服务塔 | 133.46 | 14.35 | 147.81 | 吊车 128.67，待发火箭顶部 118.85，均从场地量起 |
| 孟卡拉金字塔 | 103.76 | 32.00 | 135.76 | — |
| 翡翠湖上清真寺 | 97.34 | 10.80 | 108.14 | 主穹顶 77.90，加月牙顶饰到 87.56，最高点为宣礼塔 |
| 城堡 | 96.30 | 70.00 | 166.30 | 东侧圆塔锥顶 89.70，含旗杆到 96.30 |
| 库库尔坎金字塔 | 96.24 | 21.70 | 117.94 | 含顶部神庙 |
| 自由女神像 | 93.00 | 24.00 | 117.00 | 含底座及火焰 |
| 阿布辛贝神庙 | 82.86 | 45.00 | 127.86 | 檐口 78.34，上方为雕像列，背后山岩另计 |
| 卡纳克神庙 | 70.00 | 32.00 | 102.00 | 柱厅 50.90，塔门 61.94，最高点为方尖碑 |
| 天守阁 | 57.17 | 48.10 | 105.27 | 五层，每层 7.016（人物身高的两倍），主脊 52.78，含金鯱顶饰 |
| 卢克索神庙 | 64.00 | 32.00 | 96.00 | 中部横梁 41.44，塔门 47.94，最高点为方尖碑 |
| 山寺宝塔 | 49.25 | 31.20 | 80.45 | 顶层屋面约 43.35，含塔刹 |
| 航天研究中心 | 46.29 | 25.09 | 71.38 | 飞控层屋面 29.20，最高点为通信桅杆警示灯 |
| 灯塔 | 43.80 | 5.00 | 48.80 | — |
| 马丘比丘 | 41.20 | 165.00 | 206.20 | 含台地至茅屋顶的高差 |
| 小镇教堂 | 40.10 | 21.21 | 61.31 | 含十字架 |
| 祈年殿 | 38.16 | 25.20 | 63.36 | 台基高 6.30，屋面到 35.34，金顶距台面 31.86 |
| 大水法双塔 | 32.14 | 25.20 | 57.34 | — |
| 狮身人面像 | 30.36 | 32.00 | 62.36 | — |
| 罗马古城凯旋门 | 29.14 | 17.44 | 46.58 | 含顶部雕塑，同区神庙高 28.37 |
| 机场控制塔 | 28.65 | 18.07 | 46.72 | — |
| 风车 | 27.20 | 52.52 | 79.72 | 屋顶 21.20，叶片取初始姿态 |
| 海晏堂 | 24.11 | 25.20 | 49.31 | — |
| 中式园林大殿 | 23.92 | 25.20 | 49.12 | — |
| 港务楼 | 23.18 | 3.00 | 26.18 | — |
| 摩艾石像群 | 21.53 | 13.00 | 34.53 | 含石台，取最高一尊 |
| 台地石城 | 21.40 | 160.80 | 182.20 | — |
| 农场谷仓 | 21.20 | 12.79 | 33.99 | — |
| 村庄礼拜堂 | 15.20 | 30.25 | 45.45 | — |
| 草原村寨 | 14.44 | 41.78 | 56.22 | — |
| 湖畔村瞭望台 | 14.30 | 14.35 | 28.65 | — |

### 镜湖新城公共建筑

场地标高为 24.00，最高点含屋顶设施、标牌及天线。

| 建筑 | 建筑高度 | 顶部海拔 |
|---|---:|---:|
| 镜湖医院 | 39.02 | 63.02 |
| 新城警察局 | 32.00 | 56.00 |
| 消防救援站 | 29.59 | 53.59 |
| 新城学校 | 29.45 | 53.45 |
| 星汇购物中心 | 27.02 | 51.02 |
| 市立图书馆 | 24.90 | 48.90 |
| 镜湖银行 | 23.52 | 47.52 |
| 星辰影院 | 19.02 | 43.02 |

### 城郊住宅和商铺

各栋地面随地形变化。从各自地基顶面起算，不含地基外露部分。

| 户型 | 高度 |
|---|---:|
| 山墙木作 | 12.55 |
| 陶瓦拱廊 | 12.49 |
| 松木山舍 | 12.30 |
| 法式阁楼 | 12.07 |
| 红砖庭院 | 11.15 |
| 海蓝双山墙 | 11.09 |
| 青瓦雅居 | 11.07 |
| 白石露台 | 9.56 |
| 三层商铺 | 14.38 |
| 四层商铺 | 18.38 |

### 石窟和山岩

下表包含山体，适合比较整体轮廓。阿布辛贝神庙建筑部分单列于地标表。

| 地标 | 含山体高度 | 场地标高 | 顶部海拔 |
|---|---:|---:|---:|
| 阿布辛贝神庙 | 109.38 | 45.00 | 154.38 |
| 莫高窟 | 83.75 | 16.00 | 99.75 |
| 龙门石窟 | 75.60 | 16.00 | 91.60 |
| 云冈石窟 | 72.18 | 16.00 | 88.18 |

### 数据来源

按场地配置和建筑生成函数核对近景模型顶点、变换及关键构件尺寸。新城普通高楼按街区取代表楼栋，住宅按户型取模型包围盒。动态构件采用初始姿态。此次为静态清单，模型或地形修改后需重新测量。

- [世界与场地配置](js/core/world_v1.0.js)
- [建筑模型](js/buildings/architecture_v1.0.js)
- [新城地标](js/buildings/metroTowers_v1.0.js)
- [新城街区](js/buildings/metro_v1.0.js)

## 模型资源与部署

发布到 GitHub Pages 时，将 `index.html`、`architecture.html`、`Preview.html` 与完整的 `js/` 目录放在同一级，保留文件名大小写和脚本顺序。只分享 GLB 预览器时，发送 `Preview.html` 即可。

游戏和巡览当前都通过代码生成建筑与角色，运行时无需 `models/`、`blender/` 或 `tests/`。发布前请核对新增脚本是否已纳入版本控制，特别是镜湖北机场、体育中心和球类玩法的文件。

| 资源 | 使用位置 | 加载方式 |
| --- | --- | --- |
| `js/buildings/qiniandian_v1.0.js` | 游戏及建筑巡览中的祈年殿 | 相机首次进入 670 米内生成精细构件，之后重复使用 |

吉萨的狮身人面像由代码生成，不依赖外部模型。

### 更新 WebGPU 运行库

正常游玩和部署使用仓库里的本地运行库。仅重新打包时，在根目录执行以下命令。依赖放在忽略的 `tests/` 下，打包脚本会校验版本，并同步 Three.js 许可证。

```sh
npm install --prefix tests/webgpu-build --no-audit --no-fund --ignore-scripts --save-exact three@0.182.0 esbuild@0.27.2 web-naga@1.0.1
node tools/build-webgpu.cjs
node tools/build-shaders.cjs
```

### 画面对照

运行 `node tools/check-rendering.cjs` 可在本机 Chrome 中依次启动 WebGL 与原生 WebGPU。Chrome 位于其他路径时可设置环境变量 `CHROME_PATH`。脚本用固定机位和模拟时间渲染 48 个视图，将 1280×720 的画面缩放至 480×270 后逐通道计算 RGB 平均绝对差。结果见 `tests/render-report.json` 和 `tests/render-sheet-0.png` 至 `tests/render-sheet-7.png`，每行左侧为 WebGL，右侧为 WebGPU。该检查用于定位画面差异，不能衡量运动中的闪烁。

### 离线模型工具

当前游戏入口未加载 GLB 管理器。以下步骤仅供需要接入外部模型时使用。

1. 将 Blender 导出的源文件放到本地 `models/`。Git 忽略 `blender/` 和原始 `*.glb`，克隆仓库后可以直接运行游戏。重新打包时才需要相应的源文件。
2. 在项目根目录用 Node.js 运行下面的命令。必须指定模型名，省略时不会生成文件。
3. 如需在游戏中启用外部模型，请先接入加载脚本，在[模型管理器](js/models/models_v1.0.js) 的 `GameModels` 注册表中登记模型名，再由场景代码调用 `await GameModels.load('模型名')`。

```sh
# 示例输入文件为 models/myModel.glb，输出为 models/myModel.glb.js
node js/models/pack-hall.cjs myModel
```

**预览器与游戏的格式支持不同。** 独立的 [Preview.html](Preview.html) 可以单独分享，支持内嵌贴图、动画和 Meshopt 压缩的 GLB 2.0，不支持 Draco、KTX2 或外部资源。游戏的轻量加载器支持无贴图、未压缩、顶点属性连续存储的三角网格，以及部分骨骼和形变动画。打包只做 Gzip 压缩和 Base64 编码，不会转换模型的材质或动画格式。

## 本地验证

本地有 `tests/` 目录时，可在项目根目录用 Node.js 运行下列检查。该目录已加入 `.gitignore`，克隆仓库后可能没有这些脚本。只检查游玩效果时，可直接打开页面或使用下方的本地服务器。

| 命令 | 检查内容 |
| --- | --- |
| `node tests/architecture.cjs` | 海岛面积、地形、水系、道路、建筑碰撞和通行、祈年殿构件及远近切换 |
| `node tests/gameplay.cjs` | 帧率控制、移动与制动、传送、跳伞、滑雪、天气与火箭发射 |
| `node tests/metro-flight.cjs --live` | Windows Chrome 硬件加速下的 1080p 铠甲飞行，测试日间直飞、转弯和夜航。去掉 `--live` 后用固定模拟步长对比相同航线，渲染间隔仍按真实时间统计 |
| `node tests/airport.cjs` | 镜湖北机场的航班与跑道 |
| `node tests/starlight.cjs` | 星梦影城乐园设施 |
| `node tests/tennis.cjs`、`node tests/badminton.cjs` | 网球与羽毛球对战 |
| `node tests/models.cjs` | 入口依赖与请求失败检查。有原始 GLB 时在内存中测试解压、缓存、重试及骨骼步态 |

飞行测试可通过环境变量 `CHROME` 指向本机 Chrome。每段前 45 帧的最大间隔单列为 `entryMax`，后续统计平均 FPS、帧间隔分位数和超过 50 毫秒的次数 `slow50`。这些间隔按渲染回调计时，不能代替显示器端延迟测量。

要检查部署后的相对路径，可在项目根目录运行 `python -m http.server 8000 --bind 127.0.0.1`，访问 [本地游戏](http://127.0.0.1:8000/)。传送到祈年殿和镜湖附近，确认精细模型与水面动画正常。自动化玩法测试模拟了浏览器输入和绘图接口，画面效果需在浏览器中检查。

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
| [js/buildings/northAirport_v1.0.js](js/buildings/northAirport_v1.0.js) | 镜湖新城北郊的镜湖北机场，含南北跑道、航站楼、塔台、机库、地勤车辆与客机起降动画 |
| [js/buildings/yardang_v1.0.js](js/buildings/yardang_v1.0.js) | 雅丹魔鬼城的风蚀长垄、孤岩、石窗与崖脚碎石 |
| [js/buildings/nuclear_v1.0.js](js/buildings/nuclear_v1.0.js) | 镜湖新城东南郊的星环核电站、穹顶厂房、双曲面冷却塔和动态水汽 |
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
| [js/buildings/metroFringe_v1.0.js](js/buildings/metroFringe_v1.0.js) | 新城郊区道路沿线的商铺、住宅与农田 |
| [js/buildings/villas_v1.0.js](js/buildings/villas_v1.0.js) | 乡间别墅与庭院 |
| [js/buildings/starlight_v1.0.js](js/buildings/starlight_v1.0.js) | 星梦影城乐园、游乐设施、站台和乘坐镜头 |
| [js/buildings/sports_v1.0.js](js/buildings/sports_v1.0.js) | 镜湖综合体育中心、各球场与看台 |
| [js/buildings/metroTowers_v1.0.js](js/buildings/metroTowers_v1.0.js) | 新城地标广场、埃菲尔铁塔、东京塔、哈利法塔与东方明珠塔 |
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
| [js/characters/outfits_v1.0.js](js/characters/outfits_v1.0.js) | 服装建模、正反面预览、同步换装和本地存储 |
| [js/characters/walker_v1.0.js](js/characters/walker_v1.0.js) | 行人步行、跳跃、落地和滑翔姿势 |
| [js/core/guide_v1.0.js](js/core/guide_v1.0.js) | 海岛图鉴、载具召唤和地点导航 |
| [js/core/tennis_v1.0.js](js/core/tennis_v1.0.js) | 网球发球、击球、对手与抢七计分 |
| [js/core/badminton_v1.0.js](js/core/badminton_v1.0.js) | 羽毛球对战及两种球类共用的球员、球拍和比分板 |
| [js/core/boost_v1.0.js](js/core/boost_v1.0.js) | 载具加速尾焰与水柱效果 |
| [js/core/game_v1.0.js](js/core/game_v1.0.js) | 主程序：渲染器、键盘操控、自动起飞、飞行、镜头、界面 |
| [js/core/map_v1.0.js](js/core/map_v1.0.js) | 全岛地图（`M` 键）与右上角圆形小地图 |
| [js/core/motion_v1.0.js](js/core/motion_v1.0.js) | 速度、阻力、坡度、制动和转向 |
| [js/core/sand_v1.0.js](js/core/sand_v1.0.js) | 沙面材质、局地阵风、沙粒与尘幕 |
| [js/core/marine_v1.0.js](js/core/marine_v1.0.js) | 海上天气周期、风场、水龙卷与闪电 |
| [js/core/scene_v1.0.js](js/core/scene_v1.0.js) | 场景几何、道路、地形、水面、天空、灯光和植被 |
| [js/core/time_v1.0.js](js/core/time_v1.0.js) | 调时表盘、加速播放与镜头过渡 |
| [js/core/world_v1.0.js](js/core/world_v1.0.js) | 地形高度、雪线、水系、道路和站点布局 |
| [js/core/webgpu.js](js/core/webgpu.js) | 原生 WebGPU 设备、TSL 材质、环境反射与后期合成 |
| [js/lib/three.webgpu.min.js](js/lib/three.webgpu.min.js) | Three.js r182 本地运行库 |
| [js/core/islandShaders.js](js/core/islandShaders.js) | WebGPU 着色器。修改共用的 GLSL 后运行 `node tools/build-shaders.cjs` 重新生成，游戏运行时无需编译工具 |
| [js/lib/three.min.js](js/lib/three.min.js) | WebGL 兼容版和建筑巡览使用的 Three.js r149 |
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
