import { useState } from 'react';
import {
  Camera,
  Check,
  Compass,
  Copy,
  Github,
  Mail,
  MoonStar,
  RotateCcw,
  Sparkles,
  Terminal,
} from 'lucide-react';
import { PROFILE } from '../../data/profile';
import type { ProjectTrack } from '../../types/portfolio';

export interface SpatialHudProps {
  activeTrack: 'all' | ProjectTrack;
  onTrackChange: (track: 'all' | ProjectTrack) => void;
  calmMode: boolean;
  onToggleCalmMode: () => void;
  maintainerMode: boolean;
  slotStats: { ready: number; total: number };
  canResetView?: boolean;
  onResetView?: () => void;
  onOpenCapabilities: () => void;
  onOpenSiteEngineering: () => void;
}

const TRACK_OPTIONS: { value: 'all' | ProjectTrack; label: string }[] = [
  { value: 'all', label: '全部星域' },
  { value: 'ai-fullstack', label: 'AI 全栈' },
  { value: 'ai-agent', label: 'AI Agent' },
  { value: 'observability', label: '可观测' },
  { value: 'cross-platform', label: '跨端' },
];

export function SpatialHud({
  activeTrack,
  onTrackChange,
  calmMode,
  onToggleCalmMode,
  maintainerMode,
  slotStats,
  canResetView = true,
  onResetView,
  onOpenCapabilities,
  onOpenSiteEngineering,
}: SpatialHudProps) {
  const [copiedEmail, setCopiedEmail] = useState(false);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(PROFILE.email);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2200);
    } catch {
      window.prompt('复制公开联系邮箱：', PROFILE.email);
    }
  };

  return (
    <>
      {/* ==================== TOP FLOATING HUD ==================== */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-30">
        <div className="mx-auto max-w-7xl px-3 pt-2.5 sm:px-6 sm:pt-3">
          <div className="pointer-events-auto flex h-12 items-center justify-between gap-2 rounded-2xl border border-sky-200/14 bg-[#040a1a]/74 px-3 shadow-[0_14px_38px_-16px_rgba(0,0,0,0.9)] backdrop-blur-xl sm:px-4 lg:h-14">
            {/* Left: Identity */}
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-emerald-400/35 bg-gradient-to-br from-emerald-400/20 via-cyan-400/10 to-violet-500/20 text-emerald-300 shadow-[0_0_14px_-4px_rgba(46,230,166,0.45)]">
                <Sparkles className="h-4 w-4" />
              </span>
              <div className="flex min-w-0 items-center gap-2">
                <span className="truncate text-sm font-bold tracking-tight text-white">
                  {PROFILE.displayName}
                </span>
                <span className="hidden font-mono text-[11px] text-slate-400 xl:inline">
                  ({PROFILE.handle})
                </span>
                <span className="hidden text-slate-600 xl:inline">·</span>
                <span className="hidden whitespace-nowrap text-xs text-slate-300 xl:inline">
                  {PROFILE.tagline}
                </span>
                <span className="hidden shrink-0 whitespace-nowrap rounded-full border border-emerald-400/25 bg-emerald-400/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-200 lg:inline-flex">
                  {PROFILE.roleBadge}
                </span>
              </div>
            </div>

            {/* Center: Desktop Quick Capabilities + Track Filter Pills */}
            <div className="hidden shrink-0 items-center gap-2 lg:flex">
              <button
                type="button"
                onClick={onOpenCapabilities}
                className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border border-emerald-400/35 bg-emerald-400/12 px-3 py-1.5 text-xs font-semibold text-emerald-200 transition hover:bg-emerald-400/22"
              >
                <Compass className="h-3.5 w-3.5" />
                技术栈与能力星云
              </button>

              <div
                className="flex shrink-0 items-center rounded-full border border-sky-200/14 bg-slate-950/80 p-0.5"
                role="group"
                aria-label="技术星域轨道筛选"
              >
                {TRACK_OPTIONS.map((opt) => {
                  const active = activeTrack === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => onTrackChange(opt.value)}
                      aria-pressed={active}
                      className={`cursor-pointer whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-medium transition ${
                        active
                          ? 'bg-gradient-to-r from-emerald-400/25 via-cyan-400/20 to-violet-400/25 text-emerald-100 shadow-[inset_0_0_0_1px_rgba(46,230,166,0.4)]'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Right: Reset Orbit, Calm Toggle & GitHub */}
            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              {onResetView && (
                <button
                  type="button"
                  onClick={onResetView}
                  disabled={!canResetView}
                  title="重置至默认俯瞰星空视角（快捷键 0 或双击空白处）"
                  aria-label="重置俯瞰视角"
                  className="inline-flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-full border border-sky-200/16 bg-slate-900/75 px-2.5 py-1.5 text-[11px] font-medium text-slate-200 transition hover:border-cyan-300/45 hover:text-cyan-100 disabled:cursor-default disabled:opacity-40"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">重置视角</span>
                </button>
              )}

              <button
                type="button"
                onClick={onToggleCalmMode}
                aria-pressed={calmMode}
                title={calmMode ? '已开启静谧模式（点击恢复动态星空与景深推进）' : '切换为静谧模式（暂停自转与过渡动效）'}
                className={`inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1.5 text-[11px] font-medium transition ${
                  calmMode
                    ? 'border-amber-400/40 bg-amber-400/12 text-amber-200'
                    : 'border-sky-200/16 bg-slate-900/75 text-slate-200 hover:border-sky-200/35 hover:text-white'
                }`}
              >
                <MoonStar className="h-3.5 w-3.5" />
                <span>{calmMode ? '静谧模式' : '动态星空'}</span>
              </button>

              <a
                href={PROFILE.githubUrl}
                target="_blank"
                rel="noreferrer"
                aria-label="访问 yungu-ovo GitHub 主页"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-sky-200/16 bg-slate-900/75 text-slate-200 transition hover:border-emerald-400/45 hover:text-emerald-200"
              >
                <Github className="h-4 w-4" />
              </a>
            </div>
          </div>

          {/* Mobile compact track-filter strip directly beneath top bar */}
          <div className="pointer-events-auto mt-2 flex items-center gap-1.5 overflow-x-auto pb-1 lg:hidden">
            <button
              type="button"
              onClick={onOpenCapabilities}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-full border border-emerald-400/35 bg-[#040a1a]/82 px-2.5 py-1 text-[11px] font-semibold text-emerald-200 backdrop-blur-md"
            >
              <Compass className="h-3 w-3" />
              能力星云
            </button>
            {TRACK_OPTIONS.map((opt) => {
              const active = activeTrack === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onTrackChange(opt.value)}
                  aria-pressed={active}
                  className={`shrink-0 cursor-pointer whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-medium backdrop-blur-md transition ${
                    active
                      ? 'border-emerald-400/50 bg-emerald-400/18 text-emerald-100'
                      : 'border-sky-200/15 bg-[#040a1a]/75 text-slate-300'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* ==================== DESKTOP MAINTAINER PILL (ABOVE BOTTOM HUD) ==================== */}
      {maintainerMode && (
        <div className="pointer-events-auto fixed bottom-[4.5rem] right-6 z-30 hidden items-center gap-2 whitespace-nowrap rounded-full border border-amber-300/35 bg-slate-950/90 px-3.5 py-1.5 text-[11px] font-medium text-amber-200 shadow-lg backdrop-blur-md lg:flex">
          <Camera className="h-3.5 w-3.5 shrink-0" />
          <span>
            维护者补图模式 · 实景截图 {slotStats.ready}/{slotStats.total}（点开项目查看指引）
          </span>
        </div>
      )}

      {/* ==================== DESKTOP BOTTOM FLOATING HUD ==================== */}
      <footer className="pointer-events-none fixed inset-x-0 bottom-0 z-30 hidden px-6 pb-4 lg:flex">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-4">
          {/* Left: Telemetry & Exploration Hint */}
          <div className="pointer-events-auto flex items-center gap-3 whitespace-nowrap rounded-2xl border border-sky-200/14 bg-[#040a1a]/74 px-3.5 py-2 text-xs shadow-lg backdrop-blur-xl">
            <span className="tabular-nums font-mono text-[11px] font-medium text-emerald-200">
              1,100+ 核心提交 · 10 项工程交付 · 4 端跨栈 · 5 层门禁
            </span>
            <span className="hidden text-slate-600 xl:inline">|</span>
            <span className="hidden text-[11px] text-slate-300 xl:inline">
              拖拽旋转俯瞰星空 · 滚轮缩放 · 点击星云景深推进
            </span>
          </div>

          {/* Right: Email Copy + Site Engineering Easter Egg */}
          <div className="pointer-events-auto flex shrink-0 flex-nowrap items-center gap-2 whitespace-nowrap">
            <div className="flex shrink-0 items-center gap-2 whitespace-nowrap rounded-2xl border border-sky-200/14 bg-[#040a1a]/74 px-3.5 py-2 text-xs shadow-lg backdrop-blur-xl">
              <Mail className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
              <a
                href={`mailto:${PROFILE.email}`}
                className="font-mono text-[11.5px] text-slate-100 hover:text-emerald-200"
              >
                {PROFILE.email}
              </a>
              <button
                type="button"
                onClick={handleCopyEmail}
                aria-label="一键复制邮箱地址"
                className="inline-flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-lg border border-sky-200/15 bg-slate-900/85 px-2 py-0.5 text-[10.5px] text-slate-200 transition hover:border-emerald-400/45 hover:text-emerald-200"
              >
                {copiedEmail ? (
                  <>
                    <Check className="h-3 w-3 text-emerald-300" />
                    已复制
                  </>
                ) : (
                  <>
                    <Copy className="h-3 w-3" />
                    复制
                  </>
                )}
              </button>
            </div>

            <button
              type="button"
              onClick={onOpenSiteEngineering}
              className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-2xl border border-sky-200/14 bg-[#040a1a]/74 px-3.5 py-2 font-mono text-[11.5px] text-slate-200 shadow-lg backdrop-blur-xl transition hover:border-emerald-400/45 hover:text-emerald-200"
            >
              <Terminal className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
              关于本站的工程实现
            </button>
          </div>
        </div>
      </footer>

      {/* ==================== MOBILE COMPACT BOTTOM DOCK (< 1024px) ==================== */}
      <div className="pointer-events-none fixed inset-x-0 bottom-0 z-30 flex flex-col items-center gap-1.5 px-3 pb-3 lg:hidden">
        {maintainerMode && (
          <div className="pointer-events-auto inline-flex items-center gap-1.5 rounded-full border border-amber-300/35 bg-slate-950/90 px-3 py-1 text-[10.5px] font-medium text-amber-200 backdrop-blur-md">
            <Camera className="h-3 w-3 shrink-0" />
            <span>
              维护者模式 · 截图 {slotStats.ready}/{slotStats.total}
            </span>
          </div>
        )}
        <div className="pointer-events-auto flex w-full max-w-md items-center justify-between gap-2 rounded-2xl border border-sky-200/14 bg-[#040a1a]/78 px-3 py-2 text-[11px] shadow-lg backdrop-blur-xl">
          <div className="flex min-w-0 items-center gap-1.5">
            <Mail className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
            <a
              href={`mailto:${PROFILE.email}`}
              className="truncate font-mono text-[11px] text-slate-100"
            >
              {PROFILE.email}
            </a>
            <button
              type="button"
              onClick={handleCopyEmail}
              aria-label="复制邮箱"
              className="inline-flex shrink-0 cursor-pointer items-center rounded-md border border-sky-200/15 bg-slate-900/80 px-1.5 py-0.5 text-[10px] text-slate-200"
            >
              {copiedEmail ? <Check className="h-3 w-3 text-emerald-300" /> : <Copy className="h-3 w-3" />}
            </button>
          </div>
          <button
            type="button"
            onClick={onOpenSiteEngineering}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-xl border border-sky-200/15 bg-slate-900/80 px-2.5 py-1 font-mono text-[10.5px] text-slate-200"
          >
            <Terminal className="h-3 w-3 text-emerald-300" />
            工程自述
          </button>
        </div>
      </div>
    </>
  );
}
