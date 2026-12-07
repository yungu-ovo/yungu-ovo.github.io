import { useCallback, useEffect, useRef, useState, type ButtonHTMLAttributes, type ComponentType, type ReactNode } from 'react';
import { ArrowLeft, ArrowUpRight, Check, ChevronRight, Copy, Info, Lock, Mail, Sparkles, X } from 'lucide-react';
import { PROFILE } from '../data/profile';
import { getProjectBySlug } from '../data/projects';
import type { FilterOption } from '../data/tracks';
import type { NebulaAccent } from '../types/portfolio';
import { formatShortcut } from '../utils/platform';
import { trackUxEvent } from '../utils/uxTelemetry';

type IconType = ComponentType<{ className?: string; 'aria-hidden'?: boolean | 'true' }>;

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

/* ============================== Surfaces ============================== */

/** Floating glass tile used by every HUD element. */
export const HUD_SURFACE = 'rounded-2xl border border-line bg-hud/80 shadow-[0_14px_38px_-16px_rgba(0,0,0,0.9)] backdrop-blur-xl';
/** Inset card inside a dialog panel. */
export const INSET_CARD = 'rounded-2xl border border-line-subtle bg-slate-950/65';

/* ============================== Buttons ============================== */

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'accent' | 'warning';
export type ButtonSize = 'sm' | 'md' | 'lg';

const BTN_BASE =
  'press relative inline-flex shrink-0 cursor-pointer select-none items-center justify-center gap-1.5 whitespace-nowrap border font-medium disabled:cursor-default disabled:opacity-40';
const BTN_VARIANT: Record<ButtonVariant, string> = {
  primary: 'border-emerald-400/40 bg-emerald-400/12 text-emerald-200 hover:border-emerald-300/60 hover:bg-emerald-400/20 hover:text-emerald-100',
  secondary: 'border-line-strong bg-slate-900/80 text-slate-200 hover:border-emerald-400/45 hover:text-emerald-200',
  ghost: 'border-transparent bg-transparent text-slate-300 hover:bg-slate-800/60 hover:text-white',
  accent: 'border-cyan-300/40 bg-cyan-400/12 text-cyan-100 hover:border-cyan-300/65 hover:bg-cyan-400/20',
  warning: 'border-amber-400/40 bg-amber-400/12 text-amber-200 hover:border-amber-300/60 hover:bg-amber-400/20',
};
/** Visual heights 28 / 32 / 40px; coarse pointers always get ≥ 36–40px targets. */
const BTN_SIZE: Record<ButtonSize, string> = {
  sm: 'h-7 px-2.5 text-caption coarse:h-9 coarse:px-3',
  md: 'h-8 px-3 text-xs coarse:h-10',
  lg: 'h-10 px-4 text-sm',
};

export function buttonClass({ variant = 'secondary', size = 'md', shape = 'pill', className = '' }: {
  variant?: ButtonVariant; size?: ButtonSize; shape?: 'pill' | 'rounded'; className?: string;
} = {}) {
  return `${BTN_BASE} ${BTN_VARIANT[variant]} ${BTN_SIZE[size]} ${shape === 'pill' ? 'rounded-full' : 'rounded-xl'} ${className}`;
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant; size?: ButtonSize; shape?: 'pill' | 'rounded';
  icon?: IconType; iconRight?: IconType; iconClassName?: string;
};

