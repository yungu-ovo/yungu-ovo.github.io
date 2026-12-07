import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpenCheck,
  Check,
  CheckCircle2,
  Copy,
  Github,
  Mail,
  ShieldCheck,
  Terminal,
  Workflow,
  X,
} from 'lucide-react';
import { CAPABILITY_PILLARS } from '../../data/capabilities';
import {
  METHODOLOGY_PILLARS,
  PROFILE,
  SKILL_CLUSTERS,
  TIMELINE_MILESTONES,
} from '../../data/profile';
import { getProjectBySlug } from '../../data/projects';
import type { EngineeringDomain, SkillCluster } from '../../types/portfolio';

export interface CapabilitiesOverlayProps {
  open: boolean;
  focusCapabilityId?: string | null;
  calmMode: boolean;
  onClose: () => void;
  onOpenProject: (slug: string) => void;
  onOpenSiteEngineering: () => void;
}

const DOMAIN_TABS: { value: 'all' | EngineeringDomain; label: string }[] = [
  { value: 'all', label: '全部能力' },
  { value: 'ai-fullstack', label: 'AI 全栈' },
  { value: 'ai-agent', label: 'AI Agent' },
  { value: 'observability', label: '可观测' },
  { value: 'cross-platform', label: '跨端与工程体系' },
];

const ACCENT_BORDER: Record<string, string> = {
  emerald: 'border-emerald-400/35',
  cyan: 'border-cyan-400/35',
  violet: 'border-violet-400/35',
  amber: 'border-amber-400/35',
};

const ACCENT_PILL: Record<string, string> = {
  emerald: 'border-emerald-400/30 bg-emerald-400/12 text-emerald-200',
  cyan: 'border-cyan-400/30 bg-cyan-400/12 text-cyan-200',
  violet: 'border-violet-400/30 bg-violet-400/12 text-violet-200',
  amber: 'border-amber-400/30 bg-amber-400/12 text-amber-200',
};

const CLUSTER_COLORS: Record<
  SkillCluster['accent'],
  { hex: string; ring: string; badge: string; dot: string }
> = {
  emerald: {
    hex: '#2ee6a6',
    ring: 'border-emerald-400/45 bg-emerald-400/10 text-emerald-100',
    badge: 'border-emerald-400/35 bg-emerald-400/15 text-emerald-200',
    dot: 'bg-emerald-400',
  },
  cyan: {
    hex: '#22d3ee',
    ring: 'border-cyan-400/45 bg-cyan-400/10 text-cyan-100',
    badge: 'border-cyan-400/35 bg-cyan-400/15 text-cyan-200',
    dot: 'bg-cyan-400',
  },
  violet: {
    hex: '#a78bfa',
    ring: 'border-violet-400/45 bg-violet-400/10 text-violet-100',
    badge: 'border-violet-400/35 bg-violet-400/15 text-violet-200',
    dot: 'bg-violet-400',
  },
  blue: {
    hex: '#60a5fa',
    ring: 'border-sky-400/45 bg-sky-400/10 text-sky-100',
    badge: 'border-sky-400/35 bg-sky-400/15 text-sky-200',
    dot: 'bg-sky-400',
  },
  amber: {
    hex: '#fbbf24',
    ring: 'border-amber-400/45 bg-amber-400/10 text-amber-100',
    badge: 'border-amber-400/35 bg-amber-400/15 text-amber-200',
    dot: 'bg-amber-400',
  },
};

const CONSTELLATION_EDGES: [string, string][] = [
  ['ai-agent', 'backend-data'],
  ['frontend-cross', 'backend-data'],
  ['backend-data', 'infra-ops'],
  ['backend-data', 'ai-coding'],
  ['ai-agent', 'frontend-cross'],
  ['infra-ops', 'ai-coding'],
];

const METHODOLOGY_ICONS = [Workflow, ShieldCheck, BookOpenCheck];

