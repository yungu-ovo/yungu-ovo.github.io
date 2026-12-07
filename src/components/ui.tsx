import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, ArrowUpRight, Check, Copy, Mail, X } from 'lucide-react';
import { PROFILE } from '../data/profile';
import { getProjectBySlug } from '../data/projects';
import type { NebulaAccent } from '../types/portfolio';
import { trackUxEvent } from '../utils/uxTelemetry';

export const ACCENT_UI: Record<NebulaAccent, {
  hex: string; text: string; border: string; softBorder: string; modalBorder: string; modalSheen: string;
  pill: string; ring: string; badge: string; dot: string; activeTab: string;
}> = {
  emerald: {
    hex: '#2ee6a6', text: 'text-emerald-300', border: 'border-emerald-400/35', softBorder: 'border-emerald-400/20',
    modalBorder: 'border-emerald-400/30', modalSheen: 'from-emerald-400/14 via-cyan-400/6 to-transparent',
    pill: 'border-emerald-400/30 bg-emerald-400/12 text-emerald-200',
    ring: 'border-emerald-400/45 bg-emerald-400/10 text-emerald-100',
    badge: 'border-emerald-400/35 bg-emerald-400/15 text-emerald-200',
    dot: 'bg-emerald-400', activeTab: 'bg-emerald-400/18 text-emerald-200',
  },
  cyan: {
    hex: '#22d3ee', text: 'text-cyan-300', border: 'border-cyan-400/35', softBorder: 'border-cyan-400/20',
    modalBorder: 'border-cyan-400/30', modalSheen: 'from-cyan-400/14 via-sky-400/6 to-transparent',
    pill: 'border-cyan-400/30 bg-cyan-400/12 text-cyan-200',
    ring: 'border-cyan-400/45 bg-cyan-400/10 text-cyan-100',
    badge: 'border-cyan-400/35 bg-cyan-400/15 text-cyan-200',
    dot: 'bg-cyan-400', activeTab: 'bg-cyan-400/18 text-cyan-200',
  },
  violet: {
    hex: '#a78bfa', text: 'text-violet-300', border: 'border-violet-400/35', softBorder: 'border-violet-400/20',
    modalBorder: 'border-violet-400/30', modalSheen: 'from-violet-400/14 via-fuchsia-400/6 to-transparent',
    pill: 'border-violet-400/30 bg-violet-400/12 text-violet-200',
    ring: 'border-violet-400/45 bg-violet-400/10 text-violet-100',
    badge: 'border-violet-400/35 bg-violet-400/15 text-violet-200',
    dot: 'bg-violet-400', activeTab: 'bg-violet-400/18 text-violet-200',
  },
  amber: {
    hex: '#fbbf24', text: 'text-amber-300', border: 'border-amber-400/35', softBorder: 'border-amber-400/20',
    modalBorder: 'border-amber-400/30', modalSheen: 'from-amber-400/14 via-orange-400/6 to-transparent',
    pill: 'border-amber-400/30 bg-amber-400/12 text-amber-200',
    ring: 'border-amber-400/45 bg-amber-400/10 text-amber-100',
    badge: 'border-amber-400/35 bg-amber-400/15 text-amber-200',
    dot: 'bg-amber-400', activeTab: 'bg-amber-400/18 text-amber-200',
  },
  blue: {
    hex: '#60a5fa', text: 'text-sky-300', border: 'border-sky-400/35', softBorder: 'border-sky-400/20',
    modalBorder: 'border-sky-400/30', modalSheen: 'from-sky-400/14 via-indigo-400/6 to-transparent',
    pill: 'border-sky-400/30 bg-sky-400/12 text-sky-200',
    ring: 'border-sky-400/45 bg-sky-400/10 text-sky-100',
    badge: 'border-sky-400/35 bg-sky-400/15 text-sky-200',
    dot: 'bg-sky-400', activeTab: 'bg-sky-400/18 text-sky-200',
  },
};

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Clipboard copy hook with timer deduplication, unmount cleanup, and prompt fallback. */
export function useCopyText(timeoutMs = 2200) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef(0);
  useEffect(() => () => window.clearTimeout(timerRef.current), []);
  const reset = useCallback(() => { window.clearTimeout(timerRef.current); setCopied(false); }, []);
  const copy = useCallback(async (text: string, promptLabel: string, onSuccess?: () => void) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      onSuccess?.();
      window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setCopied(false), timeoutMs);
    } catch {
      window.prompt(promptLabel, text);
    }
  }, [timeoutMs]);
  return { copied, copy, reset };
}

