import { useEffect } from 'react';
import { Compass, Cpu, GitBranch, Layers, ShieldCheck, Sparkles, X } from 'lucide-react';

interface SiteEngineeringModalProps {
  open: boolean;
  onClose: () => void;
}

const SITE_PILLARS = [
  {
    icon: Sparkles,
    title: 'WebGL GLSL 银河与多星云着色器',
    badge: '0.75x 柔光渲染 + 360° 视角联动',
    detail:
      '单 Pass 片元着色器实时演算斜向银河光带、Great Rift 暗尘埃裂隙与多片彩色发射/反射星云，随 3D 轨道相机的偏航角与俯仰角平滑联动；不支持 WebGL 时自动降级为多层 CSS 星云渐变。',
  },
  {
    icon: Cpu,
    title: '3D 轨道俯瞰星云引擎与程序化星系纹理',
    badge: '零重型 3D 依赖 · 7 类星系形态',
    detail:
      '原生 Canvas 2D 软件 3D 透视投影渲染四旋臂银河星盘、16 处疏散星团与 11 座程序化烘焙的倾斜星系/星云（四旋臂大星系、双/三旋臂螺旋、棒旋、环状、椭圆、透镜与发射星云），按真实视距与倾角动态透视变形。',
  },
  {
    icon: Compass,
    title: '自由拖拽俯瞰与景深推进转场状态机',
    badge: '惯性轨道相机 · 真实景深虚化',
    detail:
      '支持鼠标/触控拖拽 360° 旋转俯瞰与滚轮/双指缩放；点击或切换任意星云时以对数视距缓慢拉远再平滑推进至目标星云，配合离焦虚化（sharp/soft 双纹理混合）与景深浮现面板，彻底摒弃刺眼闪白跳转。',
  },
  {
    icon: ShieldCheck,
    title: '双层零明文泄漏隐私红线门禁',
    badge: 'CI 阻断 · 源码与产物双扫描',
    detail:
      '公网仓库中的 scripts/check-privacy.mjs 仅包含结构不变量断言（私有项目禁配 repoUrl、白名单仓库 URL、密钥/手机号/测试域名正则），本地另设 .gitignore 独享词表做敏感词全量拦截，确保门禁脚本自身也不向公网泄露任何商业信息。',
  },
  {
    icon: Layers,
    title: '生产无痕架构图 + ?slots=1 维护者模式',
    badge: '10 套原创 SVG · #project/slug 直链',
    detail:
      '10 个收录项目全部内置专属 SVG 系统架构图，未补实景截图前对访客零“待补图”半成品痕迹；开发环境或附带 ?slots=1 参数时自动亮出补图进度与隐私打码清单，且支持 #project/<slug> 与 #capabilities URL Hash 直达分享。',
  },
  {
    icon: GitBranch,
    title: '全自动静态构建与 GitHub Pages 部署',
    badge: 'React 19 · Vite 6 · Tailwind v4',
    detail:
      '推送 main 分支触发 GitHub Actions 流水线，依次通过源码隐私门禁、TypeScript 严格模式检查、Vitest 回归测试、生产打包与 dist 产物二次隐私扫描后自动发布至 yungu-ovo.github.io。',
  },
];

export function SiteEngineeringModal({ open, onClose }: SiteEngineeringModalProps) {
  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-[#020612]/80 p-3 backdrop-blur-md sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="site-eng-modal-title"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-emerald-400/25 bg-[#060e21]/95 shadow-[0_30px_90px_-20px_rgba(0,0,0,0.95)]"
      >
        <div className="flex items-start justify-between gap-4 border-b border-sky-200/12 bg-slate-950/75 px-5 py-4 sm:px-6">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-emerald-300">
              META ENGINEERING // ABOUT THIS PORTFOLIO
            </p>
            <h2 id="site-eng-modal-title" className="mt-1 text-lg font-bold text-white sm:text-xl">
              关于本站的工程实现
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              这个个人星图作品集本身也是按生产级全栈工程标准构建的作品：从着色器性能到隐私安全门禁，全部可验证。
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭本站工程自述弹窗"
            className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-sky-200/20 bg-slate-900/80 text-slate-300 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-3 overflow-y-auto px-5 py-5 sm:px-6">
          {SITE_PILLARS.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-2xl border border-sky-200/12 bg-slate-950/65 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-2 text-sm font-semibold text-white">
                    <Icon className="h-4 w-4 text-emerald-300" />
                    {item.title}
                  </div>
                  <span className="rounded-full border border-cyan-400/25 bg-cyan-400/10 px-2.5 py-0.5 font-mono text-[10.5px] text-cyan-200">
                    {item.badge}
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-300">{item.detail}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
