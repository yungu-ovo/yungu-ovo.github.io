import { Compass, Cpu, GitBranch, Layers, ShieldCheck, Sparkles } from 'lucide-react';
import { ModalCloseBtn, ModalShell } from '../ui';

const SITE_PILLARS = [
  [Sparkles, 'WebGL GLSL 银河与多星云着色器', '半分辨率 FBO 缓存 + 掩码早退', '统一 WebGL 单上下文内以半分辨率离屏 FBO 缓存斜向银河光带、Great Rift 暗尘埃裂隙与四片早退裁剪的发射/反射星云，随 3D 轨道相机零延迟同步联动；无 WebGL 或上下文丢失时无缝降级为多层 CSS 星云渐变。'],
  [Cpu, '3D 轨道俯瞰星云引擎与程序化星系纹理', '零重型 3D 依赖 · 7 类 GPU 星系', '全 GPU 静态 VBO 批量渲染万级银河星盘/疏散星团与体积雾面片，11 座倾斜星系（四旋臂大星系、双/三旋臂螺旋、棒旋、环状、椭圆、透镜与发射星云）在真 3D 透视片元着色器中实时程序化演算，零启动烘焙耗时且无限缩放锐利。'],
  [Compass, '自由拖拽俯瞰与景深推进转场状态机', '按需睡眠帧循环 · 连续散景景深', '支持鼠标/触控 360° 惯性拖拽与滚轮/双指缩放；静谧静止时自动休眠零占用。点击或切换任意星云时以对数视距缓慢拉远再平滑推进，配合着色器连续散景虚化与景深面板浮现，彻底摒弃刺眼闪白跳转。'],
  [ShieldCheck, '双层零明文泄漏隐私红线门禁', 'CI 阻断 · 源码与产物双扫描', '公网仓库中的 scripts/check-privacy.mjs 仅包含结构不变量断言（私有项目禁配 repoUrl、白名单仓库 URL、密钥/手机号/测试域名正则），本地另设 .gitignore 独享词表做敏感词全量拦截，确保门禁脚本自身也不向公网泄露任何商业信息。'],
  [Layers, '生产无痕架构图 + ?slots=1 维护者模式', '10 套声明式 SVG · #project/slug 直链', '10 个收录项目全部内置声明式数据驱动 SVG 系统架构图，未补实景截图前对访客零“待补图”半成品痕迹；开发环境或附带 ?slots=1 参数时自动亮出补图进度与隐私打码清单，且支持 #project/<slug> 与 #capabilities URL Hash 直达分享。'],
  [GitBranch, '全自动静态构建与 GitHub Pages 部署', 'React 19 · Vite 6 · 路由懒加载', '推送 main 分支触发 GitHub Actions 流水线，依次通过源码隐私门禁、TypeScript 严格模式检查、Vitest 回归测试、分包懒加载生产打包与 dist 产物二次隐私扫描后自动发布至 yungu-ovo.github.io。'],
] as const;

export function SiteEngineeringModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <ModalShell
      open={open} onClose={onClose} labelledBy="site-eng-modal-title" animated={true}
      backdropClass="fixed inset-0 z-[60] flex items-center justify-center bg-[#020612]/70 p-3 backdrop-blur-md sm:p-6"
      panelClass="relative flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-emerald-400/28 bg-[#050d1f]/95 shadow-[0_30px_90px_-20px_rgba(0,0,0,0.95)]"
    >
      <div className="flex items-start justify-between gap-4 border-b border-sky-200/12 bg-slate-950/75 px-5 py-4 sm:px-6">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-emerald-300">META ENGINEERING // ABOUT THIS PORTFOLIO</p>
          <h2 id="site-eng-modal-title" className="mt-1 text-lg font-bold text-white sm:text-xl">关于本站的工程实现</h2>
          <p className="mt-1 text-xs text-slate-400">这个个人星图作品集本身也是按生产级全栈工程标准构建的作品：从着色器性能到隐私安全门禁，全部可验证。</p>
        </div>
        <ModalCloseBtn onClick={onClose} label="关闭本站工程自述弹窗" />
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto px-5 py-5 sm:px-6">
        {SITE_PILLARS.map(([Icon, title, badge, detail]) => (
          <div key={title} className="rounded-2xl border border-sky-200/12 bg-slate-950/65 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex items-center gap-2 text-sm font-semibold text-white"><Icon className="h-4 w-4 text-emerald-300" />{title}</div>
              <span className="rounded-full border border-cyan-400/25 bg-cyan-400/10 px-2.5 py-0.5 font-mono text-[10.5px] text-cyan-200">{badge}</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-300">{detail}</p>
          </div>
        ))}
      </div>
    </ModalShell>
  );
}
