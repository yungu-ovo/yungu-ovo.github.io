import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowUpRight, Check, Compass, Lock, Search, Sparkles, X } from 'lucide-react';
import { CAPABILITIES_NEBULA } from '../../data/profile';
import { PROJECTS } from '../../data/projects';
import type { ProjectCaseStudy, ProjectTrack } from '../../types/portfolio';
import { ACCENT_UI, ModalCloseBtn, ModalShell } from '../ui';

export interface StarfieldDirectoryProps {
  open: boolean;
  activeTrack: 'all' | ProjectTrack;
  exploredIds: ReadonlySet<string>;
  onTrackChange: (track: 'all' | ProjectTrack) => void;
  onClose: () => void;
  onSelectProject: (slug: string) => void;
  onOpenCapabilities: () => void;
}

const TRACK_TABS: { value: 'all' | ProjectTrack; label: string }[] = [
  { value: 'all', label: '全部星域' },
  { value: 'ai-fullstack', label: 'AI 全栈' },
  { value: 'ai-agent', label: 'AI Agent' },
  { value: 'observability', label: '可观测' },
  { value: 'cross-platform', label: '跨端' },
];

type EntryItem =
  | { kind: 'capabilities'; id: string }
  | { kind: 'project'; id: string; project: ProjectCaseStudy };

