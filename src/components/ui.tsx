import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, ArrowUpRight, Check, Copy, Mail, X } from 'lucide-react';
import { PROFILE } from '../data/profile';
import { getProjectBySlug } from '../data/projects';
import type { NebulaAccent } from '../types/portfolio';

export const ACCENT_UI: Record<NebulaAccent, { hex: string; text: string; border: string; pill: string; ring: string; badge: string; dot: string }> = {
  emerald: { hex: '#2ee6a6', text: 'text-emerald-300', border: 'border-emerald-400/35', pill: 'border-emerald-400/30 bg-emerald-400/12 text-emerald-200', ring: 'border-emerald-400/45 bg-emerald-400/10 text-emerald-100', badge: 'border-emerald-400/35 bg-emerald-400/15 text-emerald-200', dot: 'bg-emerald-400' },
  cyan: { hex: '#22d3ee', text: 'text-cyan-300', border: 'border-cyan-400/35', pill: 'border-cyan-400/30 bg-cyan-400/12 text-cyan-200', ring: 'border-cyan-400/45 bg-cyan-400/10 text-cyan-100', badge: 'border-cyan-400/35 bg-cyan-400/15 text-cyan-200', dot: 'bg-cyan-400' },
  violet: { hex: '#a78bfa', text: 'text-violet-300', border: 'border-violet-400/35', pill: 'border-violet-400/30 bg-violet-400/12 text-violet-200', ring: 'border-violet-400/45 bg-violet-400/10 text-violet-100', badge: 'border-violet-400/35 bg-violet-400/15 text-violet-200', dot: 'bg-violet-400' },
  amber: { hex: '#fbbf24', text: 'text-amber-300', border: 'border-amber-400/35', pill: 'border-amber-400/30 bg-amber-400/12 text-amber-200', ring: 'border-amber-400/45 bg-amber-400/10 text-amber-100', badge: 'border-amber-400/35 bg-amber-400/15 text-amber-200', dot: 'bg-amber-400' },
  blue: { hex: '#60a5fa', text: 'text-sky-300', border: 'border-sky-400/35', pill: 'border-sky-400/30 bg-sky-400/12 text-sky-200', ring: 'border-sky-400/45 bg-sky-400/10 text-sky-100', badge: 'border-sky-400/35 bg-sky-400/15 text-sky-200', dot: 'bg-sky-400' },
};

/** Clipboard copy hook with timer deduplication, unmount cleanup, and prompt fallback. */
export function useCopyText(timeoutMs = 2200) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef(0);
  useEffect(() => () => window.clearTimeout(timerRef.current), []);
  const reset = useCallback(() => { window.clearTimeout(timerRef.current); setCopied(false); }, []);
  const copy = useCallback(async (text: string, promptLabel: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => setCopied(false), timeoutMs);
    } catch {
      window.prompt(promptLabel, text);
    }
  }, [timeoutMs]);
  return { copied, copy, reset };
}

/** Accessible cosmic modal wrapper with focus handoff and restoration. */
export function ModalShell({
  open, onClose, labelledBy, backdropClass, panelClass, children,
}: {
  open: boolean; onClose: () => void; labelledBy: string; backdropClass: string; panelClass: string; children: ReactNode;
}) {
  const panelRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    panelRef.current?.focus({ preventScroll: true });
    return () => { if (prev?.isConnected) prev.focus({ preventScroll: true }); };
  }, [open]);
  if (!open) return null;
  return (
    <div className={backdropClass} role="dialog" aria-modal="true" aria-labelledby={labelledBy} onClick={onClose}>
      <div ref={panelRef} tabIndex={-1} onClick={(e) => e.stopPropagation()} className={`${panelClass} focus:outline-none`}>
        {children}
      </div>
    </div>
  );
}

export function BackToStarfieldBtn({ onClick, compact }: { onClick: () => void; compact?: boolean }) {
  return (
    <button
      type="button" onClick={onClick}
      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-sky-200/18 bg-slate-900/85 font-medium text-slate-200 transition hover:border-emerald-400/45 hover:text-emerald-200 ${compact ? 'px-3 py-1 text-[11px]' : 'px-3.5 py-1.5 text-xs'}`}
    >
      <ArrowLeft className="h-3.5 w-3.5" />返回主星域
    </button>
  );
}

export function ModalCloseBtn({ onClick, label, size = 'h-8 w-8' }: { onClick: () => void; label: string; size?: string }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} className={`inline-flex ${size} shrink-0 cursor-pointer items-center justify-center rounded-full border border-sky-200/18 bg-slate-900/80 text-slate-300 transition hover:border-sky-200/40 hover:text-white`}>
      <X className="h-4 w-4" />
    </button>
  );
}

export function ProjectChips({
  slugs, onOpenProject,
  className = 'inline-flex cursor-pointer items-center gap-1 rounded-full border border-sky-200/18 bg-slate-950/80 px-2.5 py-1 text-[11px] font-medium text-cyan-200 transition hover:border-emerald-400/50 hover:text-emerald-200',
}: { slugs: readonly string[]; onOpenProject: (slug: string) => void; className?: string }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {slugs.map((slug) => {
        const proj = getProjectBySlug(slug);
        return proj ? (
          <button key={slug} type="button" onClick={() => onOpenProject(slug)} className={className}>
            <span>{proj.nebula.shortName}</span>
            <ArrowUpRight className="h-3 w-3" />
          </button>
        ) : null;
      })}
    </div>
  );
}

export function EmailCopyPill({ variant }: { variant: 'hud' | 'mobile' | 'card' }) {
  const { copied, copy } = useCopyText();
  const isMob = variant === 'mobile';
  const wrap = variant === 'hud'
    ? 'flex shrink-0 items-center gap-2 whitespace-nowrap rounded-2xl border border-sky-200/14 bg-[#040a1a]/74 px-3.5 py-2 text-xs shadow-lg backdrop-blur-xl'
    : isMob
      ? 'flex min-w-0 items-center gap-1.5'
      : 'flex items-center gap-2 rounded-xl border border-emerald-400/30 bg-slate-950/80 px-3 py-2';
  return (
    <div className={wrap}>
      <Mail className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
      <a href={`mailto:${PROFILE.email}`} className={`font-mono hover:text-emerald-200 ${isMob ? 'truncate text-[11px] text-slate-100' : variant === 'hud' ? 'text-[11.5px] text-slate-100' : 'text-xs text-white'}`}>
        {PROFILE.email}
      </a>
      <button
        type="button"
        onClick={() => void copy(PROFILE.email, '复制公开联系邮箱：')}
        aria-label={isMob ? '复制邮箱' : '一键复制邮箱地址'}
        className={isMob
          ? 'inline-flex shrink-0 cursor-pointer items-center rounded-md border border-sky-200/15 bg-slate-900/80 px-1.5 py-0.5 text-[10px] text-slate-200'
          : 'inline-flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-lg border border-sky-200/15 bg-slate-900/85 px-2 py-0.5 text-[10.5px] text-slate-200 transition hover:border-emerald-400/45 hover:text-emerald-200'}
      >
        {copied ? <Check className="h-3 w-3 text-emerald-300" /> : <Copy className="h-3 w-3" />}
        {!isMob && (copied ? '已复制' : '复制')}
      </button>
    </div>
  );
}
