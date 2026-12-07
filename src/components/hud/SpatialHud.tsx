import { Camera, Compass, Github, LayoutGrid, MoonStar, RotateCcw, Sparkles, Terminal, X } from 'lucide-react';
import { PROFILE } from '../../data/profile';
import { PROJECTS } from '../../data/projects';
import { PORTFOLIO_STATS, TRACK_COUNTS, TRACK_OPTIONS, type TrackFilter } from '../../data/tracks';
import { formatShortcut } from '../../utils/platform';
import { buttonClass, EmailCopyPill, FilterChips, HUD_SURFACE, Kbd, type NotifyFn } from '../ui';

export interface SpatialHudProps {
  activeTrack: TrackFilter;
  onTrackChange: (track: TrackFilter) => void;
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
  onCancelFlight?: () => void;
  onOpenCapabilities: () => void;
  onOpenDirectory?: () => void;
  onOpenSiteEngineering: () => void;
  onCopied?: NotifyFn;
}

const FOOTER_METRIC_SUMMARY = PROFILE.metrics
  .map((m, idx) =>
    idx === 0 ? `${m.value} 核心提交`
      : idx === 1 ? `${m.value}工程交付`
        : idx === 2 ? `${m.value}跨栈`
          : `${m.value}门禁`,
  )
  .join(' · ');

/** role="switch" toggle with a sliding knob — label stays constant, state is carried by the knob. */
function CalmSwitch({ on, onToggle }: { on: boolean; onToggle: () => void }) {
  return (
    <button
      type="button" role="switch" aria-checked={on} onClick={onToggle}
      title={on ? '静谧模式已开启 · 点击恢复动态星空与景深推进' : '当前为动态星空 · 开启静谧模式可暂停自转与过渡动效'}
      className={`press inline-flex h-8 shrink-0 cursor-pointer items-center gap-2 whitespace-nowrap rounded-full border pl-2.5 pr-1.5 text-caption font-medium coarse:h-10 ${
        on ? 'border-amber-400/40 bg-amber-400/10 text-amber-200' : 'border-line bg-slate-900/75 text-slate-200 hover:border-line-strong hover:text-white'
      }`}
    >
      <MoonStar className="h-3.5 w-3.5" aria-hidden="true" />
      <span className="hidden sm:inline">静谧模式</span>
      <span aria-hidden="true" className={`relative inline-flex h-4 w-7 items-center rounded-full transition-colors duration-(--dur-base) ${on ? 'bg-amber-400/45' : 'bg-slate-700/80'}`}>
        <span className={`absolute h-3 w-3 rounded-full bg-white shadow transition-transform duration-(--dur-base) ease-out-expo ${on ? 'translate-x-3.5' : 'translate-x-0.5'}`} />
      </span>
    </button>
  );
}

