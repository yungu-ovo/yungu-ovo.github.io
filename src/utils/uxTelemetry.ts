/**
 * Zero-PII, local-first UX telemetry event bus & session exploration memory.
 * Emits structured `portfolio:ux` CustomEvents on `window` and maintains an
 * in-memory session log without sending any external requests or storing PII.
 * Search events record only query length / result counts — never the query text.
 */

export type UxEventName =
  | 'session_start'
  | 'first_nebula'
  | 'nebula_open'
  | 'panel_dwell'
  | 'project_step'
  | 'track_filter'
  | 'directory_open'
  | 'directory_search'
  | 'recommend_click'
  | 'flight_interrupt'
  | 'diagram_zoom'
  | 'copy_action'
  | 'calm_toggle'
  | 'view_reset';

export type UxMeta = Record<string, string | number | boolean>;

export interface UxEventRecord {
  name: UxEventName;
  ts: number;
  meta?: UxMeta;
}

const EXPLORED_STORAGE_KEY = 'yungu_portfolio_explored_v1';
const MAX_SESSION_EVENTS = 200;
const sessionLog: UxEventRecord[] = [];

declare global {
  interface Window {
    __PORTFOLIO_TELEMETRY__?: (event: UxEventRecord) => void;
  }
}

export function trackUxEvent(name: UxEventName, meta?: UxMeta) {
  const record: UxEventRecord = { name, ts: Date.now(), ...(meta ? { meta } : {}) };
  sessionLog.push(record);
  if (sessionLog.length > MAX_SESSION_EVENTS) sessionLog.shift();
  if (typeof window === 'undefined') return;
  try {
    window.__PORTFOLIO_TELEMETRY__?.(record);
    window.dispatchEvent(new CustomEvent<UxEventRecord>('portfolio:ux', { detail: record }));
  } catch {
    // Non-blocking telemetry hook
  }
}

export function getSessionUxEvents(): readonly UxEventRecord[] {
  return sessionLog;
}

export interface UxFunnelSummary {
  total: number;
  firstNebulaMs: number | null;
  nebulaOpens: number;
  flightInterrupts: number;
  interruptRate: number;
  stepsByVia: Record<string, number>;
  searches: number;
  zeroResultSearches: number;
  recommendClicks: number;
  medianDwellMs: number | null;
  topDwell: { id: string; ms: number }[];
}

/** Pure aggregation over a session log — powers the ?ux=1 inspector and unit tests. */
export function summarizeUxEvents(events: readonly UxEventRecord[]): UxFunnelSummary {
  const by = (n: UxEventName) => events.filter((e) => e.name === n);
  const first = by('first_nebula')[0];
  const opens = by('nebula_open').length;
  const interrupts = by('flight_interrupt').length;
  const stepsByVia: Record<string, number> = {};
  for (const e of by('project_step')) {
    const via = String(e.meta?.via ?? 'unknown');
    stepsByVia[via] = (stepsByVia[via] ?? 0) + 1;
  }
  const searches = by('directory_search');
  const dwellMap = new Map<string, number>();
  const dwells: number[] = [];
  for (const e of by('panel_dwell')) {
    const ms = Number(e.meta?.ms ?? 0);
    dwells.push(ms);
    const id = String(e.meta?.id ?? '?');
    dwellMap.set(id, (dwellMap.get(id) ?? 0) + ms);
  }
  dwells.sort((a, b) => a - b);
  const median = dwells.length ? dwells[Math.floor((dwells.length - 1) / 2)] : null;
  return {
    total: events.length,
    firstNebulaMs: first ? Number(first.meta?.ms ?? 0) : null,
    nebulaOpens: opens,
    flightInterrupts: interrupts,
    interruptRate: opens ? interrupts / opens : 0,
    stepsByVia,
    searches: searches.length,
    zeroResultSearches: searches.filter((e) => e.meta?.zero === true).length,
    recommendClicks: by('recommend_click').length,
    medianDwellMs: median,
    topDwell: [...dwellMap.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([id, ms]) => ({ id, ms })),
  };
}

export function readExploredIds(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.sessionStorage.getItem(EXPLORED_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function writeExploredIds(ids: readonly string[]) {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(EXPLORED_STORAGE_KEY, JSON.stringify([...new Set(ids)]));
  } catch {
    // Ignore storage quota or restricted browsing errors
  }
}
