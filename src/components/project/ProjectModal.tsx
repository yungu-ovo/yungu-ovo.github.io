import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Award,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  ExternalLink,
  Image as ImageIcon,
  Layers,
  Link2,
  Lock,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  X,
} from 'lucide-react';
import { CAPABILITY_PILLARS } from '../../data/capabilities';
import { PROJECTS } from '../../data/projects';
import type { ProjectCaseStudy } from '../../types/portfolio';
import { ArchitectureDiagram } from './ArchitectureDiagram';
import { ScreenshotSlot } from './ScreenshotSlot';

interface ProjectModalProps {
  project: ProjectCaseStudy | null;
  maintainerMode: boolean;
  onClose: () => void;
  onSelectProject?: (slug: string) => void;
  onOpenCapabilities?: (capabilityId?: string) => void;
}

type VisualTab = 'architecture' | 'gallery' | 'slots';

const CAPABILITY_MAP = Object.fromEntries(CAPABILITY_PILLARS.map((c) => [c.id, c]));

export function ProjectModal({
  project,
  maintainerMode,
  onClose,
  onSelectProject,
  onOpenCapabilities,
}: ProjectModalProps) {
  const [activeTab, setActiveTab] = useState<VisualTab>('architecture');
  const [copiedLink, setCopiedLink] = useState(false);
  const scrollBodyRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setActiveTab('architecture');
    setCopiedLink(false);
    scrollBodyRef.current?.scrollTo({ top: 0 });
  }, [project?.slug]);

  useEffect(() => {
    if (!project) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [project]);

  if (!project) return null;

  const isPublic = project.visibility === 'public';
  const readyScreenshots = project.screenshots.filter((s) => Boolean(s.src));
  const pendingSlots = project.screenshots.filter((s) => !s.src);

  const currentIdx = PROJECTS.findIndex((p) => p.slug === project.slug);
  const prevProject =
    currentIdx >= 0 ? PROJECTS[(currentIdx - 1 + PROJECTS.length) % PROJECTS.length] : null;
  const nextProject =
    currentIdx >= 0 ? PROJECTS[(currentIdx + 1) % PROJECTS.length] : null;

  const handleCopyDeepLink = async () => {
    const shareUrl = `${window.location.origin}${window.location.pathname}#project/${project.slug}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2200);
    } catch {
      window.prompt('复制项目直达链接：', shareUrl);
    }
  };

  return (
    <div
      className="depth-backdrop fixed inset-0 z-50 flex items-center justify-center bg-[#020612]/58 p-3 backdrop-blur-md sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-modal-title"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="depth-panel relative flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-sky-200/20 bg-[#060d1f]/92 shadow-[0_30px_90px_-20px_rgba(0,0,0,0.95)]"
      >
        {/* Sticky Header */}
        <div className="flex flex-col gap-3 border-b border-sky-200/12 bg-slate-950/75 px-5 py-4 sm:px-7 sm:py-5">
          {/* Inter-Nebula Navigation Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={onClose}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-sky-200/18 bg-slate-900/85 px-3 py-1 text-[11px] font-medium text-slate-200 transition hover:border-emerald-400/45 hover:text-emerald-200"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                返回主星域
              </button>

              {onOpenCapabilities && (
                <button
                  type="button"
                  onClick={() => onOpenCapabilities(project.capabilityIds[0])}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-[11px] font-medium text-emerald-200 transition hover:bg-emerald-400/20"
                >
                  <Compass className="h-3.5 w-3.5" />
                  查看技术栈与能力星云
                </button>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              {prevProject && onSelectProject && (
                <button
                  type="button"
                  onClick={() => onSelectProject(prevProject.slug)}
                  title={`上一片星云：${prevProject.nebula.shortName}`}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-sky-200/16 bg-slate-900/80 px-2.5 py-1 text-[11px] text-slate-300 transition hover:border-cyan-400/45 hover:text-cyan-200"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">上一片星云</span>
                </button>
              )}
              {nextProject && onSelectProject && (
                <button
                  type="button"
                  onClick={() => onSelectProject(nextProject.slug)}
                  title={`下一片星云：${nextProject.nebula.shortName}`}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-sky-200/16 bg-slate-900/80 px-2.5 py-1 text-[11px] text-slate-300 transition hover:border-cyan-400/45 hover:text-cyan-200"
                >
                  <span className="hidden sm:inline">下一片星云</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              )}

              <button
                type="button"
                onClick={handleCopyDeepLink}
                title="复制本项目专属直链，便于快速分享架构复盘"
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-sky-200/18 bg-slate-900/80 px-3 py-1 text-[11px] font-medium text-slate-200 transition hover:border-emerald-400/45 hover:text-emerald-200"
              >
                {copiedLink ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-300" />
                    <span className="hidden sm:inline">已复制直链</span>
                  </>
                ) : (
                  <>
                    <Link2 className="h-3.5 w-3.5" />
                    <span className="hidden sm:inline">复制直链</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onClose}
                aria-label="关闭项目复盘弹窗"
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-sky-200/18 bg-slate-900/80 text-slate-300 transition hover:border-sky-200/40 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Title & Badges */}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full border border-sky-200/18 bg-slate-900/85 px-2.5 py-0.5 font-mono text-[10.5px] text-slate-300">
                {project.nebula.code}
              </span>
              {isPublic ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/35 bg-emerald-400/12 px-2.5 py-0.5 text-[11px] font-medium text-emerald-200">
                  <Sparkles className="h-3 w-3" />
                  Public · 开源直达
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full border border-violet-400/35 bg-violet-400/12 px-2.5 py-0.5 text-[11px] font-medium text-violet-200">
                  <Lock className="h-3 w-3" />
                  Private · 已脱敏架构复盘
                </span>
              )}
              <span className="font-mono text-xs text-slate-400">{project.period}</span>
              <span className="rounded-full border border-sky-200/15 bg-slate-900/70 px-2.5 py-0.5 font-mono text-[11px] text-cyan-200">
                {project.contributionBadge}
              </span>
            </div>

            <h2
              id="project-modal-title"
              className="mt-2 text-lg font-bold tracking-tight text-white sm:text-2xl"
            >
              {project.title}
            </h2>
            <p className="mt-1 text-xs text-slate-300 sm:text-sm">{project.subtitle}</p>
          </div>
        </div>

        {/* Scrollable Content */}
        <div
          ref={scrollBodyRef}
          className="flex-1 space-y-6 overflow-y-auto px-5 py-5 sm:px-7 sm:py-6"
        >
          {/* Role, Summary & Metrics */}
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-slate-300">
                担任角色：<strong className="text-white">{project.role}</strong>
              </span>
              {isPublic && project.repoUrl && (
                <a
                  href={project.repoUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-400/12 px-3 py-1 font-semibold text-emerald-200 transition hover:bg-emerald-400/22"
                >
                  访问 GitHub 开源仓库
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>

            <p className="text-sm leading-relaxed text-slate-200">{project.summary}</p>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {project.metrics.map((m) => (
                <div
                  key={m.label}
                  className="rounded-xl border border-sky-200/12 bg-slate-950/75 px-3 py-2.5"
                >
                  <div className="tabular-nums font-mono text-sm font-bold text-white">
                    {m.value}
                  </div>
                  <div className="mt-0.5 text-[11px] text-slate-400">{m.label}</div>
                </div>
              ))}
            </div>

            {/* Optional Reserved Fields: Awards & Business Impact */}
            {(project.awards?.length || project.businessImpact?.length) && (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {project.awards && project.awards.length > 0 && (
                  <div className="rounded-2xl border border-amber-400/25 bg-amber-400/8 p-3.5">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-200">
                      <Award className="h-4 w-4" />
                      荣誉与评审认证
                    </div>
                    <ul className="mt-2 space-y-1 text-xs text-amber-100/90">
                      {project.awards.map((item) => (
                        <li key={item}>• {item}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {project.businessImpact && project.businessImpact.length > 0 && (
                  <div className="rounded-2xl border border-emerald-400/25 bg-emerald-400/8 p-3.5">
                    <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-200">
                      <TrendingUp className="h-4 w-4" />
                      量化业务成效
                    </div>
                    <ul className="mt-2 space-y-1 text-xs text-emerald-100/90">
                      {project.businessImpact.map((item) => (
                        <li key={item}>• {item}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Visual Section: SVG Architecture + Optional Gallery / Maintainer Slots */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="inline-flex rounded-xl border border-sky-200/15 bg-slate-950/80 p-1">
                <button
                  type="button"
                  onClick={() => setActiveTab('architecture')}
                  className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                    activeTab === 'architecture'
                      ? 'bg-emerald-400/18 text-emerald-200'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Layers className="h-3.5 w-3.5" />
                  系统架构图
                </button>

                {readyScreenshots.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('gallery')}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                      activeTab === 'gallery'
                        ? 'bg-cyan-400/18 text-cyan-200'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    <ImageIcon className="h-3.5 w-3.5" />
                    界面实景 ({readyScreenshots.length})
                  </button>
                )}

                {maintainerMode && project.screenshots.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setActiveTab('slots')}
                    className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                      activeTab === 'slots'
                        ? 'bg-amber-400/18 text-amber-200'
                        : 'text-amber-300/75 hover:text-amber-200'
                    }`}
                  >
                    <Camera className="h-3.5 w-3.5" />
                    维护者补图指引 ({pendingSlots.length} 待补)
                  </button>
                )}
              </div>

              <span className="text-[11px] text-slate-400">
                {activeTab === 'architecture'
                  ? project.architectureSummary
                  : activeTab === 'gallery'
                    ? '点击截图可放大检视细节'
                    : '仅在开发环境或 ?slots=1 下显示，公网访客不可见'}
              </span>
            </div>

            {activeTab === 'architecture' && (
              <ArchitectureDiagram diagramKey={project.architectureKey} />
            )}

            {activeTab === 'gallery' && readyScreenshots.length > 0 && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {readyScreenshots.map((slot) => (
                  <ScreenshotSlot key={slot.id} slot={slot} maintainerMode={false} />
                ))}
              </div>
            )}

            {activeTab === 'slots' && maintainerMode && (
              <div className="space-y-3">
                {project.screenshots.map((slot) => (
                  <ScreenshotSlot key={slot.id} slot={slot} maintainerMode={true} />
                ))}
              </div>
            )}
          </div>

          {/* STAR Engineering Deep-Dive */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold tracking-wide text-white">
              核心工程攻坚拆解（Challenge → Approach → Impact）
            </h3>
            <div className="space-y-3">
              {project.highlights.map((item, idx) => (
                <div
                  key={idx}
                  className="rounded-2xl border border-sky-200/12 bg-slate-950/65 p-4 sm:p-5"
                >
                  <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                    <div>
                      <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-amber-300">
                        0{idx + 1} · 工程挑战
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                        {item.challenge}
                      </p>
                    </div>
                    <div>
                      <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-cyan-300">
                        架构方案
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-slate-200">
                        {item.solution}
                      </p>
                    </div>
                    <div>
                      <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
                        验证与结果
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed text-emerald-100/90">
                        {item.impact}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Tech Stack & Bidirectional Engineering Capabilities */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <div className="mb-2 text-xs font-semibold text-slate-300">技术栈</div>
              <div className="flex flex-wrap gap-1.5">
                {project.techStack.map((tech) => (
                  <span
                    key={tech}
                    className="rounded-md border border-sky-200/15 bg-slate-900/75 px-2.5 py-1 font-mono text-[11px] text-slate-200"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <div className="mb-2 text-xs font-semibold text-slate-300">
                  关联工程能力与关键技术
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {project.capabilityIds.map((capId) => {
                    const cap = CAPABILITY_MAP[capId];
                    if (!cap) return null;
                    return (
                      <button
                        key={capId}
                        type="button"
                        onClick={() => onOpenCapabilities?.(capId)}
                        className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-cyan-400/35 bg-cyan-400/12 px-2.5 py-1 text-[11px] font-medium text-cyan-200 transition hover:border-emerald-400/55 hover:text-emerald-200"
                      >
                        <span>{cap.title}</span>
                        <ArrowUpRight className="h-3 w-3" />
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {project.capabilityTags.map((tag) => (
                  <span
                    key={tag}
                    className="rounded-full border border-emerald-400/25 bg-emerald-400/10 px-2.5 py-1 text-[11px] text-emerald-200"
                  >
                    #{tag}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Desensitization Notice for Private Projects */}
          {project.desensitizationNote && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-violet-400/25 bg-violet-950/20 px-4 py-3 text-xs leading-relaxed text-violet-100/90">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-violet-300" />
              <span>{project.desensitizationNote}</span>
            </div>
          )}

          {/* Footer Inter-Nebula Navigation */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-sky-200/12 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-sky-200/18 bg-slate-900/80 px-3.5 py-1.5 text-xs font-medium text-slate-200 transition hover:border-emerald-400/45 hover:text-emerald-200"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              返回主星域
            </button>

            <div className="flex flex-wrap items-center gap-2">
              {prevProject && onSelectProject && (
                <button
                  type="button"
                  onClick={() => onSelectProject(prevProject.slug)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-sky-200/18 bg-slate-900/80 px-3 py-1.5 text-xs text-slate-200 transition hover:border-cyan-400/45 hover:text-cyan-200"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  上一片星云：{prevProject.nebula.shortName}
                </button>
              )}
              {nextProject && onSelectProject && (
                <button
                  type="button"
                  onClick={() => onSelectProject(nextProject.slug)}
                  className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-sky-200/18 bg-slate-900/80 px-3 py-1.5 text-xs text-slate-200 transition hover:border-cyan-400/45 hover:text-cyan-200"
                >
                  下一片星云：{nextProject.nebula.shortName}
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