/** Transient live-region toast notification state hook. */
export function useToast(durationMs = 2400) {
  const [message, setMessage] = useState<string | null>(null);
  const timerRef = useRef(0);
  useEffect(() => () => window.clearTimeout(timerRef.current), []);
  const showToast = useCallback((msg: string) => {
    setMessage(msg);
    window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setMessage(null), durationMs);
  }, [durationMs]);
  return { toastMessage: message, showToast };
}

export function CosmicToast({ message }: { message: string | null }) {
  return (
    <div aria-live="polite" aria-atomic="true" className="pointer-events-none fixed inset-x-0 bottom-20 z-[80] flex justify-center px-4 sm:bottom-24">
      {message && (
        <div role="status" className="cosmic-toast pointer-events-auto inline-flex items-center gap-2 rounded-full border border-emerald-400/40 bg-[#051126]/94 px-4 py-2 text-xs font-medium text-emerald-100 shadow-[0_14px_38px_-10px_rgba(0,0,0,0.9)] backdrop-blur-xl">
          <Check className="h-3.5 w-3.5 shrink-0 text-emerald-300" aria-hidden="true" />
          <span>{message}</span>
        </div>
      )}
    </div>
  );
}

/** Accessible cosmic modal wrapper with Tab focus trap, safe focus restoration, and optional unified animation. */
export function ModalShell({
  open, onClose, labelledBy, ariaLabel, backdropClass, panelClass, animated = false, children,
}: {
  open: boolean; onClose: () => void; labelledBy?: string; ariaLabel?: string;
  backdropClass: string; panelClass: string; animated?: boolean; children: ReactNode;
}) {
  const panelRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    panelRef.current?.focus({ preventScroll: true });
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Tab' || !panelRef.current) return;
      const focusables = [...panelRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)].filter(
        (el) => el.offsetParent !== null || el.getClientRects().length > 0,
      );
      if (focusables.length === 0) {
        e.preventDefault();
        panelRef.current.focus({ preventScroll: true });
        return;
      }
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement as HTMLElement | null;
      if (e.shiftKey) {
        if (!active || active === first || !panelRef.current.contains(active)) {
          e.preventDefault();
          last.focus({ preventScroll: true });
        }
      } else if (active === last || !panelRef.current.contains(active)) {
        e.preventDefault();
        first.focus({ preventScroll: true });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      if (prev && prev.isConnected && prev.tabIndex >= 0 && !prev.closest('[aria-hidden="true"]')) {
        prev.focus({ preventScroll: true });
      }
    };
  }, [open]);
  if (!open) return null;
  return (
    <div
      className={`${animated ? 'cosmic-modal-backdrop ' : ''}${backdropClass}`}
      role="dialog" aria-modal="true"
      aria-labelledby={labelledBy} aria-label={!labelledBy ? ariaLabel : undefined}
      onClick={onClose}
    >
      <div
        ref={panelRef} tabIndex={-1} onClick={(e) => e.stopPropagation()}
        className={`${animated ? 'cosmic-modal-panel ' : ''}${panelClass} focus:outline-none`}
      >
        {children}
      </div>
    </div>
  );
}