export function SpatialHud({
  activeTrack, onTrackChange, calmMode, onToggleCalmMode, maintainerMode,
  slotStats, canResetView = true, overlayOpen = false, flightTargetName = null,
  exploredCount = 0, totalProjects = PROJECTS.length,
  onResetView, onCancelFlight, onOpenCapabilities, onOpenDirectory, onOpenSiteEngineering, onCopied,
}: SpatialHudProps) {
  const retreatTop = overlayOpen ? 'opacity-0 -translate-y-2 pointer-events-none' : 'opacity-100 translate-y-0';
  const retreatBottom = overlayOpen ? 'opacity-0 translate-y-2 pointer-events-none' : 'opacity-100 translate-y-0';
  const live = overlayOpen ? 'pointer-events-none' : 'pointer-events-auto';
  const exploreDone = exploredCount >= totalProjects;

  return (
    <>
      <header className={`pointer-events-none fixed inset-x-0 top-0 z-30 pt-[env(safe-area-inset-top)] transition duration-300 ${retreatTop}`} aria-hidden={overlayOpen || undefined}>
        <div className="mx-auto max-w-7xl px-3 pt-2.5 sm:px-6 sm:pt-3">
          <div className={`${live} ${HUD_SURFACE} flex h-13 items-center justify-between gap-2 px-3 sm:px-4 lg:h-14`}>
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-emerald-400/35 bg-gradient-to-br from-emerald-400/20 via-cyan-400/10 to-violet-500/20 text-emerald-300 shadow-[0_0_14px_-4px_rgba(46,230,166,0.45)]">
                <Sparkles className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="flex min-w-0 flex-col lg:flex-row lg:items-center lg:gap-2">
                <div className="flex min-w-0 items-center gap-1.5">
                  <h1 className="truncate text-sm font-bold tracking-tight text-white">{PROFILE.displayName}</h1>
                  <span className="hidden font-mono text-caption text-slate-400 2xl:inline">({PROFILE.handle})</span>
                  <span className="hidden text-slate-600 2xl:inline">·</span>
                  <span className="hidden whitespace-nowrap text-xs text-slate-300 2xl:inline">{PROFILE.tagline}</span>
                </div>
                <span className="truncate text-micro font-medium text-emerald-300/90 lg:hidden">{PROFILE.roleBadge}</span>
                <span className="hidden shrink-0 whitespace-nowrap rounded-full border border-emerald-400/25 bg-emerald-400/10 px-2.5 py-0.5 text-caption font-medium text-emerald-200 xl:inline-flex">
                  {PROFILE.roleBadge}
                </span>
              </div>
            </div>

            <div className="hidden shrink-0 items-center gap-1.5 lg:flex xl:gap-2">
              {onOpenDirectory && (
                <button
                  type="button" onClick={onOpenDirectory}
                  title={`快速检索与浏览全部 ${PORTFOLIO_STATS.projects} 项工程（快捷键 ${formatShortcut('mod+k')} 或 /）`}
                  className={buttonClass({ variant: 'secondary', size: 'md', className: 'hover:border-cyan-300/45 hover:text-cyan-100' })}
                >
                  <LayoutGrid className="h-3.5 w-3.5 text-cyan-300" aria-hidden="true" />
                  <span className="xl:hidden">目录</span>
                  <span className="hidden xl:inline">星域目录</span>
                  <Kbd combo="mod+k" className="hidden xl:inline-flex" />
                </button>
              )}
              <button type="button" onClick={onOpenCapabilities} className={buttonClass({ variant: 'primary', size: 'md', className: 'font-semibold' })}>
                <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="xl:hidden">能力星云</span>
                <span className="hidden xl:inline">技术栈与能力星云</span>
              </button>
              <div className="rounded-full border border-line bg-slate-950/80 p-0.5">
                <FilterChips
                  options={TRACK_OPTIONS} value={activeTrack} onChange={onTrackChange} counts={TRACK_COUNTS}
                  ariaLabel="技术星域轨道筛选" density="segmented" showCounts="active" className="gap-0.5"
                />
              </div>
            </div>

            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              {onResetView && (
                <div
                  className={`overflow-hidden transition-[max-width,opacity,margin] duration-(--dur-slow) ease-out-expo ${canResetView ? 'max-w-40 opacity-100' : '-mr-1.5 max-w-0 opacity-0 sm:-mr-2'}`}
                  aria-hidden={!canResetView || undefined}
                >
                  <button
                    type="button" onClick={onResetView} tabIndex={canResetView ? 0 : -1} disabled={!canResetView}
                    title="重置至默认俯瞰星空视角（快捷键 0 或双击空白处）" aria-label="重置俯瞰视角"
                    className={buttonClass({ variant: 'accent', size: 'md' })}
                  >
                    <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="hidden xl:inline">重置视角</span>
                  </button>
                </div>
              )}
              <CalmSwitch on={calmMode} onToggle={onToggleCalmMode} />
              <a
                href={PROFILE.githubUrl} target="_blank" rel="noreferrer" aria-label="访问 yungu-ovo GitHub 主页" title="GitHub 主页"
                className="press inline-flex h-8 w-8 items-center justify-center rounded-full border border-line bg-slate-900/75 text-slate-200 hover:border-emerald-400/45 hover:text-emerald-200 coarse:h-10 coarse:w-10"
              >
                <Github className="h-4 w-4" aria-hidden="true" />
              </a>
            </div>
          </div>

          <div className={`${live} no-scrollbar scroll-fade-x mt-2 flex items-center gap-1.5 overflow-x-auto pb-1 pr-6 lg:hidden`}>
            {onOpenDirectory && (
              <button type="button" onClick={onOpenDirectory} className={buttonClass({ variant: 'accent', size: 'md', className: 'bg-hud/85 font-semibold backdrop-blur-md' })}>
                <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />星域目录
              </button>
            )}
            <button type="button" onClick={onOpenCapabilities} className={buttonClass({ variant: 'primary', size: 'md', className: 'bg-hud/85 font-semibold backdrop-blur-md' })}>
              <Compass className="h-3.5 w-3.5" aria-hidden="true" />能力星云
            </button>
            <FilterChips
              options={TRACK_OPTIONS} value={activeTrack} onChange={onTrackChange} counts={TRACK_COUNTS}
              ariaLabel="技术星域轨道筛选（移动端）" density="comfortable" className="[&>button]:bg-hud/80 [&>button]:backdrop-blur-md"
            />
          </div>
        </div>
      </header>

      {flightTargetName && !overlayOpen && (
        <div className="pointer-events-none fixed inset-x-0 top-[calc(7.5rem+env(safe-area-inset-top))] z-40 flex justify-center px-4 lg:top-[5.25rem]">
          <button
            type="button" onClick={onCancelFlight} aria-live="polite"
            className="press pointer-events-auto inline-flex h-9 cursor-pointer items-center gap-2 rounded-full border border-emerald-400/35 bg-[#040d21]/90 pl-4 pr-1.5 font-mono text-xs text-emerald-100 shadow-lg backdrop-blur-xl hover:border-emerald-300/60 coarse:h-11"
            title="取消跃迁，返回主星域"
          >
            <span className="h-2 w-2 animate-pulse rounded-full bg-emerald-400" aria-hidden="true" />
            <span>正在跃迁 · {flightTargetName}</span>
            <span className="inline-flex h-6 items-center gap-1 rounded-full border border-line-strong bg-slate-900/80 px-2 text-micro text-slate-300 coarse:h-8">
              <X className="h-3 w-3" aria-hidden="true" />取消<Kbd combo="esc" className="ml-0.5 hidden fine:inline-flex" />
            </span>
          </button>
        </div>
      )}

      {maintainerMode && (
        <div className={`${live} fixed bottom-[4.5rem] right-6 z-30 hidden items-center gap-2 whitespace-nowrap rounded-full border border-amber-300/35 bg-slate-950/90 px-3.5 py-1.5 text-caption font-medium text-amber-200 shadow-lg backdrop-blur-md transition duration-300 lg:flex ${retreatBottom}`} data-testid="maintainer-pill">
          <Camera className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>维护者补图模式 · 实景截图 {slotStats.ready}/{slotStats.total}（点开项目查看指引）</span>
        </div>
      )}

      <footer className={`pointer-events-none fixed inset-x-0 bottom-0 z-30 hidden px-6 pb-4 transition duration-300 lg:flex ${retreatBottom}`} aria-hidden={overlayOpen || undefined}>
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-4">
          <div className={`${live} ${HUD_SURFACE} flex items-center gap-3 whitespace-nowrap px-3.5 py-2 text-xs`}>
            <span className="tabular-nums font-mono text-caption font-medium text-emerald-200">{FOOTER_METRIC_SUMMARY}</span>
            {exploredCount > 0 && (
              <>
                <span className="text-slate-600" aria-hidden="true">|</span>
                <span className={`tabular-nums font-mono text-caption ${exploreDone ? 'text-emerald-300' : 'text-cyan-200'}`}>
                  {exploreDone ? `✦ 已探索全部 ${totalProjects} 片星云` : `已探索 ${exploredCount}/${totalProjects}`}
                </span>
              </>
            )}
            <span className="hidden text-slate-600 xl:inline" aria-hidden="true">|</span>
            <span className="hidden text-caption text-slate-300 xl:inline">拖拽俯瞰 · 滚轮缩放 · {formatShortcut('mod+k')} 快览目录</span>
          </div>
          <div className={`${live} flex shrink-0 items-center gap-2 whitespace-nowrap`} data-testid="hud-footer-actions">
            <EmailCopyPill variant="hud" onCopied={onCopied} />
            <button
              type="button" onClick={onOpenSiteEngineering}
              className={`${HUD_SURFACE} press inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap px-3.5 py-2 font-mono text-xs text-slate-200 hover:border-emerald-400/45 hover:text-emerald-200`}
            >
              <Terminal className="h-3.5 w-3.5 shrink-0 text-emerald-300" aria-hidden="true" />
              关于本站的工程实现
            </button>
          </div>
        </div>
      </footer>

      <div className={`pointer-events-none fixed inset-x-0 bottom-0 z-30 flex flex-col items-center gap-1.5 px-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] transition duration-300 lg:hidden ${retreatBottom}`} aria-hidden={overlayOpen || undefined}>
        {maintainerMode && (
          <div className={`${live} inline-flex items-center gap-1.5 rounded-full border border-amber-300/35 bg-slate-950/90 px-3 py-1 text-micro font-medium text-amber-200 backdrop-blur-md`}>
            <Camera className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span>维护者模式 · 截图 {slotStats.ready}/{slotStats.total}</span>
          </div>
        )}
        <div className="pointer-events-none font-mono text-micro text-slate-300/85">
          {exploredCount > 0
            ? `${exploreDone ? `✦ 已探索全部 ${totalProjects} 片` : `已探索 ${exploredCount}/${totalProjects}`} · 拖拽旋转 · 双指缩放`
            : '拖拽俯瞰星空 · 双指缩放 · 点星域目录快览'}
        </div>
        <div className={`${live} ${HUD_SURFACE} flex w-full max-w-md items-center justify-between gap-2 px-3 py-2 text-caption`}>
          <EmailCopyPill variant="mobile" onCopied={onCopied} />
          <button type="button" onClick={onOpenSiteEngineering} className={buttonClass({ variant: 'secondary', size: 'sm', shape: 'rounded', className: 'font-mono' })}>
            <Terminal className="h-3 w-3 text-emerald-300" aria-hidden="true" />
            工程自述
          </button>
        </div>
      </div>
    </>
  );
}
