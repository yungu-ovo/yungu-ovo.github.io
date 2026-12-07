import { useEffect, useMemo, useState } from 'react';
import { Activity, ChevronDown, ChevronUp } from 'lucide-react';
import { getSessionUxEvents, summarizeUxEvents, type UxEventRecord } from '../../utils/uxTelemetry';

const fmtMs = (ms: number | null) => (ms == null ? '—' : ms >= 1000 ? `${(ms / 1000).toFixed(1)}s` : `${Math.round(ms)}ms`);

/**
 * Maintainer-only live UX funnel inspector (`?ux=1`). Lazy-loaded; never executes for normal visitors.
 * Reads the zero-PII in-memory session log — nothing leaves the browser.
 */
export function UxInspector() {
  const [events, setEvents] = useState<readonly UxEventRecord[]>(() => [...getSessionUxEvents()]);
  const [collapsed, setCollapsed] = useState(false);

  useEffect(() => {
    const onEvent = () => setEvents([...getSessionUxEvents()]);
    window.addEventListener('portfolio:ux', onEvent);
    return () => window.removeEventListener('portfolio:ux', onEvent);
  }, []);

  const s = useMemo(() => summarizeUxEvents(events), [events]);
  const rows: [string, string][] = [
    ['首次进入星云', fmtMs(s.firstNebulaMs)],
    ['星云打开次数', String(s.nebulaOpens)],
    ['飞行中断率', `${Math.round(s.interruptRate * 100)}% (${s.flightInterrupts})`],
    ['面板停留中位数', fmtMs(s.medianDwellMs)],
    ['目录搜索 / 零结果', `${s.searches} / ${s.zeroResultSearches}`],
    ['下一站推荐点击', String(s.recommendClicks)],
  ];

  return (
    <aside
      aria-label="UX 漏斗检视器（维护者）"
      className="fixed left-3 top-1/2 z-[90] w-64 -translate-y-1/2 rounded-2xl border border-amber-300/35 bg-hud/95 font-mono text-micro text-slate-200 shadow-2xl backdrop-blur-xl"
    >
      <button
        type="button" onClick={() => setCollapsed((v) => !v)}
        className="flex w-full cursor-pointer items-center justify-between gap-2 px-3 py-2 text-amber-200"
      >
        <span className="inline-flex items-center gap-1.5"><Activity className="h-3.5 w-3.5" aria-hidden="true" />UX FUNNEL · {s.total} events</span>
        {collapsed ? <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" /> : <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />}
      </button>
      {!collapsed && (
        <div className="space-y-2.5 border-t border-line px-3 py-2.5">
          <dl className="space-y-1">
            {rows.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-2"><dt className="text-slate-400">{k}</dt><dd className="tabular-nums text-white">{v}</dd></div>
            ))}
          </dl>
          {Object.keys(s.stepsByVia).length > 0 && (
            <div>
              <div className="mb-1 text-slate-400">项目切换来源</div>
              {Object.entries(s.stepsByVia).sort((a, b) => b[1] - a[1]).map(([via, n]) => (
                <div key={via} className="flex items-center gap-2">
                  <span className="w-20 truncate text-slate-300">{via}</span>
                  <span className="h-1.5 rounded-full bg-emerald-400/70" style={{ width: `${Math.min(100, n * 14)}px` }} aria-hidden="true" />
                  <span className="tabular-nums text-white">{n}</span>
                </div>
              ))}
            </div>
          )}
          {s.topDwell.length > 0 && (
            <div>
              <div className="mb-1 text-slate-400">累计停留 Top</div>
              {s.topDwell.map((d) => (
                <div key={d.id} className="flex justify-between gap-2"><span className="truncate text-slate-300">{d.id}</span><span className="tabular-nums text-white">{fmtMs(d.ms)}</span></div>
              ))}
            </div>
          )}
          <div className="max-h-28 space-y-0.5 overflow-y-auto border-t border-line-subtle pt-2 text-slate-400">
            {[...events].slice(-12).reverse().map((e, i) => (
              <div key={`${e.ts}-${i}`} className="truncate"><span className="text-cyan-300">{e.name}</span>{e.meta ? ` ${JSON.stringify(e.meta)}` : ''}</div>
            ))}
          </div>
        </div>
      )}
    </aside>
  );
}
