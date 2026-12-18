# AGENTS.md — 苏警众选（江苏警官学院通用投票系统）

## 1. 项目定位与技术基线
- **系统名称**：`苏警众选`（江苏警官学院学生自制校园通用投票系统，面向学生代表大会、十佳评选、社团议事、活动投票等全场景）。
- **核心技术栈**：Next.js 16 (App Router)、React 19、TypeScript (`strict: true`)、Tailwind CSS v4 (`@tailwindcss/postcss`)、GSAP 3.15+、`@gsap/react`、`@fontsource-variable/noto-serif-sc`（思源宋体本地可变字体包）。
- **原始参考资产保护**：根目录下的录屏文件 `屏幕录制 2026-12-17 165605.mp4` 为用户提供的参考录屏，禁止修改或删除。

## 2. 移动端与桌面端双端通用硬性约束（所有现有与后续模块必须遵守）
1. **双端原生适配**：
   - 所有页面、弹窗、抽屉、表格、表单与动效必须同时原生适配 **移动端（`360px–767px`，单手/触控优先）** 与 **桌面端（`>= 768px` / `1440×900`，且在 `125%` 系统缩放下无裁切、无横向溢出）**。
   - 触控可点击区域最小保持 `44×44px`，使用 `100dvh` 替代 `100vh` 防止移动端浏览器地址栏跳动，并考虑刘海屏/底部安全区 `env(safe-area-inset-*)`。
   - 单屏无需滚动的页面（如初始主页面）必须严格收容在 `100dvh` 视口内，禁止在右侧出现上下滚动条（`overflow: hidden` 配合 `.no-scrollbar` 极端矮屏安全回退）。
2. **交互不依赖悬停**：
   - 禁止将任何核心功能、提示或入口仅绑定到 `:hover`；桌面端专属的指针追踪（如小笑脸眼睛跟随 `quickTo`）必须使用 `gsap.matchMedia()` 或媒体查询严格限定在 `(hover: hover) and (pointer: fine)`。
3. **双端差异化编排与防闪烁**：
   - 使用 `gsap.matchMedia()` 为桌面端与移动端分别编排动画（例如开场动画桌面端为底部全宽横排 `BALLOT`，移动端为上方紧凑 `BALLOT` + 底部大号笑脸主角 `A`），严禁将桌面像素写死并机械缩小到移动端。
   - 禁止在首帧 JSX 中直接读取 `window.innerWidth` 分支渲染以免引发 React SSR Hydration Mismatch；结构切换使用 Tailwind 响应式类（`md:hidden` / `hidden md:flex`）或在客户端挂载后交由 `gsap.matchMedia()` 接管。
   - 必须提供完整的 `@media (prefers-reduced-motion: reduce)` 无障碍静态兜底状态，确保功能入口立即可读可用。

## 3. GSAP 与纯 SVG 成熟工程规范
1. **职责分层**：
   - 纯 SVG 几何原语统一沉淀在 `src/components/svg/`，与时间轴编排层（`src/components/intro/`、`src/components/shell/`）以及声明式配置（`src/config/`、`intro-config.ts`）解耦。
2. **SVG 几何真值**：
   - 所有品牌字母与徽标 SVG 必须具备明确的 `viewBox`、`preserveAspectRatio` 和显式闭合路径（`M ... Z`），空心字母（如 `B`、`O`）使用 `fillRule="evenodd"`，不得使用位图替代矢量字形或依赖运行时外部字体渲染字母动画。
3. **GSAP 生命周期与性能**：
   - 全部 React 动效必须通过 `useGSAP(..., { scope })` 与 `contextSafe` 管理，禁止游离的 `setTimeout`、未清理监听器或组件卸载后残留时间轴。
   - 仅动画 GPU 合成属性（`transform`、`opacity`、`clip-path`），避免在高频帧中修改 `top`/`left`/`width`/`height` 或大面积 `filter`。
   - 临时开启的 `will-change` 必须在入场动画完成后通过 `clearProps: "willChange"` 释放。
   - 首帧通过 CSS 默认状态防止 FOUC（未挂载前先隐藏待入场元素，幕布先覆盖全屏），重播与过渡动作必须严格幂等防连点。

## 4. 品牌、配色、字体与全中文规则
- **统一配置源**：品牌名、导航项、按钮文案与色板集中定义在 `src/config/site.ts`，禁止在多处组件硬编码散落文案，方便通用复用与一键调整。
- **视觉配色（旧版会议红 + 暖白）**：
  - 品牌强调红：`#B83C31`，笑脸与开场幕布：`#9D1D23`，主按钮：`#A6262B`，悬停：`#760E17`，立体投影：`#4C1117`
  - 暖白底色：`#F8F7F5`，纯白卡片：`#FFFFFF`，主文字：`#2C2928`，次要文字：`#625C58`
  - 会场大屏用暖炭灰 `#2C2221`，浅金 `#F7EAC0` 仅用于大屏徽标边缘和会务细线。
  - 选票按绿、警示红、灰区分同意、不同意和弃权，并保留文字与图标。
- **组件形状**：按钮、卡片、弹窗、输入框、徽标外框及其立体投影统一用直角矩形。状态圆点、进度环和品牌字形保留自身轮廓。
- **字体规范**：全局通过 `@fontsource-variable/noto-serif-sc/index.css` 本地加载 **思源宋体 (`Noto Serif SC Variable`)**，辅以 `"Source Han Serif SC"`, `"Songti SC"`, `"STSong"`, `"SimSun"`, `serif` 回退。正文基准字重 450，标题与强调 700，按钮、表头与小标题 600，输入控件 500；票码和对齐数字沿用等宽字体。禁止引入阻塞首屏的外部在线字体。
- **语言约束**：开场动画使用 `BALLOT` 字母组合（其中第 2 位 `A` 为笑脸吉祥物）；**幕布向上擦除揭示出的主页面及后续所有功能页面，可见 UI 文案必须为 100% 中文**，不得夹杂英文标签或英文徽章。

## 5. 后续功能扩展边界
- 路由文件（`src/app/page.tsx`）保持精简。
- 后续接入投票业务、实名核验、防刷票计数与管理后台时，统一通过同源 Next.js App Router BFF 接口（`src/app/api/**/route.ts`）聚合后端服务，严禁通过 `NEXT_PUBLIC_*` 暴露任何密钥或内部鉴权凭据。

<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
