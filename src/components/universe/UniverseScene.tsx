import { useEffect, useMemo, useRef, useState, type MutableRefObject, type PointerEvent as ReactPointerEvent } from 'react';
import { Cpu, Lock, Sparkles } from 'lucide-react';
import { CAPABILITIES_NEBULA } from '../../data/profile';
import { PROJECTS } from '../../data/projects';
import type { NebulaAccent, ProjectTrack } from '../../types/portfolio';
import type { SkyCameraState } from '../sky/types';
import { UniverseEngine, type NebulaScreenFrame } from './engine';
import { clamp } from './math';

interface NebulaLabel {
  id: string;
  code: string;
  name: string;
  subtitle: string;
  metric?: string;
  accent: NebulaAccent;
  kind: 'core' | 'flagship' | 'spotlight';
  isPublic: boolean;
  tracks: ProjectTrack[] | null;
  xPct: number;
  yPct: number;
}

const NEBULA_LABELS: NebulaLabel[] = [
  {
    id: CAPABILITIES_NEBULA.id,
    code: CAPABILITIES_NEBULA.code,
    name: CAPABILITIES_NEBULA.title,
    subtitle: CAPABILITIES_NEBULA.subtitle,
    metric: '8 大能力域 · 5 大星团',
    accent: CAPABILITIES_NEBULA.accent,
    kind: 'core',
    isPublic: true,
    tracks: null,
    xPct: CAPABILITIES_NEBULA.x,
    yPct: CAPABILITIES_NEBULA.y,
  },
  ...PROJECTS.map<NebulaLabel>((p) => ({
    id: p.slug,
    code: p.nebula.code,
    name: p.nebula.shortName,
    subtitle: p.subtitle,
    metric: p.metrics[0]?.value,
    accent: p.nebula.accent,
    kind: p.tier === 'flagship' ? 'flagship' : 'spotlight',
    isPublic: p.visibility === 'public',
    tracks: p.tracks,
    xPct: p.nebula.x,
    yPct: p.nebula.y,
  })),
];

const ACCENT_TEXT: Record<NebulaAccent, string> = {
  emerald: 'text-emerald-300',
  cyan: 'text-cyan-300',
  violet: 'text-violet-300',
  amber: 'text-amber-300',
  blue: 'text-sky-300',
};

const ACCENT_BORDER: Record<NebulaAccent, string> = {
  emerald: 'border-emerald-300/30 group-hover/nebula:border-emerald-300/70',
  cyan: 'border-cyan-300/30 group-hover/nebula:border-cyan-300/70',
  violet: 'border-violet-300/30 group-hover/nebula:border-violet-300/70',
  amber: 'border-amber-300/30 group-hover/nebula:border-amber-300/70',
  blue: 'border-sky-300/30 group-hover/nebula:border-sky-300/70',
};

const KIND_LABEL: Record<NebulaLabel['kind'], string> = {
  core: '核心能力星系',
  flagship: '旗舰星系',
  spotlight: '专题星云',
};

export interface UniverseSceneProps {
  engineRef: MutableRefObject<UniverseEngine | null>;
  cameraRef: MutableRefObject<SkyCameraState>;
  calmMode: boolean;
  activeTrack: 'all' | ProjectTrack;
  /** True only while the bird's-eye overview is idle (no overlay / transition) */
  interactive: boolean;
  initialFocusId: string | null;
  onSelectNebula: (id: string) => void;
}

function labelMatchesTrack(label: NebulaLabel, track: 'all' | ProjectTrack): boolean {
  if (track === 'all' || label.tracks === null) return true;
  return label.tracks.includes(track);
}

