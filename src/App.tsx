import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { SpatialHud } from './components/hud/SpatialHud';
import { CosmicBackground } from './components/sky/CosmicBackground';
import type { UniverseEngine } from './components/universe/engine';
import { UniverseScene } from './components/universe/UniverseScene';
import { CAPABILITIES_NEBULA } from './data/profile';
import { getProjectBySlug, PROJECTS } from './data/projects';
import type { ProjectTrack } from './types/portfolio';

const loadCapabilities = () => import('./components/capabilities/CapabilitiesOverlay').then((m) => ({ default: m.CapabilitiesOverlay }));
const loadProjectModal = () => import('./components/project/ProjectModal').then((m) => ({ default: m.ProjectModal }));
const loadSiteEngModal = () => import('./components/project/SiteEngineeringModal').then((m) => ({ default: m.SiteEngineeringModal }));
const CapabilitiesOverlay = lazy(loadCapabilities);
const ProjectModal = lazy(loadProjectModal);
const SiteEngineeringModal = lazy(loadSiteEngModal);

export type ActiveView =
  | { kind: 'starfield' }
  | { kind: 'capabilities'; focusCapabilityId?: string | null }
  | { kind: 'project'; slug: string };

const CONCEAL_MS = 420;

export function resolveHashView(hash: string): ActiveView {
  const m = hash.match(/^#project\/([a-z0-9-]+)$/i);
  if (m) {
    const slug = m[1].toLowerCase();
    if (getProjectBySlug(slug)) return { kind: 'project', slug };
  }
  return hash.toLowerCase() === '#capabilities' ? { kind: 'capabilities', focusCapabilityId: null } : { kind: 'starfield' };
}

const nebulaIdOf = (v: ActiveView) => (v.kind === 'capabilities' ? CAPABILITIES_NEBULA.id : v.kind === 'project' ? v.slug : null);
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
  const [activeTrack, setActiveTrack] = useState<'all' | ProjectTrack>('all');
  const [calmMode, setCalmMode] = useState(() => (typeof window !== 'undefined' ? window.matchMedia('(prefers-reduced-motion: reduce)').matches : false));
  const [siteEngOpen, setSiteEngOpen] = useState(false);

  const maintainerMode = useMemo(
    () => import.meta.env.DEV || (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('slots') === '1'),
    [],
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

    transitioningRef.current = true;
    setTransitioning(true);
    const calm = calmRef.current;
    const hadOverlay = presentedRef.current.kind !== 'starfield';
    if (hadOverlay) setOverlayPhase('conceal');

    const engine = engineRef.current;
    const id = nebulaIdOf(target);
    const flight = engine ? (id ? engine.flyTo(id, calm) : engine.flyHome(calm)) : Promise.resolve(true);

    if (hadOverlay) {
      if (!calm) {
        await new Promise<void>((r) => { concealTimerRef.current = window.setTimeout(r, CONCEAL_MS); });
        if (token !== navTokenRef.current) return;
      }
      setPresented({ kind: 'starfield' });
    }

    await flight;
    if (token !== navTokenRef.current) return;
    setOverlayPhase('reveal');
    setPresented(target);
    transitioningRef.current = false;
    setTransitioning(false);
  }, [setPresented]);

  const openNebula = useCallback((id: string) => {
    if (id === CAPABILITIES_NEBULA.id) void navigate({ kind: 'capabilities', focusCapabilityId: null });
    else if (getProjectBySlug(id)) void navigate({ kind: 'project', slug: id });
  }, [navigate]);

  const returnHome = useCallback(() => void navigate({ kind: 'starfield' }), [navigate]);

  useEffect(() => {
    const onUrl = () => void navigate(resolveHashView(window.location.hash), true);
    window.addEventListener('popstate', onUrl);
    window.addEventListener('hashchange', onUrl);
    return () => { window.removeEventListener('popstate', onUrl); window.removeEventListener('hashchange', onUrl); };
  }, [navigate]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      if (siteEngOpen) { setSiteEngOpen(false); return; }
      if (!transitioningRef.current && activeRef.current.kind !== 'starfield') returnHome();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [siteEngOpen, returnHome]);

  const presentedProject = useMemo(() => (presentedView.kind === 'project' ? getProjectBySlug(presentedView.slug) ?? null : null), [presentedView]);
  const slotStats = useMemo(() => {
    const all = PROJECTS.flatMap((p) => p.screenshots);
    return { ready: all.filter((s) => Boolean(s.src)).length, total: all.length };
  }, []);
  const sceneInteractive = presentedView.kind === 'starfield' && activeView.kind === 'starfield' && !transitioning && !siteEngOpen;

  return (
    <div data-calm={calmMode ? 'true' : 'false'} className="relative min-h-dvh text-slate-100">
      <CosmicBackground />
      <SpatialHud
        activeTrack={activeTrack} onTrackChange={setActiveTrack} calmMode={calmMode} onToggleCalmMode={() => setCalmMode((v) => !v)}
        maintainerMode={maintainerMode} slotStats={slotStats} canResetView={sceneInteractive}
        onResetView={() => void engineRef.current?.resetView(calmRef.current)}
        onOpenCapabilities={() => void navigate({ kind: 'capabilities', focusCapabilityId: null })}
        onOpenSiteEngineering={() => { void loadSiteEngModal(); setSiteEngOpen(true); }}
      />
      <main className="relative z-10">
        <UniverseScene engineRef={engineRef} calmMode={calmMode} activeTrack={activeTrack} interactive={sceneInteractive} initialFocusId={nebulaIdOf(initialView)} onSelectNebula={openNebula} />
      </main>
      <div className={`depth-stage ${overlayPhase === 'conceal' ? 'is-concealing' : 'is-revealing'}`}>
        <Suspense fallback={null}>
          {presentedView.kind === 'capabilities' && (
            <CapabilitiesOverlay
              open={true} focusCapabilityId={presentedView.focusCapabilityId} calmMode={calmMode}
              onClose={returnHome} onOpenProject={(slug) => void navigate({ kind: 'project', slug })}
              onOpenSiteEngineering={() => { void loadSiteEngModal(); setSiteEngOpen(true); }}
            />
          )}
          {presentedProject && (
            <ProjectModal
              project={presentedProject} maintainerMode={maintainerMode} onClose={returnHome}
              onSelectProject={(slug) => void navigate({ kind: 'project', slug })}
              onOpenCapabilities={(capabilityId) => void navigate({ kind: 'capabilities', focusCapabilityId: capabilityId ?? null })}
            />
          )}
        </Suspense>
      </div>
      <Suspense fallback={null}>{siteEngOpen && <SiteEngineeringModal open={true} onClose={() => setSiteEngOpen(false)} />}</Suspense>
    </div>
  );
}

export default App;
