import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SpatialHud } from './components/hud/SpatialHud';
import { CosmicBackground } from './components/sky/CosmicBackground';
import { CosmicToast, useToast } from './components/ui';
import type { UniverseEngine } from './components/universe/engine';
import { UniverseScene } from './components/universe/UniverseScene';
import { CAPABILITIES_NEBULA } from './data/profile';
import { getProjectBySlug, PROJECTS } from './data/projects';
import type { ProjectTrack } from './types/portfolio';
import { readExploredIds, trackUxEvent, writeExploredIds } from './utils/uxTelemetry';

const loadCapabilities = () => import('./components/capabilities/CapabilitiesOverlay').then((m) => ({ default: m.CapabilitiesOverlay }));
const loadProjectModal = () => import('./components/project/ProjectModal').then((m) => ({ default: m.ProjectModal }));
const loadSiteEngModal = () => import('./components/project/SiteEngineeringModal').then((m) => ({ default: m.SiteEngineeringModal }));
const loadDirectory = () => import('./components/directory/StarfieldDirectory').then((m) => ({ default: m.StarfieldDirectory }));
const CapabilitiesOverlay = lazy(loadCapabilities);
const ProjectModal = lazy(loadProjectModal);
const SiteEngineeringModal = lazy(loadSiteEngModal);
const StarfieldDirectory = lazy(loadDirectory);

export type ActiveView =
  | { kind: 'starfield' }
  | { kind: 'capabilities'; focusCapabilityId?: string | null }
  | { kind: 'project'; slug: string };

const CONCEAL_MS = 220;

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

