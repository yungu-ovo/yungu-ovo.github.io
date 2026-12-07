/**
 * Zero-PII, local-first UX telemetry event bus & session exploration memory.
 * Emits structured `portfolio:ux` CustomEvents on `window` and maintains an
 * in-memory session log without sending any external requests or storing PII.
 */

export type UxEventName =
  | 'nebula_open'
  | 'track_filter'
  | 'directory_open'
  | 'flight_interrupt'
  | 'diagram_zoom'
  | 'copy_action'
  | 'calm_toggle'
  | 'view_reset';

export interface UxEventRecord {
  name: UxEventName;
  ts: number;
  meta?: Record<string, string | number | boolean>;
}

const EXPLORED_STORAGE_KEY = 'yungu_portfolio_explored_v1';
const MAX_SESSION_EVENTS = 120;
const sessionLog: UxEventRecord[] = [];

declare global {
  interface Window {
    __PORTFOLIO_TELEMETRY__?: (event: UxEventRecord) => void;
  }
}

export function trackUxEvent(name: UxEventName, meta?: Record<string, string | number | boolean>) {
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
