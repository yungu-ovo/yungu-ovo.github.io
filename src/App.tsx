import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SpatialHud } from './components/hud/SpatialHud';
import { CosmicBackground } from './components/sky/CosmicBackground';
import { CosmicToast, usePresence, useToast } from './components/ui';
import type { UniverseEngine } from './components/universe/engine';
import { UniverseScene } from './components/universe/UniverseScene';
import { CAPABILITIES_NEBULA } from './data/profile';
import { getProjectBySlug, PROJECTS } from './data/projects';
import type { TrackFilter } from './data/tracks';
import { isCoarsePointer, viewportClass } from './utils/platform';
import { readExploredIds, trackUxEvent, writeExploredIds } from './utils/uxTelemetry';

const loadCapabilities = () => import('./components/capabilities/CapabilitiesOverlay').then((m) => ({ default: m.CapabilitiesOverlay }));
const loadProjectModal = () => import('./components/project/ProjectModal').then((m) => ({ default: m.ProjectModal }));
const loadSiteEngModal = () => import('./components/project/SiteEngineeringModal').then((m) => ({ default: m.SiteEngineeringModal }));
const loadDirectory = () => import('./components/directory/StarfieldDirectory').then((m) => ({ default: m.StarfieldDirectory }));
const loadUxInspector = () => import('./components/dev/UxInspector').then((m) => ({ default: m.UxInspector }));
const CapabilitiesOverlay = lazy(loadCapabilities);
const ProjectModal = lazy(loadProjectModal);
const SiteEngineeringModal = lazy(loadSiteEngModal);
const StarfieldDirectory = lazy(loadDirectory);
const UxInspector = lazy(loadUxInspector);

export type ActiveView =
  | { kind: 'starfield' }
  | { kind: 'capabilities'; focusCapabilityId?: string | null }
  | { kind: 'project'; slug: string };

/** How the overlay content changes during an overlay → overlay swap. */
export type SwapDirection = 'none' | 'next' | 'prev' | 'cross';

/** Navigation source, recorded for funnel analysis (`project_step.via`). */
export type NavVia = 'nebula' | 'hud' | 'directory' | 'chip' | 'arrow-next' | 'arrow-prev' | 'button-next' | 'button-prev' | 'recommend' | 'history';

const CONCEAL_MS = 220;
const MODAL_EXIT_MS = 160;

