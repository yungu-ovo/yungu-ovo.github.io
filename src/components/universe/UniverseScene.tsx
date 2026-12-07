import { useEffect, useMemo, useRef, useState, type MutableRefObject, type PointerEvent as ReactPointerEvent } from 'react';
import { Check, Cpu, Lock, Sparkles } from 'lucide-react';
import { CAPABILITIES_NEBULA } from '../../data/profile';
import { PROJECTS } from '../../data/projects';
import { PORTFOLIO_STATS } from '../../data/tracks';
import type { NebulaAccent, ProjectTrack } from '../../types/portfolio';
import { trackUxEvent } from '../../utils/uxTelemetry';
import { ACCENT_UI } from '../ui';
import { UniverseEngine, type NebulaScreenFrame } from './engine';
import { clamp } from './math';

interface NebulaLabel {
  id: string; code: string; name: string; subtitle: string; metric?: string;
  accent: NebulaAccent; kind: 'core' | 'flagship' | 'spotlight';
  isPublic: boolean; tracks: ProjectTrack[] | null; xPct: number; yPct: number;
}
interface LabelCache { vis: boolean; x: number; y: number; r: number; z: number; op: string; tip: string; px: number; py: number; }

const NEBULA_LABELS: NebulaLabel[] = [
  {
    id: CAPABILITIES_NEBULA.id, code: CAPABILITIES_NEBULA.code, name: CAPABILITIES_NEBULA.title,
    subtitle: CAPABILITIES_NEBULA.subtitle, metric: `${PORTFOLIO_STATS.pillars} 大能力域 · ${PORTFOLIO_STATS.clusters} 大星团`, accent: CAPABILITIES_NEBULA.accent,
    kind: 'core', isPublic: true, tracks: null, xPct: CAPABILITIES_NEBULA.x, yPct: CAPABILITIES_NEBULA.y,
  },
  ...PROJECTS.map<NebulaLabel>((p) => ({
    id: p.slug, code: p.nebula.code, name: p.nebula.shortName, subtitle: p.subtitle,
    metric: p.metrics[0]?.value, accent: p.nebula.accent, kind: p.tier === 'flagship' ? 'flagship' : 'spotlight',
    isPublic: p.visibility === 'public', tracks: p.tracks, xPct: p.nebula.x, yPct: p.nebula.y,
  })),
];

const HOVER_BORDER: Record<NebulaAccent, string> = {
  emerald: 'border-emerald-300/30 group-hover/nebula:border-emerald-300/70',
  cyan: 'border-cyan-300/30 group-hover/nebula:border-cyan-300/70',
  violet: 'border-violet-300/30 group-hover/nebula:border-violet-300/70',
  amber: 'border-amber-300/30 group-hover/nebula:border-amber-300/70',
  blue: 'border-sky-300/30 group-hover/nebula:border-sky-300/70',
};
const KIND_LABEL: Record<NebulaLabel['kind'], string> = { core: '核心能力星系', flagship: '旗舰星系', spotlight: '专题星云' };

export interface UniverseSceneProps {
  engineRef: MutableRefObject<UniverseEngine | null>;
  calmMode: boolean;
  activeTrack: 'all' | ProjectTrack;
  interactive: boolean;
  initialFocusId: string | null;
  exploredIds?: ReadonlySet<string>;
  onSelectNebula: (id: string) => void;
  onPrefetchNebula?: (id: string) => void;
  onViewMovedChange?: (moved: boolean) => void;
  onResetNotice?: () => void;
}

