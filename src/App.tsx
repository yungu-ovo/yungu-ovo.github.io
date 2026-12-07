import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CapabilitiesOverlay } from './components/capabilities/CapabilitiesOverlay';
import { SpatialHud } from './components/hud/SpatialHud';
import { ProjectModal } from './components/project/ProjectModal';
import { SiteEngineeringModal } from './components/project/SiteEngineeringModal';
import { CosmicBackground } from './components/sky/CosmicBackground';
import { DEFAULT_SKY_CAMERA_STATE, type SkyCameraState } from './components/sky/types';
import type { UniverseEngine } from './components/universe/engine';
import { UniverseScene } from './components/universe/UniverseScene';
import { CAPABILITIES_NEBULA } from './data/profile';
import { getProjectBySlug, PROJECTS } from './data/projects';
import type { ProjectTrack } from './types/portfolio';

type ActiveView =
  | { kind: 'starfield' }
  | { kind: 'capabilities'; focusCapabilityId?: string | null }
  | { kind: 'project'; slug: string };

/** Duration of the depth-of-field conceal animation of an open nebula panel */
const CONCEAL_MS = 420;

function resolveInitialView(hash: string): ActiveView {
  const projectMatch = hash.match(/^#project\/([a-z0-9-]+)$/i);
  if (projectMatch) {
    const slug = projectMatch[1];
    if (getProjectBySlug(slug)) {
      return { kind: 'project', slug };
    }
  }
  if (hash === '#capabilities') {
    return { kind: 'capabilities', focusCapabilityId: null };
  }
  return { kind: 'starfield' };
}

function detectMaintainerMode(): boolean {
  if (import.meta.env.DEV) return true;
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('slots') === '1';
}

function getTargetHash(view: ActiveView): string {
  if (view.kind === 'capabilities') return '#capabilities';
  if (view.kind === 'project') return `#project/${view.slug}`;
  return '';
}

function nebulaIdOf(view: ActiveView): string | null {
  if (view.kind === 'capabilities') return CAPABILITIES_NEBULA.id;
  if (view.kind === 'project') return view.slug;
  return null;
}

function sameView(a: ActiveView, b: ActiveView): boolean {
  if (a.kind !== b.kind) return false;
  if (a.kind === 'project' && b.kind === 'project') return a.slug === b.slug;
  if (a.kind === 'capabilities' && b.kind === 'capabilities') {
    return (a.focusCapabilityId ?? null) === (b.focusCapabilityId ?? null);
  }
  return true;
}

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

export function App() {
  const [initialView] = useState<ActiveView>(() =>
    typeof window !== 'undefined' ? resolveInitialView(window.location.hash) : { kind: 'starfield' },
  );

  /** Logical destination (drives URL hash) */
  const [activeView, setActiveView] = useState<ActiveView>(initialView);
  /** Nebula panel currently mounted on screen (lags behind during camera flights) */
  const [presentedView, setPresentedViewState] = useState<ActiveView>(initialView);
  const [overlayPhase, setOverlayPhase] = useState<'reveal' | 'conceal'>('reveal');
  const [transitioning, setTransitioning] = useState(false);
  const [activeTrack, setActiveTrack] = useState<'all' | ProjectTrack>('all');
  const [calmMode, setCalmMode] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false,
  );
  const [siteEngOpen, setSiteEngOpen] = useState(false);

  const maintainerMode = useMemo(() => detectMaintainerMode(), []);

  const engineRef = useRef<UniverseEngine | null>(null);
  const cameraRef = useRef<SkyCameraState>({ ...DEFAULT_SKY_CAMERA_STATE });
  const activeRef = useRef<ActiveView>(initialView);
  const presentedRef = useRef<ActiveView>(initialView);
  const navTokenRef = useRef(0);
  const transitioningRef = useRef(false);
  const calmRef = useRef(calmMode);
  calmRef.current = calmMode;

  const setPresented = useCallback((view: ActiveView) => {
    presentedRef.current = view;
    setPresentedViewState(view);
  }, []);

  const syncHash = useCallback((view: ActiveView) => {
    const targetHash = getTargetHash(view);
    if (targetHash) {
      if (window.location.hash !== targetHash) window.history.pushState(null, '', targetHash);
    } else if (window.location.hash) {
      window.history.replaceState(null, '', `${window.location.pathname}${window.location.search}`);
    }
  }, []);

  /**
   * Unified nebula navigation:
   * 1. the open panel (if any) conceals with a depth blur,
   * 2. the camera slowly dollies between galaxies while depth-of-field
   *    re-focuses on the destination,
   * 3. the destination panel reveals out of the focused nebula.
   */
  const navigate = useCallback(
    async (target: ActiveView, opts: { fromHash?: boolean } = {}) => {
      if (sameView(target, activeRef.current) && sameView(target, presentedRef.current)) return;

      const token = ++navTokenRef.current;
      activeRef.current = target;
      setActiveView(target);
      if (!opts.fromHash) syncHash(target);

      transitioningRef.current = true;
      setTransitioning(true);

      const calm = calmRef.current;
      const hadOverlay = presentedRef.current.kind !== 'starfield';
      if (hadOverlay) setOverlayPhase('conceal');

      const engine = engineRef.current;
      const nebulaId = nebulaIdOf(target);
      const flight: Promise<boolean> = engine
        ? nebulaId
          ? engine.flyTo(nebulaId, calm)
          : engine.flyHome(calm)
        : Promise.resolve(true);

      if (hadOverlay) {
        await wait(calm ? 0 : CONCEAL_MS);
        if (token !== navTokenRef.current) return;
        setPresented({ kind: 'starfield' });
      }

      await flight;
      if (token !== navTokenRef.current) return;

      setOverlayPhase('reveal');
      setPresented(target);
      transitioningRef.current = false;
      setTransitioning(false);
    },
    [setPresented, syncHash],
  );

  const openNebula = useCallback(
    (id: string) => {
      if (id === CAPABILITIES_NEBULA.id) {
        void navigate({ kind: 'capabilities', focusCapabilityId: null });
      } else if (getProjectBySlug(id)) {
        void navigate({ kind: 'project', slug: id });
      }
    },
    [navigate],
  );

  const returnToStarfield = useCallback(() => {
    void navigate({ kind: 'starfield' });
  }, [navigate]);

  // Browser back/forward & manual hash edits (#project/<slug>, #capabilities)
  useEffect(() => {
    const onHashChange = () => {
      void navigate(resolveInitialView(window.location.hash), { fromHash: true });
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [navigate]);

  // Centralized Escape precedence: SiteEngineeringModal -> (ignore mid-flight) -> nebula panel
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (siteEngOpen) {
        setSiteEngOpen(false);
        return;
      }
      if (transitioningRef.current) return;
      if (activeRef.current.kind !== 'starfield') {
        returnToStarfield();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [siteEngOpen, returnToStarfield]);

  const presentedProject = useMemo(
    () => (presentedView.kind === 'project' ? getProjectBySlug(presentedView.slug) ?? null : null),
    [presentedView],
  );

  const slotStats = useMemo(() => {
    const allSlots = PROJECTS.flatMap((p) => p.screenshots);
    const ready = allSlots.filter((s) => Boolean(s.src)).length;
    return { ready, total: allSlots.length };
  }, []);

  const sceneInteractive =
    presentedView.kind === 'starfield' && activeView.kind === 'starfield' && !transitioning && !siteEngOpen;

  return (
    <div data-calm={calmMode ? 'true' : 'false'} className="relative min-h-dvh text-slate-100">
      {/* Distant orbit-aware WebGL sky dome (Milky Way band & colorful nebula clouds) */}
      <CosmicBackground calmMode={calmMode} cameraRef={cameraRef} />

      {/* Lightweight Spatial HUD */}
      <SpatialHud
        activeTrack={activeTrack}
        onTrackChange={setActiveTrack}
        calmMode={calmMode}
        onToggleCalmMode={() => setCalmMode((v) => !v)}
        maintainerMode={maintainerMode}
        slotStats={slotStats}
        canResetView={sceneInteractive}
        onResetView={() => {
          void engineRef.current?.resetView(calmRef.current);
        }}
        onOpenCapabilities={() => void navigate({ kind: 'capabilities', focusCapabilityId: null })}
        onOpenSiteEngineering={() => setSiteEngOpen(true)}
      />

      {/* Explorable 3D universe: drag to orbit, wheel / pinch to zoom, click a nebula to dive in */}
      <main className="relative z-10">
        <UniverseScene
          engineRef={engineRef}
          cameraRef={cameraRef}
          calmMode={calmMode}
          activeTrack={activeTrack}
          interactive={sceneInteractive}
          initialFocusId={nebulaIdOf(initialView)}
          onSelectNebula={openNebula}
        />
      </main>

      {/* Nebula panels reveal out of / conceal into the focused galaxy (depth-of-field) */}
      <div className={`depth-stage ${overlayPhase === 'conceal' ? 'is-concealing' : 'is-revealing'}`}>
        <CapabilitiesOverlay
          open={presentedView.kind === 'capabilities'}
          focusCapabilityId={
            presentedView.kind === 'capabilities' ? presentedView.focusCapabilityId : null
          }
          calmMode={calmMode}
          onClose={returnToStarfield}
          onOpenProject={(slug) => void navigate({ kind: 'project', slug })}
          onOpenSiteEngineering={() => setSiteEngOpen(true)}
        />

        <ProjectModal
          project={presentedProject}
          maintainerMode={maintainerMode}
          onClose={returnToStarfield}
          onSelectProject={(slug) => void navigate({ kind: 'project', slug })}
          onOpenCapabilities={(capabilityId) =>
            void navigate({ kind: 'capabilities', focusCapabilityId: capabilityId ?? null })
          }
        />
      </div>

      {/* Meta-Engineering Modal (z-[60]) */}
      <SiteEngineeringModal open={siteEngOpen} onClose={() => setSiteEngOpen(false)} />
    </div>
  );
}

export default App;
