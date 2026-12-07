import { useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight, Award, Camera, Check, ChevronLeft, ChevronRight,
  Compass, ExternalLink, Image as ImageIcon, Layers, Link2, Lock, ShieldCheck, Sparkles, TrendingUp,
} from 'lucide-react';
import { CAPABILITY_PILLARS } from '../../data/capabilities';
import { PROJECTS } from '../../data/projects';
import type { ProjectCaseStudy } from '../../types/portfolio';
import { BackToStarfieldBtn, ModalCloseBtn, ModalShell, useCopyText } from '../ui';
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

function NebulaNavButtons({
  prev, next, onSelect, showNames,
}: { prev: ProjectCaseStudy | null; next: ProjectCaseStudy | null; onSelect?: (slug: string) => void; showNames?: boolean }) {
  if (!onSelect) return null;
  const cls = showNames
    ? 'inline-flex cursor-pointer items-center gap-1 rounded-full border border-sky-200/18 bg-slate-900/80 px-3 py-1.5 text-xs text-slate-200 transition hover:border-cyan-400/45 hover:text-cyan-200'
    : 'inline-flex cursor-pointer items-center gap-1 rounded-full border border-sky-200/16 bg-slate-900/80 px-2.5 py-1 text-[11px] text-slate-300 transition hover:border-cyan-400/45 hover:text-cyan-200';
  return (
    <>
      {prev && (
        <button type="button" onClick={() => onSelect(prev.slug)} title={`上一片星云：${prev.nebula.shortName}`} className={cls}>
          <ChevronLeft className="h-3.5 w-3.5" />
          <span className={showNames ? undefined : 'hidden sm:inline'}>上一片星云{showNames ? `：${prev.nebula.shortName}` : ''}</span>
        </button>
      )}
      {next && (
        <button type="button" onClick={() => onSelect(next.slug)} title={`下一片星云：${next.nebula.shortName}`} className={cls}>
          <span className={showNames ? undefined : 'hidden sm:inline'}>下一片星云{showNames ? `：${next.nebula.shortName}` : ''}</span>
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      )}
    </>
  );
}

