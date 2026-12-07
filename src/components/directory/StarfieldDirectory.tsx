import { Fragment, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ArrowUpRight, Compass, Search, X } from 'lucide-react';
import { CAPABILITIES_NEBULA } from '../../data/profile';
import { PROJECTS } from '../../data/projects';
import { PORTFOLIO_STATS, TRACK_COUNTS, TRACK_OPTIONS, type TrackFilter } from '../../data/tracks';
import type { ProjectCaseStudy } from '../../types/portfolio';
import { trackUxEvent } from '../../utils/uxTelemetry';
import { ACCENT_UI, chipClass, DialogHeader, ExploredMark, FilterChips, Kbd, ModalShell, VisibilityBadge, type PresenceState } from '../ui';

export interface StarfieldDirectoryProps {
  open: boolean;
  state?: PresenceState;
  calmMode?: boolean;
  activeTrack: TrackFilter;
  exploredIds: ReadonlySet<string>;
  onTrackChange: (track: TrackFilter) => void;
  onClose: () => void;
  onSelectProject: (slug: string) => void;
  onOpenCapabilities: () => void;
}

type EntryItem =
  | { kind: 'capabilities'; id: string }
  | { kind: 'project'; id: string; project: ProjectCaseStudy };

const SUGGESTED_QUERIES = ['LangGraph', 'MCP', 'Android', 'FinOps', 'RAG', 'Electron'];
const optionId = (id: string) => `dir-opt-${id}`;

const haystackOf = (p: ProjectCaseStudy) =>
  `${p.title} ${p.nebula.shortName} ${p.nebula.code} ${p.subtitle} ${p.techStack.join(' ')} ${p.capabilityTags.join(' ')}`.toLowerCase();

export function matchesQuery(p: ProjectCaseStudy, q: string) {
  return !q || haystackOf(p).includes(q);
}

/** When the hit is not visible in the card's own text, surface which tech / tag matched. */
export function matchHint(p: ProjectCaseStudy, q: string): string | null {
  if (!q) return null;
  const visible = `${p.nebula.shortName} ${p.nebula.code} ${p.subtitle}`.toLowerCase();
  if (visible.includes(q)) return null;
  const tech = p.techStack.find((t) => t.toLowerCase().includes(q));
  if (tech) return `命中技术 · ${tech}`;
  const tag = p.capabilityTags.find((t) => t.toLowerCase().includes(q));
  if (tag) return `命中能力 · #${tag}`;
  return p.title.toLowerCase().includes(q) ? `命中标题 · ${p.title}` : null;
}

function Highlight({ text, q }: { text: string; q: string }): ReactNode {
  if (!q) return text;
  const lower = text.toLowerCase();
  const out: ReactNode[] = [];
  let i = 0;
  while (i < text.length) {
    const hit = lower.indexOf(q, i);
    if (hit < 0) { out.push(text.slice(i)); break; }
    if (hit > i) out.push(text.slice(i, hit));
    out.push(<mark key={hit} className="rounded-sm bg-emerald-400/22 px-0.5 text-emerald-100">{text.slice(hit, hit + q.length)}</mark>);
    i = hit + q.length;
  }
  return <>{out.map((n, k) => <Fragment key={k}>{n}</Fragment>)}</>;
}

