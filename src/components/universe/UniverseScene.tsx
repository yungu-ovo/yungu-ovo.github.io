import { useEffect, useMemo, useRef, useState, type MutableRefObject, type PointerEvent as ReactPointerEvent } from 'react';
import { Cpu, Lock, Sparkles } from 'lucide-react';
import { CAPABILITIES_NEBULA } from '../../data/profile';
import { PROJECTS } from '../../data/projects';
import type { NebulaAccent, ProjectTrack } from '../../types/portfolio';
import { ACCENT_UI } from '../ui';
import { UniverseEngine, type NebulaScreenFrame } from './engine';
import { clamp } from './math';

interface NebulaLabel {
  id: string; code: string; name: string; subtitle: string; metric?: string;
  accent: NebulaAccent; kind: 'core' | 'flagship' | 'spotlight';
  isPublic: boolean; tracks: ProjectTrack[] | null; xPct: number; yPct: number;
}
interface LabelCache { vis: boolean; x: number; y: number; r: number; z: number; op: string; tip: string; }

const NEBULA_LABELS: NebulaLabel[] = [
  {
    id: CAPABILITIES_NEBULA.id, code: CAPABILITIES_NEBULA.code, name: CAPABILITIES_NEBULA.title,
    subtitle: CAPABILITIES_NEBULA.subtitle, metric: '8 大能力域 · 5 大星团', accent: CAPABILITIES_NEBULA.accent,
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
  onSelectNebula: (id: string) => void;
}

export function UniverseScene({ engineRef, calmMode, activeTrack, interactive, initialFocusId, onSelectNebula }: UniverseSceneProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const labelRefs = useRef(new Map<string, HTMLButtonElement>());
  const cacheRef = useRef(new Map<string, LabelCache>());
  const [engineActive, setEngineActive] = useState(false);

  const interactiveRef = useRef(interactive); interactiveRef.current = interactive;
  const selectRef = useRef(onSelectNebula); selectRef.current = onSelectNebula;
  const calmRef = useRef(calmMode); calmRef.current = calmMode;
  const dragRef = useRef<{ id: number; x: number; y: number; moved: boolean } | null>(null);
  const pointersRef = useRef(new Map<number, { x: number; y: number }>());
  const pinchRef = useRef<number | null>(null);
  const suppressClickUntilRef = useRef(0);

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
      for (const fr of frames) {
        const el = labelRefs.current.get(fr.id);
        if (!el) continue;
        let c = cacheRef.current.get(fr.id);
        if (!c) { c = { vis: false, x: NaN, y: NaN, r: -1, z: -1, op: '', tip: '' }; cacheRef.current.set(fr.id, c); }
        if (!fr.visible) {
          if (c.vis || Number.isNaN(c.x)) { el.style.visibility = 'hidden'; c.vis = false; c.x = 0; }
          continue;
        }
        const r = Math.round(clamp(fr.radius * 0.8, 26, 210) / 2) * 2;
        const x = Math.round((fr.x - r) * 2) / 2, y = Math.round((fr.y - r) * 2) / 2;
        const z = Math.max(1, 6000 - Math.round(fr.depth));
        const op = clamp(1.4 - fr.depth / 3400, 0.55, 1).toFixed(2);
        const tip = `${fr.y - r * 0.66 < 175 ? 'b' : 't'}${fr.x < 140 ? 'l' : fr.x > vw - 140 ? 'r' : 'c'}`;

        if (!c.vis) { el.style.visibility = 'visible'; c.vis = true; }
        if (c.r !== r) { el.style.width = el.style.height = `${r * 2}px`; el.style.setProperty('--plate-y', `${Math.round(r * 0.66 + 4)}px`); c.r = r; }
        if (c.x !== x || c.y !== y) { el.style.transform = `translate3d(${x}px, ${y}px, 0)`; c.x = x; c.y = y; }
        if (c.z !== z) { el.style.zIndex = String(z); c.z = z; }
        if (c.op !== op) { el.style.opacity = op; c.op = op; }
        if (c.tip !== tip) { el.dataset.tip = tip; c.tip = tip; }
      }
    };

    const engine = new UniverseEngine({ canvas, initialFocusId, calm: calmRef.current, onFrame: applyFrames });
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
        '0': () => void eng.resetView(calmRef.current),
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
      onDoubleClick={(e) => { if (interactiveRef.current && !(e.target as HTMLElement).closest('button')) void engineRef.current?.resetView(calmRef.current); }}
    >
      <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 h-full w-full transition-opacity duration-300" />
      <div className="universe-labels absolute inset-0" data-hidden={interactive ? 'false' : 'true'} aria-hidden={interactive ? undefined : true}>
        {NEBULA_LABELS.map((label) => {
          const textCls = ACCENT_UI[label.accent].text;
          return (
            <button
              key={label.id} type="button" data-nebula-id={label.id} tabIndex={interactive ? 0 : -1}
              ref={(el) => { if (el) labelRefs.current.set(label.id, el); else labelRefs.current.delete(label.id); }}
              aria-label={label.kind === 'core' ? `探索星系：${label.name}` : `探索项目星云：${label.name} · ${label.subtitle}`}
              onPointerEnter={() => engineRef.current?.setHovered(label.id)}
              onPointerLeave={() => engineRef.current?.setHovered(null)}
              onFocus={() => engineRef.current?.setHovered(label.id)}
              onBlur={() => engineRef.current?.setHovered(null)}
              onClick={(e) => { if (performance.now() < suppressClickUntilRef.current) e.preventDefault(); else selectRef.current(label.id); }}
              style={engineActive ? undefined : { left: `${label.xPct}%`, top: `${label.yPct}%`, width: 96, height: 96, transform: 'translate(-50%, -50%)' }}
              className="nebula-hit group/nebula absolute left-0 top-0 cursor-pointer rounded-full focus:outline-none"
            >
              <span aria-hidden="true" className="nebula-focus-ring" />
              <span className={`nebula-plate flex flex-col items-center rounded-xl border bg-[#040a1a]/62 px-2.5 py-1 text-center backdrop-blur-md transition-opacity ${HOVER_BORDER[label.accent]} ${dimmedSet.has(label.id) ? 'opacity-40' : 'opacity-100'}`}>
                <span className="flex items-center gap-1 font-mono text-[9.5px] leading-tight tracking-wider">
                  <span className={textCls}>{label.code}</span>
                  {label.kind === 'core' ? <Cpu className="h-2.5 w-2.5 text-emerald-300" aria-hidden="true" />
                    : label.isPublic ? <Sparkles className="h-2.5 w-2.5 text-emerald-300" aria-hidden="true" />
                      : <Lock className="h-2.5 w-2.5 text-violet-300/80" aria-hidden="true" />}
                </span>
                <span className="mt-0.5 max-w-[150px] truncate text-[11px] font-semibold leading-tight text-slate-50 sm:text-xs">{label.name}</span>
              </span>
              <span role="tooltip" className="nebula-tooltip">
                <span className="flex items-center justify-between gap-2">
                  <span className={`font-mono text-[10px] ${textCls}`}>{KIND_LABEL[label.kind]}</span>
                  {label.metric && <span className="truncate font-mono text-[10px] text-slate-300">{label.metric}</span>}
                </span>
                <span className="mt-1 line-clamp-2 block text-[11px] leading-relaxed text-slate-200">{label.subtitle}</span>
                <span className="mt-1 block font-mono text-[10px] text-emerald-300/90">点击 · 景深推进进入星云 →</span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