export function Button({ variant, size, shape, icon: Icon, iconRight: IconRight, iconClassName = '', className, children, type = 'button', ...rest }: ButtonProps) {
  return (
    <button type={type} className={buttonClass({ variant, size, shape, className })} {...rest}>
      {Icon && <Icon className={`h-3.5 w-3.5 shrink-0 ${iconClassName}`} aria-hidden="true" />}
      {children}
      {IconRight && <IconRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
    </button>
  );
}

export function IconButton({ icon: Icon, label, className = '', size = 'md', ...rest }: Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> & {
  icon: IconType; label: string; size?: 'sm' | 'md';
}) {
  const dim = size === 'sm' ? 'h-8 w-8 coarse:h-10 coarse:w-10' : 'h-9 w-9 coarse:h-10 coarse:w-10';
  return (
    <button
      type="button" aria-label={label} title={label}
      className={`press inline-flex ${dim} shrink-0 cursor-pointer items-center justify-center rounded-full border border-line-strong bg-slate-900/80 text-slate-300 hover:border-sky-200/45 hover:bg-slate-800/90 hover:text-white ${className}`}
      {...rest}
    >
      <Icon className="h-4 w-4" aria-hidden="true" />
    </button>
  );
}

/* ============================== Chips ============================== */

export function chipClass(active: boolean, density: 'compact' | 'comfortable' | 'segmented' = 'comfortable') {
  const size = density === 'comfortable'
    ? 'h-8 px-3 text-xs coarse:h-9'
    : 'h-7 px-2.5 text-caption coarse:h-9 coarse:px-3';
  const idle = density === 'segmented'
    ? 'border-transparent bg-transparent text-slate-400 hover:text-slate-100'
    : 'border-line bg-slate-900/70 text-slate-300 hover:border-line-strong hover:text-white';
  return `press inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border font-medium ${size} ${
    active ? 'border-emerald-400/50 bg-emerald-400/16 text-emerald-100 shadow-[0_0_16px_-8px_rgba(46,230,166,0.6)]' : idle
  }`;
}

/** The one and only segmented filter implementation (track filters, capability domains). */
export function FilterChips<T extends string>({
  options, value, onChange, counts, ariaLabel, density = 'comfortable', showCounts = 'always', className = '',
}: {
  options: readonly FilterOption<T>[]; value: T; onChange: (v: T) => void; counts?: Record<T, number>;
  ariaLabel: string; density?: 'compact' | 'comfortable' | 'segmented'; showCounts?: 'always' | 'active' | 'never'; className?: string;
}) {
  return (
    <div role="group" aria-label={ariaLabel} className={`flex items-center gap-1.5 ${className}`}>
      {options.map((opt) => {
        const active = opt.value === value;
        const showCount = counts && (showCounts === 'always' || (showCounts === 'active' && active));
        return (
          <button key={opt.value} type="button" aria-pressed={active} onClick={() => onChange(opt.value)} className={chipClass(active, density)}>
            <span>{opt.label}</span>
            {showCount && <span className={`font-mono text-micro tabular-nums ${active ? 'text-emerald-200' : 'text-slate-400'}`}>{counts[opt.value]}</span>}
          </button>
        );
      })}
    </div>
  );
}

/* ============================== Badges / Labels ============================== */

export function VisibilityBadge({ isPublic, long = false }: { isPublic: boolean; long?: boolean }) {
  return isPublic ? (
    <span className={`inline-flex items-center gap-1 rounded-full border border-emerald-400/30 bg-emerald-400/10 font-medium text-emerald-200 ${long ? 'px-2.5 py-0.5 text-caption' : 'px-1.5 py-px text-micro'}`}>
      <Sparkles className={long ? 'h-3 w-3' : 'h-2.5 w-2.5'} aria-hidden="true" />{long ? 'Public · 开源直达' : '开源'}
    </span>
  ) : (
    <span className={`inline-flex items-center gap-1 rounded-full border border-violet-400/30 bg-violet-400/10 font-medium text-violet-200 ${long ? 'px-2.5 py-0.5 text-caption' : 'px-1.5 py-px text-micro'}`}>
      <Lock className={long ? 'h-3 w-3' : 'h-2.5 w-2.5'} aria-hidden="true" />{long ? 'Private · 已脱敏架构复盘' : '脱敏'}
    </span>
  );
}

export function ExploredMark({ label = '已阅' }: { label?: string }) {
  return (
    <span className="inline-flex items-center gap-0.5 font-mono text-micro text-emerald-300">
      <Check className="h-3 w-3" aria-hidden="true" />{label}
    </span>
  );
}

export function Eyebrow({ children, tone = 'text-emerald-300', className = '' }: { children: ReactNode; tone?: string; className?: string }) {
  return <p className={`font-mono text-micro font-medium uppercase tracking-[0.18em] ${tone} ${className}`}>{children}</p>;
}

/** Platform-aware shortcut hint (⌘K on Apple, Ctrl K elsewhere). Hidden on touch-only devices. */
export function Kbd({ combo, className = '' }: { combo: string; className?: string }) {
  return (
    <kbd className={`inline-flex items-center rounded border border-line-strong bg-slate-950/90 px-1 py-px font-mono text-[10px] leading-none text-slate-400 coarse:hidden ${className}`}>
      {formatShortcut(combo)}
    </kbd>
  );
}

/* ============================== Copy / Toast ============================== */

function legacyCopy(text: string): boolean {
  if (typeof document === 'undefined') return false;
  const ta = document.createElement('textarea');
  ta.value = text; ta.setAttribute('readonly', '');
  ta.style.position = 'fixed'; ta.style.opacity = '0'; ta.style.pointerEvents = 'none';
  document.body.appendChild(ta);
  ta.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch { ok = false; }
  ta.remove();
  return ok;
}

/** Clipboard copy with timer dedupe, unmount cleanup and a non-blocking fallback chain (no native blocking dialogs). */
export function useCopyText(timeoutMs = 2200) {
  const [copied, setCopied] = useState(false);
  const timerRef = useRef(0);
  useEffect(() => () => window.clearTimeout(timerRef.current), []);
  const reset = useCallback(() => { window.clearTimeout(timerRef.current); setCopied(false); }, []);
  const copy = useCallback(async (text: string, onSuccess?: () => void, onFail?: () => void) => {
    let ok = false;
    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch {
      ok = legacyCopy(text);
    }
    if (!ok) { onFail?.(); return; }
    setCopied(true);
    onSuccess?.();
    window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setCopied(false), timeoutMs);
  }, [timeoutMs]);
  return { copied, copy, reset };
}

