# Architecture Map / 功能与模块清单

核查入口：`docs/index.html` → `docs/assets/js/main.js`。框架仍为 Vite + Three.js + 原生 HTML/CSS；没有替换技术栈。

```mermaid
flowchart TD
    HTML[docs/index.html + style.css] --> MAIN[main.js: DOM / hash / preferences / dialogs]
    MAIN --> CAT[catalogue.js: 13 exhibits + dossier]
    MAIN --> CTRL[controller.js: transition timers]
    MAIN --> PREF[preferences.js: safe storage]
    MAIN --> MAP[space-catalogue.js + map-art.js]
    MAIN --> PROJECTOR[projector.js: slide DOM and timer]
    MAIN --> GAME[voxelcraft-embed.js: local/public iframe]
    MAIN -->|dynamic import| SCENE[scene.js: frame orchestration]
    SCENE --> MODEL[models.js: shared materials / geometry cache]
    MODEL --> BUILD[building.js + ornaments.js]
    SCENE --> ACTOR[attendants.js + house-sequence.js]
    SCENE --> CAMERA[camera.js + room-views.js + room-walk.js]
    SCENE --> LIGHT[daylight.js + weather.js]
    SCENE --> INTERIOR[interior.js: mirror / projector geometry]
    SCENE --> SPACES[spaces.js: lazy room roots]
    SPACES --> SAIL[sailbot-room.js]
    SPACES --> RENDER[exhibition-rooms.js]
    RENDER --> PALACE[palace.js + palace-art.js]
    RENDER --> CERAMIC[ceramic-displays.js + ceramic-materials.js]
    PALACE --> ART[vector-art.js]
    SPACES --> LABEL[vector-label.js]
    INTERIOR --> MIRROR[planar-mirror.js / Reflector]
    RENDER --> MIRROR
    SCENE --> WEBGL[WebGLRenderer: geometry / textures / reflection]
    SCENE --> CSS3D[CSS3DRenderer: HTML in scene]
    GAME -. explicit connection .-> JAVA[127.0.0.1:4173 Java game]
```

## 功能清单与当前边界

- 入口：初始庭院，物理门把手、Gallery 菜单进入；旧开场保留但禁用。`camera.js` 与 `scene.js` 负责出入路径。
- 主厅：两扇柜门、01–12 展品和研究 R；三个人物选择按钮保留；画像、镜子、投影等位置未改。
- 展品：effect / display / interactive / story 四种模式，不能把“点击后没有弹窗”统一判断为坏了。SailBot 直接进入房间。
- 浏览：主厅、Render Room、SailBot 支持 WASD；鼠标/触摸拖动看向；其他房间是预设观看相机。碰撞是手工二维矩形，不是通用物理引擎。
- 地图：career 数据为六个房间，当前视觉地图只有三个地标。个人集合七个房间；导航隔离不是访问权限。
- 文字：新入口在 Gallery 菜单，另有键盘 skip link；无 WebGL 时旧 HTML 索引继续存在。视觉模型不承担唯一访问渠道。
- 灯光：日夜主题、室内外混合、Render Room 的灯和环境贴图；现有隐藏天气选项仍存源代码。
- 视频：Cinema 进入时才赋予视频 src，离开暂停。投影幻灯片定时器在后台标签页停止，但离开演示视角不停止，列为持续工作风险。
- 游戏：Java 原版由本地服务运行，网站仅嵌入显示/输入页面。公网网站不提供后端。

## 状态与依赖

`main.js` 的 controller/state、locationProgress、cabinetOpen 与 `GalleryScene` 的 entryProgress/entryTarget/space/view/active 共同决定状态；有重复表示，不能在无回归覆盖时合并重写。`popstate`、`hashchange` 均触发路由；本轮仅修复 #gallery 和返回焦点，未改整个历史模型。

主要几何辅助函数依赖 `models.js` 的模块级 geometry cache 和 palette；房间资源可能共享。不能把 traverse 全部 dispose 当作安全的一行修复，需要先建立资源所有权。

## 每帧路径

`tick` → 时间/进出进度 → 可见性与灯光 → 相机与碰撞 → 柜门/天气/展品/房间动画 → 阴影更新标记 → WebGL 主绘制（遇到 Reflector 插入反射 pass）→ CSS3D HTML 更新 → requestAnimationFrame。

WebGL 与 CSS3D 是两套绘制系统：HTML 不进入反射纹理，也不与 WebGL 深度缓冲天然共享遮挡。镜面 4× MSAA、HalfFloat 目标、全画布尺寸仍保留。旧 `mirror-capture.js` 不在当前入口依赖链中。

## 资产与生命周期

- 构造时：主厅、展品、人物、主镜、PMREM 环境；画像/SVG 异步加载。
- 首次访问房间：构建 root，后续隐藏/复用；这本身是缓存策略，不是已证实泄漏。
- 退出标签页：pause/cancel RAF；恢复时 reset last timestamp。
- dispose：监听、walk、主镜、环境目标、renderer 有释放；房间镜面/纹理/几何/CSS3D DOM 和异步加载取消没有完整统一管理，需独立生命周期设计。
- 原始照片与电影保留；SailBot 地板仍使用 CanvasTexture，不能宣称所有非照片都已经矢量化。

机器可读模块导入与源文件清单见 `source-inventory.json`。该清单覆盖文件/导入，不表示每个 Java 算法、第三方实现或二进制素材经过逐行正确性证明。