export function CapabilitiesOverlay({
  open,
  focusCapabilityId,
  calmMode,
  onClose,
  onOpenProject,
  onOpenSiteEngineering,
}: CapabilitiesOverlayProps) {
  const [activeDomain, setActiveDomain] = useState<'all' | EngineeringDomain>('all');
  const [selectedClusterId, setSelectedClusterId] = useState<string>(SKILL_CLUSTERS[0].id);
  const [copiedEmail, setCopiedEmail] = useState(false);

  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  // Reset domain filter and scroll target capability card into view when opened with focusCapabilityId
  useEffect(() => {
    if (!open || !focusCapabilityId) return;
    setActiveDomain('all');
    const timer = window.setTimeout(() => {
      const targetEl = cardRefs.current[focusCapabilityId];
      targetEl?.scrollIntoView({
        behavior: calmMode ? 'auto' : 'smooth',
        block: 'center',
      });
    }, 60);
    return () => window.clearTimeout(timer);
  }, [open, focusCapabilityId, calmMode]);

  if (!open) return null;

  const visiblePillars =
    activeDomain === 'all'
      ? CAPABILITY_PILLARS
      : CAPABILITY_PILLARS.filter((p) => p.domain === activeDomain);

  const selectedCluster =
    SKILL_CLUSTERS.find((c) => c.id === selectedClusterId) ?? SKILL_CLUSTERS[0];
  const clusterById = Object.fromEntries(SKILL_CLUSTERS.map((c) => [c.id, c]));

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(PROFILE.email);
      setCopiedEmail(true);
      window.setTimeout(() => setCopiedEmail(false), 2200);
    } catch {
      window.prompt('复制公开联系邮箱：', PROFILE.email);
    }
  };

  return (
    <div
      className="depth-backdrop fixed inset-0 z-50 flex items-center justify-center bg-[#020612]/60 p-2.5 backdrop-blur-md sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="capabilities-modal-title"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="depth-panel relative flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-3xl border border-emerald-400/25 bg-[#050c1d]/92 shadow-[0_30px_90px_-20px_rgba(0,0,0,0.95)]"
      >
        {/* Sticky Header */}
        <div className="flex flex-col gap-3 border-b border-sky-200/12 bg-slate-950/80 px-4 py-4 sm:px-7 sm:py-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-sky-200/18 bg-slate-900/85 px-3 py-1 text-xs font-medium text-slate-200 transition hover:border-emerald-400/45 hover:text-emerald-200"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  返回主星域
                </button>
                <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-emerald-300/90">
                  CORE · NEXUS // CAPABILITIES PANORAMA
                </span>
              </div>

              <h2
                id="capabilities-modal-title"
                className="mt-2.5 text-xl font-bold tracking-tight text-white sm:text-2xl"
              >
                技术栈与工程能力全景
              </h2>
              <p className="mt-1 text-xs text-slate-300 sm:text-sm">
                {PROFILE.heroHeadline} · 8 大核心能力支柱、5 大技术星团与 10 个工程项目的双向实证映射
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="关闭技术栈与工程能力全景"
              className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-sky-200/18 bg-slate-900/80 text-slate-300 transition hover:border-sky-200/40 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Domain Filter Tabs */}
          <div
            className="flex flex-wrap items-center gap-1.5"
            role="tablist"
            aria-label="能力域筛选"
          >
            {DOMAIN_TABS.map((tab) => {
              const active = activeDomain === tab.value;
              return (
                <button
                  key={tab.value}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveDomain(tab.value)}
                  className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition ${
                    active
                      ? 'border-emerald-400/50 bg-emerald-400/18 text-emerald-100'
                      : 'border-sky-200/14 bg-slate-900/70 text-slate-300 hover:border-sky-200/30 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 space-y-10 overflow-y-auto px-4 py-6 sm:px-7 sm:py-7">
          {/* Section 1: 8 Engineering Capability Pillars */}
          <section aria-labelledby="cap-pillars-heading" className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-emerald-300">
                  01 // ENGINEERING CAPABILITY PILLARS
                </p>
                <h3 id="cap-pillars-heading" className="mt-1 text-lg font-bold text-white sm:text-xl">
                  工程能力维度与项目实证（{visiblePillars.length} 项）
                </h3>
              </div>
              <span className="text-xs text-slate-400">
                点击下方项目芯片可直接跃迁至对应项目架构详情
              </span>
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {visiblePillars.map((pillar) => {
                const isFocused = focusCapabilityId === pillar.id;
                return (
                  <div
                    key={pillar.id}
                    data-capability-id={pillar.id}
                    ref={(el) => {
                      cardRefs.current[pillar.id] = el;
                    }}
                    className={`cosmic-card flex flex-col justify-between rounded-2xl p-5 transition ${
                      isFocused
                        ? 'border-emerald-400/75 ring-2 ring-emerald-400/30 shadow-[0_0_32px_-8px_rgba(46,230,166,0.45)]'
                        : ACCENT_BORDER[pillar.accent]
                    }`}
                  >
                    <div>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                            ACCENT_PILL[pillar.accent]
                          }`}
                        >
                          {pillar.domainLabel}
                        </span>
                        <span className="font-mono text-[11px] text-slate-400">
                          {pillar.projectSlugs.length} 个实证项目
                        </span>
                      </div>

                      <h4 className="mt-3 text-base font-bold text-white sm:text-lg">
                        {pillar.title}
                      </h4>
                      <p className="mt-0.5 text-xs font-medium text-cyan-200/90">
                        {pillar.subtitle}
                      </p>
                      <p className="mt-2.5 text-xs leading-relaxed text-slate-300">
                        {pillar.description}
                      </p>

                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {pillar.techHighlights.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-md border border-sky-200/14 bg-slate-950/75 px-2 py-0.5 font-mono text-[10.5px] text-slate-200"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>

                      <ul className="mt-3.5 space-y-1.5">
                        {pillar.proofPoints.map((point) => (
                          <li
                            key={point}
                            className="flex items-start gap-2 text-xs leading-relaxed text-slate-300"
                          >
                            <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-300/90" />
                            <span>{point}</span>
                          </li>
                        ))}
                      </ul>
                    </div>

                    {/* Bidirectional Project Links */}
                    <div className="mt-4 border-t border-sky-200/10 pt-3">
                      <div className="mb-2 font-mono text-[10.5px] text-slate-400">
                        实证关联项目星云：
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {pillar.projectSlugs.map((slug) => {
                          const proj = getProjectBySlug(slug);
                          if (!proj) return null;
                          return (
                            <button
                              key={slug}
                              type="button"
                              onClick={() => onOpenProject(slug)}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-sky-200/18 bg-slate-950/80 px-2.5 py-1 text-[11px] font-medium text-cyan-200 transition hover:border-emerald-400/50 hover:text-emerald-200"
                            >
                              <span>{proj.nebula.shortName}</span>
                              <ArrowUpRight className="h-3 w-3" />
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <div className="milkyway-divider" />

          {/* Section 2: 5 Technical Skill Clusters SVG Constellation */}
          <section aria-labelledby="skill-constellation-heading" className="space-y-4">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-cyan-300">
                02 // TECHNICAL CONSTELLATION
              </p>
              <h3
                id="skill-constellation-heading"
                className="mt-1 text-lg font-bold text-white sm:text-xl"
              >
                五大技术栈星团图谱
              </h3>
              <p className="mt-1 text-xs text-slate-300">
                点击星图节点切换对应技术栈星团，查看高频核心技能与直接关联的工程项目。
              </p>
            </div>

            <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
              <div className="cosmic-card relative overflow-hidden rounded-2xl p-4 sm:p-5 lg:col-span-7">
                <div className="mb-3 flex items-center justify-between text-xs">
                  <span className="font-mono text-slate-400">
                    STAR CHART // CLICK CLUSTER TO INSPECT
                  </span>
                  <span className="font-mono text-[11px] text-emerald-300">
                    {selectedCluster.constellationCode}
                  </span>
                </div>

                <svg
                  viewBox="0 0 600 360"
                  className="block h-auto w-full select-none"
                  role="img"
                  aria-label="五大技术栈星团交互图"
                >
                  <circle
                    cx="300"
                    cy="185"
                    r="142"
                    fill="none"
                    stroke="rgba(148, 197, 255, 0.09)"
                    strokeDasharray="4 6"
                  />
                  <circle
                    cx="300"
                    cy="185"
                    r="82"
                    fill="none"
                    stroke="rgba(46, 230, 166, 0.1)"
                    strokeDasharray="2 5"
                  />

                  {CONSTELLATION_EDGES.map(([fromId, toId]) => {
                    const a = clusterById[fromId];
                    const b = clusterById[toId];
                    if (!a || !b) return null;
                    const isConnected =
                      fromId === selectedClusterId || toId === selectedClusterId;
                    return (
                      <line
                        key={`${fromId}-${toId}`}
                        x1={a.x * 6}
                        y1={a.y * 3.6}
                        x2={b.x * 6}
                        y2={b.y * 3.6}
                        stroke={isConnected ? '#2ee6a6' : 'rgba(148, 197, 255, 0.2)'}
                        strokeWidth={isConnected ? 1.6 : 1}
                        strokeOpacity={isConnected ? 0.8 : 0.45}
                        className={isConnected && !calmMode ? 'svg-flow-line' : ''}
                      />
                    );
                  })}

                  {SKILL_CLUSTERS.map((cluster) => {
                    const cx = cluster.x * 6;
                    const cy = cluster.y * 3.6;
                    const active = cluster.id === selectedClusterId;
                    const col = CLUSTER_COLORS[cluster.accent].hex;

                    return (
                      <g
                        key={cluster.id}
                        onClick={() => setSelectedClusterId(cluster.id)}
                        className="cursor-pointer"
                        role="button"
                        tabIndex={0}
                        aria-label={`查看技术星团：${cluster.name}`}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setSelectedClusterId(cluster.id);
                          }
                        }}
                      >
                        <circle
                          cx={cx}
                          cy={cy}
                          r={active ? 32 : 22}
                          fill={col}
                          fillOpacity={active ? 0.18 : 0.08}
                        />
                        <circle
                          cx={cx}
                          cy={cy}
                          r={active ? 15 : 10}
                          fill="#061024"
                          stroke={col}
                          strokeWidth={active ? 2.2 : 1.4}
                        />
                        <circle cx={cx} cy={cy} r={active ? 5.5 : 3.8} fill={col} />
                        <text
                          x={cx}
                          y={cy + (active ? 44 : 36)}
                          textAnchor="middle"
                          fill={active ? '#ffffff' : '#cbd5e1'}
                          fontSize={active ? 13 : 11.5}
                          fontWeight={active ? 700 : 500}
                        >
                          {cluster.name}
                        </text>
                        <text
                          x={cx}
                          y={cy - (active ? 24 : 18)}
                          textAnchor="middle"
                          fill={col}
                          fontSize={9.5}
                          fontFamily="monospace"
                          opacity={0.85}
                        >
                          {cluster.constellationCode}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>

              <div className="flex flex-col justify-between gap-4 lg:col-span-5">
                <div className="cosmic-card flex-1 rounded-2xl p-5">
                  <div className="flex items-center justify-between">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium ${
                        CLUSTER_COLORS[selectedCluster.accent].badge
                      }`}
                    >
                      {selectedCluster.constellationCode}
                    </span>
                    <span className="font-mono text-[11px] text-slate-400">
                      {selectedCluster.skills.length} 项技能
                    </span>
                  </div>

                  <h4 className="mt-3 text-lg font-bold text-white">{selectedCluster.name}</h4>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
                    {selectedCluster.description}
                  </p>

                  <div className="mt-4 flex flex-wrap gap-1.5">
                    {selectedCluster.skills.map((skill) => (
                      <span
                        key={skill.name}
                        className={`inline-flex items-center gap-1.5 rounded-xl border px-2.5 py-1 font-mono text-[11px] ${
                          skill.core
                            ? CLUSTER_COLORS[selectedCluster.accent].ring
                            : 'border-sky-200/12 bg-slate-950/65 text-slate-300'
                        }`}
                      >
                        {skill.core && (
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              CLUSTER_COLORS[selectedCluster.accent].dot
                            }`}
                          />
                        )}
                        {skill.name}
                      </span>
                    ))}
                  </div>

                  <div className="mt-4 border-t border-sky-200/10 pt-3">
                    <div className="mb-2 font-mono text-[10.5px] text-slate-400">
                      星团落地项目：
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedCluster.relatedSlugs.map((slug) => {
                        const proj = getProjectBySlug(slug);
                        if (!proj) return null;
                        return (
                          <button
                            key={slug}
                            type="button"
                            onClick={() => onOpenProject(slug)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-sky-200/18 bg-slate-950/80 px-2.5 py-1 text-[11px] font-medium text-cyan-200 transition hover:border-emerald-400/50 hover:text-emerald-200"
                          >
                            {proj.nebula.shortName}
                            <ArrowUpRight className="h-3 w-3" />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-2">
                  {SKILL_CLUSTERS.map((c) => {
                    const active = c.id === selectedClusterId;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setSelectedClusterId(c.id)}
                        className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs font-medium transition ${
                          active
                            ? 'border-emerald-400/45 bg-emerald-400/12 text-white'
                            : 'border-sky-200/12 bg-slate-950/60 text-slate-400 hover:border-sky-200/30 hover:text-slate-200'
                        }`}
                      >
                        <span
                          className={`h-2 w-2 shrink-0 rounded-full ${CLUSTER_COLORS[c.accent].dot}`}
                        />
                        <span className="truncate">{c.name}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </section>

          <div className="milkyway-divider" />

          {/* Section 3: AI-Native Engineering Methodology */}
          <section aria-labelledby="methodology-heading" className="space-y-4">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-violet-300">
                03 // AI-NATIVE ENGINEERING PARADIGM
              </p>
              <h3 id="methodology-heading" className="mt-1 text-lg font-bold text-white sm:text-xl">
                AI-Native 研发新范式与工程方法论
              </h3>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
              {METHODOLOGY_PILLARS.map((pillar, idx) => {
                const Icon = METHODOLOGY_ICONS[idx % METHODOLOGY_ICONS.length];
                return (
                  <div
                    key={pillar.id}
                    className="cosmic-card flex flex-col justify-between rounded-2xl p-5"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3 py-1 text-[11px] font-medium text-emerald-200">
                          <Icon className="h-3.5 w-3.5" />
                          {pillar.badge}
                        </span>
                        <span className="font-mono text-[11px] text-slate-500">0{idx + 1}</span>
                      </div>

                      <h4 className="mt-3.5 text-base font-bold text-white">{pillar.title}</h4>
                      <p className="mt-1 text-xs font-medium text-cyan-200/90">
                        {pillar.subtitle}
                      </p>
                      <p className="mt-2.5 text-xs leading-relaxed text-slate-300">
                        {pillar.description}
                      </p>

                      <div className="mt-4 space-y-2">
                        {pillar.layers.map((layer, layerIdx) => (
                          <div
                            key={layer.label}
                            className="rounded-xl border border-sky-200/12 bg-slate-950/70 px-3 py-2"
                          >
                            <div className="flex items-center gap-2">
                              <span
                                className={`h-1.5 w-1.5 rounded-full ${
                                  layerIdx === 0
                                    ? 'bg-emerald-400'
                                    : layerIdx === 1
                                      ? 'bg-cyan-400'
                                      : layerIdx === 2
                                        ? 'bg-violet-400'
                                        : 'bg-amber-400'
                                }`}
                              />
                              <span className="font-mono text-[11px] font-semibold text-white">
                                {layer.label}
                              </span>
                            </div>
                            <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
                              {layer.detail}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="mt-4 space-y-2.5 border-t border-sky-200/10 pt-3">
                      <p className="text-[11px] leading-relaxed text-emerald-100/85">
                        {pillar.engineeringOutcome}
                      </p>
                      <div className="flex flex-wrap gap-1.5">
                        {pillar.relatedSlugs.map((slug) => {
                          const proj = getProjectBySlug(slug);
                          if (!proj) return null;
                          return (
                            <button
                              key={slug}
                              type="button"
                              onClick={() => onOpenProject(slug)}
                              className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-sky-200/18 bg-slate-950/80 px-2.5 py-0.5 text-[10.5px] font-medium text-cyan-200 transition hover:border-emerald-400/50 hover:text-emerald-200"
                            >
                              {proj.nebula.shortName}
                              <ArrowUpRight className="h-3 w-3" />
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <div className="milkyway-divider" />

          {/* Section 4: Engineering Orbit Timeline & Contact Footer */}
          <section aria-labelledby="timeline-heading" className="space-y-4">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-amber-300">
                04 // ENGINEERING ORBIT
              </p>
              <h3 id="timeline-heading" className="mt-1 text-lg font-bold text-white sm:text-xl">
                工程演进星轨（2025.12 — 2026.12）
              </h3>
            </div>

            <div className="relative space-y-4 before:absolute before:left-[15px] before:top-3 before:bottom-3 before:w-px before:bg-gradient-to-b before:from-emerald-400/60 before:via-cyan-400/40 before:to-violet-400/20">
              {TIMELINE_MILESTONES.map((item) => (
                <div key={item.period} className="relative pl-10">
                  <span className="absolute left-[10px] top-5 h-3 w-3 rounded-full border-2 border-emerald-300 bg-[#030712] shadow-[0_0_12px_rgba(46,230,166,0.7)]" />
                  <div className="cosmic-card rounded-2xl p-4 sm:p-5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-xs font-semibold text-emerald-300">
                        {item.period}
                      </span>
                      <span className="rounded-full border border-sky-200/15 bg-slate-900/70 px-2.5 py-0.5 text-[11px] text-cyan-200">
                        {item.category}
                      </span>
                    </div>
                    <h4 className="mt-1.5 text-sm font-bold text-white sm:text-base">
                      {item.title}
                    </h4>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-300">{item.summary}</p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {item.relatedSlugs.map((slug) => {
                        const proj = getProjectBySlug(slug);
                        if (!proj) return null;
                        return (
                          <button
                            key={slug}
                            type="button"
                            onClick={() => onOpenProject(slug)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-sky-200/18 bg-slate-950/75 px-2.5 py-1 text-[11px] font-medium text-slate-200 transition hover:border-emerald-400/45 hover:text-emerald-200"
                          >
                            {proj.nebula.shortName}
                            <ArrowUpRight className="h-3 w-3" />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Contact & Site Engineering Footer inside Panorama */}
          <footer className="cosmic-card flex flex-col justify-between gap-4 rounded-2xl p-5 sm:flex-row sm:items-center">
            <div>
              <div className="font-mono text-[10.5px] uppercase tracking-widest text-emerald-300">
                {PROFILE.displayName} ({PROFILE.handle}) · {PROFILE.backgroundBadge}
              </div>
              <p className="mt-1 text-xs text-slate-300">
                欢迎围绕 AI 全栈架构、可控 Multi-Agent 状态机或工程质量门禁展开技术交流。
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-2 rounded-xl border border-emerald-400/30 bg-slate-950/80 px-3 py-2">
                <Mail className="h-3.5 w-3.5 text-emerald-300" />
                <a
                  href={`mailto:${PROFILE.email}`}
                  className="font-mono text-xs text-white hover:text-emerald-200"
                >
                  {PROFILE.email}
                </a>
                <button
                  type="button"
                  onClick={handleCopyEmail}
                  aria-label="一键复制邮箱地址"
                  className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-sky-200/15 bg-slate-900/85 px-2 py-0.5 text-[10.5px] text-slate-200 hover:border-emerald-400/45 hover:text-emerald-200"
                >
                  {copiedEmail ? (
                    <>
                      <Check className="h-3 w-3 text-emerald-300" />
                      已复制
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      复制
                    </>
                  )}
                </button>
              </div>

              <a
                href={PROFILE.githubUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl border border-sky-200/18 bg-slate-950/80 px-3 py-2 text-xs text-slate-100 transition hover:border-cyan-300/45 hover:text-cyan-200"
              >
                <Github className="h-3.5 w-3.5" />
                GitHub 主页
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>

              <button
                type="button"
                onClick={onOpenSiteEngineering}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-sky-200/18 bg-slate-950/80 px-3 py-2 font-mono text-xs text-slate-200 transition hover:border-emerald-400/45 hover:text-emerald-200"
              >
                <Terminal className="h-3.5 w-3.5 text-emerald-300" />
                关于本站的工程实现
              </button>
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
}