export type ToastTone = 'success' | 'info';
export interface ToastState { id: number; message: string; tone: ToastTone }
export type NotifyFn = (msg: string, tone?: ToastTone) => void;

/** Transient live-region toast state hook. Re-triggering replays the entrance animation. */
export function useToast(durationMs = 2400) {
  const [toast, setToast] = useState<ToastState | null>(null);
  const timerRef = useRef(0);
  const idRef = useRef(0);
  useEffect(() => () => window.clearTimeout(timerRef.current), []);
  const showToast = useCallback<NotifyFn>((message, tone = 'success') => {
    setToast({ id: ++idRef.current, message, tone });
    window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => setToast(null), durationMs);
  }, [durationMs]);
  return { toast, showToast };
}

export function CosmicToast({ toast }: { toast: ToastState | null }) {
  const success = toast?.tone !== 'info';
  return (
    <div aria-live="polite" aria-atomic="true" className="pointer-events-none fixed inset-x-0 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-[80] flex justify-center px-4 sm:bottom-24">
      {toast && (
        <div
          key={toast.id} role="status"
          className={`cosmic-toast pointer-events-auto inline-flex max-w-full items-center gap-2 rounded-full border bg-hud/95 px-4 py-2 text-xs font-medium shadow-[0_14px_38px_-10px_rgba(0,0,0,0.9)] backdrop-blur-xl ${
            success ? 'border-emerald-400/40 text-emerald-100' : 'border-sky-300/35 text-sky-100'
          }`}
        >
          {success
            ? <Check className="h-3.5 w-3.5 shrink-0 text-emerald-300" aria-hidden="true" />
            : <Info className="h-3.5 w-3.5 shrink-0 text-sky-300" aria-hidden="true" />}
          <span className="truncate">{toast.message}</span>
        </div>
      )}
    </div>
  );
}

/* ============================== Presence & Modal ============================== */

export type PresenceState = 'open' | 'closed';

/** Keeps a component mounted for `exitMs` after close so exit animations can play. */
export function usePresence(open: boolean, exitMs = 160) {
  const [mounted, setMounted] = useState(open);
  useEffect(() => {
    if (open) { setMounted(true); return; }
    if (exitMs <= 0) { setMounted(false); return; }
    const t = window.setTimeout(() => setMounted(false), exitMs);
    return () => window.clearTimeout(t);
  }, [open, exitMs]);
  return { mounted: open || mounted, state: (open ? 'open' : 'closed') as PresenceState };
}

const FOCUSABLE_SELECTOR =
  'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])';

const MODAL_LAYER = { overlay: 'z-50', directory: 'z-[55]', meta: 'z-[60]', lightbox: 'z-[70]' } as const;
const MODAL_SIZE = { md: 'sm:max-w-3xl', lg: 'sm:max-w-4xl', xl: 'sm:max-w-6xl' } as const;

