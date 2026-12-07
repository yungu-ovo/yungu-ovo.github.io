import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpRight, Award, Camera, Check, ChevronLeft, ChevronRight,
  Compass, ExternalLink, Image as ImageIcon, Layers, Link2, Lock, ShieldCheck, Sparkles, TrendingUp,
} from 'lucide-react';
import { CAPABILITY_PILLARS } from '../../data/capabilities';
import { PROJECTS } from '../../data/projects';
import type { ProjectCaseStudy, ProjectTrack } from '../../types/portfolio';
import { trackUxEvent } from '../../utils/uxTelemetry';
import { ACCENT_UI, BackToStarfieldBtn, ModalCloseBtn, ModalShell, useCopyText } from '../ui';
import { ArchitectureDiagram } from './ArchitectureDiagram';
import { ScreenshotSlot } from './ScreenshotSlot';

interface ProjectModalProps {
  project: ProjectCaseStudy | null;
  maintainerMode: boolean;
  activeTrack?: 'all' | ProjectTrack;
  onClose: () => void;
  onSelectProject?: (slug: string) => void;
  onOpenCapabilities?: (capabilityId?: string) => void;
  onCopied?: (msg: string) => void;
}
type VisualTab = 'architecture' | 'gallery' | 'slots';

const CAPABILITY_MAP = Object.fromEntries(CAPABILITY_PILLARS.map((c) => [c.id, c]));
const TRACK_LABELS: Record<'all' | ProjectTrack, string> = {
  all: '全部星域',
  'ai-fullstack': 'AI 全栈',
  'ai-agent': 'AI Agent',
  observability: '可观测',
  'cross-platform': '跨端',
};

function NebulaNavButtons({
  prev, next, onSelect, showNames,
}: { prev: ProjectCaseStudy | null; next: ProjectCaseStudy | null; onSelect?: (slug: string) => void; showNames?: boolean }) {
  if (!onSelect) return null;
  const cls = showNames
    ? 'inline-flex min-h-[38px] cursor-pointer items-center gap-1 rounded-full border border-sky-200/18 bg-slate-900/85 px-3.5 py-1.5 text-xs text-slate-200 transition hover:border-cyan-400/45 hover:text-cyan-200'
    : 'hidden cursor-pointer items-center gap-1 rounded-full border border-sky-200/16 bg-slate-900/80 px-2.5 py-1 text-[11px] text-slate-300 transition hover:border-cyan-400/45 hover:text-cyan-200 sm:inline-flex';
  return (
    <>
      {prev && (
        <button type="button" onClick={() => onSelect(prev.slug)} title={`上一片星云：${prev.nebula.shortName}（快捷键 ←）`} className={cls}>
          <ChevronLeft className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>上一片星云{showNames ? `：${prev.nebula.shortName}` : ''}</span>
        </button>
      )}
      {next && (
        <button type="button" onClick={() => onSelect(next.slug)} title={`下一片星云：${next.nebula.shortName}（快捷键 →）`} className={cls}>
          <span>下一片星云{showNames ? `：${next.nebula.shortName}` : ''}</span>
          <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        </button>
      )}
    </>
  );
}