export function App() {
  const [initialView] = useState<ActiveView>(() => (typeof window !== 'undefined' ? resolveHashView(window.location.hash) : { kind: 'starfield' }));
  const [activeView, setActiveView] = useState<ActiveView>(initialView);
  const [presentedView, setPresentedState] = useState<ActiveView>(initialView);
  const [overlayPhase, setOverlayPhase] = useState<'reveal' | 'conceal'>('reveal');
  const [transitioning, setTransitioning] = useState(false);
  const [flightTargetName, setFlightTargetName] = useState<string | null>(null);
  const [activeTrack, setActiveTrack] = useState<'all' | ProjectTrack>('all');
  const [calmMode, setCalmMode] = useState(() => (typeof window !== 'undefined' ? window.matchMedia('(prefers-reduced-motion: reduce)').matches : false));
  const [siteEngOpen, setSiteEngOpen] = useState(false);
  const [directoryOpen, setDirectoryOpen] = useState(false);
  const [viewMoved, setViewMoved] = useState(false);
  const [exploredList, setExploredList] = useState<string[]>(() => {
    const base = readExploredIds();
    const initId = nebulaIdOf(initialView);
    return initId && !base.includes(initId) ? [...base, initId] : base;
  });
  const { toastMessage, showToast } = useToast();

  const maintainerMode = useMemo(
    () => import.meta.env.DEV || (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('slots') === '1'),
    [],
  );
  const exploredIds = useMemo(() => new Set(exploredList), [exploredList]);
  const exploredProjectCount = useMemo(
    () => PROJECTS.filter((p) => exploredIds.has(p.slug)).length,
    [exploredIds],
  );

  const engineRef = useRef<UniverseEngine | null>(null);
  const activeRef = useRef(initialView);
  const presentedRef = useRef(initialView);
  const navTokenRef = useRef(0);
  const concealTimerRef = useRef(0);
  const transitioningRef = useRef(false);
  const calmRef = useRef(calmMode);
  calmRef.current = calmMode;

  useEffect(() => () => window.clearTimeout(concealTimerRef.current), []);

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

  const navigate = useCallback(async (target: ActiveView, fromHistory = false) => {
    if (sameView(target, activeRef.current) && sameView(target, presentedRef.current)) return;

    if (target.kind === 'capabilities' && activeRef.current.kind === 'capabilities' && presentedRef.current.kind === 'capabilities' && !transitioningRef.current) {
      activeRef.current = target; setActiveView(target); setPresented(target);
      return;
    }

    setDirectoryOpen(false);

    if (target.kind === 'capabilities') void loadCapabilities();
    else if (target.kind === 'project') void loadProjectModal();

    const token = ++navTokenRef.current;
    window.clearTimeout(concealTimerRef.current);
    activeRef.current = target;
    setActiveView(target);
    if (!fromHistory) {
      const targetHash = target.kind === 'capabilities' ? '#capabilities' : target.kind === 'project' ? `#project/${target.slug}` : '';
      if (targetHash !== window.location.hash) {
        window.history.pushState(null, '', targetHash || `${window.location.pathname}${window.location.search}`);
      }
    }

    const id = nebulaIdOf(target);
    if (id) {
      markExplored(id);
      trackUxEvent('nebula_open', { id, kind: target.kind });
    }

    transitioningRef.current = true;
    setTransitioning(true);
    setFlightTargetName(labelOfView(target));

    const calm = calmRef.current;
    const hadOverlay = presentedRef.current.kind !== 'starfield';
    if (hadOverlay) setOverlayPhase('conceal');

    let earlyRevealed = false;
    const commitTarget = () => {
      if (earlyRevealed || token !== navTokenRef.current) return;
      earlyRevealed = true;
      setFlightTargetName(null);
      setOverlayPhase('reveal');
      setPresented(target);
      transitioningRef.current = false;
      setTransitioning(false);
    };

    const engine = engineRef.current;
    // Start flight immediately; reveal overlaps final 38% deceleration for zero-lag cinema feel
    const flight = engine
      ? (id
          ? engine.flyTo(id, calm, {
              revealAt: calm ? 1 : 0.62,
              onReveal: () => {
                if (token === navTokenRef.current && presentedRef.current.kind === 'starfield') commitTarget();
              },
            })
          : engine.flyHome(calm, {
              revealAt: calm ? 1 : 0.52,
              onReveal: () => {
                if (token === navTokenRef.current && presentedRef.current.kind === 'starfield') commitTarget();
              },
            }))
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
  }, [setPresented, markExplored]);

  const openNebula = useCallback((id: string) => {
    if (id === CAPABILITIES_NEBULA.id) void navigate({ kind: 'capabilities', focusCapabilityId: null });
    else if (getProjectBySlug(id)) void navigate({ kind: 'project', slug: id });
  }, [navigate]);

  const returnHome = useCallback(() => void navigate({ kind: 'starfield' }), [navigate]);

  const openDirectory = useCallback(() => {
    void loadDirectory();
    setDirectoryOpen(true);
    trackUxEvent('directory_open', { track: activeTrack });
  }, [activeTrack]);

  useEffect(() => {
    const onUrl = () => void navigate(resolveHashView(window.location.hash), true);
    window.addEventListener('popstate', onUrl);
    window.addEventListener('hashchange', onUrl);
    return () => { window.removeEventListener('popstate', onUrl); window.removeEventListener('hashchange', onUrl); };
  }, [navigate]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented) return;
      const target = e.target as HTMLElement | null;
      const inInput = Boolean(target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable));

      // Cmd/Ctrl+K or '/' opens Starfield Directory
      if (((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') || (!inInput && e.key === '/' && !siteEngOpen && presentedRef.current.kind === 'starfield')) {
        e.preventDefault();
        if (directoryOpen) setDirectoryOpen(false);
        else openDirectory();
        return;
      }

      if (e.key !== 'Escape') return;
      if (siteEngOpen) { setSiteEngOpen(false); return; }
      if (directoryOpen) { setDirectoryOpen(false); return; }
      // Always allow Escape — even mid-flight — so users are never trapped during warp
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

  const handleTrackChange = useCallback((track: 'all' | ProjectTrack) => {
    setActiveTrack(track);
    trackUxEvent('track_filter', { track });
  }, []);

  const handleResetView = useCallback(() => {
    void engineRef.current?.resetView(calmRef.current);
    trackUxEvent('view_reset', { source: 'hud' });
    showToast('已重置至默认俯瞰星空视角');
  }, [showToast]);

  const handleToggleCalm = useCallback(() => {
    setCalmMode((v) => {
      const next = !v;
      trackUxEvent('calm_toggle', { calm: next });
      return next;
    });
  }, []);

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
        onOpenCapabilities={() => void navigate({ kind: 'capabilities', focusCapabilityId: null })}
        onOpenDirectory={openDirectory}
        onOpenSiteEngineering={() => { void loadSiteEngModal(); setSiteEngOpen(true); }}
        onCopied={showToast}
      />
      <main className="relative z-10">
        <UniverseScene
          engineRef={engineRef} calmMode={calmMode} activeTrack={activeTrack} interactive={sceneInteractive}
          initialFocusId={nebulaIdOf(initialView)} exploredIds={exploredIds}
          onSelectNebula={openNebula} onViewMovedChange={setViewMoved}
          onResetNotice={() => showToast('已重置至默认俯瞰星空视角')}
        />
      </main>
      <div className={`depth-stage ${overlayPhase === 'conceal' ? 'is-concealing' : 'is-revealing'}`}>
        <Suspense fallback={null}>
          {presentedView.kind === 'capabilities' && (
            <CapabilitiesOverlay
              open={true} focusCapabilityId={presentedView.focusCapabilityId}
              initialDomain={activeTrack} calmMode={calmMode} exploredIds={exploredIds}
              onClose={returnHome} onOpenProject={(slug) => void navigate({ kind: 'project', slug })}
              onOpenSiteEngineering={() => { void loadSiteEngModal(); setSiteEngOpen(true); }}
              onCopied={showToast}
            />
          )}
          {presentedProject && (
            <ProjectModal
              project={presentedProject} maintainerMode={maintainerMode} activeTrack={activeTrack}
              onClose={returnHome}
              onSelectProject={(slug) => void navigate({ kind: 'project', slug })}
              onOpenCapabilities={(capabilityId) => void navigate({ kind: 'capabilities', focusCapabilityId: capabilityId ?? null })}
              onCopied={showToast}
            />
          )}
        </Suspense>
      </div>
      <Suspense fallback={null}>
        {directoryOpen && (
          <StarfieldDirectory
            open={true} activeTrack={activeTrack} exploredIds={exploredIds}
            onTrackChange={handleTrackChange} onClose={() => setDirectoryOpen(false)}
            onSelectProject={(slug) => void navigate({ kind: 'project', slug })}
            onOpenCapabilities={() => void navigate({ kind: 'capabilities', focusCapabilityId: null })}
          />
        )}
      </Suspense>
      <Suspense fallback={null}>{siteEngOpen && <SiteEngineeringModal open={true} onClose={() => setSiteEngOpen(false)} />}</Suspense>
      <CosmicToast message={toastMessage} />
    </div>
  );
}

export default App;
