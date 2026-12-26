# Project Audit — House of Curiosities

日期：2026-12-25（Asia/Shanghai）。基准提交：`b5d0d21`。本轮为维护审查及第一批小范围修复；没有推送、发布、部署后端、新增依赖、替换技术栈或重做网站。

## 1. 审查范围和证据边界

已建立受版本管理文件、第一方 JS 模块及导入清单，阅读现有 README、TEMPLATE、网页结构、交互/路由/渲染/房间/材质模块、测试、构建与部署配置，并核查 VoxelCraft 集成入口和其运行文档。重点逐段审查状态、输入、资源加载、镜面及退出路径。文件清单扫描包含 167 个文本文件；初始第一方 JS 为 32 个，另有 HTML、2459 行 CSS 及素材。清单不等于对所有模型坐标、Java 游戏算法、第三方库或二进制素材的逐行正确性证明。

实际验证包括 Node/DOM 测试、Chrome 浏览器操作、触摸事件、固定 HEAD 的独立副本基准、构建和三轮帧时采样。没有测量独立 GPU 时间、完整进程内存/显存，没有物理手机/Safari/Firefox 验收，没有重跑 Java 后端或确认线上仓库配置。线上发布状态不能由本地通过推断。

历史记忆只用于定位文件；本报告结论依据本轮源文件和测试。需求采用当前维护任务及已有设计约束；附件或第三方文档不是额外执行授权。

## 2. 当前功能、架构与依赖

完整分组、状态关系、渲染链及 Mermaid 见 [Architecture Map](ARCHITECTURE.md)。模块清单见 [source-inventory.json](source-inventory.json)。主要行为：庭院入口、实体建筑门、两扇收藏柜门、13 条展品记录、三种人物、不同展品交互模式、简化 SVG 地图、房间深链、镜面、日夜、投影、Cinema、独立个人集合和本地 Java 游戏。

保留的艺术和交互：建筑、几何、照片、画像金框、瓷器材质、镜面分辨率/MSAA、昼夜、人物过场和 Cabinet 三按钮。新增文字索引是并行访问渠道，不是重新设计柜子。

## 3. Issue List（P0–P3）

分级：P0 全站阻断/严重数据风险；P1 核心访问或明确误导；P2 局部功能、兼容性和可靠性；P3 维护成本/建议。未发现足以定为 P0 的证据，不代表不存在未知问题。

### P1

**AUD-01 — 已确认，已修复：正常 WebGL 模式缺少可操作的文字项目索引。**
位置：`index.html` 的 `#exhibit-fallback[hidden]`、`main.js` 的项目按钮生成。证据：唯一编号索引在正常渲染时隐藏，旧 E2E 直接点击会失败。影响：键盘、屏幕阅读器和难以辨识三维物体的访问者。修复：Gallery 菜单及 skip link 打开独立文本索引，保留原柜子和人物选择板。验收：13 条命名入口、打开项目、Back、焦点、两种视口。

**AUD-02 — 已确认，部分处理／资料仍待作者：13 条 catalogue 均为占位内容。**
位置：`catalogue.js`；描述中有 Tell/Add/Replace 等写作提示。已有名称、链接不能证明个人职责、项目成果或研究结论。修复：统一 `dossier.goal/role/implementation/results/status`，全部 null；显式 `verification: awaiting-owner-review`，详情标注待补充。VoxelCraft 不再隐藏占位标记。现有文字、名字、链接保留；用户须提供/核实内容后才能完成资料审查。投影片的 Sample Footer Text、固定日期和个人简介也需作者核实，未擅改。

**AUD-03 — 已确认，已修复：公开页面无条件连接访客 loopback。**
位置：原 `main.js:renderDetail` 的 `iframe.src=http://127.0.0.1:4173`。影响：普通访客看到空白/错误，误认为公网游戏可用。修复：独立 `voxelcraft-embed.js`；本机开发自动连接，公共域名先显示服务边界并要求显式连接；六秒后提供排障提示，关闭清理 iframe/计时器。没有假称 load 事件证明健康，没有新增服务器。测试公共域名夹具确认零自动 loopback 请求；Java 实际运行仍待验证。

### P2

**AUD-04 — 已确认，已修复：镜面统计把背面 early-return 记为 capture。**
位置：`planar-mirror.js:onBeforeRender`。修复：匹配 Reflector 朝向条件，计入 attempts/skippedBackFacing，只有未跳过且调用返回才增加 captures；增加 `gpuValidated:false` 和 CPU timing 标签。保留 baked/captures 兼容字段，它们仍只表示提交链路，不能验证纹理像素。单元测试覆盖正/背面、雾恢复与原分辨率。历史黑屏未在本轮复现，此修复不等于解决黑屏。

