import { useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import {
  ArrowLeft, ArrowRight, ArrowUpRight, Award, Camera, Check, ChevronLeft, ChevronRight,
  Compass, ExternalLink, Image as ImageIcon, Layers, Link2, ShieldCheck, Sparkles, TrendingUp,
} from 'lucide-react';
import type { NavVia, SwapDirection } from '../../App';
import { CAPABILITY_PILLARS } from '../../data/capabilities';
import { PROJECTS } from '../../data/projects';
import { PORTFOLIO_STATS, TRACK_LABELS, type TrackFilter } from '../../data/tracks';
import type { ProjectCaseStudy } from '../../types/portfolio';
import { pickNextDestination } from '../../utils/journey';
import { trackUxEvent } from '../../utils/uxTelemetry';
import { ACCENT_UI, BackToStarfieldBtn, Button, buttonClass, DialogHeader, IconButton, ModalShell, useCopyText, VisibilityBadge, type NotifyFn } from '../ui';
import { ArchitectureDiagram } from './ArchitectureDiagram';
import { ScreenshotSlot } from './ScreenshotSlot';

interface ProjectModalProps {
  project: ProjectCaseStudy | null;
  maintainerMode: boolean;
  activeTrack?: TrackFilter;
  exploredIds?: ReadonlySet<string>;
  swapDir?: SwapDirection;
  calmMode?: boolean;
  onClose: () => void;
  onSelectProject?: (slug: string, via: NavVia) => void;
  onOpenCapabilities?: (capabilityId?: string) => void;
  onCopied?: NotifyFn;
}
type VisualTab = 'architecture' | 'gallery' | 'slots';

const CAPABILITY_MAP = Object.fromEntries(CAPABILITY_PILLARS.map((c) => [c.id, c]));
const EMPTY_SET: ReadonlySet<string> = new Set();

function NebulaNavButtons({
  prev, next, onSelect, showNames,
}: { prev: ProjectCaseStudy | null; next: ProjectCaseStudy | null; onSelect?: (slug: string, via: NavVia) => void; showNames?: boolean }) {
  if (!onSelect) return null;
  return (
    <>
      {prev && (
        <Button
          size={showNames ? 'md' : 'sm'} icon={ChevronLeft} onClick={() => onSelect(prev.slug, 'button-prev')}
          title={`上一片星云：${prev.nebula.shortName}（快捷键 ←）`} className="max-w-[16rem] hover:border-cyan-400/45 hover:text-cyan-200"
        >
          <span className="truncate">上一片星云{showNames ? `：${prev.nebula.shortName}` : ''}</span>
        </Button>
      )}
      {next && (
        <Button
          size={showNames ? 'md' : 'sm'} iconRight={ChevronRight} onClick={() => onSelect(next.slug, 'button-next')}
          title={`下一片星云：${next.nebula.shortName}（快捷键 →）`} className="max-w-[16rem] hover:border-cyan-400/45 hover:text-cyan-200"
        >
          <span className="truncate">下一片星云{showNames ? `：${next.nebula.shortName}` : ''}</span>
        </Button>
      )}
    </>
  );
}

export function ProjectModal({
  project, maintainerMode, activeTrack = 'all', exploredIds = EMPTY_SET, swapDir = 'none', calmMode = false,
  onClose, onSelectProject, onOpenCapabilities, onCopied,
}: ProjectModalProps) {
  const [tabState, setTabState] = useState<{ slug: string; tab: VisualTab }>({ slug: '', tab: 'architecture' });
  const { copied: copiedLink, copy, reset: resetCopy } = useCopyText();
  const scrollBodyRef = useRef<HTMLDivElement | null>(null);
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});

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

  const nextStop = useMemo(() => (project ? pickNextDestination(project, exploredIds, activeTrack) : null), [project, exploredIds, activeTrack]);

  // ← / → switch projects (paused while a nested lightbox is open or a widget consumed the key)
  useEffect(() => {
    if (!project || !onSelectProject) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable || target.closest('[role="tablist"]'))) return;
      if (document.querySelectorAll('[role="dialog"]').length > 1) return;
      if (e.key === 'ArrowLeft' && prevProject) {
        e.preventDefault();
        onSelectProject(prevProject.slug, 'arrow-prev');
      } else if (e.key === 'ArrowRight' && nextProject) {
        e.preventDefault();
        onSelectProject(nextProject.slug, 'arrow-next');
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
  const swapAttr = swapDir === 'next' || swapDir === 'prev' ? swapDir : undefined;

  const visualTabs = ([
    ['architecture', Layers, '系统架构图', acc.activeTab, true],
    ['gallery', ImageIcon, `界面实景 (${readyScreenshots.length})`, 'bg-cyan-400/18 text-cyan-200', readyScreenshots.length > 0],
    ['slots', Camera, `维护者补图指引 (${pendingSlots.length} 待补)`, 'bg-amber-400/18 text-amber-200', maintainerMode && project.screenshots.length > 0],
  ] as const).filter(([, , , , show]) => show);

  const onTabKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight' && e.key !== 'Home' && e.key !== 'End') return;
    e.preventDefault();
    const ids = visualTabs.map(([id]) => id);
    const cur = ids.indexOf(activeTab);
    const nextIdx = e.key === 'Home' ? 0 : e.key === 'End' ? ids.length - 1 : (cur + (e.key === 'ArrowRight' ? 1 : -1) + ids.length) % ids.length;
    setActiveTab(ids[nextIdx]);
    tabRefs.current[ids[nextIdx]]?.focus();
  };

  const metricGridCls = project.metrics.length === 3 ? 'grid-cols-1 sm:grid-cols-3' : 'grid-cols-2 sm:grid-cols-4';

  const handleCopyDeepLink = () => {
    const url = `${window.location.origin}${window.location.pathname}#project/${project.slug}`;
    void copy(
      url,
      () => {
        trackUxEvent('copy_action', { target: 'project_link', slug: project.slug });
        onCopied?.(`已复制「${project.nebula.shortName}」专属直链`);
      },
      () => onCopied?.('浏览器拦截了剪贴板，可直接复制地址栏链接', 'info'),
    );
  };

  const goRecommended = (slug: string, reason: string) => {
    trackUxEvent('recommend_click', { slug, reason });
    onSelectProject?.(slug, 'recommend');
  };

  return (
    <ModalShell
      onClose={onClose} labelledBy="project-modal-title" motion="depth" size="lg" borderClass={acc.modalBorder}
    >
      <DialogHeader
        crumb={project.nebula.shortName} onHome={onClose} onClose={onClose} closeLabel="关闭项目复盘弹窗" sheenClass={acc.modalSheen}
        actions={
          <>
            <span className="hidden items-center gap-1.5 md:flex">
              <NebulaNavButtons prev={prevProject} next={nextProject} onSelect={onSelectProject} />
            </span>
            {onOpenCapabilities && (
              <Button variant="primary" size="sm" icon={Compass} onClick={() => onOpenCapabilities(project.capabilityIds[0])} title="查看技术栈与能力星云" className="coarse:w-9 coarse:px-0 sm:coarse:w-auto sm:coarse:px-3">
                <span className="sr-only sm:not-sr-only lg:hidden">能力星云</span>
                <span className="hidden lg:inline">查看技术栈与能力星云</span>
              </Button>
            )}
            <IconButton
              icon={copiedLink ? Check : Link2} label={copiedLink ? '已复制直链' : '复制项目专属直链'} onClick={handleCopyDeepLink}
              className={`hidden sm:inline-flex ${copiedLink ? 'border-emerald-400/45 text-emerald-200' : ''}`}
            />
          </>
        }
      >
        <div key={project.slug} className="panel-swap min-w-0" data-swap={swapAttr}>
          <div className="flex flex-wrap items-center gap-2">
            <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-micro font-medium ${acc.pill}`}>
              <span className={`h-1.5 w-1.5 rounded-full ${acc.dot}`} aria-hidden="true" />
              {project.nebula.code}
            </span>
            <VisibilityBadge isPublic={isPublic} long />
            <span className="font-mono text-xs text-slate-400">{project.period}</span>
            <span className="rounded-full border border-line bg-slate-900/75 px-2.5 py-0.5 font-mono text-caption text-cyan-200">{project.contributionBadge}</span>
            {currentIndex >= 0 && (
              <span className="ml-auto hidden font-mono text-micro tabular-nums text-slate-400 sm:inline">
                {trackFiltered ? `${TRACK_LABELS[activeTrack]} · ` : ''}{currentIndex + 1}/{navPool.length}
              </span>
            )}
          </div>
          <h2 id="project-modal-title" className="mt-2 text-lg font-bold tracking-tight text-white sm:text-2xl">{project.title}</h2>
          <p className="mt-1 text-xs text-slate-300 sm:text-sm">{project.subtitle}</p>
        </div>
      </DialogHeader>

      <div ref={scrollBodyRef} className="flex-1 overflow-y-auto overscroll-contain px-4 py-5 sm:px-7 sm:py-6">
        <div key={project.slug} className="panel-swap space-y-6" data-swap={swapAttr}>
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-slate-300">担任角色：<strong className="text-white">{project.role}</strong></span>
              {isPublic && project.repoUrl && (
                <a href={project.repoUrl} target="_blank" rel="noreferrer" className={buttonClass({ variant: 'primary', size: 'md', className: 'font-semibold' })}>
                  访问 GitHub 开源仓库<ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              )}
            </div>
            <p className="text-sm leading-relaxed text-slate-200">{project.summary}</p>
            <div className={`grid gap-2.5 ${metricGridCls}`}>
              {project.metrics.map((m) => (
                <div key={m.label} className={`rounded-xl border bg-slate-950/75 px-3.5 py-3 ${acc.softBorder}`}>
                  <div className="tabular-nums font-mono text-sm font-bold text-white">{m.value}</div>
                  <div className="mt-0.5 text-caption text-slate-400">{m.label}</div>
                </div>
              ))}
            </div>

            {(project.awards?.length || project.businessImpact?.length) ? (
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
            ) : null}
          </div>

          {/* Visual Section */}
          <div className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              {visualTabs.length > 1 ? (
                <div className="inline-flex rounded-xl border border-line bg-slate-950/80 p-1" role="tablist" aria-label="项目可视化视图切换" onKeyDown={onTabKeyDown}>
                  {visualTabs.map(([id, Icon, label, onCls]) => (
                    <button
                      key={id} ref={(el) => { tabRefs.current[id] = el; }}
                      id={`pm-tab-${id}`} type="button" role="tab" aria-selected={activeTab === id} aria-controls="pm-tabpanel"
                      tabIndex={activeTab === id ? 0 : -1}
                      onClick={() => setActiveTab(id)}
                      className={`press inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-lg px-3 text-xs font-medium coarse:h-10 ${activeTab === id ? onCls : 'text-slate-400 hover:text-slate-200'}`}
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
              <span className="text-caption leading-relaxed text-slate-400">
                {activeTab === 'architecture' ? project.architectureSummary : activeTab === 'gallery' ? '点击截图可放大检视细节' : '仅在开发环境或 ?slots=1 下显示，公网访客不可见'}
              </span>
            </div>

            <div id="pm-tabpanel" role={visualTabs.length > 1 ? 'tabpanel' : undefined} aria-labelledby={visualTabs.length > 1 ? `pm-tab-${activeTab}` : undefined}>
              {activeTab === 'architecture' && <ArchitectureDiagram diagramKey={project.architectureKey} calmMode={calmMode} />}
              {activeTab === 'gallery' && readyScreenshots.length > 0 && (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {readyScreenshots.map((slot) => <ScreenshotSlot key={slot.id} slot={slot} maintainerMode={false} calmMode={calmMode} />)}
                </div>
              )}
              {activeTab === 'slots' && maintainerMode && (
                <div className="space-y-3">{project.screenshots.map((slot) => <ScreenshotSlot key={slot.id} slot={slot} maintainerMode={true} calmMode={calmMode} />)}</div>
              )}
            </div>
          </div>

          {/* STAR Highlights */}
          <div className="space-y-3">
            <h3 className="text-sm font-semibold tracking-wide text-white">核心工程攻坚拆解（Challenge → Approach → Impact）</h3>
            {project.highlights.map((item, i) => (
              <div key={i} className="rounded-2xl border border-line-subtle bg-slate-950/65 p-4 sm:p-5">
                <div className="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-5">
                  {([
                    [`0${i + 1} · 工程挑战`, 'text-amber-300', 'bg-amber-400/60', 'text-slate-300', item.challenge],
                    ['架构方案', 'text-cyan-300', 'bg-cyan-400/60', 'text-slate-200', item.solution],
                    ['验证与结果', 'text-emerald-300', 'bg-emerald-400/60', 'text-emerald-100/95', item.impact],
                  ] as const).map(([label, hCls, barCls, pCls, body]) => (
                    <div key={label} className="relative pl-3">
                      <span className={`absolute bottom-0.5 left-0 top-1 w-0.5 rounded-full ${barCls}`} aria-hidden="true" />
                      <div className={`font-mono text-caption font-semibold uppercase tracking-wider ${hCls}`}>{label}</div>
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
                  <span key={tech} className="rounded-md border border-line bg-slate-900/75 px-2.5 py-1 font-mono text-caption text-slate-200">{tech}</span>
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
                      <Button key={capId} variant="accent" size="sm" iconRight={ArrowUpRight} onClick={() => onOpenCapabilities?.(capId)}>
                        {cap.title}
                      </Button>
                    ) : null;
                  })}
                </div>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {project.capabilityTags.map((tag) => (
                  <span key={tag} className="rounded-full border border-emerald-400/25 bg-emerald-400/10 px-2.5 py-1 text-caption text-emerald-200">#{tag}</span>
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

          {/* Next stop — the reading flow never dead-ends */}
          {onSelectProject && (nextStop ? (
            <button
              type="button" onClick={() => goRecommended(nextStop.project.slug, nextStop.reason)}
              className={`press group flex w-full cursor-pointer items-center justify-between gap-3 rounded-2xl border bg-gradient-to-r p-4 text-left ${ACCENT_UI[nextStop.project.nebula.accent].modalBorder} ${ACCENT_UI[nextStop.project.nebula.accent].modalSheen} hover:brightness-110`}
              data-testid="next-destination"
            >
              <div className="min-w-0">
                <div className="font-mono text-micro uppercase tracking-[0.16em] text-slate-400">下一站推荐 · {nextStop.reason}</div>
                <div className="mt-1 flex items-center gap-2">
                  <span className={`h-2 w-2 shrink-0 rounded-full ${ACCENT_UI[nextStop.project.nebula.accent].dot}`} aria-hidden="true" />
                  <span className="truncate text-sm font-bold text-white">{nextStop.project.nebula.shortName}</span>
                </div>
                <p className="mt-0.5 line-clamp-1 text-xs text-slate-300">{nextStop.project.subtitle}</p>
              </div>
              <ArrowRight className="h-5 w-5 shrink-0 text-slate-300 transition-transform duration-(--dur-base) group-hover:translate-x-1 group-hover:text-white" aria-hidden="true" />
            </button>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-400/35 bg-gradient-to-r from-emerald-400/12 via-cyan-400/6 to-transparent p-4" data-testid="explore-complete">
              <div>
                <div className="flex items-center gap-1.5 text-sm font-bold text-emerald-100"><Sparkles className="h-4 w-4" aria-hidden="true" />已探索全部 {PORTFOLIO_STATS.projects} 片项目星云</div>
                <p className="mt-0.5 text-xs text-slate-300">感谢完整浏览。能力全景把所有项目串成了一张能力图谱。</p>
              </div>
              {onOpenCapabilities && <Button variant="primary" icon={Compass} onClick={() => onOpenCapabilities()}>前往能力全景</Button>}
            </div>
          ))}

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4">
            <div className="flex items-center gap-2">
              <BackToStarfieldBtn onClick={onClose} />
              <span className="hidden font-mono text-micro text-slate-400 fine:md:inline">← / → 切换星云</span>
            </div>
            <div className="hidden flex-wrap items-center gap-2 sm:flex">
              <NebulaNavButtons prev={prevProject} next={nextProject} onSelect={onSelectProject} showNames />
            </div>
          </div>
        </div>
      </div>

      {/* Mobile sticky nav bar: prev / next / share always within thumb reach */}
      {onSelectProject && (prevProject || nextProject) && (
        <div className="flex shrink-0 items-center gap-2 border-t border-line bg-slate-950/90 px-3 py-2 backdrop-blur-md sm:hidden">
          <Button
            size="md" icon={ArrowLeft} disabled={!prevProject} className="min-w-0 flex-1"
            onClick={() => prevProject && onSelectProject(prevProject.slug, 'button-prev')} aria-label={prevProject ? `上一片星云：${prevProject.nebula.shortName}` : '上一片星云'}
          >
            <span className="truncate">{prevProject?.nebula.shortName ?? '上一片'}</span>
          </Button>
          <IconButton icon={copiedLink ? Check : Link2} label={copiedLink ? '已复制直链' : '复制项目专属直链'} onClick={handleCopyDeepLink} />
          <Button
            size="md" iconRight={ArrowRight} disabled={!nextProject} className="min-w-0 flex-1"
            onClick={() => nextProject && onSelectProject(nextProject.slug, 'button-next')} aria-label={nextProject ? `下一片星云：${nextProject.nebula.shortName}` : '下一片星云'}
          >
            <span className="truncate">{nextProject?.nebula.shortName ?? '下一片'}</span>
          </Button>
        </div>
      )}
    </ModalShell>
  );
}
