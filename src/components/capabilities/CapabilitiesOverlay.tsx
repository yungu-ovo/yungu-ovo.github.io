import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, BookOpenCheck, CheckCircle2, Github, ShieldCheck, Terminal, Workflow } from 'lucide-react';
import { CAPABILITY_PILLARS } from '../../data/capabilities';
import { METHODOLOGY_PILLARS, PROFILE, SKILL_CLUSTERS, TIMELINE_MILESTONES } from '../../data/profile';
import type { EngineeringDomain } from '../../types/portfolio';
import { ACCENT_UI, BackToStarfieldBtn, EmailCopyPill, ModalCloseBtn, ModalShell, ProjectChips } from '../ui';

export interface CapabilitiesOverlayProps {
  open: boolean;
  focusCapabilityId?: string | null;
  initialDomain?: 'all' | EngineeringDomain;
  calmMode: boolean;
  exploredIds?: ReadonlySet<string>;
  onClose: () => void;
  onOpenProject: (slug: string) => void;
  onOpenSiteEngineering: () => void;
  onCopied?: (msg: string) => void;
}

const DOMAIN_TABS: { value: 'all' | EngineeringDomain; label: string }[] = [
  { value: 'all', label: '全部能力' },
  { value: 'ai-fullstack', label: 'AI 全栈' },
  { value: 'ai-agent', label: 'AI Agent' },
  { value: 'observability', label: '可观测' },
  { value: 'cross-platform', label: '跨端与工程体系' },
];

const CHAPTER_NAV = [
  { id: 'cap-section-pillars', label: '01 能力支柱' },
  { id: 'cap-section-constellation', label: '02 技术星团' },
  { id: 'cap-section-methodology', label: '03 工程方法论' },
  { id: 'cap-section-timeline', label: '04 演进星轨' },
] as const;

const CONSTELLATION_EDGES: [string, string][] = [
  ['ai-agent', 'backend-data'], ['frontend-cross', 'backend-data'], ['backend-data', 'infra-ops'],
  ['backend-data', 'ai-coding'], ['ai-agent', 'frontend-cross'], ['infra-ops', 'ai-coding'],
];
const CLUSTER_BY_ID = Object.fromEntries(SKILL_CLUSTERS.map((c) => [c.id, c]));
const METHODOLOGY_ICONS = [Workflow, ShieldCheck, BookOpenCheck];
const LAYER_DOTS = ['bg-emerald-400', 'bg-cyan-400', 'bg-violet-400', 'bg-amber-400'];

const DOMAIN_COUNTS: Record<'all' | EngineeringDomain, number> = {
  all: CAPABILITY_PILLARS.length,
  'ai-fullstack': CAPABILITY_PILLARS.filter((p) => p.domain === 'ai-fullstack').length,
  'ai-agent': CAPABILITY_PILLARS.filter((p) => p.domain === 'ai-agent').length,
  observability: CAPABILITY_PILLARS.filter((p) => p.domain === 'observability').length,
  'cross-platform': CAPABILITY_PILLARS.filter((p) => p.domain === 'cross-platform').length,
};

function SectionHead({ id, code, color, title, sub }: { id: string; code: string; color: string; title: string; sub?: string }) {
  return (
    <div>
      <p className={`font-mono text-[11px] uppercase tracking-[0.18em] ${color}`}>{code}</p>
      <h3 id={id} className="mt-1 text-lg font-bold text-white sm:text-xl">{title}</h3>
      {sub && <p className="mt-1 text-xs text-slate-300">{sub}</p>}
    </div>
  );
}