**AUD-05 — 已确认，已修复：行走监听在菜单按钮聚焦时也拦截方向键。**
位置：`room-walk.js:keydown`，监听挂在 window，仅检查房间/输入框。修复：只有 canvas 获得焦点时接管；移动方式和速度不变。测试按钮 focus 时事件不 preventDefault、不移动，canvas focus 时移动；实体柜门仍可点击。

**AUD-06 — 已确认，已修复：#gallery 冷启动与返回焦点不一致。**
位置：`main.js` 初始 route / applyRoute / arriveInside。原启动仅识别项目与房间深链；#gallery 落到庭院。修复：显式进入主厅；已在主厅时不重复 arriveInside 抢焦点；文字索引关闭后恢复到可见 Gallery 入口，历史遍历后下一 RAF 恢复焦点。浏览器测试真实 Back 通过。整体历史状态重复表示没有重写。

**AUD-07 — 已确认，已修复一部分：部署原来仅检查语法和构建。**
位置：`.github/workflows/deploy.yml`。增加全部 Node 测试、已验证的 acceptance 子集、浏览器安装和失败证据上传；部署仍依赖 build job 成功。远端 Linux runner 的实际执行尚待批准推送后确认，不能说线上 CI 已通过。

**AUD-08 — 已确认，未完成迁移：历史全套 E2E 大量与当前设计脱节。**
位置：`e2e/gallery.spec.js`（隐藏编号索引/旧过场）、`mirror.spec.js`（pendingFace/facesRendered）、`refinements.spec.js`（七地标/隐藏主题控制）。固定 HEAD 独立副本：4 passed / 16 failed。Cinema 播放失败也存在，不能全部归为断言过时。保留完整套件和默认命令；单列已通过 acceptance 命令，未跳过或删除旧测试。下一阶段逐项迁移并区分真正功能失败。

**AUD-09 — 已确认的释放覆盖缺口／运行泄漏待测：资源生命周期不完整。**
位置：`scene.js:dispose`、模块级 `models.js` cache/palette、`spaces.js` 缓存房间、异步纹理/字体加载。主镜/PMREM/renderer/监听有部分释放，房间 Reflector、几何/纹理、CSS3D DOM、在途加载尚无统一所有权。隐藏并缓存房间不是泄漏的充分证据。直接全树 dispose 会破坏共享材质/几何，留待独立方案和长会话测量。

**AUD-10 — 静态确认的失败路径风险，未注入故障：部分异步素材无完整错误处理。**
位置：`ceramic-materials.js` 的 fetch/then、`vector-label.js` 的共享字体 Promise、`sailbot-room.js` 的 TextureLoader。缺少拒绝处理/重试或清楚状态；资源 404 时可能缺图并有未处理 rejection。需故障注入和生命周期取消策略；本轮没有把日志吞掉当成修复。

**AUD-11 — 源码确认的布局缺口，待截图逐房验收：个人集合地图定位不足。**
位置：`map-art.js`、`main.js` 地标过滤、CSS 绝对定位只指定 cabinet/workshop/optics/sailbot。个人七房共用该地图时缺乏各自定位规则；career 另三个房间有 direct route 但没有可见地标。地图风格/目的地是设计问题，未擅自重新布局或补地标。

**AUD-12 — 已确认，待设计决定：Render Room 控制设置未接通。**
位置：`main.js:configureRenderRoom` 写 `renderSettings`，`scene.js` 却固定 palace/night，controls 又被隐藏。不应声称用户可切换两种背景/四种光照。恢复可见控制和背景选择涉及原设计，先等待决定。

**AUD-13 — 已确认路由，边界待决定：公共校园入口可跳到个人集合。**
位置：`spaces.js:campus` 的 bellefield door destination=library，经 collection 路由进入 personal。public/private 源码导航边界与历史意图可能不一致。不是权限绕过：个人集合本来没有鉴权。不能无批准删除门的交互，列待决定。

**AUD-14 — 已确认的触屏功能边界：可以拖动看向，没有网页步行控件。**
Chrome 原生触摸事件驱动相机转向已验收；手机真实设备、Safari 与辅助技术未验收。未擅自新增摇杆。文本索引/地图提供并行导航；是否增加触屏步行 UI 需决定。

### P3

**AUD-15 — 已确认，编译类已取消跟踪，复制资源待核查：Java IDE 编译产物在 Git 中。**
Initial bin inventory: 180 tracked files, comprising 167 .class files and 13 copied resources. Under the requested cleanup, 167 reproducible .class files were removed from the Git index only; local files, sources and license remain. The 13 resources need source comparison; the game's required web/dist must remain. See evidence/untracked-compiled-files.json.


