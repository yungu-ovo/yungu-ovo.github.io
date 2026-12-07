import { Camera, Compass, Github, LayoutGrid, MoonStar, RotateCcw, Sparkles, Terminal } from 'lucide-react';
import { PROFILE } from '../../data/profile';
import { PROJECTS } from '../../data/projects';
import type { ProjectTrack } from '../../types/portfolio';
import { EmailCopyPill } from '../ui';

export interface SpatialHudProps {
  activeTrack: 'all' | ProjectTrack;
  onTrackChange: (track: 'all' | ProjectTrack) => void;
  calmMode: boolean;
  onToggleCalmMode: () => void;
  maintainerMode: boolean;
  slotStats: { ready: number; total: number };
  canResetView?: boolean;
  overlayOpen?: boolean;
  flightTargetName?: string | null;
  exploredCount?: number;
  totalProjects?: number;
  onResetView?: () => void;
  onOpenCapabilities: () => void;
  onOpenDirectory?: () => void;
  onOpenSiteEngineering: () => void;
  onCopied?: (msg: string) => void;
}

const TRACK_OPTIONS: { value: 'all' | ProjectTrack; label: string }[] = [
  { value: 'all', label: '全部星域' },
  { value: 'ai-fullstack', label: 'AI 全栈' },
  { value: 'ai-agent', label: 'AI Agent' },
  { value: 'observability', label: '可观测' },
  { value: 'cross-platform', label: '跨端' },
];

const TRACK_COUNTS: Record<'all' | ProjectTrack, number> = {
  all: PROJECTS.length,
  'ai-fullstack': PROJECTS.filter((p) => p.tracks.includes('ai-fullstack')).length,
  'ai-agent': PROJECTS.filter((p) => p.tracks.includes('ai-agent')).length,
  observability: PROJECTS.filter((p) => p.tracks.includes('observability')).length,
  'cross-platform': PROJECTS.filter((p) => p.tracks.includes('cross-platform')).length,
};

const FOOTER_METRIC_SUMMARY = PROFILE.metrics
  .map((m, idx) =>
    idx === 0 ? `${m.value} 核心提交`
      : idx === 1 ? `${m.value}工程交付`
        : idx === 2 ? `${m.value}跨栈`
          : `${m.value}门禁`,
  )
  .join(' · ');

function TrackPills({ activeTrack, onChange, mobile }: { activeTrack: 'all' | ProjectTrack; onChange: (t: 'all' | ProjectTrack) => void; mobile?: boolean }) {
  return (
    <>
      {TRACK_OPTIONS.map((opt) => {
        const active = activeTrack === opt.value;
        const count = TRACK_COUNTS[opt.value];
        const cls = mobile
          ? `inline-flex min-h-[34px] shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-medium backdrop-blur-md transition ${active ? 'border-emerald-400/50 bg-emerald-400/20 text-emerald-100' : 'border-sky-200/15 bg-[#040a1a]/78 text-slate-300'}`
          : `inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-medium transition ${active ? 'bg-gradient-to-r from-emerald-400/25 via-cyan-400/20 to-violet-400/25 text-emerald-100 shadow-[inset_0_0_0_1px_rgba(46,230,166,0.42)]' : 'text-slate-400 hover:text-slate-200'}`;
        return (
          <button key={opt.value} type="button" onClick={() => onChange(opt.value)} aria-pressed={active} className={cls}>
            <span>{opt.label}</span>
            {(active || mobile) && (
              <span className={`font-mono text-[10px] ${active ? 'text-emerald-200' : 'text-slate-400'}`}>{count}</span>
            )}
          </button>
        );
      })}
    </>
  );
}