/**
 * Accessible cosmic dialog: Tab focus trap, safe focus restoration, presence-aware exit animation.
 * `presentation="sheet"` → bottom sheet on mobile, centered card ≥ 640px. `lightbox` → free-form centered media.
 * `motion="depth"` defers enter/exit choreography to the parent `.depth-stage` (3D flight ↔ overlay).
 */
export function ModalShell({
  onClose, labelledBy, ariaLabel, state = 'open', layer = 'overlay', size = 'lg', motion = 'cosmic',
  presentation = 'sheet', borderClass = 'border-line-strong', panelClass = '', children,
}: {
  onClose: () => void; labelledBy?: string; ariaLabel?: string; state?: PresenceState;
  layer?: keyof typeof MODAL_LAYER; size?: keyof typeof MODAL_SIZE; motion?: 'cosmic' | 'depth';
  presentation?: 'sheet' | 'lightbox'; borderClass?: string; panelClass?: string; children: ReactNode;
}) {
  const panelRef = useRef<HTMLDivElement | null>(null);
  const active = state === 'open';
  useEffect(() => {
    if (!active) return;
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
      const cur = document.activeElement as HTMLElement | null;
      if (e.shiftKey) {
        if (!cur || cur === first || !panelRef.current.contains(cur)) {
          e.preventDefault();
          last.focus({ preventScroll: true });
        }
      } else if (cur === last || !panelRef.current.contains(cur)) {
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
  }, [active]);

  const backdropMotion = motion === 'depth' ? 'depth-backdrop' : 'cosmic-modal-backdrop';
  const panelMotion = motion === 'depth' ? 'depth-panel' : 'cosmic-modal-panel';
  const backdrop = presentation === 'sheet'
    ? `fixed inset-0 ${MODAL_LAYER[layer]} flex items-end justify-center bg-[#020612]/70 backdrop-blur-md sm:items-center sm:p-5`
    : `fixed inset-0 ${MODAL_LAYER[layer]} flex items-center justify-center bg-[#020612]/90 p-3 backdrop-blur-md sm:p-6`;
  const panel = presentation === 'sheet'
    ? `sheet-panel relative flex h-[94dvh] w-full flex-col overflow-hidden rounded-t-3xl border bg-panel/95 pb-[env(safe-area-inset-bottom)] shadow-[0_30px_90px_-20px_rgba(0,0,0,0.95)] sm:h-auto sm:max-h-[90dvh] sm:rounded-3xl sm:pb-0 ${MODAL_SIZE[size]} ${borderClass}`
    : '';

  return (
    <div
      className={`${backdropMotion} ${backdrop}`} data-state={state}
      role="dialog" aria-modal="true"
      aria-labelledby={labelledBy} aria-label={!labelledBy ? ariaLabel : undefined}
      onClick={active ? onClose : undefined}
    >
      <div
        ref={panelRef} tabIndex={-1} onClick={(e) => e.stopPropagation()}
        className={`${panelMotion} ${panel} ${panelClass} focus:outline-none`}
      >
        {children}
      </div>
    </div>
  );
}

/**
 * Unified dialog header: location row (breadcrumb or eyebrow) + actions + close, then title block.
 * When `onHome` is given the first crumb "主星域" returns to the starfield.
 */
export function DialogHeader({
  crumb, onHome, onClose, closeLabel, actions, sheenClass, children,
}: {
  crumb: ReactNode; onHome?: () => void; onClose: () => void; closeLabel: string;
  actions?: ReactNode; sheenClass?: string; children?: ReactNode;
}) {
  return (
    <div className={`relative flex shrink-0 flex-col gap-3 border-b border-line bg-slate-950/80 px-4 pb-4 pt-3 sm:px-6 sm:pt-4 ${sheenClass ? `bg-gradient-to-b ${sheenClass}` : ''}`}>
      <div className="flex min-h-9 items-center justify-between gap-2">
        <nav aria-label="当前位置" className="flex min-w-0 items-center gap-1 font-mono text-micro uppercase tracking-[0.14em]">
          {onHome && (
            <>
              <button
                type="button" onClick={onHome} aria-label="返回主星域" title="返回主星域（Esc）"
                className="press -ml-1.5 inline-flex h-7 shrink-0 cursor-pointer items-center gap-1 rounded-full px-1.5 text-slate-300 hover:bg-slate-800/70 hover:text-emerald-200 coarse:h-9"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />主星域
              </button>
              <ChevronRight className="h-3 w-3 shrink-0 text-slate-600" aria-hidden="true" />
            </>
          )}
          <span className="truncate text-emerald-300/90">{crumb}</span>
        </nav>
        <div className="flex shrink-0 items-center gap-1.5">
          {actions}
          <IconButton icon={X} label={closeLabel} onClick={onClose} />
        </div>
      </div>
      {children}
    </div>
  );
}

/* ============================== Shared business widgets ============================== */

export function BackToStarfieldBtn({ onClick }: { onClick: () => void }) {
  return <Button icon={ArrowLeft} onClick={onClick}>返回主星域</Button>;
}

/** @deprecated use IconButton — kept for compatibility. */
export function ModalCloseBtn({ onClick, label }: { onClick: () => void; label: string }) {
  return <IconButton icon={X} label={label} onClick={onClick} />;
}

export function ProjectChips({ slugs, onOpenProject, exploredIds }: {
  slugs: readonly string[]; onOpenProject: (slug: string) => void; exploredIds?: ReadonlySet<string>;
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {slugs.map((slug) => {
        const proj = getProjectBySlug(slug);
        if (!proj) return null;
        const acc = ACCENT_UI[proj.nebula.accent];
        const visited = Boolean(exploredIds?.has(slug));
        return (
          <button
            key={slug} type="button" onClick={() => onOpenProject(slug)}
            className="press inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-full border border-line bg-slate-950/80 px-2.5 text-caption font-medium text-slate-100 hover:border-emerald-400/50 hover:text-emerald-200 coarse:h-9"
          >
            <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${acc.dot}`} aria-hidden="true" />
            <span>{proj.nebula.shortName}</span>
            {visited
              ? <Check className="h-3 w-3 text-emerald-300" aria-label="已探索" />
              : <ArrowUpRight className="h-3 w-3 text-slate-400" aria-hidden="true" />}
          </button>
        );
      })}
    </div>
  );
}

export function EmailCopyPill({ variant, onCopied }: { variant: 'hud' | 'mobile' | 'card'; onCopied?: NotifyFn }) {
  const { copied, copy } = useCopyText();
  const wrap = variant === 'hud'
    ? `${HUD_SURFACE} flex shrink-0 items-center gap-2 whitespace-nowrap px-3.5 py-2 text-xs`
    : variant === 'mobile'
      ? 'flex min-w-0 items-center gap-1.5'
      : 'flex items-center gap-2 rounded-xl border border-emerald-400/30 bg-slate-950/80 px-3 py-2';
  const handleCopy = () => {
    void copy(
      PROFILE.email,
      () => {
        trackUxEvent('copy_action', { target: 'email', variant });
        onCopied?.(`已复制联系邮箱 ${PROFILE.email}`);
      },
      () => onCopied?.('浏览器拦截了剪贴板，请长按或手动选择邮箱复制', 'info'),
    );
  };
  return (
    <div className={wrap}>
      <Mail className="h-3.5 w-3.5 shrink-0 text-emerald-300" aria-hidden="true" />
      <a href={`mailto:${PROFILE.email}`} className={`select-all font-mono text-slate-100 transition-colors hover:text-emerald-200 ${variant === 'mobile' ? 'truncate text-caption' : 'text-xs'}`}>
        {PROFILE.email}
      </a>
      <button
        type="button" onClick={handleCopy} aria-label="一键复制邮箱地址"
        className={`press inline-flex h-6 shrink-0 cursor-pointer items-center gap-1 rounded-lg border px-2 text-micro font-medium coarse:h-8 ${
          copied ? 'border-emerald-400/45 bg-emerald-400/12 text-emerald-200' : 'border-line-strong bg-slate-900/85 text-slate-200 hover:border-emerald-400/45 hover:text-emerald-200'
        }`}
      >
        {copied ? <Check className="h-3 w-3" aria-hidden="true" /> : <Copy className="h-3 w-3" aria-hidden="true" />}
        <span>{copied ? '已复制' : '复制'}</span>
      </button>
    </div>
  );
}