export function resolveHashView(hash: string): ActiveView {
  const m = hash.match(/^#project\/([a-z0-9-]+)$/i);
  if (m) {
    const slug = m[1].toLowerCase();
    if (getProjectBySlug(slug)) return { kind: 'project', slug };
  }
  return hash.toLowerCase() === '#capabilities' ? { kind: 'capabilities', focusCapabilityId: null } : { kind: 'starfield' };
}

const nebulaIdOf = (v: ActiveView) => (v.kind === 'capabilities' ? CAPABILITIES_NEBULA.id : v.kind === 'project' ? v.slug : null);
const labelOfView = (v: ActiveView) =>
  v.kind === 'capabilities'
    ? CAPABILITIES_NEBULA.title
    : v.kind === 'project'
      ? (getProjectBySlug(v.slug)?.nebula.shortName ?? null)
      : null;

const sameView = (a: ActiveView, b: ActiveView) =>
  a.kind === b.kind &&
  (a.kind !== 'project' || (b.kind === 'project' && a.slug === b.slug)) &&
  (a.kind !== 'capabilities' || (b.kind === 'capabilities' && (a.focusCapabilityId ?? null) === (b.focusCapabilityId ?? null)));

/**
 * Decides the in-place swap animation. Pure so it can be unit-tested.
 * Starfield ↔ overlay always uses the cinematic flight; only overlay → overlay swaps in place.
 */
export function resolveSwapDirection(from: ActiveView, to: ActiveView, via?: NavVia): SwapDirection {
  if (from.kind === 'starfield' || to.kind === 'starfield') return 'none';
  if (from.kind === 'project' && to.kind === 'project') return via === 'arrow-prev' || via === 'button-prev' ? 'prev' : 'next';
  return 'cross';
}

const hashOf = (v: ActiveView) => (v.kind === 'capabilities' ? '#capabilities' : v.kind === 'project' ? `#project/${v.slug}` : '');

export function App() {
  const [initialView] = useState<ActiveView>(() => (typeof window !== 'undefined' ? resolveHashView(window.location.hash) : { kind: 'starfield' }));
  const [activeView, setActiveView] = useState<ActiveView>(initialView);
  const [presentedView, setPresentedState] = useState<ActiveView>(initialView);
  const [overlayPhase, setOverlayPhase] = useState<'reveal' | 'conceal' | 'swap'>('reveal');
  const [swapDir, setSwapDir] = useState<SwapDirection>('none');
  const [transitioning, setTransitioning] = useState(false);
  const [flightTargetName, setFlightTargetName] = useState<string | null>(null);
  const [activeTrack, setActiveTrack] = useState<TrackFilter>('all');
  const [calmMode, setCalmMode] = useState(() => (typeof window !== 'undefined' ? window.matchMedia('(prefers-reduced-motion: reduce)').matches : false));
  const [siteEngOpen, setSiteEngOpen] = useState(false);
  const [directoryOpen, setDirectoryOpen] = useState(false);
  const [viewMoved, setViewMoved] = useState(false);
  const [exploredList, setExploredList] = useState<string[]>(() => {
    const base = readExploredIds();
    const initId = nebulaIdOf(initialView);
    return initId && !base.includes(initId) ? [...base, initId] : base;
  });
  const { toast, showToast } = useToast();

  const directoryPresence = usePresence(directoryOpen, calmMode ? 0 : MODAL_EXIT_MS);
  const siteEngPresence = usePresence(siteEngOpen, calmMode ? 0 : MODAL_EXIT_MS);

  const { maintainerMode, uxInspector } = useMemo(() => {
    const params = typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : new URLSearchParams();
    return { maintainerMode: import.meta.env.DEV || params.get('slots') === '1', uxInspector: params.get('ux') === '1' };
  }, []);
  const exploredIds = useMemo(() => new Set(exploredList), [exploredList]);
  const exploredProjectCount = useMemo(() => PROJECTS.filter((p) => exploredIds.has(p.slug)).length, [exploredIds]);

  const engineRef = useRef<UniverseEngine | null>(null);
  const activeRef = useRef(initialView);
  const presentedRef = useRef(initialView);
  const navTokenRef = useRef(0);
  const concealTimerRef = useRef(0);
  const transitioningRef = useRef(false);
  const firstNebulaRef = useRef(initialView.kind !== 'starfield');
  const sessionStartedRef = useRef(false);
  const dwellRef = useRef<{ id: string; t: number } | null>(null);
  const calmRef = useRef(calmMode);
  calmRef.current = calmMode;

  useEffect(() => () => window.clearTimeout(concealTimerRef.current), []);

  // Session start beacon (once, StrictMode-safe)
  useEffect(() => {
    if (sessionStartedRef.current) return;
    sessionStartedRef.current = true;
    trackUxEvent('session_start', { viewport: viewportClass(), coarse: isCoarsePointer(), calm: calmRef.current, deepLink: initialView.kind !== 'starfield' });
  }, [initialView.kind]);

  // Idle-time prefetch of overlay chunks: the panel is always ready before the flight lands
  useEffect(() => {
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number; cancelIdleCallback?: (h: number) => void };
    const run = () => { void loadProjectModal(); void loadCapabilities(); void loadDirectory(); };
    if (w.requestIdleCallback) {
      const h = w.requestIdleCallback(run, { timeout: 2500 });
      return () => w.cancelIdleCallback?.(h);
    }
    const t = window.setTimeout(run, 1200);
    return () => window.clearTimeout(t);
  }, []);

  // Panel dwell time (how long each overlay is actually read)
  useEffect(() => {
    const id = nebulaIdOf(presentedView);
    const now = performance.now();
    const prev = dwellRef.current;
    if (prev && prev.id !== id) trackUxEvent('panel_dwell', { id: prev.id, ms: Math.round(now - prev.t) });
    if (!prev || prev.id !== id) dwellRef.current = id ? { id, t: now } : null;
  }, [presentedView]);

  const markExplored = useCallback((id: string | null) => {
    if (!id) return;
    setExploredList((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id];
      writeExploredIds(next);
      return next;
    });
  }, []);

  const setPresented = useCallback((view: ActiveView) => {
    presentedRef.current = view;
    setPresentedState(view);
  }, []);

  const commitTargetMeta = useCallback((target: ActiveView, fromHistory: boolean, via?: NavVia) => {
    activeRef.current = target;
    setActiveView(target);
    if (!fromHistory) {
      const targetHash = hashOf(target);
      if (targetHash !== window.location.hash) {
        window.history.pushState(null, '', targetHash || `${window.location.pathname}${window.location.search}`);
      }
    }
    const id = nebulaIdOf(target);
    if (id) {
      markExplored(id);
      trackUxEvent('nebula_open', { id, kind: target.kind, via: via ?? 'unknown' });
      if (!firstNebulaRef.current) {
        firstNebulaRef.current = true;
        trackUxEvent('first_nebula', { ms: Math.round(performance.now()), id });
      }
      if (target.kind === 'project' && via) trackUxEvent('project_step', { via, slug: id });
    }
  }, [markExplored]);

  const navigate = useCallback(async (target: ActiveView, opts: { fromHistory?: boolean; via?: NavVia } = {}) => {
    const fromHistory = Boolean(opts.fromHistory);
    if (sameView(target, activeRef.current) && sameView(target, presentedRef.current)) return;

    // Same overlay, different focus capability → just refocus
    if (target.kind === 'capabilities' && activeRef.current.kind === 'capabilities' && presentedRef.current.kind === 'capabilities' && !transitioningRef.current) {
      activeRef.current = target; setActiveView(target); setPresented(target);
      return;
    }

    setDirectoryOpen(false);
    if (target.kind === 'capabilities') void loadCapabilities();
    else if (target.kind === 'project') void loadProjectModal();

    const token = ++navTokenRef.current;
    window.clearTimeout(concealTimerRef.current);
    const calm = calmRef.current;
    const engine = engineRef.current;
    const from = presentedRef.current;

    // ── Overlay → overlay: swap in place, zero wait. Camera re-targets behind the blurred backdrop.
    if (from.kind !== 'starfield' && target.kind !== 'starfield' && !transitioningRef.current && activeRef.current.kind !== 'starfield') {
      commitTargetMeta(target, fromHistory, opts.via);
      setSwapDir(calm ? 'none' : resolveSwapDirection(from, target, opts.via));
      setOverlayPhase('swap');
      setPresented(target);
      const id = nebulaIdOf(target);
      if (engine && id) void engine.flyTo(id, calm);
      return;
    }

    // ── Starfield ↔ overlay: cinematic flight
    commitTargetMeta(target, fromHistory, opts.via);
    setSwapDir('none');
    transitioningRef.current = true;
    setTransitioning(true);
    setFlightTargetName(labelOfView(target));

    const hadOverlay = from.kind !== 'starfield';
    if (hadOverlay) setOverlayPhase('conceal');

    let revealed = false;
    const commitTarget = () => {
      if (revealed || token !== navTokenRef.current) return;
      revealed = true;
      setFlightTargetName(null);
      setOverlayPhase('reveal');
      setPresented(target);
      transitioningRef.current = false;
      setTransitioning(false);
    };
    const onReveal = () => {
      if (token === navTokenRef.current && presentedRef.current.kind === 'starfield') commitTarget();
    };

    const id = nebulaIdOf(target);
    // Reveal overlaps the final deceleration of the flight for a zero-lag cinematic feel
    const flight = engine
      ? (id
          ? engine.flyTo(id, calm, { revealAt: calm ? 1 : 0.62, onReveal })
          : engine.flyHome(calm, { revealAt: calm ? 1 : 0.52, onReveal }))
      : Promise.resolve(true);

    if (hadOverlay) {
      if (!calm) {
        await new Promise<void>((r) => { concealTimerRef.current = window.setTimeout(r, CONCEAL_MS); });
        if (token !== navTokenRef.current) return;
      }
      setPresented({ kind: 'starfield' });
    }

    await flight;
    if (token !== navTokenRef.current) return;
    commitTarget();
  }, [setPresented, commitTargetMeta]);

  const openNebula = useCallback((id: string) => {
    if (id === CAPABILITIES_NEBULA.id) void navigate({ kind: 'capabilities', focusCapabilityId: null }, { via: 'nebula' });
    else if (getProjectBySlug(id)) void navigate({ kind: 'project', slug: id }, { via: 'nebula' });
  }, [navigate]);

  const prefetchNebula = useCallback((id: string) => {
    if (id === CAPABILITIES_NEBULA.id) void loadCapabilities();
    else void loadProjectModal();
  }, []);

  const returnHome = useCallback(() => void navigate({ kind: 'starfield' }), [navigate]);

  const cancelFlight = useCallback(() => {
    trackUxEvent('flight_interrupt', { source: 'cancel-button' });
    returnHome();
  }, [returnHome]);

  const openDirectory = useCallback(() => {
    void loadDirectory();
    setDirectoryOpen(true);
    trackUxEvent('directory_open', { track: activeTrack });
  }, [activeTrack]);

  const openSiteEngineering = useCallback(() => { void loadSiteEngModal(); setSiteEngOpen(true); }, []);
  const openCapabilities = useCallback((capabilityId?: string | null, via: NavVia = 'hud') => {
    void navigate({ kind: 'capabilities', focusCapabilityId: capabilityId ?? null }, { via });
  }, [navigate]);
  const openProject = useCallback((slug: string, via: NavVia) => void navigate({ kind: 'project', slug }, { via }), [navigate]);

  useEffect(() => {
    const onUrl = () => void navigate(resolveHashView(window.location.hash), { fromHistory: true, via: 'history' });
    window.addEventListener('popstate', onUrl);
    window.addEventListener('hashchange', onUrl);
    return () => { window.removeEventListener('popstate', onUrl); window.removeEventListener('hashchange', onUrl); };
  }, [navigate]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      const target = e.target as HTMLElement | null;
      const inInput = Boolean(target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable));

      // Cmd/Ctrl+K anywhere, or '/' on the starfield, toggles the Starfield Directory
      if (((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') || (!inInput && e.key === '/' && !siteEngOpen && presentedRef.current.kind === 'starfield')) {
        e.preventDefault();
        if (directoryOpen) setDirectoryOpen(false);
        else openDirectory();
        return;
      }

      if (e.key !== 'Escape') return;
      if (siteEngOpen) { setSiteEngOpen(false); return; }
      if (directoryOpen) { setDirectoryOpen(false); return; }
      // Escape always works — even mid-flight — so users are never trapped during warp
      if (activeRef.current.kind !== 'starfield') {
        if (transitioningRef.current) trackUxEvent('flight_interrupt', { source: 'escape' });
        returnHome();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [siteEngOpen, directoryOpen, openDirectory, returnHome]);

  const presentedProject = useMemo(() => (presentedView.kind === 'project' ? getProjectBySlug(presentedView.slug) ?? null : null), [presentedView]);
  const slotStats = useMemo(() => {
    const all = PROJECTS.flatMap((p) => p.screenshots);
    return { ready: all.filter((s) => Boolean(s.src)).length, total: all.length };
  }, []);

  const overlayOpen = presentedView.kind !== 'starfield' || siteEngOpen || directoryOpen;
  const sceneInteractive = presentedView.kind === 'starfield' && activeView.kind === 'starfield' && !transitioning && !siteEngOpen && !directoryOpen;

  const handleTrackChange = useCallback((track: TrackFilter) => {
    setActiveTrack(track);
    trackUxEvent('track_filter', { track });
  }, []);

  const handleResetView = useCallback(() => {
    void engineRef.current?.resetView(calmRef.current);
    trackUxEvent('view_reset', { source: 'hud' });
    showToast('已重置至默认俯瞰星空视角', 'info');
  }, [showToast]);

  const handleToggleCalm = useCallback(() => {
    setCalmMode((v) => {
      const next = !v;
      trackUxEvent('calm_toggle', { calm: next });
      return next;
    });
  }, []);

  const stageClass = overlayPhase === 'conceal' ? 'is-concealing' : overlayPhase === 'swap' ? 'is-swapping' : 'is-revealing';

  return (
    <div data-calm={calmMode ? 'true' : 'false'} className="relative min-h-dvh text-slate-100">
      <CosmicBackground />
      <SpatialHud
        activeTrack={activeTrack} onTrackChange={handleTrackChange} calmMode={calmMode} onToggleCalmMode={handleToggleCalm}
        maintainerMode={maintainerMode} slotStats={slotStats}
        canResetView={sceneInteractive && viewMoved}
        overlayOpen={overlayOpen}
        flightTargetName={transitioning ? flightTargetName : null}
        exploredCount={exploredProjectCount}
        totalProjects={PROJECTS.length}
        onResetView={handleResetView}
        onCancelFlight={cancelFlight}
        onOpenCapabilities={() => openCapabilities(null, 'hud')}
        onOpenDirectory={openDirectory}
        onOpenSiteEngineering={openSiteEngineering}
        onCopied={showToast}
      />
      <main className="relative z-10">
        <UniverseScene
          engineRef={engineRef} calmMode={calmMode} activeTrack={activeTrack} interactive={sceneInteractive}
          initialFocusId={nebulaIdOf(initialView)} exploredIds={exploredIds}
          onSelectNebula={openNebula} onPrefetchNebula={prefetchNebula} onViewMovedChange={setViewMoved}
          onResetNotice={() => showToast('已重置至默认俯瞰星空视角', 'info')}
        />
      </main>
      <div className={`depth-stage ${stageClass}`} data-swap={swapDir}>
        <Suspense fallback={null}>
          {presentedView.kind === 'capabilities' && (
            <CapabilitiesOverlay
              open={true} focusCapabilityId={presentedView.focusCapabilityId}
              initialDomain={activeTrack} calmMode={calmMode} exploredIds={exploredIds}
              onClose={returnHome} onOpenProject={(slug) => openProject(slug, 'chip')}
              onOpenSiteEngineering={openSiteEngineering}
              onCopied={showToast}
            />
          )}
          {presentedProject && (
            <ProjectModal
              project={presentedProject} maintainerMode={maintainerMode} activeTrack={activeTrack}
              exploredIds={exploredIds} swapDir={swapDir} calmMode={calmMode}
              onClose={returnHome}
              onSelectProject={openProject}
              onOpenCapabilities={(capabilityId) => openCapabilities(capabilityId, 'chip')}
              onCopied={showToast}
            />
          )}
        </Suspense>
      </div>
      <Suspense fallback={null}>
        {directoryPresence.mounted && (
          <StarfieldDirectory
            open={directoryOpen} state={directoryPresence.state} calmMode={calmMode}
            activeTrack={activeTrack} exploredIds={exploredIds}
            onTrackChange={handleTrackChange} onClose={() => setDirectoryOpen(false)}
            onSelectProject={(slug) => openProject(slug, 'directory')}
            onOpenCapabilities={() => openCapabilities(null, 'directory')}
          />
        )}
      </Suspense>
      <Suspense fallback={null}>
        {siteEngPresence.mounted && <SiteEngineeringModal state={siteEngPresence.state} onClose={() => setSiteEngOpen(false)} />}
      </Suspense>
      {uxInspector && <Suspense fallback={null}><UxInspector /></Suspense>}
      <CosmicToast toast={toast} />
    </div>
  );
}

export default App;