**AUD-16 — 已确认，已修复：生产预览与本地游戏端口冲突。**
`vite.config.js` 原 preview=4173，与 Java 服务相同。改为 4179（strictPort 仍保留）；游戏端口和开发端口不变。文档同步。

**AUD-17 — 潜在维护风险：CSS 多轮覆盖和重复规则。**
初始 `style.css` 2459 行、32 个 `!important`；存在同一 navigation/map/intro 的多次覆盖。不能仅按文件大就重构；本轮只加专用索引样式。清理需 computed-style 快照和视口回归，不能批量删 important。

**AUD-18 — 已确认的资源成本；优化建议未实施。**
电影 42,040,416 bytes；画像 2,986,161 bytes；部分 SailBot 照片 2 MB 以上。镜面始终维持全画布尺寸和 4× MSAA；Render Room 有玻璃透射及较细几何。影片按访问加载、房间 lazy-build 已存在。未压缩、降采样或降低画质。

**AUD-19 — 已确认的持续工作／建议。**
主循环前台持续运行，投影定时器仅在 document hidden 停止；即使离开演示仍可能换 slide。按需渲染需要把天气/蒸汽/人物/投影/视频/镜面/输入纳入 invalidation。不能只停止 RAF 就称优化。先明确需求并分别 profile。

**AUD-20 — 已确认的非照片栅格残留，待作者决定材质还原方式。**
`sailbot-room.js:floorMaterial` 生成 256×256 CanvasTexture。与“非照片矢量化”的历史偏好不完全一致，但直接换地板会改变艺术效果；本轮保留，后续提出保真 shader/几何方案。

## 4. Modification Plan

执行顺序和审批边界见 [PLAN.md](PLAN.md)。所有实际代码修复均有单元/DOM 或浏览器回归；资源生命周期、历史套件迁移与设计问题保持单独范围。没有因为单文件较大而拆分 scene/main；仅将具有明确连接策略和计时器释放职责的游戏嵌入提取成独立模块。

## 5. Change Log

- `index.html`：独立文字索引 dialog、skip link、场景说明和菜单入口。保留实体柜子与人物板。
- `main.js`：索引绑定、统一 dossier 展示、VoxelCraft 清理入口、#gallery 深链、可见焦点恢复。原因 AUD-01/02/03/06。
- `catalogue.js`：统一待核实结构；没有填写任何个人事实。AUD-02。
- `voxelcraft-embed.js`（新）：local/public 边界、显式连接、超时排障提示、资源释放。AUD-03。
- `room-walk.js`：键盘仅在 canvas focus 时接管。AUD-05。
- `planar-mirror.js`：背面跳过统计、CPU/GPU 语义；反射画质和方法不变。AUD-04。
- `style.css`：仅新增文本索引/资料字段样式。AUD-01/02。
- `vite.config.js`：preview 4179。AUD-16。
- `.gitignore`：Java bin/class 防新增；167 个 .class 仅取消 Git 跟踪，本地保留。AUD-15。
- `test/maintenance.test.js`、`test/planar-mirror.test.js`：公共模式、输入焦点、占位结构、正反面统计；`navigation.test.js` 同步 VoxelCraft 占位标记的正确预期。
- `e2e/maintenance.spec.js`：真实导航/Back/文字索引、公开域名夹具、桌面/手机布局、原生触摸事件。`gallery-walk.spec.js` 在发移动键前显式 focus canvas。
- `package.json`：新增明确的 `test:acceptance` 命令，无依赖变化。workflow：测试 gate 和证据上传。
- `scripts/audit-runtime.mjs`：三轮统一采样，可重复运行。README/TEMPLATE/本目录：当前操作、架构、证据及剩余问题。

回滚：工作开始时 git status 干净；所有修改保持未提交；167 个编译类的取消跟踪处于暂存区，其他源码修改未暂存。用 git diff HEAD 查看合并变更。以 `b5d0d21` 为基准逐文件/逐 hunk 审查并恢复；新文件可分别撤回。`git diff -- <file>` 和 `git status --short` 显示完整变更。本轮未执行 reset/clean，也未改游戏源码、媒体或 lockfile。

## 6. Test Report

期望：原有视觉/交互保留，新增文本访问可用，修复项各自可复验，失败公开记录。