export function BackToStarfieldBtn({ onClick, compact }: { onClick: () => void; compact?: boolean }) {
  return (
    <button
      type="button" onClick={onClick}
      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-sky-200/18 bg-slate-900/85 font-medium text-slate-200 transition hover:border-emerald-400/45 hover:text-emerald-200 ${compact ? 'min-h-[34px] px-3 py-1 text-xs sm:min-h-0 sm:text-[11px]' : 'min-h-[36px] px-3.5 py-1.5 text-xs'}`}
    >
      <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />返回主星域
    </button>
  );
}

export function ModalCloseBtn({ onClick, label, size = 'h-10 w-10 sm:h-9 sm:w-9' }: { onClick: () => void; label: string; size?: string }) {
  return (
    <button
      type="button" onClick={onClick} aria-label={label}
      className={`inline-flex ${size} shrink-0 cursor-pointer items-center justify-center rounded-full border border-sky-200/18 bg-slate-900/85 text-slate-300 transition hover:border-sky-200/45 hover:bg-slate-800/90 hover:text-white`}
    >
      <X className="h-4 w-4" aria-hidden="true" />
    </button>
  );
}

export function ProjectChips({
  slugs, onOpenProject, exploredIds,
  className = 'inline-flex min-h-[30px] cursor-pointer items-center gap-1.5 rounded-full border border-sky-200/18 bg-slate-950/80 px-2.5 py-1 text-[11px] font-medium text-slate-100 transition hover:border-emerald-400/50 hover:text-emerald-200',
}: { slugs: readonly string[]; onOpenProject: (slug: string) => void; exploredIds?: ReadonlySet<string>; className?: string }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {slugs.map((slug) => {
        const proj = getProjectBySlug(slug);
        if (!proj) return null;
        const acc = ACCENT_UI[proj.nebula.accent];
        const visited = Boolean(exploredIds?.has(slug));
        return (
          <button key={slug} type="button" onClick={() => onOpenProject(slug)} className={className}>
            <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${acc.dot}`} aria-hidden="true" />
            <span>{proj.nebula.shortName}</span>
            {visited ? <Check className="h-3 w-3 text-emerald-300" aria-hidden="true" /> : <ArrowUpRight className="h-3 w-3 text-slate-400" aria-hidden="true" />}
          </button>
        );
      })}
    </div>
  );
}

export function EmailCopyPill({ variant, onCopied }: { variant: 'hud' | 'mobile' | 'card'; onCopied?: (msg: string) => void }) {
  const { copied, copy } = useCopyText();
  const isMob = variant === 'mobile';
  const wrap = variant === 'hud'
    ? 'flex shrink-0 items-center gap-2 whitespace-nowrap rounded-2xl border border-sky-200/14 bg-[#040a1a]/74 px-3.5 py-2 text-xs shadow-lg backdrop-blur-xl'
    : isMob
      ? 'flex min-w-0 items-center gap-1.5'
      : 'flex items-center gap-2 rounded-xl border border-emerald-400/30 bg-slate-950/80 px-3 py-2';
  const handleCopy = () => {
    void copy(PROFILE.email, '复制公开联系邮箱：', () => {
      trackUxEvent('copy_action', { target: 'email', variant });
      onCopied?.(`已复制联系邮箱 ${PROFILE.email}`);
    });
  };
  return (
    <div className={wrap}>
      <Mail className="h-3.5 w-3.5 shrink-0 text-emerald-300" aria-hidden="true" />
      <a href={`mailto:${PROFILE.email}`} className={`font-mono transition hover:text-emerald-200 ${isMob ? 'truncate text-[11px] text-slate-100' : variant === 'hud' ? 'text-[11.5px] text-slate-100' : 'text-xs text-white'}`}>
        {PROFILE.email}
      </a>
      <button
        type="button"
        onClick={handleCopy}
        aria-label={isMob ? '复制邮箱' : '一键复制邮箱地址'}
        className={isMob
          ? 'inline-flex min-h-[32px] shrink-0 cursor-pointer items-center gap-1 rounded-lg border border-sky-200/18 bg-slate-900/85 px-2 py-1 text-[10.5px] font-medium text-slate-200 transition hover:border-emerald-400/45'
          : 'inline-flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-lg border border-sky-200/15 bg-slate-900/85 px-2 py-0.5 text-[10.5px] text-slate-200 transition hover:border-emerald-400/45 hover:text-emerald-200'}
      >
        {copied ? <Check className="h-3 w-3 text-emerald-300" aria-hidden="true" /> : <Copy className="h-3 w-3" aria-hidden="true" />}
        <span>{copied ? '已复制' : '复制'}</span>
      </button>
    </div>
  );
}