export function UniverseScene({
  engineRef,
  cameraRef,
  calmMode,
  activeTrack,
  interactive,
  initialFocusId,
  onSelectNebula,
}: UniverseSceneProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const labelRefs = useRef(new Map<string, HTMLButtonElement>());
  const [engineActive, setEngineActive] = useState(false);

  const interactiveRef = useRef(interactive);
  interactiveRef.current = interactive;
  const selectRef = useRef(onSelectNebula);
  selectRef.current = onSelectNebula;
  const calmRef = useRef(calmMode);
  calmRef.current = calmMode;

  const dragRef = useRef<{ id: number; x: number; y: number; moved: boolean } | null>(null);
  const pointersRef = useRef(new Map<number, { x: number; y: number }>());
  const pinchRef = useRef<number | null>(null);
  const suppressClickUntilRef = useRef(0);

  const dimmedIds = useMemo(
    () => NEBULA_LABELS.filter((l) => !labelMatchesTrack(l, activeTrack)).map((l) => l.id),
    [activeTrack],
  );

  // ---- Engine lifecycle (client only) ----
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const applyFrames = (frames: readonly NebulaScreenFrame[]) => {
      for (const fr of frames) {
        const el = labelRefs.current.get(fr.id);
        if (!el) continue;
        if (!fr.visible) {
          el.style.visibility = 'hidden';
          continue;
        }
        const r = clamp(fr.radius * 0.8, 26, 210);
        el.style.visibility = 'visible';
        el.style.width = `${(r * 2).toFixed(1)}px`;
        el.style.height = `${(r * 2).toFixed(1)}px`;
        el.style.transform = `translate3d(${(fr.x - r).toFixed(1)}px, ${(fr.y - r).toFixed(1)}px, 0)`;
        el.style.setProperty('--plate-y', `${(r * 0.66 + 4).toFixed(1)}px`);
        el.style.zIndex = String(Math.max(1, 6000 - Math.round(fr.depth)));
        el.style.opacity = clamp(1.4 - fr.depth / 3400, 0.55, 1).toFixed(2);
      }
    };

    let engine: UniverseEngine;
    try {
      engine = new UniverseEngine({
        canvas,
        initialFocusId,
        calm: calmRef.current,
        onFrame: applyFrames,
        onCamera: (pose) => {
          const cam = cameraRef.current;
          cam.panX = pose.yaw;
          cam.panY = pose.pitch - 0.98;
          cam.focalX = 0.5;
          cam.focalY = 0.5;
          cam.warpIntensity = 0;
          cam.zoom = 1;
        },
      });
    } catch {
      return;
    }

    engineRef.current = engine;
    setEngineActive(true);
    return () => {
      engine.destroy();
      if (engineRef.current === engine) engineRef.current = null;
    };
    // The engine is created exactly once; later prop changes are pushed imperatively below.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    engineRef.current?.setCalm(calmMode);
  }, [calmMode, engineRef, engineActive]);

  useEffect(() => {
    engineRef.current?.setDimmed(dimmedIds);
  }, [dimmedIds, engineRef, engineActive]);

  useEffect(() => {
    const engine = engineRef.current;
    if (!engine) return;
    engine.setInteractive(interactive);
    if (!interactive) engine.setHovered(null);
  }, [interactive, engineRef, engineActive]);

  // ---- Wheel zoom (non-passive so the page never scrolls) ----
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const onWheel = (e: WheelEvent) => {
      if (!interactiveRef.current) return;
      e.preventDefault();
      engineRef.current?.zoomBy(Math.exp(clamp(e.deltaY, -240, 240) * 0.0011));
    };
    section.addEventListener('wheel', onWheel, { passive: false });
    return () => section.removeEventListener('wheel', onWheel);
  }, [engineRef]);

  // ---- Keyboard orbit: arrows rotate, +/- zoom, 0 resets ----
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!interactiveRef.current) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) return;
      const engine = engineRef.current;
      if (!engine) return;
      switch (e.key) {
        case 'ArrowLeft':
          engine.nudge(0.14, 0);
          break;
        case 'ArrowRight':
          engine.nudge(-0.14, 0);
          break;
        case 'ArrowUp':
          engine.nudge(0, 0.08);
          break;
        case 'ArrowDown':
          engine.nudge(0, -0.08);
          break;
        case '+':
        case '=':
          engine.zoomBy(0.86);
          break;
        case '-':
        case '_':
          engine.zoomBy(1.16);
          break;
        case '0':
          void engine.resetView(calmRef.current);
          break;
        default:
          return;
      }
      e.preventDefault();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [engineRef]);

  // ---- Pointer drag (orbit), inertia release and two-finger pinch zoom ----
  const endPointer = (e: ReactPointerEvent<HTMLElement>) => {
    pointersRef.current.delete(e.pointerId);
    if (pointersRef.current.size < 2) pinchRef.current = null;
    const drag = dragRef.current;
    if (drag && drag.id === e.pointerId) {
      if (drag.moved) {
        engineRef.current?.endDrag();
        suppressClickUntilRef.current = performance.now() + 260;
        sectionRef.current?.classList.remove('is-dragging');
        if (sectionRef.current?.hasPointerCapture(e.pointerId)) {
          sectionRef.current.releasePointerCapture(e.pointerId);
        }
      }
      dragRef.current = null;
    }
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLElement>) => {
    if (!interactiveRef.current) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (pointersRef.current.size === 2) {
      const [a, b] = [...pointersRef.current.values()];
      pinchRef.current = Math.hypot(a.x - b.x, a.y - b.y);
      if (dragRef.current?.moved) engineRef.current?.endDrag();
      dragRef.current = null;
      return;
    }
    dragRef.current = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLElement>) => {
    const p = pointersRef.current.get(e.pointerId);
    if (!p) return;
    const prevX = p.x;
    const prevY = p.y;
    p.x = e.clientX;
    p.y = e.clientY;
    const engine = engineRef.current;
    if (!engine) return;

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
      if (!engine.beginDrag()) {
        dragRef.current = null;
        return;
      }
      drag.moved = true;
      sectionRef.current?.setPointerCapture(e.pointerId);
      sectionRef.current?.classList.add('is-dragging');
      engine.orbitBy(e.clientX - drag.x, e.clientY - drag.y);
      return;
    }
    engine.orbitBy(e.clientX - prevX, e.clientY - prevY);
  };

  return (
    <section
      ref={sectionRef}
      aria-label="可拖拽旋转视角的三维星云宇宙"
      aria-roledescription="三维星图"
      data-interactive={interactive ? 'true' : 'false'}
      className="universe-stage fixed inset-0 select-none overflow-hidden"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={endPointer}
      onPointerCancel={endPointer}
      onDoubleClick={(e) => {
        if (!interactiveRef.current) return;
        if ((e.target as HTMLElement).closest('button')) return;
        void engineRef.current?.resetView(calmRef.current);
      }}
    >
      <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 h-full w-full" />

      <div
        className="universe-labels absolute inset-0"
        data-hidden={interactive ? 'false' : 'true'}
        aria-hidden={interactive ? undefined : true}
      >
        {NEBULA_LABELS.map((label) => {
          const dimmed = dimmedIds.includes(label.id);
          return (
            <button
              key={label.id}
              ref={(el) => {
                if (el) labelRefs.current.set(label.id, el);
                else labelRefs.current.delete(label.id);
              }}
              type="button"
              data-nebula-id={label.id}
              tabIndex={interactive ? 0 : -1}
              aria-label={
                label.kind === 'core'
                  ? `探索星系：${label.name}`
                  : `探索项目星云：${label.name} · ${label.subtitle}`
              }
              onPointerEnter={() => engineRef.current?.setHovered(label.id)}
              onPointerLeave={() => engineRef.current?.setHovered(null)}
              onFocus={() => engineRef.current?.setHovered(label.id)}
              onBlur={() => engineRef.current?.setHovered(null)}
              onClick={(e) => {
                if (performance.now() < suppressClickUntilRef.current) {
                  e.preventDefault();
                  return;
                }
                selectRef.current(label.id);
              }}
              style={
                engineActive
                  ? { visibility: 'hidden' }
                  : {
                      left: `${label.xPct}%`,
                      top: `${label.yPct}%`,
                      width: 96,
                      height: 96,
                      transform: 'translate(-50%, -50%)',
                    }
              }
              className="nebula-hit group/nebula absolute left-0 top-0 cursor-pointer rounded-full focus:outline-none"
            >
              <span aria-hidden="true" className="nebula-focus-ring" />

              <span
                className={`nebula-plate flex flex-col items-center rounded-xl border bg-[#040a1a]/62 px-2.5 py-1 text-center backdrop-blur-md transition-opacity ${
                  ACCENT_BORDER[label.accent]
                } ${dimmed ? 'opacity-40' : 'opacity-100'}`}
              >
                <span className="flex items-center gap-1 font-mono text-[9.5px] leading-tight tracking-wider">
                  <span className={ACCENT_TEXT[label.accent]}>{label.code}</span>
                  {label.kind === 'core' ? (
                    <Cpu className="h-2.5 w-2.5 text-emerald-300" aria-hidden="true" />
                  ) : label.isPublic ? (
                    <Sparkles className="h-2.5 w-2.5 text-emerald-300" aria-hidden="true" />
                  ) : (
                    <Lock className="h-2.5 w-2.5 text-violet-300/80" aria-hidden="true" />
                  )}
                </span>
                <span className="mt-0.5 max-w-[150px] truncate text-[11px] font-semibold leading-tight text-slate-50 sm:text-xs">
                  {label.name}
                </span>
              </span>

              <span role="tooltip" className="nebula-tooltip">
                <span className="flex items-center justify-between gap-2">
                  <span className={`font-mono text-[10px] ${ACCENT_TEXT[label.accent]}`}>
                    {KIND_LABEL[label.kind]}
                  </span>
                  {label.metric && (
                    <span className="truncate font-mono text-[10px] text-slate-300">{label.metric}</span>
                  )}
                </span>
                <span className="mt-1 line-clamp-2 block text-[11px] leading-relaxed text-slate-200">
                  {label.subtitle}
                </span>
                <span className="mt-1 block font-mono text-[10px] text-emerald-300/90">
                  点击 · 景深推进进入星云 →
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