export function CapabilitiesOverlay({
  open, focusCapabilityId, initialDomain = 'all', calmMode, exploredIds,
  onClose, onOpenProject, onOpenSiteEngineering, onCopied,
}: CapabilitiesOverlayProps) {
  const [activeDomain, setActiveDomain] = useState<'all' | EngineeringDomain>(focusCapabilityId ? 'all' : initialDomain);
  const [selectedClusterId, setSelectedClusterId] = useState<string>(SKILL_CLUSTERS[0].id);
  const [hoveredClusterId, setHoveredClusterId] = useState<string | null>(null);
  const [activeChapter, setActiveChapter] = useState<string>(CHAPTER_NAV[0].id);
  const scrollBodyRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const sectionRefs = useRef<Record<string, HTMLElement | null>>({});

  useEffect(() => {
    if (!open) return;
    if (focusCapabilityId) {
      setActiveDomain('all');
      const timer = window.setTimeout(() => {
        cardRefs.current[focusCapabilityId]?.scrollIntoView({ behavior: calmMode ? 'auto' : 'smooth', block: 'center' });
      }, 180);
      return () => window.clearTimeout(timer);
    }
    setActiveDomain(initialDomain);
  }, [open, focusCapabilityId, initialDomain, calmMode]);

  const handleBodyScroll = () => {
    const scroller = scrollBodyRef.current;
    if (!scroller) return;
    const top = scroller.getBoundingClientRect().top + 96;
    let current: string = CHAPTER_NAV[0].id;
    for (const ch of CHAPTER_NAV) {
      const el = sectionRefs.current[ch.id];
      if (el && el.getBoundingClientRect().top <= top) current = ch.id;
    }
    setActiveChapter(current);
  };

  const jumpToChapter = (chapterId: string) => {
    setActiveChapter(chapterId);
    sectionRefs.current[chapterId]?.scrollIntoView({ behavior: calmMode ? 'auto' : 'smooth', block: 'start' });
  };

  const visiblePillars = activeDomain === 'all' ? CAPABILITY_PILLARS : CAPABILITY_PILLARS.filter((p) => p.domain === activeDomain);
  const selectedCluster = CLUSTER_BY_ID[selectedClusterId] ?? SKILL_CLUSTERS[0];
  const selStyle = ACCENT_UI[selectedCluster.accent];

  return (
    <ModalShell
      open={open} onClose={onClose} labelledBy="capabilities-modal-title"
      backdropClass="depth-backdrop fixed inset-0 z-50 flex items-center justify-center bg-[#020612]/66 p-2.5 backdrop-blur-md sm:p-5"
      panelClass="depth-panel relative flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-3xl border border-emerald-400/28 bg-[#050d1f]/95 shadow-[0_30px_90px_-20px_rgba(0,0,0,0.95)]"
    >
      <div className="flex flex-col gap-3 border-b border-sky-200/12 bg-gradient-to-b from-emerald-400/10 via-cyan-400/5 to-transparent bg-slate-950/85 px-4 py-4 sm:px-7 sm:py-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <BackToStarfieldBtn onClick={onClose} />
              <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-emerald-300/90">CORE · NEXUS // CAPABILITIES PANORAMA</span>
            </div>
            <h2 id="capabilities-modal-title" className="mt-2 text-xl font-bold tracking-tight text-white sm:text-2xl">技术栈与工程能力全景</h2>
            <p className="mt-1 text-xs text-slate-300 sm:text-sm">{PROFILE.heroHeadline} · 8 大核心能力支柱、5 大技术星团与 10 个工程项目的双向实证映射</p>
          </div>
          <ModalCloseBtn onClick={onClose} label="关闭技术栈与工程能力全景" />
        </div>

        <nav className="no-scrollbar scroll-fade-x flex items-center gap-1.5 overflow-x-auto pb-0.5 pr-6" aria-label="全景章节快速跳转">
          {CHAPTER_NAV.map((ch) => {
            const active = activeChapter === ch.id;
            return (
              <button
                key={ch.id} type="button" onClick={() => jumpToChapter(ch.id)}
                className={`inline-flex min-h-[34px] shrink-0 cursor-pointer items-center whitespace-nowrap rounded-full border px-3 py-1 font-mono text-[11px] font-medium transition sm:min-h-0 ${
                  active
                    ? 'border-emerald-400/50 bg-emerald-400/18 text-emerald-100'
                    : 'border-sky-200/14 bg-slate-900/75 text-slate-300 hover:border-sky-200/30 hover:text-white'
                }`}
              >
                {ch.label}
              </button>
            );
          })}
        </nav>
      </div>

      <div ref={scrollBodyRef} onScroll={handleBodyScroll} className="flex-1 space-y-10 overflow-y-auto px-4 py-5 sm:px-7 sm:py-7">
        {/* Identity Overview & 4 Core Proof Metrics */}
        <section className="space-y-3" aria-label="核心工程概览指标">
          <p className="max-w-4xl text-xs leading-relaxed text-slate-300 sm:text-sm">{PROFILE.heroDescription}</p>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {PROFILE.metrics.map((m) => (
              <div key={m.label} className="cosmic-card rounded-2xl p-3.5 sm:p-4">
                <div className="tabular-nums font-mono text-lg font-bold text-emerald-300 sm:text-xl">{m.value}</div>
                <div className="mt-0.5 text-xs font-semibold text-white">{m.label}</div>
                <div className="mt-1 text-[11px] leading-snug text-slate-400">{m.detail}</div>
              </div>
            ))}
          </div>
        </section>

        {/* 01: 8 Capability Pillars */}
        <section
          ref={(el) => { sectionRefs.current['cap-section-pillars'] = el; }}
          aria-labelledby="cap-pillars-heading"
          className="scroll-mt-4 space-y-4"
        >
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <SectionHead
              id="cap-pillars-heading" code="01 // ENGINEERING CAPABILITY PILLARS" color="text-emerald-300"
              title={`工程能力维度与项目实证（${visiblePillars.length} 项）`}
              sub="按领域筛选能力维度；点击卡片底部项目芯片可直接景深跃迁至对应架构复盘。"
            />
          </div>

          <div className="no-scrollbar flex flex-wrap items-center gap-1.5" role="tablist" aria-label="能力域筛选">
            {DOMAIN_TABS.map(({ value, label }) => {
              const active = activeDomain === value;
              return (
                <button
                  key={value} type="button" role="tab" aria-selected={active}
                  onClick={() => setActiveDomain(value)}
                  className={`inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition sm:min-h-0 ${
                    active
                      ? 'border-emerald-400/50 bg-emerald-400/18 text-emerald-100'
                      : 'border-sky-200/14 bg-slate-900/75 text-slate-300 hover:border-sky-200/30 hover:text-white'
                  }`}
                >
                  <span>{label}</span>
                  <span className={`font-mono text-[10.5px] ${active ? 'text-emerald-200' : 'text-slate-400'}`}>{DOMAIN_COUNTS[value]}</span>
                </button>
              );
            })}
          </div>

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {visiblePillars.map((pillar) => {
              const acc = ACCENT_UI[pillar.accent];
              return (
                <div
                  key={pillar.id} data-capability-id={pillar.id}
                  ref={(el) => { cardRefs.current[pillar.id] = el; }}
                  className={`cosmic-card flex flex-col justify-between rounded-2xl p-5 transition ${focusCapabilityId === pillar.id ? 'border-emerald-400/75 ring-2 ring-emerald-400/30 shadow-[0_0_32px_-8px_rgba(46,230,166,0.45)]' : acc.border}`}
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${acc.pill}`}>{pillar.domainLabel}</span>
                      <span className="font-mono text-[11px] text-slate-400">{pillar.projectSlugs.length} 个实证项目</span>
                    </div>
                    <h4 className="mt-3 text-base font-bold text-white sm:text-lg">{pillar.title}</h4>
                    <p className="mt-0.5 text-xs font-medium text-cyan-200/90">{pillar.subtitle}</p>
                    <p className="mt-2.5 text-xs leading-relaxed text-slate-300">{pillar.description}</p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {pillar.techHighlights.map((tag) => (
                        <span key={tag} className="rounded-md border border-sky-200/14 bg-slate-950/75 px-2 py-0.5 font-mono text-[10.5px] text-slate-200">{tag}</span>
                      ))}
                    </div>
                    <ul className="mt-3.5 space-y-1.5">
                      {pillar.proofPoints.map((pt) => (
                        <li key={pt} className="flex items-start gap-2 text-xs leading-relaxed text-slate-300">
                          <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-300/90" aria-hidden="true" /><span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                  <div className="mt-4 border-t border-sky-200/10 pt-3">
                    <div className="mb-2 font-mono text-[10.5px] text-slate-400">实证关联项目星云：</div>
                    <ProjectChips slugs={pillar.projectSlugs} exploredIds={exploredIds} onOpenProject={onOpenProject} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <div className="milkyway-divider" />

        {/* 02: 5 Skill Clusters SVG Constellation */}
        <section
          ref={(el) => { sectionRefs.current['cap-section-constellation'] = el; }}
          aria-labelledby="skill-constellation-heading"
          className="scroll-mt-4 space-y-4"
        >
          <SectionHead id="skill-constellation-heading" code="02 // TECHNICAL CONSTELLATION" color="text-cyan-300" title="五大技术栈星团图谱" sub="点击或悬停星图节点切换对应技术栈星团，查看高频核心技能与直接关联的工程项目。" />
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="cosmic-card relative overflow-hidden rounded-2xl p-4 sm:p-5 lg:col-span-7">
              <div className="mb-3 flex items-center justify-between text-xs">
                <span className="font-mono text-slate-400">STAR CHART // CLICK CLUSTER TO INSPECT</span>
                <span className="font-mono text-[11px] text-emerald-300">{selectedCluster.constellationCode}</span>
              </div>
              <svg viewBox="0 0 600 360" className="block h-auto w-full select-none" role="img" aria-label="五大技术栈星团交互图">
                <circle cx="300" cy="185" r="142" fill="none" stroke="rgba(148, 197, 255, 0.09)" strokeDasharray="4 6" />
                <circle cx="300" cy="185" r="82" fill="none" stroke="rgba(46, 230, 166, 0.1)" strokeDasharray="2 5" />
                {CONSTELLATION_EDGES.map(([fromId, toId]) => {
                  const a = CLUSTER_BY_ID[fromId], b = CLUSTER_BY_ID[toId];
                  if (!a || !b) return null;
                  const conn = fromId === selectedClusterId || toId === selectedClusterId;
                  return (
                    <line key={`${fromId}-${toId}`} x1={a.x * 6} y1={a.y * 3.6} x2={b.x * 6} y2={b.y * 3.6}
                      stroke={conn ? '#2ee6a6' : 'rgba(148, 197, 255, 0.2)'} strokeWidth={conn ? 1.6 : 1}
                      strokeOpacity={conn ? 0.78 : 0.4} className={conn && !calmMode ? 'svg-flow-line' : ''} />
                  );
                })}
                {SKILL_CLUSTERS.map((cluster) => {
                  const cx = cluster.x * 6, cy = cluster.y * 3.6;
                  const active = cluster.id === selectedClusterId;
                  const hovered = cluster.id === hoveredClusterId;
                  const col = ACCENT_UI[cluster.accent].hex;
                  return (
                    <g
                      key={cluster.id}
                      onClick={() => setSelectedClusterId(cluster.id)}
                      onPointerEnter={() => setHoveredClusterId(cluster.id)}
                      onPointerLeave={() => setHoveredClusterId(null)}
                      className="cursor-pointer focus-visible:outline-none"
                      role="button" tabIndex={0} aria-pressed={active} aria-label={`查看技术星团：${cluster.name}`}
                      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSelectedClusterId(cluster.id); } }}
                    >
                      <circle cx={cx} cy={cy} r={active ? 34 : hovered ? 28 : 22} fill={col} fillOpacity={active ? 0.2 : hovered ? 0.14 : 0.08} />
                      <circle cx={cx} cy={cy} r={active ? 15 : hovered ? 12.5 : 10} fill="#061024" stroke={col} strokeWidth={active ? 2.2 : hovered ? 1.8 : 1.4} />
                      <circle cx={cx} cy={cy} r={active ? 5.5 : 3.8} fill={col} />
                      <text
                        x={cx} y={cy + (active ? 44 : 36)} textAnchor="middle"
                        fill={active ? '#ffffff' : hovered ? '#f1f5f9' : '#cbd5e1'}
                        stroke="#050d1f" strokeWidth="4.5" strokeLinejoin="round" paintOrder="stroke"
                        fontSize={active ? 13 : 11.5} fontWeight={active ? 700 : 500}
                      >
                        {cluster.name}
                      </text>
                      <text
                        x={cx} y={cy - (active ? 24 : 18)} textAnchor="middle"
                        fill={col} stroke="#050d1f" strokeWidth="3.5" strokeLinejoin="round" paintOrder="stroke"
                        fontSize={9.5} fontFamily="monospace" opacity={active || hovered ? 1 : 0.85}
                      >
                        {cluster.constellationCode}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            <div className="flex flex-col justify-between gap-3.5 lg:col-span-5">
              <div className="cosmic-card flex-1 rounded-2xl p-5">
                <div className="flex items-center justify-between">
                  <span className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium ${selStyle.badge}`}>{selectedCluster.constellationCode}</span>
                  <span className="font-mono text-[11px] text-slate-400">{selectedCluster.skills.length} 项技能</span>
                </div>
                <h4 className="mt-3 text-lg font-bold text-white">{selectedCluster.name}</h4>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300">{selectedCluster.description}</p>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {selectedCluster.skills.map((skill) => (
                    <span key={skill.name} className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 font-mono text-[11px] ${skill.core ? selStyle.ring : 'border-sky-200/12 bg-slate-950/65 text-slate-300'}`}>
                      {skill.core && <span className={`h-1.5 w-1.5 rounded-full ${selStyle.dot}`} aria-hidden="true" />}{skill.name}
                    </span>
                  ))}
                </div>
                <div className="mt-4 border-t border-sky-200/10 pt-3">
                  <div className="mb-2 font-mono text-[10.5px] text-slate-400">星团落地项目：</div>
                  <ProjectChips slugs={selectedCluster.relatedSlugs} exploredIds={exploredIds} onOpenProject={onOpenProject} />
                </div>
              </div>
              <div className="flex flex-col gap-1.5" role="group" aria-label="切换五大技术星团">
                {SKILL_CLUSTERS.map((c) => {
                  const active = c.id === selectedClusterId;
                  return (
                    <button
                      key={c.id} type="button" aria-pressed={active} onClick={() => setSelectedClusterId(c.id)}
                      className={`flex min-h-[38px] cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs font-medium transition ${
                        active
                          ? `${ACCENT_UI[c.accent].modalBorder} bg-slate-900/90 text-white`
                          : 'border-sky-200/12 bg-slate-950/60 text-slate-400 hover:border-sky-200/28 hover:text-slate-200'
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <span className={`h-2 w-2 shrink-0 rounded-full ${ACCENT_UI[c.accent].dot}`} aria-hidden="true" />
                        <span className="truncate">{c.name}</span>
                      </span>
                      <span className="shrink-0 font-mono text-[10px] text-slate-400">{c.constellationCode}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        <div className="milkyway-divider" />

        {/* 03: Methodology */}
        <section
          ref={(el) => { sectionRefs.current['cap-section-methodology'] = el; }}
          aria-labelledby="methodology-heading"
          className="scroll-mt-4 space-y-4"
        >
          <SectionHead id="methodology-heading" code="03 // AI-NATIVE ENGINEERING PARADIGM" color="text-violet-300" title="AI-Native 研发新范式与工程方法论" />
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
            {METHODOLOGY_PILLARS.map((pillar, idx) => {
              const Icon = METHODOLOGY_ICONS[idx % METHODOLOGY_ICONS.length];
              return (
                <div key={pillar.id} className="cosmic-card flex flex-col justify-between rounded-2xl p-5">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3 py-1 text-[11px] font-medium text-emerald-200">
                        <Icon className="h-3.5 w-3.5" aria-hidden="true" />{pillar.badge}
                      </span>
                      <span className="font-mono text-[11px] text-slate-500">0{idx + 1}</span>
                    </div>
                    <h4 className="mt-3.5 text-base font-bold text-white">{pillar.title}</h4>
                    <p className="mt-1 text-xs font-medium text-cyan-200/90">{pillar.subtitle}</p>
                    <p className="mt-2.5 text-xs leading-relaxed text-slate-300">{pillar.description}</p>
                    <div className="mt-4 space-y-2">
                      {pillar.layers.map((layer, lIdx) => (
                        <div key={layer.label} className="rounded-xl border border-sky-200/12 bg-slate-950/70 px-3 py-2">
                          <div className="flex items-center gap-2">
                            <span className={`h-1.5 w-1.5 rounded-full ${LAYER_DOTS[lIdx % LAYER_DOTS.length]}`} aria-hidden="true" />
                            <span className="font-mono text-[11px] font-semibold text-white">{layer.label}</span>
                          </div>
                          <p className="mt-1 text-[11px] leading-relaxed text-slate-400">{layer.detail}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                  <div className="mt-4 space-y-2.5 border-t border-sky-200/10 pt-3">
                    <p className="text-[11px] leading-relaxed text-emerald-100/85">{pillar.engineeringOutcome}</p>
                    <ProjectChips slugs={pillar.relatedSlugs} exploredIds={exploredIds} onOpenProject={onOpenProject} />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <div className="milkyway-divider" />

        {/* 04: Timeline */}
        <section
          ref={(el) => { sectionRefs.current['cap-section-timeline'] = el; }}
          aria-labelledby="timeline-heading"
          className="scroll-mt-4 space-y-4"
        >
          <SectionHead id="timeline-heading" code="04 // ENGINEERING ORBIT" color="text-amber-300" title="工程演进星轨（2025.12 — 2026.12）" />
          <div className="relative space-y-4 before:absolute before:bottom-3 before:left-[15px] before:top-3 before:w-px before:bg-gradient-to-b before:from-emerald-400/60 before:via-cyan-400/40 before:to-violet-400/20">
            {TIMELINE_MILESTONES.map((item) => (
              <div key={item.period} className="relative pl-10">
                <span className="absolute left-[10px] top-5 h-3 w-3 rounded-full border-2 border-emerald-300 bg-[#030712] shadow-[0_0_12px_rgba(46,230,166,0.7)]" aria-hidden="true" />
                <div className="cosmic-card rounded-2xl p-4 sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-xs font-semibold text-emerald-300">{item.period}</span>
                    <span className="rounded-full border border-sky-200/15 bg-slate-900/70 px-2.5 py-0.5 text-[11px] text-cyan-200">{item.category}</span>
                  </div>
                  <h4 className="mt-1.5 text-sm font-bold text-white sm:text-base">{item.title}</h4>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-300">{item.summary}</p>
                  <div className="mt-3">
                    <ProjectChips slugs={item.relatedSlugs} exploredIds={exploredIds} onOpenProject={onOpenProject} />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <footer className="cosmic-card flex flex-col justify-between gap-4 rounded-2xl p-5 sm:flex-row sm:items-center">
          <div>
            <div className="font-mono text-[10.5px] uppercase tracking-widest text-emerald-300">{PROFILE.displayName} ({PROFILE.handle}) · {PROFILE.backgroundBadge}</div>
            <p className="mt-1 text-xs text-slate-300">欢迎围绕 AI 全栈架构、可控 Multi-Agent 状态机或工程质量门禁展开技术交流。</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <EmailCopyPill variant="card" onCopied={onCopied} />
            <a href={PROFILE.githubUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-sky-200/18 bg-slate-950/80 px-3 py-2 text-xs text-slate-100 transition hover:border-cyan-300/45 hover:text-cyan-200">
              <Github className="h-3.5 w-3.5" aria-hidden="true" />GitHub 主页<ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
            <button type="button" onClick={onOpenSiteEngineering} className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl border border-sky-200/18 bg-slate-950/80 px-3 py-2 font-mono text-xs text-slate-200 transition hover:border-emerald-400/45 hover:text-emerald-200">
              <Terminal className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />关于本站的工程实现
            </button>
          </div>
        </footer>
      </div>
    </ModalShell>
  );
}