export function UniverseScene({
  engineRef, calmMode, activeTrack, interactive, initialFocusId, exploredIds, onSelectNebula, onPrefetchNebula, onViewMovedChange, onResetNotice,
}: UniverseSceneProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const labelRefs = useRef(new Map<string, HTMLButtonElement>());
  const cacheRef = useRef(new Map<string, LabelCache>());
  const [engineActive, setEngineActive] = useState(false);

  const interactiveRef = useRef(interactive); interactiveRef.current = interactive;
  const selectRef = useRef(onSelectNebula); selectRef.current = onSelectNebula;
  const prefetchRef = useRef(onPrefetchNebula); prefetchRef.current = onPrefetchNebula;
  const calmRef = useRef(calmMode); calmRef.current = calmMode;
  const viewMovedCbRef = useRef(onViewMovedChange); viewMovedCbRef.current = onViewMovedChange;
  const resetNoticeRef = useRef(onResetNotice); resetNoticeRef.current = onResetNotice;
  const dragRef = useRef<{ id: number; x: number; y: number; moved: boolean } | null>(null);
  const pointersRef = useRef(new Map<number, { x: number; y: number }>());
  const pinchRef = useRef<number | null>(null);
  const suppressClickUntilRef = useRef(0);
  const lastTapRef = useRef<{ time: number; x: number; y: number } | null>(null);

  const dimmedSet = useMemo(
    () => activeTrack === 'all' ? new Set<string>() : new Set(NEBULA_LABELS.filter((l) => l.tracks && !l.tracks.includes(activeTrack)).map((l) => l.id)),
    [activeTrack],
  );

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const applyFrames = (frames: readonly NebulaScreenFrame[]) => {
      if (!interactiveRef.current) return;
      const vw = window.innerWidth;
      const compactMob = vw < 640;
      const topClear = vw >= 1024 ? 78 : 118;
      const plateHalfGuard = compactMob ? 62 : 84;
      for (const fr of frames) {
        const el = labelRefs.current.get(fr.id);
        if (!el) continue;
        let c = cacheRef.current.get(fr.id);
        if (!c) { c = { vis: false, x: NaN, y: NaN, r: -1, z: -1, op: '', tip: '', px: NaN, py: NaN }; cacheRef.current.set(fr.id, c); }
        if (!fr.visible) {
          if (c.vis || Number.isNaN(c.x)) { el.style.visibility = 'hidden'; c.vis = false; c.x = 0; }
          continue;
        }
        const r = Math.round(clamp(fr.radius * 0.8, 26, 210) / 2) * 2;
        const x = Math.round((fr.x - r) * 2) / 2, y = Math.round((fr.y - r) * 2) / 2;
        const z = Math.max(1, 6000 - Math.round(fr.depth));
        const op = clamp(1.42 - fr.depth / 3600, 0.62, 1).toFixed(2);
        const plateY = Math.round(r * (compactMob ? 0.56 : 0.66) + (compactMob ? 3 : 4));
        // Nudge plate horizontally when near viewport edge so text never clips half off-screen
        const plateX = fr.x < plateHalfGuard ? Math.round(plateHalfGuard - fr.x)
          : fr.x > vw - plateHalfGuard ? Math.round(vw - plateHalfGuard - fr.x) : 0;
        const tip = `${fr.y - plateY - 118 < topClear ? 'b' : 't'}${fr.x < 155 ? 'l' : fr.x > vw - 155 ? 'r' : 'c'}`;

        if (!c.vis) { el.style.visibility = 'visible'; c.vis = true; }
        if (c.r !== r) { el.style.width = el.style.height = `${r * 2}px`; c.r = r; }
        if (c.py !== plateY) { el.style.setProperty('--plate-y', `${plateY}px`); c.py = plateY; }
        if (c.px !== plateX) { el.style.setProperty('--plate-x', `${plateX}px`); c.px = plateX; }
        if (c.x !== x || c.y !== y) { el.style.transform = `translate3d(${x}px, ${y}px, 0)`; c.x = x; c.y = y; }
        if (c.z !== z) { el.style.zIndex = String(z); c.z = z; }
        if (c.op !== op) { el.style.opacity = op; c.op = op; }
        if (c.tip !== tip) { el.dataset.tip = tip; c.tip = tip; }
      }
    };

    const engine = new UniverseEngine({
      canvas, initialFocusId, calm: calmRef.current, onFrame: applyFrames,
      onViewMovedChange: (moved) => viewMovedCbRef.current?.(moved),
    });
    engineRef.current = engine;
    setEngineActive(true);
    return () => { engine.destroy(); if (engineRef.current === engine) engineRef.current = null; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => { engineRef.current?.setCalm(calmMode); }, [calmMode, engineRef, engineActive]);
  useEffect(() => { engineRef.current?.setDimmed(dimmedSet); }, [dimmedSet, engineRef, engineActive]);
  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    if (!interactive) {
      dragRef.current = null; pointersRef.current.clear(); pinchRef.current = null;
      sectionRef.current?.classList.remove('is-dragging');
      engine.setHovered(null);
    } else {
      cacheRef.current.clear();
      engine.syncFrames();
    }
    engine.setInteractive(interactive);
  }, [interactive, engineRef, engineActive]);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const onWheel = (e: WheelEvent) => {
      if (!interactiveRef.current) return;
      e.preventDefault();
      const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? 400 : 1;
      engineRef.current?.zoomBy(Math.exp(clamp(e.deltaY * unit, -240, 240) * 0.0011));
    };
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (!interactiveRef.current || (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable))) return;
      const eng = engineRef.current;
      if (!eng) return;
      const fn: Record<string, () => void> = {
        ArrowLeft: () => eng.nudge(0.14, 0), ArrowRight: () => eng.nudge(-0.14, 0),
        ArrowUp: () => eng.nudge(0, 0.08), ArrowDown: () => eng.nudge(0, -0.08),
        '+': () => eng.zoomBy(0.86), '=': () => eng.zoomBy(0.86),
        '-': () => eng.zoomBy(1.16), _: () => eng.zoomBy(1.16),
        '0': () => {
          void eng.resetView(calmRef.current);
          trackUxEvent('view_reset', { source: 'hotkey' });
          resetNoticeRef.current?.();
        },
      };
      if (!fn[e.key]) return;
      fn[e.key]();
      e.preventDefault();
    };
    section.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKeyDown);
    return () => { section.removeEventListener('wheel', onWheel); window.removeEventListener('keydown', onKeyDown); };
  }, [engineRef]);

  const endPointer = (e: ReactPointerEvent<HTMLElement>) => {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) pinchRef.current = null;
    const drag = dragRef.current;
    if (drag?.id === e.pointerId) {
      if (drag.moved) {
        engineRef.current?.endDrag();
        suppressClickUntilRef.current = performance.now() + 260;
        sectionRef.current?.classList.remove('is-dragging');
        if (sectionRef.current?.hasPointerCapture(e.pointerId)) sectionRef.current.releasePointerCapture(e.pointerId);
      } else if (e.pointerType !== 'mouse' && interactiveRef.current && !(e.target as HTMLElement).closest('button')) {
        // Touch double-tap on empty starfield resets camera (touch-action:none suppresses native dblclick)
        const now = performance.now();
        const prev = lastTapRef.current;
        if (prev && now - prev.time < 320 && Math.hypot(e.clientX - prev.x, e.clientY - prev.y) < 32) {
          lastTapRef.current = null;
          if (engineRef.current?.isViewMoved()) {
            void engineRef.current.resetView(calmRef.current);
            trackUxEvent('view_reset', { source: 'double-tap' });
            resetNoticeRef.current?.();
          }
        } else {
          lastTapRef.current = { time: now, x: e.clientX, y: e.clientY };
        }
      }
      dragRef.current = null;
    }
    if (pointersRef.current.size === 1 && !dragRef.current && interactiveRef.current) {
      const [[id, pt]] = pointersRef.current.entries();
      dragRef.current = { id, x: pt.x, y: pt.y, moved: false };
    }
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLElement>) => {
    if (!interactiveRef.current || (e.pointerType === 'mouse' && e.button !== 0)) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointersRef.current.size === 2) {
      const [a, b] = [...pointersRef.current.values()];
      pinchRef.current = Math.max(1, Math.hypot(a.x - b.x, a.y - b.y));
      if (dragRef.current?.moved) { engineRef.current?.endDrag(); sectionRef.current?.classList.remove('is-dragging'); }
      dragRef.current = null;
    } else {
      dragRef.current = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
    }
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLElement>) => {
    const p = pointersRef.current.get(e.pointerId);
    const engine = engineRef.current;
    if (!p || !engine) return;
    const dx = e.clientX - p.x, dy = e.clientY - p.y;
    p.x = e.clientX; p.y = e.clientY;
    if (pointersRef.current.size >= 2 && pinchRef.current) {
      const [a, b] = [...pointersRef.current.values()];
      const dist = Math.max(1, Math.hypot(a.x - b.x, a.y - b.y));
      engine.zoomBy(pinchRef.current / dist);
      pinchRef.current = dist;
      return;
    }
    const drag = dragRef.current;
    if (!drag || drag.id !== e.pointerId) return;
    if (!drag.moved) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return;
      if (!engine.beginDrag()) { dragRef.current = null; return; }
      drag.moved = true;
      sectionRef.current?.setPointerCapture(e.pointerId);
      sectionRef.current?.classList.add('is-dragging');
      engine.orbitBy(e.clientX - drag.x, e.clientY - drag.y);
      return;
    }
    engine.orbitBy(dx, dy);
  };

  return (
    <section
      ref={sectionRef} aria-label="可拖拽旋转视角的三维星云宇宙" aria-roledescription="三维星图"
      data-interactive={interactive ? 'true' : 'false'} className="universe-stage fixed inset-0 select-none overflow-hidden"
      onPointerDown={handlePointerDown} onPointerMove={handlePointerMove} onPointerUp={endPointer}
      onPointerCancel={endPointer} onLostPointerCapture={endPointer}
      onDoubleClick={(e) => {
        if (interactiveRef.current && !(e.target as HTMLElement).closest('button') && engineRef.current?.isViewMoved()) {
          void engineRef.current.resetView(calmRef.current);
          trackUxEvent('view_reset', { source: 'dblclick' });
          resetNoticeRef.current?.();
        }
      }}
    >
      <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 h-full w-full transition-opacity duration-300" />
      <div className="universe-labels absolute inset-0" data-hidden={interactive ? 'false' : 'true'} aria-hidden={interactive ? undefined : true}>
        {NEBULA_LABELS.map((label) => {
          const acc = ACCENT_UI[label.accent];
          const dimmed = dimmedSet.has(label.id);
          const explored = Boolean(exploredIds?.has(label.id));
          const tierRing = label.kind === 'core'
            ? 'border-emerald-300/45 bg-[#051326]/78 shadow-[0_0_22px_-6px_rgba(46,230,166,0.45)]'
            : label.kind === 'flagship'
              ? `${HOVER_BORDER[label.accent]} bg-[#040c1f]/74`
              : `${HOVER_BORDER[label.accent]} bg-[#040a1a]/58`;
          return (
            <button
              key={label.id} type="button" data-nebula-id={label.id} tabIndex={interactive ? 0 : -1}
              ref={(el) => { if (el) labelRefs.current.set(label.id, el); else labelRefs.current.delete(label.id); }}
              aria-label={label.kind === 'core' ? `探索星系：${label.name}` : `探索项目星云：${label.name} · ${label.subtitle}`}
              onPointerEnter={() => { engineRef.current?.setHovered(label.id); prefetchRef.current?.(label.id); }}
              onPointerLeave={() => engineRef.current?.setHovered(null)}
              onFocus={() => { engineRef.current?.setHovered(label.id); prefetchRef.current?.(label.id); }}
              onBlur={() => engineRef.current?.setHovered(null)}
              onClick={(e) => { if (performance.now() < suppressClickUntilRef.current) e.preventDefault(); else selectRef.current(label.id); }}
              style={engineActive ? undefined : { left: `${label.xPct}%`, top: `${label.yPct}%`, width: 96, height: 96, transform: 'translate(-50%, -50%)' }}
              className="nebula-hit group/nebula absolute left-0 top-0 cursor-pointer rounded-full focus:outline-none"
            >
              <span aria-hidden="true" className="nebula-focus-ring" />
              <span className={`nebula-plate flex flex-col items-center rounded-xl border px-2 py-0.5 text-center backdrop-blur-md transition sm:px-2.5 sm:py-1 ${tierRing} ${dimmed ? 'scale-[0.94] opacity-30' : 'opacity-100'}`}>
                <span className="hidden items-center gap-1 font-mono text-[9.5px] leading-tight tracking-wider sm:flex">
                  <span className={acc.text}>{label.code}</span>
                  {label.kind === 'core' ? <Cpu className="h-2.5 w-2.5 text-emerald-300" aria-hidden="true" />
                    : label.isPublic ? <Sparkles className="h-2.5 w-2.5 text-emerald-300" aria-hidden="true" />
                      : <Lock className="h-2.5 w-2.5 text-violet-300/80" aria-hidden="true" />}
                  {explored && <Check className="h-2.5 w-2.5 text-emerald-300" aria-hidden="true" />}
                </span>
                <span className="flex items-center gap-1 sm:mt-0.5">
                  <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${acc.dot} sm:hidden`} aria-hidden="true" />
                  <span className={`max-w-[104px] truncate text-micro leading-tight sm:max-w-[152px] sm:text-xs ${label.kind === 'spotlight' ? 'font-medium text-slate-100' : 'font-semibold text-white'}`}>{label.name}</span>
                  {explored && <Check className="h-2.5 w-2.5 shrink-0 text-emerald-300 sm:hidden" aria-hidden="true" />}
                </span>
              </span>
              <span role="tooltip" className="nebula-tooltip">
                <span className="flex items-center justify-between gap-2">
                  <span className={`font-mono text-micro font-medium ${acc.text}`}>{KIND_LABEL[label.kind]}</span>
                  {label.metric && <span className="truncate font-mono text-micro text-slate-300">{label.metric}</span>}
                </span>
                <span className="mt-1 line-clamp-2 block text-caption leading-relaxed text-slate-200">{label.subtitle}</span>
                <span className="mt-1.5 flex items-center justify-between gap-2 font-mono text-micro">
                  <span className={dimmed ? 'text-amber-200/85' : 'text-emerald-300/95'}>
                    {dimmed ? '当前筛选轨道外 · 仍可点击进入 →' : '点击 · 景深推进进入星云 →'}
                  </span>
                  {explored && <span className="shrink-0 text-emerald-300/85">已探索</span>}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