export function ProjectModal({ project, maintainerMode, onClose, onSelectProject, onOpenCapabilities }: ProjectModalProps) {
  const [tabState, setTabState] = useState<{ slug: string; tab: VisualTab }>({ slug: '', tab: 'architecture' });
  const { copied: copiedLink, copy, reset: resetCopy } = useCopyText();
  const scrollBodyRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    resetCopy();
    scrollBodyRef.current?.scrollTo({ top: 0 });
  }, [project?.slug, resetCopy]);

  if (!project) return null;

  const activeTab: VisualTab = tabState.slug === project.slug ? tabState.tab : 'architecture';
  const setActiveTab = (tab: VisualTab) => setTabState({ slug: project.slug, tab });
  const isPublic = project.visibility === 'public';
  const readyScreenshots = project.screenshots.filter((s) => Boolean(s.src));
  const pendingSlots = project.screenshots.filter((s) => !s.src);
  const idx = PROJECTS.findIndex((p) => p.slug === project.slug);
  const prevProject = idx >= 0 ? PROJECTS[(idx - 1 + PROJECTS.length) % PROJECTS.length] : null;
  const nextProject = idx >= 0 ? PROJECTS[(idx + 1) % PROJECTS.length] : null;

  return (
    <ModalShell
      open={true} onClose={onClose} labelledBy="project-modal-title"
      backdropClass="depth-backdrop fixed inset-0 z-50 flex items-center justify-center bg-[#020612]/58 p-3 backdrop-blur-md sm:p-6"
      panelClass="depth-panel relative flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-sky-200/20 bg-[#060d1f]/92 shadow-[0_30px_90px_-20px_rgba(0,0,0,0.95)]"
    >
      <div className="flex flex-col gap-3 border-b border-sky-200/12 bg-slate-950/75 px-5 py-4 sm:px-7 sm:py-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <BackToStarfieldBtn onClick={onClose} compact />
            {onOpenCapabilities && (
              <button type="button" onClick={() => onOpenCapabilities(project.capabilityIds[0])} className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-3 py-1 text-[11px] font-medium text-emerald-200 transition hover:bg-emerald-400/20">
                <Compass className="h-3.5 w-3.5" />查看技术栈与能力星云
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <NebulaNavButtons prev={prevProject} next={nextProject} onSelect={onSelectProject} />
            <button
              type="button"
              onClick={() => void copy(`${window.location.origin}${window.location.pathname}#project/${project.slug}`, '复制项目直达链接：')}
              title="复制本项目专属直链，便于快速分享架构复盘"
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-sky-200/18 bg-slate-900/80 px-3 py-1 text-[11px] font-medium text-slate-200 transition hover:border-emerald-400/45 hover:text-emerald-200"
            >
              {copiedLink ? <Check className="h-3.5 w-3.5 text-emerald-300" /> : <Link2 className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">{copiedLink ? '已复制直链' : '复制直链'}</span>
            </button>
            <ModalCloseBtn onClick={onClose} label="关闭项目复盘弹窗" />
          </div>
        </div>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-sky-200/18 bg-slate-900/85 px-2.5 py-0.5 font-mono text-[10.5px] text-slate-300">{project.nebula.code}</span>
            {isPublic ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/35 bg-emerald-400/12 px-2.5 py-0.5 text-[11px] font-medium text-emerald-200"><Sparkles className="h-3 w-3" />Public · 开源直达</span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full border border-violet-400/35 bg-violet-400/12 px-2.5 py-0.5 text-[11px] font-medium text-violet-200"><Lock className="h-3 w-3" />Private · 已脱敏架构复盘</span>
            )}
            <span className="font-mono text-xs text-slate-400">{project.period}</span>
            <span className="rounded-full border border-sky-200/15 bg-slate-900/70 px-2.5 py-0.5 font-mono text-[11px] text-cyan-200">{project.contributionBadge}</span>
          </div>
          <h2 id="project-modal-title" className="mt-2 text-lg font-bold tracking-tight text-white sm:text-2xl">{project.title}</h2>
          <p className="mt-1 text-xs text-slate-300 sm:text-sm">{project.subtitle}</p>
        </div>
      </div>

      <div ref={scrollBodyRef} className="flex-1 space-y-6 overflow-y-auto px-5 py-5 sm:px-7 sm:py-6">
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-slate-300">担任角色：<strong className="text-white">{project.role}</strong></span>
            {isPublic && project.repoUrl && (
              <a href={project.repoUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-400/12 px-3 py-1 font-semibold text-emerald-200 transition hover:bg-emerald-400/22">
                访问 GitHub 开源仓库<ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
          <p className="text-sm leading-relaxed text-slate-200">{project.summary}</p>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {project.metrics.map((m) => (
              <div key={m.label} className="rounded-xl border border-sky-200/12 bg-slate-950/75 px-3 py-2.5">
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
                  <div className={`flex items-center gap-1.5 text-xs font-semibold ${head}`}><Icon className="h-4 w-4" />{title}</div>
                  <ul className={`mt-2 space-y-1 text-xs ${body}`}>{items.map((i) => <li key={i}>• {i}</li>)}</ul>
                </div>
              ) : null)}
            </div>
          )}
        </div>

        {/* Visual Section */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex rounded-xl border border-sky-200/15 bg-slate-950/80 p-1">
              {([
                ['architecture', Layers, '系统架构图', 'bg-emerald-400/18 text-emerald-200', 'text-slate-400 hover:text-slate-200', true],
                ['gallery', ImageIcon, `界面实景 (${readyScreenshots.length})`, 'bg-cyan-400/18 text-cyan-200', 'text-slate-400 hover:text-slate-200', readyScreenshots.length > 0],
                ['slots', Camera, `维护者补图指引 (${pendingSlots.length} 待补)`, 'bg-amber-400/18 text-amber-200', 'text-amber-300/75 hover:text-amber-200', maintainerMode && project.screenshots.length > 0],
              ] as const).map(([id, Icon, label, onCls, offCls, show]) => show ? (
                <button key={id} type="button" onClick={() => setActiveTab(id)} className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${activeTab === id ? onCls : offCls}`}>
                  <Icon className="h-3.5 w-3.5" />{label}
                </button>
              ) : null)}
            </div>
            <span className="text-[11px] text-slate-400">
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
              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                {([
                  [`0${i + 1} · 工程挑战`, 'text-amber-300', 'text-slate-300', item.challenge],
                  ['架构方案', 'text-cyan-300', 'text-slate-200', item.solution],
                  ['验证与结果', 'text-emerald-300', 'text-emerald-100/90', item.impact],
                ] as const).map(([label, hCls, pCls, body]) => (
                  <div key={label}>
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
                    <button key={capId} type="button" onClick={() => onOpenCapabilities?.(capId)} className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-cyan-400/35 bg-cyan-400/12 px-2.5 py-1 text-[11px] font-medium text-cyan-200 transition hover:border-emerald-400/55 hover:text-emerald-200">
                      <span>{cap.title}</span><ArrowUpRight className="h-3 w-3" />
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
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-violet-300" />
            <span>{project.desensitizationNote}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-sky-200/12 pt-4">
          <BackToStarfieldBtn onClick={onClose} />
          <div className="flex flex-wrap items-center gap-2">
            <NebulaNavButtons prev={prevProject} next={nextProject} onSelect={onSelectProject} showNames />
          </div>
        </div>
      </div>
    </ModalShell>
  );
}