export function SpatialHud({
  activeTrack, onTrackChange, calmMode, onToggleCalmMode, maintainerMode,
  slotStats, canResetView = true, overlayOpen = false, flightTargetName = null,
  exploredCount = 0, totalProjects = PROJECTS.length,
  onResetView, onOpenCapabilities, onOpenDirectory, onOpenSiteEngineering, onCopied,
}: SpatialHudProps) {
  const retreatTop = overlayOpen ? 'opacity-0 -translate-y-2 pointer-events-none' : 'opacity-100 translate-y-0';
  const retreatBottom = overlayOpen ? 'opacity-0 translate-y-2 pointer-events-none' : 'opacity-100 translate-y-0';

  return (
    <>
      <header className={`pointer-events-none fixed inset-x-0 top-0 z-30 transition duration-300 ${retreatTop}`} aria-hidden={overlayOpen || undefined}>
        <div className="mx-auto max-w-7xl px-3 pt-2.5 sm:px-6 sm:pt-3">
          <div className={`${overlayOpen ? 'pointer-events-none' : 'pointer-events-auto'} flex h-13 items-center justify-between gap-2 rounded-2xl border border-sky-200/14 bg-[#040a1a]/76 px-3 shadow-[0_14px_38px_-16px_rgba(0,0,0,0.9)] backdrop-blur-xl sm:px-4 lg:h-14`}>
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-emerald-400/35 bg-gradient-to-br from-emerald-400/20 via-cyan-400/10 to-violet-500/20 text-emerald-300 shadow-[0_0_14px_-4px_rgba(46,230,166,0.45)]">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="flex min-w-0 flex-col lg:flex-row lg:items-center lg:gap-2">
                <div className="flex min-w-0 items-center gap-1.5">
                  <h1 className="truncate text-sm font-bold tracking-tight text-white">{PROFILE.displayName}</h1>
                  <span className="hidden font-mono text-[11px] text-slate-400 2xl:inline">({PROFILE.handle})</span>
                  <span className="hidden text-slate-600 2xl:inline">·</span>
                  <span className="hidden whitespace-nowrap text-xs text-slate-300 2xl:inline">{PROFILE.tagline}</span>
                </div>
                <span className="truncate text-[10px] font-medium text-emerald-300/90 lg:hidden">{PROFILE.roleBadge}</span>
                <span className="hidden shrink-0 whitespace-nowrap rounded-full border border-emerald-400/25 bg-emerald-400/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-200 lg:inline-flex">
                  {PROFILE.roleBadge}
                </span>
              </div>
            </div>

            <div className="hidden shrink-0 items-center gap-1.5 xl:gap-2 lg:flex">
              {onOpenDirectory && (
                <button
                  type="button" onClick={onOpenDirectory} title="快速检索与浏览全部 10 项工程（快捷键 ⌘K / /）"
                  className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border border-sky-200/18 bg-slate-900/80 px-2.5 py-1.5 text-xs font-medium text-slate-100 transition hover:border-cyan-300/45 hover:text-cyan-100 xl:px-3"
                >
                  <LayoutGrid className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
                  <span className="xl:hidden">目录</span>
                  <span className="hidden xl:inline">星域目录</span>
                  <kbd className="hidden rounded border border-sky-200/18 bg-slate-950/90 px-1 py-0.5 font-mono text-[9.5px] text-slate-400 xl:inline">⌘K</kbd>
                </button>
              )}
              <button
                type="button" onClick={onOpenCapabilities}
                className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border border-emerald-400/35 bg-emerald-400/12 px-2.5 py-1.5 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-400/22 xl:px-3"
              >
                <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="xl:hidden">能力星云</span>
                <span className="hidden xl:inline">技术栈与能力星云</span>
              </button>
              <div className="flex shrink-0 items-center rounded-full border border-sky-200/14 bg-slate-950/80 p-0.5" role="group" aria-label="技术星域轨道筛选">
                <TrackPills activeTrack={activeTrack} onChange={onTrackChange} />
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              {onResetView && (
                <button
                  type="button" onClick={onResetView} disabled={!canResetView}
                  title="重置至默认俯瞰星空视角（快捷键 0 或双击空白处）" aria-label="重置俯瞰视角"
                  className={`inline-flex min-h-[36px] cursor-pointer items-center gap-1 whitespace-nowrap rounded-full border px-2.5 py-1.5 text-[11px] font-medium transition disabled:cursor-default disabled:opacity-35 sm:min-h-0 ${
                    canResetView
                      ? 'border-cyan-300/40 bg-cyan-400/12 text-cyan-100 hover:border-cyan-300/70 hover:bg-cyan-400/20'
                      : 'border-sky-200/16 bg-slate-900/75 text-slate-300'
                  }`}
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="hidden xl:inline">重置视角</span>
                </button>
              )}
              <button
                type="button" onClick={onToggleCalmMode} aria-pressed={calmMode}
                title={calmMode ? '已开启静谧模式（点击恢复动态星空与景深推进）' : '切换为静谧模式（暂停自转与过渡动效）'}
                className={`inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1.5 text-[11px] font-medium transition sm:min-h-0 ${calmMode ? 'border-amber-400/40 bg-amber-400/12 text-amber-200' : 'border-sky-200/16 bg-slate-900/75 text-slate-200 hover:border-sky-200/35 hover:text-white'}`}
              >
                <MoonStar className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{calmMode ? '静谧模式' : '动态星空'}</span>
              </button>
              <a
                href={PROFILE.githubUrl} target="_blank" rel="noreferrer" aria-label="访问 yungu-ovo GitHub 主页"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-sky-200/16 bg-slate-900/75 text-slate-200 transition hover:border-emerald-400/45 hover:text-emerald-200 sm:h-8 sm:w-8"
              >
                <Github className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className={`${overlayOpen ? 'pointer-events-none' : 'pointer-events-auto'} no-scrollbar scroll-fade-x mt-2 flex items-center gap-1.5 overflow-x-auto pb-1 pr-6 lg:hidden`}>
            {onOpenDirectory && (
              <button
                type="button" onClick={onOpenDirectory}
                className="inline-flex min-h-[34px] shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-full border border-cyan-400/40 bg-[#040a1a]/86 px-3 py-1.5 text-xs font-semibold text-cyan-200 backdrop-blur-md"
              >
                <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                星域目录
              </button>
            )}
            <button
              type="button" onClick={onOpenCapabilities}
              className="inline-flex min-h-[34px] shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-full border border-emerald-400/35 bg-[#040a1a]/84 px-3 py-1.5 text-xs font-semibold text-emerald-200 backdrop-blur-md"
            >
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />
              能力星云
            </button>
            <TrackPills activeTrack={activeTrack} onChange={onTrackChange} mobile />
          </div>
        </div>
      </header>

      {flightTargetName && !overlayOpen && (
        <div className="pointer-events-none fixed inset-x-0 top-20 z-40 flex justify-center px-4 lg:top-20" aria-live="polite">
          <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/35 bg-[#040d21]/88 px-4 py-1.5 font-mono text-xs text-emerald-100 shadow-lg backdrop-blur-xl">
            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" aria-hidden="true" />
            <span>正在跃迁 · {flightTargetName}</span>
            <span className="hidden text-slate-400 sm:inline">· 按 Esc 返回</span>
          </div>
        </div>
      )}

      {maintainerMode && (
        <div className={`${overlayOpen ? 'pointer-events-none' : 'pointer-events-auto'} fixed bottom-[4.5rem] right-6 z-30 hidden items-center gap-2 whitespace-nowrap rounded-full border border-amber-300/35 bg-slate-950/90 px-3.5 py-1.5 text-[11px] font-medium text-amber-200 shadow-lg backdrop-blur-md transition duration-300 lg:flex ${retreatBottom}`}>
          <Camera className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>维护者补图模式 · 实景截图 {slotStats.ready}/{slotStats.total}（点开项目查看指引）</span>
        </div>
      )}

      <footer className={`pointer-events-none fixed inset-x-0 bottom-0 z-30 hidden px-6 pb-4 transition duration-300 lg:flex ${retreatBottom}`} aria-hidden={overlayOpen || undefined}>
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-4">
          <div className={`${overlayOpen ? 'pointer-events-none' : 'pointer-events-auto'} flex items-center gap-3 whitespace-nowrap rounded-2xl border border-sky-200/14 bg-[#040a1a]/76 px-3.5 py-2 text-xs shadow-lg backdrop-blur-xl`}>
            <span className="tabular-nums font-mono text-[11px] font-medium text-emerald-200">{FOOTER_METRIC_SUMMARY}</span>
            {exploredCount > 0 && (
              <>
                <span className="text-slate-600">|</span>
                <span className="tabular-nums font-mono text-[11px] text-cyan-200">已探索 {exploredCount}/{totalProjects}</span>
              </>
            )}
            <span className="hidden text-slate-600 xl:inline">|</span>
            <span className="hidden text-[11px] text-slate-300 xl:inline">拖拽俯瞰 · 滚轮缩放 · ⌘K 快览目录</span>
          </div>
          <div className={`${overlayOpen ? 'pointer-events-none' : 'pointer-events-auto'} flex shrink-0 flex-nowrap items-center gap-2 whitespace-nowrap`}>
            <EmailCopyPill variant="hud" onCopied={onCopied} />
            <button
              type="button" onClick={onOpenSiteEngineering}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-2xl border border-sky-200/14 bg-[#040a1a]/76 px-3.5 py-2 font-mono text-[11.5px] text-slate-200 shadow-lg backdrop-blur-xl transition hover:border-emerald-400/45 hover:text-emerald-200"
            >
              <Terminal className="h-3.5 w-3.5 shrink-0 text-emerald-300" aria-hidden="true" />
              关于本站的工程实现
            </button>
          </div>
        </div>
      </footer>

      <div className={`pointer-events-none fixed inset-x-0 bottom-0 z-30 flex flex-col items-center gap-1.5 px-3 pb-3 transition duration-300 lg:hidden ${retreatBottom}`} aria-hidden={overlayOpen || undefined}>
        {maintainerMode && (
          <div className={`${overlayOpen ? 'pointer-events-none' : 'pointer-events-auto'} inline-flex items-center gap-1.5 rounded-full border border-amber-300/35 bg-slate-950/90 px-3 py-1 text-[10.5px] font-medium text-amber-200 backdrop-blur-md`}>
            <Camera className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span>维护者模式 · 截图 {slotStats.ready}/{slotStats.total}</span>
          </div>
        )}
        <div className="pointer-events-none font-mono text-[10px] text-slate-300/85">
          {exploredCount > 0 ? `已探索 ${exploredCount}/${totalProjects} · 拖拽旋转 · 双指缩放` : '拖拽俯瞰星空 · 双指缩放 · 点星域目录快览'}
        </div>
        <div className={`${overlayOpen ? 'pointer-events-none' : 'pointer-events-auto'} flex w-full max-w-md items-center justify-between gap-2 rounded-2xl border border-sky-200/14 bg-[#040a1a]/82 px-3 py-2 text-[11px] shadow-lg backdrop-blur-xl`}>
          <EmailCopyPill variant="mobile" onCopied={onCopied} />
          <button
            type="button" onClick={onOpenSiteEngineering}
            className="inline-flex min-h-[34px] shrink-0 cursor-pointer items-center gap-1 rounded-xl border border-sky-200/18 bg-slate-900/85 px-2.5 py-1.5 font-mono text-[10.5px] text-slate-200 transition hover:border-emerald-400/45"
          >
            <Terminal className="h-3 w-3 text-emerald-300" aria-hidden="true" />
            工程自述
          </button>
        </div>
      </div>
    </>
  );
}