export function StarfieldDirectory({
  open, state = 'open', calmMode = false, activeTrack, exploredIds, onTrackChange, onClose, onSelectProject, onOpenCapabilities,
}: StarfieldDirectoryProps) {
  const [query, setQuery] = useState('');
  const [cursor, setCursor] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const keyboardNavRef = useRef(false);

  useEffect(() => {
    if (!open) return;
    if (window.matchMedia?.('(pointer: fine)').matches) {
      const id = window.setTimeout(() => inputRef.current?.focus({ preventScroll: true }), 40);
      return () => window.clearTimeout(id);
    }
  }, [open]);

  const q = query.trim().toLowerCase();

  const filteredProjects = useMemo(
    () => PROJECTS.filter((p) => (activeTrack === 'all' || p.tracks.includes(activeTrack)) && matchesQuery(p, q)),
    [activeTrack, q],
  );
  const flagships = useMemo(() => filteredProjects.filter((p) => p.tier === 'flagship'), [filteredProjects]);
  const spotlights = useMemo(() => filteredProjects.filter((p) => p.tier === 'spotlight'), [filteredProjects]);

  const flatEntries = useMemo<EntryItem[]>(() => {
    const list: EntryItem[] = [];
    if (!q) list.push({ kind: 'capabilities', id: CAPABILITIES_NEBULA.id });
    for (const p of flagships) list.push({ kind: 'project', id: p.slug, project: p });
    for (const p of spotlights) list.push({ kind: 'project', id: p.slug, project: p });
    return list;
  }, [flagships, spotlights, q]);

  // Zero-result suggestions only offer keywords that actually return something (across all tracks)
  const suggestions = useMemo(
    () => SUGGESTED_QUERIES.filter((s) => PROJECTS.some((p) => matchesQuery(p, s.toLowerCase()))).slice(0, 4),
    [],
  );

  useEffect(() => {
    setCursor((c) => (flatEntries.length === 0 ? 0 : Math.min(c, flatEntries.length - 1)));
  }, [flatEntries.length]);

  // Reset cursor to the first hit whenever the query changes
  useEffect(() => { setCursor(0); }, [q]);

  // Search telemetry: length + result count only, debounced, never the text itself
  useEffect(() => {
    if (!q) return;
    const t = window.setTimeout(() => {
      trackUxEvent('directory_search', { length: q.length, results: filteredProjects.length, zero: filteredProjects.length === 0 });
    }, 700);
    return () => window.clearTimeout(t);
  }, [q, filteredProjects.length]);

  // Keep the keyboard cursor in view
  const activeEntry = flatEntries[cursor];
  useEffect(() => {
    if (!keyboardNavRef.current || !activeEntry) return;
    document.getElementById(optionId(activeEntry.id))?.scrollIntoView({ block: 'nearest', behavior: calmMode ? 'auto' : 'smooth' });
  }, [activeEntry, calmMode]);

  const activateEntry = (entry: EntryItem) => {
    onClose();
    if (entry.kind === 'capabilities') onOpenCapabilities();
    else onSelectProject(entry.id);
  };

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        keyboardNavRef.current = true;
        const n = flatEntries.length;
        setCursor((c) => (n ? (e.key === 'ArrowDown' ? (c + 1) % n : (c - 1 + n) % n) : 0));
      } else if (e.key === 'Enter' && flatEntries[cursor]) {
        const tag = (e.target as HTMLElement | null)?.tagName;
        if (tag === 'BUTTON' || tag === 'A') return;
        e.preventDefault();
        activateEntry(flatEntries[cursor]);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const pointTo = (idx: number) => {
    keyboardNavRef.current = false;
    if (cursor !== idx) setCursor(idx);
  };

  const exploredProjectCount = useMemo(() => PROJECTS.filter((p) => exploredIds.has(p.slug)).length, [exploredIds]);

  const renderProjectCard = (proj: ProjectCaseStudy, flatIdx: number) => {
    const acc = ACCENT_UI[proj.nebula.accent];
    const selected = cursor === flatIdx;
    const visited = exploredIds.has(proj.slug);
    const hint = matchHint(proj, q);
    return (
      <button
        key={proj.slug} id={optionId(proj.slug)} type="button" role="option" aria-selected={selected}
        onPointerMove={() => pointTo(flatIdx)}
        onClick={() => activateEntry({ kind: 'project', id: proj.slug, project: proj })}
        className={`press group flex w-full scroll-my-3 cursor-pointer flex-col justify-between rounded-2xl border p-3.5 text-left sm:p-4 ${
          selected
            ? `${acc.modalBorder} bg-slate-900/90 shadow-[0_0_24px_-10px_rgba(46,230,166,0.4)]`
            : 'border-line-subtle bg-slate-950/70 hover:border-line-strong hover:bg-slate-900/75'
        }`}
      >
        <div className="w-full">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-1.5">
              <span className={`h-2 w-2 shrink-0 rounded-full ${acc.dot}`} aria-hidden="true" />
              <span className={`font-mono text-micro ${acc.text}`}><Highlight text={proj.nebula.code} q={q} /></span>
              <VisibilityBadge isPublic={proj.visibility === 'public'} />
            </div>
            <div className="flex shrink-0 items-center gap-1.5">
              {visited && <ExploredMark />}
              <ArrowUpRight className={`h-3.5 w-3.5 transition-transform duration-(--dur-fast) ${selected ? 'translate-x-0.5 -translate-y-0.5 text-emerald-300' : 'text-slate-400'}`} aria-hidden="true" />
            </div>
          </div>
          <div className="mt-2 text-sm font-bold text-white"><Highlight text={proj.nebula.shortName} q={q} /></div>
          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-slate-300"><Highlight text={proj.subtitle} q={q} /></p>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-1.5">
          {hint
            ? <span className="rounded-md border border-emerald-400/30 bg-emerald-400/10 px-2 py-0.5 font-mono text-micro text-emerald-200">{hint}</span>
            : proj.metrics.slice(0, 2).map((m) => (
              <span key={m.label} className="rounded-md border border-line-subtle bg-slate-950/85 px-2 py-0.5 font-mono text-micro text-slate-200">{m.value}</span>
            ))}
        </div>
      </button>
    );
  };

  let offset = q ? 0 : 1;

  return (
    <ModalShell onClose={onClose} labelledBy="directory-modal-title" state={state} layer="directory" size="lg">
      <DialogHeader crumb="STARFIELD INDEX // 快速目录" onClose={onClose} closeLabel="关闭星域全景目录">
        <h2 id="directory-modal-title" className="text-lg font-bold text-white sm:text-xl">
          星域全景目录
          <span className="ml-2 font-mono text-xs font-normal text-slate-400">已探索 {exploredProjectCount}/{PROJECTS.length}</span>
        </h2>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
          <input
            ref={inputRef} type="search" value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索项目名、技术栈或架构关键词（如 LangGraph、MCP、Android）…"
            aria-label="搜索星域项目与技术栈"
            role="combobox" aria-expanded="true" aria-controls="directory-listbox" aria-autocomplete="list"
            aria-activedescendant={activeEntry ? optionId(activeEntry.id) : undefined}
            className="h-11 w-full rounded-xl border border-line-strong bg-slate-950/90 pl-10 pr-10 text-sm text-white placeholder:text-slate-400 transition-colors focus:border-emerald-400/55 focus:outline-none sm:h-10"
          />
          {query && (
            <button
              type="button" onClick={() => { setQuery(''); inputRef.current?.focus(); }} aria-label="清空搜索词"
              className="press absolute right-2 top-1/2 inline-flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
        <FilterChips
          options={TRACK_OPTIONS} value={activeTrack} onChange={onTrackChange} counts={TRACK_COUNTS}
          ariaLabel="按工程轨道筛选目录" className="no-scrollbar overflow-x-auto pb-0.5"
        />
      </DialogHeader>

      <div id="directory-listbox" role="listbox" aria-label="星域项目检索结果" className="flex-1 space-y-5 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6 sm:py-5">
        {!q && (
          <button
            id={optionId(CAPABILITIES_NEBULA.id)} type="button" role="option" aria-selected={cursor === 0}
            onPointerMove={() => pointTo(0)}
            onClick={() => activateEntry({ kind: 'capabilities', id: CAPABILITIES_NEBULA.id })}
            className={`press group flex w-full scroll-my-3 cursor-pointer flex-wrap items-center justify-between gap-3 rounded-2xl border p-4 text-left ${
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
                  <span className="font-mono text-micro text-emerald-300">{CAPABILITIES_NEBULA.code}</span>
                  {exploredIds.has(CAPABILITIES_NEBULA.id) && <ExploredMark />}
                </div>
                <div className="mt-0.5 text-sm font-bold text-white">{CAPABILITIES_NEBULA.title}全景</div>
                <p className="text-xs text-slate-300">
                  {PORTFOLIO_STATS.pillars} 大核心能力支柱 · {PORTFOLIO_STATS.clusters} 大技术星团 · {PORTFOLIO_STATS.methods} 项研发方法论 · 工程演进星轨
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 font-mono text-xs text-emerald-200">
              进入全景 <ArrowUpRight className="h-3.5 w-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
            </span>
          </button>
        )}

        {flagships.length > 0 && (
          <section role="group" aria-labelledby="dir-flagship-h" className="space-y-2.5">
            <h3 id="dir-flagship-h" className="font-mono text-caption font-semibold uppercase tracking-[0.16em] text-emerald-300">旗舰代表作（{flagships.length}）</h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">{flagships.map((proj) => renderProjectCard(proj, offset++))}</div>
          </section>
        )}

        {spotlights.length > 0 && (
          <section role="group" aria-labelledby="dir-spot-h" className="space-y-2.5">
            <h3 id="dir-spot-h" className="font-mono text-caption font-semibold uppercase tracking-[0.16em] text-cyan-300">专题工程与跨栈探索（{spotlights.length}）</h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">{spotlights.map((proj) => renderProjectCard(proj, offset++))}</div>
          </section>
        )}

        {filteredProjects.length === 0 && (
          <div className="rounded-2xl border border-line-subtle bg-slate-950/60 px-6 py-9 text-center">
            <p className="text-sm font-medium text-slate-200">
              {q ? <>没有匹配「{query.trim()}」的工程项目</> : '当前轨道下暂无工程项目'}
            </p>
            <p className="mt-1.5 text-xs text-slate-400">试试这些热门关键词：</p>
            <div className="mt-3 flex flex-wrap justify-center gap-1.5">
              {suggestions.map((s) => (
                <button
                  key={s} type="button" className={chipClass(false)}
                  onClick={() => { setQuery(s); if (activeTrack !== 'all') onTrackChange('all'); inputRef.current?.focus(); }}
                >
                  <Search className="h-3 w-3" aria-hidden="true" />{s}
                </button>
              ))}
            </div>
            <button
              type="button" onClick={() => { setQuery(''); onTrackChange('all'); }}
              className="mt-4 cursor-pointer text-xs font-medium text-emerald-300 underline-offset-4 hover:underline"
            >
              或重置筛选，查看全部 {PORTFOLIO_STATS.projects} 项工程
            </button>
          </div>
        )}
      </div>

      <div className="hidden shrink-0 items-center justify-between border-t border-line-subtle bg-slate-950/75 px-6 py-2.5 font-mono text-caption text-slate-400 fine:flex">
        <span>共 {filteredProjects.length} 项匹配工程</span>
        <span className="inline-flex items-center gap-1.5">
          <Kbd combo="↑" /><Kbd combo="↓" /> 选择 · <Kbd combo="enter" /> 景深跃迁 · <Kbd combo="esc" /> 关闭
        </span>
      </div>
    </ModalShell>
  );
}
