# 数字孪生应用技术 · 场景展示平台

徐州生物工程职业技术学院　信息管理学院　数字孪生应用技术专业

把校园里的四个真实场景搬进浏览器：大棚、农场、住宅、实验室各建一套可交互的三维孪生体，模型、感知数据、设备联动与告警逻辑在同一屏上跑起来。首页是专业门面，四张大屏是四个实训载体。

- 在线演示：**<https://xushanzhizhang.github.io/greenhouse/web/index.html>**
- 代码仓库：<https://github.com/xushanzhizhang/greenhouse>
- 平台说明（结构 / 引擎 / 口径 / 扩展）：[docs/平台说明.md](docs/平台说明.md) · [HTML 版](docs/平台说明.html)
- 演示讲稿：[docs/演示指引.md](docs/演示指引.md) · [HTML 版](docs/演示指引.html)
- 大棚场景需求与设计：[docs/需求分析.md](docs/需求分析.md) · [HTML 版](docs/需求分析.html)

![首页](docs/预览图-首页.png)

## 目录

- [四个场景](#四个场景)
- [快速开始](#快速开始)
- [界面与操作](#界面与操作)
- [怎么演示](#怎么演示)
- [目录结构](#目录结构)
- [技术实现](#技术实现)
- [数据的口径](#数据的口径)
- [三维资产管线](#三维资产管线)
- [性能](#性能)
- [加一个新场景](#加一个新场景)
- [常见问题](#常见问题)
- [素材来源与许可](#素材来源与许可)

## 四个场景

| 场景 | 演示什么 | 模型 | 面数 | 入口 |
| --- | --- | --- | --- | --- |
| 智慧大棚 | 设施农业的环境调控闭环：温湿光气水土六参量、水肥一体、分区长势 | model1 / 27.5 MB | 232.7k | `web/greenhouse.html` |
| 数字农场 | 大田尺度监测：四块示范田的墒情气象虫情、灌溉与排涝联动 | model2 / 41.0 MB | 356.6k | `web/scene.html?scene=farm` |
| 智慧家庭 | 一套住宅的全屋感知：客厅主卧厨房次卧四区、空气与能耗联动 | model3 / 11.1 MB | 133.8k | `web/scene.html?scene=home` |
| 实验室 | 洁净室合规与仪器运行：粒子、压差、VOC、纯水与气体消耗 | model4 / 7.8 MB | 219.8k | `web/scene.html?scene=lab` |

后三个场景共用一套通用引擎（`web/js/dash/`），只有配置不同；大棚场景沿用原有实现，仅补齐返回首页与路径。

![数字农场](docs/预览图-农场.png)

![智慧家庭](docs/预览图-智慧家庭.png)

![实验室](docs/预览图-实验室.png)

## 快速开始

克隆下来就能跑，模型已在仓库里，不用另外找素材。

```powershell
git clone https://github.com/xushanzhizhang/greenhouse.git
cd greenhouse
```

**Windows 一键启动**：双击 `启动大屏.bat`。它会起本地服务（优先 Node，没有就用 Python），等端口真正监听后再用 Chrome 全屏打开首页。

**手动启动**：

```powershell
py -3 serve.py 8090
# 或：node server.mjs 8090
```

然后浏览器打开 `http://localhost:8090/web/index.html`。

必须走 http。双击 html 文件打开是 `file://` 协议，ES Module 和 glTF 都会被浏览器拦掉。

退出全屏 `Alt + F4`；停止服务关掉标题为 `greenhouse-server` 的最小化窗口。

## 界面与操作

首页左边是校名、校训和技术栈，右边 2×2 场景卡，点卡片进对应大屏。

场景页的操作是统一的：

| 操作 | 效果 |
| --- | --- |
| 左键拖拽 / 滚轮 | 旋转、缩放 |
| 顶部 全景 / 主体 / 内部 / 俯视 | 相机预设，1 秒平滑过渡 |
| 右上角巡航按钮 | 自动环绕开关 |
| 点击模型或分区标签 | 联动左侧指标、右侧主对象卡与雷达图 |
| 点击设备行 | 启停设备，模拟环境与资源累计立刻响应 |
| 右上角全屏按钮 | 进入 / 退出全屏 |
| 左上角返回按钮 | 回到首页 |

讲解或截图时可以用 `?cam=overview|close|inside|top` 直接进指定视角，省掉手动切镜。

## 怎么演示

完整的讲稿、每个场景该点哪里、被问到什么怎么答，都在 [docs/演示指引.md](docs/演示指引.md)。这里给最短的一条线：

1. **首页 1 分钟**：点出专业名字，讲清"四个场景 = 四类真实业务"，校训放在左下角做收束。
2. **大棚 2 分钟**：全景讲结构，点"内部"视角进棚，点灌溉泵看到用水与土壤含水率同步变化。
3. **农场 2 分钟**：切俯视看四块田，点 C 号田看区域指标，启停排涝泵演示雨天联动。
4. **家庭 2 分钟**：点客厅看舒适指数，开新风，PM2.5 和 CO₂ 一起往下走。
5. **实验室 2 分钟**：讲压差与粒子计数为什么是洁净室的核心指标，关掉层流罩看告警怎么冒出来。
6. **收尾**：回首页，说明扩展方式——加一个场景只需要在配置里加一段。

## 目录结构

```
greenhouse/
├─ web/
│  ├─ index.html            首页（校徽 / 校训 / 四场景入口）
│  ├─ greenhouse.html       智慧大棚大屏
│  ├─ scene.html            通用场景页，?scene=farm|home|lab
│  ├─ css/screen.css        大屏主样式，1920×1080 设计基准
│  ├─ css/scene.css         场景页补充样式（返回按钮、资源条）
│  ├─ css/home.css          首页样式
│  ├─ js/config.js          大棚配置：分区 / 指标 / 设备 / 阈值
│  ├─ js/{data,scene,ui,main}.js   大棚的数据、三维、面板、装配
│  ├─ js/home.js            首页卡片生成与等比缩放
│  ├─ js/dash/config.js     三场景注册表（加场景改这里）
│  ├─ js/dash/model.js      数据模型：指标演化、设备耦合、告警巡检
│  ├─ js/dash/scene3d.js    三维：环境光照、舞台、热区、机位、拾取
│  ├─ js/dash/ui.js         面板、ECharts 趋势与雷达
│  ├─ js/dash/main.js       装配与调试钩子
│  ├─ assets/               校徽、校训题签、四张场景缩略图
│  └─ vendor/               three r180、echarts 5.5（已本地化，断网可用）
├─ model/
│  ├─ model1/               大棚：greenhouse_optimized.glb
│  ├─ model2/               农场：farm_optimized.glb（+ 原始 glTF 与许可）
│  ├─ model3/               家庭：apartment_optimized.glb
│  └─ model4/               实验室：lab_optimized.glb（+ 原始来源说明）
├─ tools/
│  ├─ build_scene_glb.py    Blender 无头 GLB 转换（合并 / 减面 / 压贴图）
│  ├─ prep_assets.py        校徽与校训素材处理
│  ├─ prep_motto_dark.py    校训深色题签重排
│  ├─ make_thumbnails.py    从渲染截图裁场景缩略图
│  └─ md2html.mjs           Markdown → 带目录 HTML
├─ docs/                    平台说明、演示指引、需求分析、预览图
├─ server.mjs               零依赖静态服务（Node 版）
├─ serve.py                 零依赖静态服务（Python 版）
└─ 启动大屏.bat
```

## 技术实现

**渲染层**（`js/dash/scene3d.js`，Three.js r180）

- 程序化生成 PMREM 环境贴图，不依赖 HDR 文件；半球光 + 主光 + 冷轮廓光 + 场景色点光，暗环境里模型轮廓不糊。
- 每个模型加载后做尺寸归一：最长边统一缩到 26 单位。农场原模型是 1456 单位，不归一会被相机远平面裁掉，这也是"模型看不见"这类问题的根因。
- 舞台是圆台 + 同心网格 + 外圈光晕，半径按模型尺寸算，换模型不用重调。
- 热区用包围盒反算 uv → 世界坐标，光柱和圆环贴在地面上；光柱保留深度测试，圆环和核心点关掉深度测试形成 X 光叠加，标签是 DOM 投影并做屏幕避让。
- 四个机位预设（全景 / 主体 / 内部 / 俯视），过渡 1 秒；俯视极角取 0.14 而不是接近 0，否则朝向不稳定、拾取映射会飞。
- 射线拾取直接打在模型上，点哪儿选哪儿，和左侧分区标签双向联动。

**数据层**（`js/dash/model.js`）

- 每个指标有量程、基线区间、变化速度，按 1 Hz 演化，一阶惯性让数值不会跳。
- 保留 288 个历史点（5 分钟 @5 秒），趋势图表直接消费。
- 设备有功率与耦合系数，开关设备会同时改环境和资源累计。
- 告警 5 秒巡检一次，同一条告警 150 秒冷却，避免刷屏。

**面板层**（`js/dash/ui.js`）

- 全部面板由配置驱动，没有硬编码的场景特例。
- 趋势图双 Y 轴（ECharts），雷达图反映当前分区的多维评分。

**服务层**

`server.mjs` / `serve.py` 对本机页面和脚本发 `no-store`，改完文件刷新就生效；glb 走一天缓存，减少重复下载。

## 数据的口径

所有数值都是模拟的，但规则可解释，不是随机乱跳：

| 规则 | 说明 |
| --- | --- |
| 日照型指标 | 光照按正弦曲线跟随当地时间，夜间归零 |
| 昼夜基线 | 温度、功率按余弦曲线做日夜漂移 |
| 一阶惯性 | 指标向目标值渐进，速度由 `k` 决定 |
| 事件型指标 | 降雨这类只在 8–17 点出现的指标标 `sparse`，夜间不硬造数据 |
| 设备耦合 | 开灌溉泵 → 用水累计加速 + 土壤含水率上升 |
| 告警阈值 | 每个指标有 `warn` 区间，越界触发，带冷却 |

## 三维资产管线

原始素材大多不能直接上大屏：扫描件动辄几十万到几百万面、贴图几百 MB。统一用 Blender 无头脚本处理：

```powershell
& "D:\Blender\blender-4.5.10-windows-x64\blender.exe" --background --factory-startup ^
  --python "tools/build_scene_glb.py" -- decim "model\model2\scene.gltf" "model\model2\farm_optimized.glb" 0.09 1024
```

参数顺序是 `模式 源 输出 减面比例 贴图上限`：

| 模式 | 用途 |
| --- | --- |
| `join` | 多网格合并成单对象，保留贴图 |
| `decim` | 合并后减面（Collapse + 三角化） |
| `tex` | 只压贴图 |

实际效果：农场 396 万面 / 645.7 MB → 35.7 万面 / 41.0 MB；家庭 17.9 MB → 11.1 MB；实验室 433 个网格合并成单对象、12 个材质槽。

## 性能

目标机型是 i7-10700 / 8 GB / GT730 2 GB 这类办公机，不是游戏本。

- 关阴影贴图、无后期处理、粒子数量固定、像素比上限 1.6。
- 帧率自适应：连续 3 秒低于 24 FPS 自动降到像素比 1.0，高于 52 FPS 再恢复。
- 农场 35.7 万面是最重的一个。老机器偏卡就把 `farm_optimized.glb` 按 0.05 比例重新减面。

## 加一个新场景

1. 模型丢进 `model/model5/`，用上面的脚本转成 `xxx_optimized.glb`。
2. 在 `web/js/dash/config.js` 的 `SCENES` 里加一段：名称、色系、模型路径、分区、指标、设备、资源、告警、雷达维度。
3. 分区位置用 `?cam=top` 打开页面，调 `window.__twin.raycastUV(fx, fy)` 打在房间上读出精确 `u` / `v` 填回去。
4. 入口 `web/scene.html?scene=新id`，首页卡片会自动生成，不用改 HTML。

## 常见问题

**双击 bat 打不开，浏览器显示 Service Unavailable / 503**

503 是 Windows 自带 IIS 在 80 端口给的页面，说明本地服务没起来、端口没监听。看 `启动大屏.bat` 的窗口有没有报错；确认 8090 没被别的程序占用（`netstat -ano | findstr :8090`）。

**改了代码页面没变化**

两个服务都发了 `no-store`，正常刷新就生效。如果还是旧的，`Ctrl + F5` 硬刷新，或者关掉所有 Chrome 窗口再双击 bat。

**某个场景模型是空的**

检查该场景 `model` 路径下的 glb 是否存在且完整。仓库里的四个 glb 都是优化后的正式文件，克隆完整即可。

**换到 4K 屏布局错位**

页面按 1920×1080 设计，容器做了等比缩放，正常不会错位；若是浏览器缩放比例不是 100%，先调回 100%。

## 素材来源与许可

- 数字农场模型：*Photogrammetry | 3D scan Rural landscape* by **Laslo.S**（[Sketchfab](https://sketchfab.com/3d-models/photogrammetry-3d-scan-rural-landscape-83990dbfa44c443680906e851204adfa)），CC-BY-4.0，署名要求见 `model/model2/license.txt`。
- 实验室模型：来源 <https://3dassets.dev/assets/science-laboratory-and-cleanroom-laborat-fe14c4c6-starter-scene>，注明见 `model/model4/说明.txt`。
- 大棚模型：Greenhouse Park 免费 FBX 资产。
- 校徽、校训为徐州生物工程职业技术学院素材，仅用于本校教学展示。
- 页面其余代码为本项目原创。

原始 FBX / glTF / 扫描件体积超过 GitHub 单文件 100 MB 上限，未入库，只保留优化后的 GLB。手上有原始素材的，按上面的管线可以完整重建。