export function ProjectModal({
  project, maintainerMode, activeTrack = 'all', onClose, onSelectProject, onOpenCapabilities, onCopied,
}: ProjectModalProps) {
  const [tabState, setTabState] = useState<{ slug: string; tab: VisualTab }>({ slug: '', tab: 'architecture' });
  const { copied: copiedLink, copy, reset: resetCopy } = useCopyText();
  const scrollBodyRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    resetCopy();
    scrollBodyRef.current?.scrollTo({ top: 0 });
  }, [project?.slug, resetCopy]);

  const { navPool, currentIndex, prevProject, nextProject, trackFiltered } = useMemo(() => {
    if (!project) return { navPool: PROJECTS, currentIndex: -1, prevProject: null, nextProject: null, trackFiltered: false };
    const filtered = activeTrack === 'all' ? PROJECTS : PROJECTS.filter((p) => p.tracks.includes(activeTrack));
    const useFiltered = activeTrack !== 'all' && filtered.length > 1 && filtered.some((p) => p.slug === project.slug);
    const pool = useFiltered ? filtered : PROJECTS;
    const idx = pool.findIndex((p) => p.slug === project.slug);
    return {
      navPool: pool,
      currentIndex: idx,
      prevProject: idx >= 0 && pool.length > 1 ? pool[(idx - 1 + pool.length) % pool.length] : null,
      nextProject: idx >= 0 && pool.length > 1 ? pool[(idx + 1) % pool.length] : null,
      trackFiltered: useFiltered,
    };
  }, [project, activeTrack]);

  // Keyboard Left / Right arrow switching between projects (paused when nested lightbox dialog is open)
  useEffect(() => {
    if (!project || !onSelectProject) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return;
      if (document.querySelectorAll('[role="dialog"]').length > 1) return;
      if (e.key === 'ArrowLeft' && prevProject) {
        e.preventDefault();
        onSelectProject(prevProject.slug);
      } else if (e.key === 'ArrowRight' && nextProject) {
        e.preventDefault();
        onSelectProject(nextProject.slug);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [project, onSelectProject, prevProject, nextProject]);

  if (!project) return null;

  const acc = ACCENT_UI[project.nebula.accent];
  const activeTab: VisualTab = tabState.slug === project.slug ? tabState.tab : 'architecture';
  const setActiveTab = (tab: VisualTab) => setTabState({ slug: project.slug, tab });
  const isPublic = project.visibility === 'public';
  const readyScreenshots = project.screenshots.filter((s) => Boolean(s.src));
  const pendingSlots = project.screenshots.filter((s) => !s.src);

  const visualTabs = ([
    ['architecture', Layers, '系统架构图', acc.activeTab, 'text-slate-400 hover:text-slate-200', true],
    ['gallery', ImageIcon, `界面实景 (${readyScreenshots.length})`, 'bg-cyan-400/18 text-cyan-200', 'text-slate-400 hover:text-slate-200', readyScreenshots.length > 0],
    ['slots', Camera, `维护者补图指引 (${pendingSlots.length} 待补)`, 'bg-amber-400/18 text-amber-200', 'text-amber-300/75 hover:text-amber-200', maintainerMode && project.screenshots.length > 0],
  ] as const).filter(([, , , , , show]) => show);

  const metricGridCls = project.metrics.length === 3 ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-2 sm:grid-cols-4';

  const handleCopyDeepLink = () => {
    const url = `${window.location.origin}${window.location.pathname}#project/${project.slug}`;
    void copy(url, '复制项目直达链接：', () => {
      trackUxEvent('copy_action', { target: 'project_link', slug: project.slug });
      onCopied?.(`已复制「${project.nebula.shortName}」专属直链`);
    });
  };

  return (
    <ModalShell
      open={true} onClose={onClose} labelledBy="project-modal-title"
      backdropClass="depth-backdrop fixed inset-0 z-50 flex items-center justify-center bg-[#020612]/66 p-2.5 backdrop-blur-md sm:p-6"
      panelClass={`depth-panel relative flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border ${acc.modalBorder} bg-[#050d1f]/95 shadow-[0_30px_90px_-20px_rgba(0,0,0,0.95)]`}
    >
      <div className={`relative flex flex-col gap-3 border-b border-sky-200/12 bg-gradient-to-b ${acc.modalSheen} bg-slate-950/80 px-4 py-4 sm:px-7 sm:py-5`}>
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
            <BackToStarfieldBtn onClick={onClose} compact />
            {onOpenCapabilities && (
              <button
                type="button" onClick={() => onOpenCapabilities(project.capabilityIds[0])}
                className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-xs font-medium text-emerald-200 transition hover:bg-emerald-400/20 sm:min-h-0 sm:text-[11px]"
              >
                <Compass className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="sm:hidden">能力星云</span>
                <span className="hidden sm:inline">查看技术栈与能力星云</span>
              </button>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <NebulaNavButtons prev={prevProject} next={nextProject} onSelect={onSelectProject} />
            <button
              type="button"
              onClick={handleCopyDeepLink}
              title="复制本项目专属直链，便于快速分享架构复盘"
              aria-label="复制项目专属直链"
              className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-full border border-sky-200/18 bg-slate-900/85 px-3 py-1 text-xs font-medium text-slate-200 transition hover:border-emerald-400/45 hover:text-emerald-200 sm:min-h-0 sm:text-[11px]"
            >
              {copiedLink ? <Check className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" /> : <Link2 className="h-3.5 w-3.5" aria-hidden="true" />}
              <span className="hidden sm:inline">{copiedLink ? '已复制直链' : '复制直链'}</span>
            </button>
            <ModalCloseBtn onClick={onClose} label="关闭项目复盘弹窗" />
          </div>
        </div>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10.5px] font-medium ${acc.pill}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${acc.dot}`} aria-hidden="true" />
              {project.nebula.code}
            </span>
            {isPublic ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/35 bg-emerald-400/12 px-2.5 py-0.5 text-[11px] font-medium text-emerald-200"><Sparkles className="h-3 w-3" aria-hidden="true" />Public · 开源直达</span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full border border-violet-400/35 bg-violet-400/12 px-2.5 py-0.5 text-[11px] font-medium text-violet-200"><Lock className="h-3 w-3" aria-hidden="true" />Private · 已脱敏架构复盘</span>
            )}
            <span className="font-mono text-xs text-slate-400">{project.period}</span>
            <span className="rounded-full border border-sky-200/15 bg-slate-900/75 px-2.5 py-0.5 font-mono text-[11px] text-cyan-200">{project.contributionBadge}</span>
            {currentIndex >= 0 && (
              <span className="ml-auto hidden font-mono text-[10.5px] text-slate-400 sm:inline">
                {trackFiltered ? `${TRACK_LABELS[activeTrack]} · ` : ''}{currentIndex + 1}/{navPool.length}
              </span>
            )}
          </div>
          <h2 id="project-modal-title" className="mt-2 text-lg font-bold tracking-tight text-white sm:text-2xl">{project.title}</h2>
          <p className="mt-1 text-xs text-slate-300 sm:text-sm">{project.subtitle}</p>
        </div>
      </div>

      <div ref={scrollBodyRef} className="flex-1 space-y-6 overflow-y-auto px-4 py-5 sm:px-7 sm:py-6">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-slate-300">担任角色：<strong className="text-white">{project.role}</strong></span>
            {isPublic && project.repoUrl && (
              <a href={project.repoUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-400/12 px-3.5 py-1 font-semibold text-emerald-200 transition hover:bg-emerald-400/22 sm:min-h-0">
                访问 GitHub 开源仓库<ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            )}
          </div>
          <p className="text-sm leading-relaxed text-slate-200">{project.summary}</p>
          <div className={`grid gap-2.5 ${metricGridCls}`}>
            {project.metrics.map((m) => (
              <div key={m.label} className={`rounded-xl border bg-slate-950/75 px-3.5 py-3 ${acc.softBorder}`}>
                <div className="tabular-nums font-mono text-sm font-bold text-white">{m.value}</div>
                <div className="mt-0.5 text-[11px] text-slate-400">{m.label}</div>
              </div>
            ))}
          </div>

          {(project.awards?.length || project.businessImpact?.length) && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {([
                [project.awards, Award, '荣誉与评审认证', 'border-amber-400/25 bg-amber-400/8', 'text-amber-200', 'text-amber-100/90'],
                [project.businessImpact, TrendingUp, '量化业务成效', 'border-emerald-400/25 bg-emerald-400/8', 'text-emerald-200', 'text-emerald-100/90'],
              ] as const).map(([items, Icon, title, box, head, body]) => items?.length ? (
                <div key={title} className={`rounded-2xl border p-3.5 ${box}`}>
                  <div className={`flex items-center gap-1.5 text-xs font-semibold ${head}`}><Icon className="h-4 w-4" aria-hidden="true" />{title}</div>
                  <ul className={`mt-2 space-y-1 text-xs ${body}`}>{items.map((i) => <li key={i}>• {i}</li>)}</ul>
                </div>
              ) : null)}
            </div>
          )}
        </div>

        {/* Visual Section */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            {visualTabs.length > 1 ? (
              <div className="inline-flex rounded-xl border border-sky-200/15 bg-slate-950/80 p-1" role="tablist" aria-label="项目可视化视图切换">
                {visualTabs.map(([id, Icon, label, onCls, offCls]) => (
                  <button
                    key={id} type="button" role="tab" aria-selected={activeTab === id}
                    onClick={() => setActiveTab(id)}
                    className={`inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition sm:min-h-0 ${activeTab === id ? onCls : offCls}`}
                  >
                    <Icon className="h-3.5 w-3.5" aria-hidden="true" />{label}
                  </button>
                ))}
              </div>
            ) : (
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-white">
                <Layers className={`h-4 w-4 ${acc.text}`} aria-hidden="true" />
                <span>系统架构图</span>
              </div>
            )}
            <span className="text-[11px] leading-relaxed text-slate-400">
              {activeTab === 'architecture' ? project.architectureSummary : activeTab === 'gallery' ? '点击截图可放大检视细节' : '仅在开发环境或 ?slots=1 下显示，公网访客不可见'}
            </span>
          </div>

          {activeTab === 'architecture' && <ArchitectureDiagram diagramKey={project.architectureKey} />}
          {activeTab === 'gallery' && readyScreenshots.length > 0 && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {readyScreenshots.map((slot) => <ScreenshotSlot key={slot.id} slot={slot} maintainerMode={false} />)}
            </div>
          )}
          {activeTab === 'slots' && maintainerMode && (
            <div className="space-y-3">{project.screenshots.map((slot) => <ScreenshotSlot key={slot.id} slot={slot} maintainerMode={true} />)}</div>
          )}
        </div>

        {/* STAR Highlights */}
        <div className="space-y-3">
          <h3 className="text-sm font-semibold tracking-wide text-white">核心工程攻坚拆解（Challenge → Approach → Impact）</h3>
          {project.highlights.map((item, i) => (
            <div key={i} className="rounded-2xl border border-sky-200/12 bg-slate-950/65 p-4 sm:p-5">
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-5">
                {([
                  [`0${i + 1} · 工程挑战`, 'text-amber-300', 'bg-amber-400/60', 'text-slate-300', item.challenge],
                  ['架构方案', 'text-cyan-300', 'bg-cyan-400/60', 'text-slate-200', item.solution],
                  ['验证与结果', 'text-emerald-300', 'bg-emerald-400/60', 'text-emerald-100/95', item.impact],
                ] as const).map(([label, hCls, barCls, pCls, body]) => (
                  <div key={label} className="relative pl-3">
                    <span className={`absolute bottom-0.5 left-0 top-1 w-0.5 rounded-full ${barCls}`} aria-hidden="true" />
                    <div className={`font-mono text-[11px] font-semibold uppercase tracking-wider ${hCls}`}>{label}</div>
                    <p className={`mt-1.5 text-xs leading-relaxed ${pCls}`}>{body}</p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Tech Stack & Bidirectional Capabilities */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <div className="mb-2 text-xs font-semibold text-slate-300">技术栈</div>
            <div className="flex flex-wrap gap-1.5">
              {project.techStack.map((tech) => (
                <span key={tech} className="rounded-md border border-sky-200/15 bg-slate-900/75 px-2.5 py-1 font-mono text-[11px] text-slate-200">{tech}</span>
              ))}
            </div>
          </div>
          <div className="space-y-3">
            <div>
              <div className="mb-2 text-xs font-semibold text-slate-300">关联工程能力与关键技术</div>
              <div className="flex flex-wrap gap-1.5">
                {project.capabilityIds.map((capId) => {
                  const cap = CAPABILITY_MAP[capId];
                  return cap ? (
                    <button key={capId} type="button" onClick={() => onOpenCapabilities?.(capId)} className="inline-flex min-h-[32px] cursor-pointer items-center gap-1 rounded-full border border-cyan-400/35 bg-cyan-400/12 px-2.5 py-1 text-[11px] font-medium text-cyan-200 transition hover:border-emerald-400/55 hover:text-emerald-200 sm:min-h-0">
                      <span>{cap.title}</span><ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                    </button>
                  ) : null;
                })}
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {project.capabilityTags.map((tag) => (
                <span key={tag} className="rounded-full border border-emerald-400/25 bg-emerald-400/10 px-2.5 py-1 text-[11px] text-emerald-200">#{tag}</span>
              ))}
            </div>
          </div>
        </div>

        {project.desensitizationNote && (
          <div className="flex items-start gap-2.5 rounded-2xl border border-violet-400/25 bg-violet-950/20 px-4 py-3 text-xs leading-relaxed text-violet-100/90">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-violet-300" aria-hidden="true" />
            <span>{project.desensitizationNote}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-sky-200/12 pt-4">
          <div className="flex items-center gap-2">
            <BackToStarfieldBtn onClick={onClose} />
            <span className="hidden font-mono text-[10.5px] text-slate-500 md:inline">← / → 切换星云</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <NebulaNavButtons prev={prevProject} next={nextProject} onSelect={onSelectProject} showNames />
          </div>
        </div>
      </div>
    </ModalShell>
  );
}