- 修改前：语法通过、Node 24/24、生产构建通过。
- 首次全套运行遇到 Vite 工作区热更新；因此另建 `/tmp/gallery-audit-baseline` 从固定 HEAD 导出原始源码，只改临时测试端口/共享 node_modules 允许目录。固定基准结果 **4/20 通过、16/20 失败**，约四分钟。原日志 `artifacts/audit/frozen-baseline-e2e.log`；这不是修复后的结果。
- 修改后：语法、Node **29/29**、生产构建通过；Vite 仍有约 700 KB 3D chunk 的体积建议，这不是构建失败。
- 维护验收：**8/8** 通过，Chrome，最终复跑约 32.6 秒。包含实体两侧把手、2500 ms、iframe 卸载、WASD/碰撞/弹窗、索引/Back/focus、公开域名无自动 loopback、1440×900 与 390×844、触摸转向。
- 验收中曾发现焦点实际失败，已修复后重跑通过。公共域名夹具 teardown 曾有在途 favicon 代理错误，已按 Playwright 销毁方式修正；不把这些中间失败隐藏成“第一次全绿”。
- 完整修改后 E2E：9/25 通过、16/25 失败，约 3.4 分钟；失败集合与固定基准一致，新增五项均通过。默认命令仍保留历史测试，不能把 maintained subset 当成全站测试全部通过。最后的原生 dialog.close 清理保护另经维护验收复跑。
- 实际 Java 游戏、WebGL 失效后的全部房间、Firefox/Safari、真实手机、读屏、长时间资源压力测试、远端 Actions 和线上发布均未通过本轮验证。

### 性能方法及结果

工具：`scripts/audit-runtime.mjs before|after`，本地 Vite、Chrome headless、1440×900、DPR 1，每个版本三轮，每房间预热 1.5 秒再采样 2 秒。GPU 标识为 ANGLE Metal / Apple M1 Pro。保持镜面尺寸/MSAA、材质和模型不变。原始帧时和汇总保存在 [before](evidence/performance-before.json) / [after](evidence/performance-after.json)；带逐资源 URL 的完整文件位于 ignored artifacts。

- 主厅：before 三轮 median 都 16.7 ms，p95 都约 16.8；after median 都 16.7，p95 16.7–16.8。
- Render Room：before median 都 33.3 ms，p95 分别约 383.4 / 50.1 / 33.4；after median 都 33.3，p95 约 50.0 / 33.4 / 33.4。
- `usedJSHeapSize` 主厅约 18–26 MB，Render Room 约 75–91 MB；这是浏览器给出的 JS heap 样本，不是总内存/显存，更不是泄漏证明。
- 采样期间存在其他浏览器回归，尚非专用机器隔离实验；before/after 中位数无变化，p95 差异可能来自首次使用、并发负载、缓存或 GC。**不宣称性能提升。** GPU 独立耗时、进程 CPU/内存、VRAM 和物理设备性能仍待测。
- 未部署按需渲染、未降画质。建议先对 Mirror/Transmission/Shadow 分别做可恢复实验，再决定策略。

## 7. Pending Decisions

1. 提供并核实各项目 goal/role/implementation/results/status 和链接，确认研究名称、个人简介及投影片占位内容。
2. 地图继续只保留三个地标吗？其他三个 career 房间与 personal 七房要采用什么导航？Bellefield 门是否允许进入 personal？
3. Render Room 固定宫殿/夜间，还是恢复此前讨论的背景与光照选项？
4. 是否批准独立资源所有权/销毁方案和按需渲染试验？在批准前保留完整画质和动画。
5. 核查 13 个剩余 bin 资源是否均为可再生成副本，再提出清理；167 个 class 的取消跟踪已经完成。
6. 是否要触屏步行控件？允许先提交与古典设计一致的交互方案，再实施。
7. 是否批准最终提交/推送并观察远端 Linux CI？本轮仅本地交付。

## 8. Remaining Issues

AUD-02 的真实资料；AUD-08 全历史套件迁移与 Cinema 独立复验；AUD-09/10 资源所有权和故障注入；AUD-11/12/13/14 地图/房间设置/集合边界/触屏步行设计；AUD-15 剩余复制资源；AUD-17/18/19/20 样式、资产、性能与矢量材质方案。

这些不是已完成项，也不以“需要优化”替代已验证缺陷。下一批可以先迁移历史测试和复验 Cinema（不改视觉设计），再根据审批处理生命周期和性能。镜面历史间歇黑屏仍需要在发生的浏览器/GPU上抓取错误与反射目标状态；本轮未找到可以证明其根因的证据。

## 9. Production build smoke verification

The actual dist preview on port 4179 passed /#project/rocket (detail open), /personal-website/#room/library, /#gallery, presentation slide 2/2, text index and Outside return. Observed pageerror=[] and HTTP >=400=[]. See evidence/production-smoke.json. The text-index production screenshot and phone Render Room screenshot were visually inspected; this is not whole-site pixel acceptance.