export function StarfieldDirectory({
  open, activeTrack, exploredIds, onTrackChange, onClose, onSelectProject, onOpenCapabilities,
}: StarfieldDirectoryProps) {
  const [query, setQuery] = useState('');
  const [cursor, setCursor] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) {
      setQuery('');
      setCursor(0);
      return;
    }
    if (window.innerWidth >= 768) {
      const id = window.setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 40);
      return () => window.clearTimeout(id);
    }
  }, [open]);

  const trackCounts = useMemo(() => {
    const counts: Record<'all' | ProjectTrack, number> = {
      all: PROJECTS.length,
      'ai-fullstack': 0,
      'ai-agent': 0,
      observability: 0,
      'cross-platform': 0,
    };
    for (const p of PROJECTS) {
      for (const t of p.tracks) counts[t] += 1;
    }
    return counts;
  }, []);

  const filteredProjects = useMemo(() => {
    const q = query.trim().toLowerCase();
    return PROJECTS.filter((p) => {
      if (activeTrack !== 'all' && !p.tracks.includes(activeTrack)) return false;
      if (!q) return true;
      const haystack = `${p.title} ${p.nebula.shortName} ${p.nebula.code} ${p.subtitle} ${p.techStack.join(' ')} ${p.capabilityTags.join(' ')}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [activeTrack, query]);

  const flagships = useMemo(() => filteredProjects.filter((p) => p.tier === 'flagship'), [filteredProjects]);
  const spotlights = useMemo(() => filteredProjects.filter((p) => p.tier === 'spotlight'), [filteredProjects]);

  const flatEntries = useMemo<EntryItem[]>(() => {
    const list: EntryItem[] = [];
    if (!query.trim()) list.push({ kind: 'capabilities', id: CAPABILITIES_NEBULA.id });
    for (const p of flagships) list.push({ kind: 'project', id: p.slug, project: p });
    for (const p of spotlights) list.push({ kind: 'project', id: p.slug, project: p });
    return list;
  }, [flagships, spotlights, query]);

  useEffect(() => {
    setCursor((c) => (flatEntries.length === 0 ? 0 : Math.min(c, flatEntries.length - 1)));
  }, [flatEntries.length]);

  const activateEntry = (entry: EntryItem) => {
    onClose();
    if (entry.kind === 'capabilities') onOpenCapabilities();
    else onSelectProject(entry.id);
  };

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        setCursor((c) => (flatEntries.length ? (c + 1) % flatEntries.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setCursor((c) => (flatEntries.length ? (c - 1 + flatEntries.length) % flatEntries.length : 0));
      } else if (e.key === 'Enter' && flatEntries[cursor]) {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'BUTTON') return;
        e.preventDefault();
        activateEntry(flatEntries[cursor]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const exploredProjectCount = useMemo(
    () => PROJECTS.filter((p) => exploredIds.has(p.slug)).length,
    [exploredIds],
  );

  const renderProjectCard = (proj: ProjectCaseStudy, flatIdx: number) => {
    const acc = ACCENT_UI[proj.nebula.accent];
    const selected = cursor === flatIdx;
    const visited = exploredIds.has(proj.slug);
    return (
      <button
        key={proj.slug}
        type="button"
        onMouseEnter={() => setCursor(flatIdx)}
        onClick={() => activateEntry({ kind: 'project', id: proj.slug, project: proj })}
        className={`group flex w-full cursor-pointer flex-col justify-between rounded-2xl border p-3.5 text-left transition sm:p-4 ${
          selected
            ? `${acc.modalBorder} bg-slate-900/90 shadow-[0_0_24px_-10px_rgba(46,230,166,0.4)]`
            : 'border-sky-200/12 bg-slate-950/70 hover:border-sky-200/28 hover:bg-slate-900/75'
        }`}
      >
        <div>
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-1.5">
              <span className={`h-2 w-2 shrink-0 rounded-full ${acc.dot}`} aria-hidden="true" />
              <span className={`font-mono text-[10.5px] ${acc.text}`}>{proj.nebula.code}</span>
              {proj.visibility === 'public' ? (
                <span className="inline-flex items-center gap-0.5 rounded-full border border-emerald-400/30 bg-emerald-400/10 px-1.5 py-0.5 text-[10px] font-medium text-emerald-200">
                  <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />开源
                </span>
              ) : (
                <span className="inline-flex items-center gap-0.5 rounded-full border border-violet-400/25 bg-violet-400/10 px-1.5 py-0.5 text-[10px] text-violet-200/90">
                  <Lock className="h-2.5 w-2.5" aria-hidden="true" />脱敏
                </span>
              )}
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              {visited && (
                <span className="inline-flex items-center gap-0.5 font-mono text-[10px] text-emerald-300">
                  <Check className="h-3 w-3" aria-hidden="true" />已阅
                </span>
              )}
              <ArrowUpRight className="h-3.5 w-3.5 text-slate-400 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-emerald-300" aria-hidden="true" />
            </div>
          </div>
          <div className="mt-2 text-sm font-bold text-white">{proj.nebula.shortName}</div>
          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-300">{proj.subtitle}</p>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {proj.metrics.slice(0, 2).map((m) => (
            <span key={m.label} className="rounded-md border border-sky-200/12 bg-slate-950/85 px-2 py-0.5 font-mono text-[10px] text-slate-200">
              {m.value}
            </span>
          ))}
        </div>
      </button>
    );
  };

  let offset = query.trim() ? 0 : 1;

  return (
    <ModalShell
      open={open} onClose={onClose} labelledBy="directory-modal-title" animated={true}
      backdropClass="fixed inset-0 z-[55] flex items-center justify-center bg-[#020612]/70 p-2.5 backdrop-blur-md sm:p-5"
      panelClass="relative flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border border-sky-200/20 bg-[#050d1f]/95 shadow-[0_30px_90px_-20px_rgba(0,0,0,0.95)]"
    >
      <div className="flex flex-col gap-3 border-b border-sky-200/12 bg-slate-950/80 px-4 py-4 sm:px-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-mono text-[10.5px] uppercase tracking-[0.2em] text-cyan-300">STARFIELD INDEX // QUICK DIRECTORY</p>
            <h2 id="directory-modal-title" className="mt-1 text-lg font-bold text-white sm:text-xl">
              星域全景目录
              <span className="ml-2 font-mono text-xs font-normal text-slate-400">
                已探索 {exploredProjectCount}/{PROJECTS.length}
              </span>
            </h2>
          </div>
          <ModalCloseBtn onClick={onClose} label="关闭星域全景目录" />
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索项目名、技术栈或架构关键词（如 LangGraph、MCP、Android、FinOps）…"
            aria-label="搜索星域项目与技术栈"
            className="h-10 w-full rounded-xl border border-sky-200/18 bg-slate-950/90 pl-10 pr-9 text-xs text-white placeholder:text-slate-400 focus:border-emerald-400/55 focus:outline-none sm:text-sm"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery('')}
              aria-label="清空搜索词"
              className="absolute right-2.5 top-1/2 inline-flex h-6 w-6 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-0.5" role="group" aria-label="按工程轨道筛选目录">
          {TRACK_TABS.map((tab) => {
            const active = activeTrack === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                aria-pressed={active}
                onClick={() => onTrackChange(tab.value)}
                className={`inline-flex min-h-[34px] shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1 text-xs font-medium transition ${
                  active
                    ? 'border-emerald-400/50 bg-emerald-400/18 text-emerald-100'
                    : 'border-sky-200/14 bg-slate-900/75 text-slate-300 hover:border-sky-200/30 hover:text-white'
                }`}
              >
                <span>{tab.label}</span>
                <span className={`font-mono text-[10.5px] ${active ? 'text-emerald-200' : 'text-slate-400'}`}>{trackCounts[tab.value]}</span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex-1 space-y-5 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5">
        {!query.trim() && (
          <button
            type="button"
            onMouseEnter={() => setCursor(0)}
            onClick={() => activateEntry({ kind: 'capabilities', id: CAPABILITIES_NEBULA.id })}
            className={`group flex w-full cursor-pointer flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 text-left transition ${
              cursor === 0
                ? 'border-emerald-400/50 bg-gradient-to-r from-emerald-400/14 via-cyan-400/8 to-slate-950/90'
                : 'border-emerald-400/25 bg-slate-950/75 hover:border-emerald-400/45'
            }`}
          >
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-emerald-400/35 bg-emerald-400/12 text-emerald-300">
                <Compass className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10.5px] text-emerald-300">{CAPABILITIES_NEBULA.code}</span>
                  {exploredIds.has(CAPABILITIES_NEBULA.id) && (
                    <span className="inline-flex items-center gap-0.5 font-mono text-[10px] text-emerald-300">
                      <Check className="h-3 w-3" aria-hidden="true" />已阅
                    </span>
                  )}
                </div>
                <div className="mt-0.5 text-sm font-bold text-white">{CAPABILITIES_NEBULA.title}全景</div>
                <p className="text-xs text-slate-300">8 大核心能力支柱 · 5 大技术星团 · 3 项研发方法论 · 工程演进星轨</p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 font-mono text-xs text-emerald-200">
              进入全景 <ArrowUpRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
            </span>
          </button>
        )}

        {flagships.length > 0 && (
          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-300">
                旗舰代表作（{flagships.length}）
              </h3>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {flagships.map((proj) => renderProjectCard(proj, offset++))}
            </div>
          </section>
        )}

        {spotlights.length > 0 && (
          <section className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-cyan-300">
                专题工程与跨栈探索（{spotlights.length}）
              </h3>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {spotlights.map((proj) => renderProjectCard(proj, offset++))}
            </div>
          </section>
        )}

        {filteredProjects.length === 0 && (
          <div className="rounded-2xl border border-sky-200/12 bg-slate-950/60 px-6 py-10 text-center">
            <p className="text-sm font-medium text-slate-200">未找到匹配「{query}」的工程项目</p>
            <button
              type="button"
              onClick={() => { setQuery(''); onTrackChange('all'); }}
              className="mt-3 inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-emerald-400/35 bg-emerald-400/12 px-3.5 py-1.5 text-xs font-medium text-emerald-200 transition hover:bg-emerald-400/22"
            >
              重置筛选查看全部 10 项工程
            </button>
          </div>
        )}
      </div>

      <div className="hidden items-center justify-between border-t border-sky-200/10 bg-slate-950/75 px-6 py-2.5 font-mono text-[11px] text-slate-400 sm:flex">
        <span>共 {filteredProjects.length} 项匹配工程</span>
        <span>↑ ↓ 选择 · Enter 景深跃迁 · Esc 关闭</span>
      </div>
    </ModalShell>
  );
}
