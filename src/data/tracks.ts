import type { EngineeringDomain, ProjectTrack } from '../types/portfolio';
import { CAPABILITY_PILLARS } from './capabilities';
import { METHODOLOGY_PILLARS, SKILL_CLUSTERS } from './profile';
import { PROJECTS } from './projects';

/** Single source of truth for track filters (HUD, directory, project modal, capabilities). */
export type TrackFilter = 'all' | ProjectTrack;

export interface FilterOption<T extends string> { value: T; label: string }

export const TRACK_OPTIONS: FilterOption<TrackFilter>[] = [
  { value: 'all', label: '全部星域' },
  { value: 'ai-fullstack', label: 'AI 全栈' },
  { value: 'ai-agent', label: 'AI Agent' },
  { value: 'observability', label: '可观测' },
  { value: 'cross-platform', label: '跨端' },
];

export const TRACK_LABELS = Object.fromEntries(TRACK_OPTIONS.map((o) => [o.value, o.label])) as Record<TrackFilter, string>;

export const TRACK_COUNTS = Object.fromEntries(
  TRACK_OPTIONS.map((o) => [o.value, o.value === 'all' ? PROJECTS.length : PROJECTS.filter((p) => p.tracks.includes(o.value as ProjectTrack)).length]),
) as Record<TrackFilter, number>;

export const DOMAIN_OPTIONS: FilterOption<'all' | EngineeringDomain>[] = [
  { value: 'all', label: '全部能力' },
  { value: 'ai-fullstack', label: 'AI 全栈' },
  { value: 'ai-agent', label: 'AI Agent' },
  { value: 'observability', label: '可观测' },
  { value: 'cross-platform', label: '跨端与工程体系' },
];

export const DOMAIN_COUNTS = Object.fromEntries(
  DOMAIN_OPTIONS.map((o) => [o.value, o.value === 'all' ? CAPABILITY_PILLARS.length : CAPABILITY_PILLARS.filter((p) => p.domain === o.value).length]),
) as Record<'all' | EngineeringDomain, number>;

/** Derived catalogue sizes — copy must never hard-code these numbers. */
export const PORTFOLIO_STATS = {
  projects: PROJECTS.length,
  pillars: CAPABILITY_PILLARS.length,
  clusters: SKILL_CLUSTERS.length,
  methods: METHODOLOGY_PILLARS.length,
} as const;
