# yungu · 星海工程探索作品集（`yungu-ovo.github.io`）

聚焦 **AI 全栈架构** 与 **AI Agent 工程化落地** 的个人工程作品集站点，采用 **世界探索星图 · 银河 × 多重星云 × 聚合繁星** 交互界面：点击星云触发动态视角与星轨跃迁，深入探索技术栈能力全景与 10 个精选项目架构复盘。

## 技术栈与工程亮点

- **框架与样式**：React 19 + TypeScript + Vite 6 + Tailwind CSS v4 + Lucide Icons（无重型 3D 引擎依赖）
- **3D 俯瞰银河星云引擎（纯前端零依赖统一 WebGL 管线）**：
  - 单上下文 WebGL 1 硬件加速：半分辨率 FBO 缓存 GLSL 银河光带/Great Rift 暗尘埃裂隙与早退裁剪星云、静态 VBO 万级四旋臂星盘/疏散星团与体积雾面片、**11 座真 3D 透视程序化星系着色器**（四旋臂大星系、双/三旋臂螺旋、棒旋、环状、椭圆、透镜与发射星云），零启动烘焙耗时且无 WebGL 时自动降级 Canvas 2D + CSS
- **自由俯瞰探索与景深推进转场**：
  - 支持鼠标/触控拖拽 **360° 自由俯瞰旋转与惯性滑动**、滚轮/双指缩放、快捷键（方向键 / `+/-` / `0` 重置）及双击空白复位
  - 点击或切换任意星云时以对数视距缓慢拉远再平滑推进至目标星云，结合着色器连续散景景深与面板浮现，彻底告别闪白跳转；支持按需睡眠帧循环（静谧静止零占用）、`visibilitychange` 后台停帧与 `prefers-reduced-motion` 自动适配
  - 技术栈与工程能力全景（8 大能力支柱 + 5 大 SVG 技术星团 + 3 项研发方法论 + 演进星轨）与 10 个项目建立双向关联跳转
  - **10 个精选项目全部内置原创星空 SVG 系统架构图**，支持 `#project/<slug>` 与 `#capabilities` URL Hash 直达分享
  - 生产智能无痕 + `?slots=1` 维护者补图指引模式（未放图时不向访客暴露占位提示）
- **双层零明文泄漏隐私红线门禁**：`scripts/check-privacy.mjs` + `.privacy-denylist.local.txt`（已 `.gitignore`，不上云）

## 本地开发与验证

```powershell
pnpm install
pnpm run dev        # 本地开发（自动启用维护者补图指引模式）
pnpm run verify     # 一键执行：隐私门禁 → 类型检查 → Vitest 测试 → 生产构建 → dist 二次隐私扫描
pnpm run preview    # 预览生产构建产物（默认 http://127.0.0.1:4173）
```

## 后续补录脱敏项目截图

请查阅 [public/screenshots/README.md](public/screenshots/README.md)：
1. 访问本地开发模式或生产地址加 `?slots=1` 查看每个项目的截图建议与隐私打码清单；
2. 将打码处理后的 `.webp` / `.png` 放入 `public/screenshots/`；
3. 在 `src/data/projects.ts` 对应槽位填入 `src: '/screenshots/<文件名>'`；
4. 运行 `pnpm run verify` 确认全部通过后推送至 `main` 自动部署。

## GitHub Pages 自动部署

本仓库包含 `.github/workflows/deploy.yml`：在 GitHub 仓库 `Settings → Pages` 将 Source 设为 **GitHub Actions**，推送到 `main` 分支即自动完成门禁检查、构建并上线至 `https://yungu-ovo.github.io/`。
