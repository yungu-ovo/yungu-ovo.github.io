import { CAPABILITY_PILLARS } from '../data/capabilities';
import { PROJECTS } from '../data/projects';
import { TRACK_LABELS, type TrackFilter } from '../data/tracks';
import type { ProjectCaseStudy } from '../types/portfolio';

export interface NextDestination {
  project: ProjectCaseStudy;
  reason: string;
}

const CAP_TITLE = Object.fromEntries(CAPABILITY_PILLARS.map((c) => [c.id, c.title]));

/**
 * Picks the most relevant unexplored project to visit next so the reading flow never dead-ends.
 * Priority: explicit active-track filter (dominant) → shared capabilities → shared tracks → list order after current.
 * Returns null once every other project has been explored.
 */
export function pickNextDestination(
  current: ProjectCaseStudy,
  explored: ReadonlySet<string>,
  track: TrackFilter = 'all',
  pool: readonly ProjectCaseStudy[] = PROJECTS,
): NextDestination | null {
  const curIdx = Math.max(0, pool.findIndex((p) => p.slug === current.slug));
  let best: { p: ProjectCaseStudy; score: number; dist: number; sharedCap?: string; sharedTrack?: string } | null = null;

  pool.forEach((p, idx) => {
    if (p.slug === current.slug || explored.has(p.slug)) return;
    const sharedCaps = p.capabilityIds.filter((id) => current.capabilityIds.includes(id));
    const sharedTracks = p.tracks.filter((t) => current.tracks.includes(t));
    const score =
      (track !== 'all' && p.tracks.includes(track) ? 10 : 0) +
      sharedCaps.length * 2 +
      sharedTracks.length +
      (p.tier === 'flagship' ? 0.5 : 0);
    const dist = (idx - curIdx + pool.length) % pool.length;
    if (!best || score > best.score || (score === best.score && dist < best.dist)) {
      best = { p, score, dist, sharedCap: sharedCaps[0], sharedTrack: sharedTracks[0] };
    }
  });

  if (!best) return null;
  const b = best as { p: ProjectCaseStudy; sharedCap?: string; sharedTrack?: string };
  const reason = b.sharedCap && CAP_TITLE[b.sharedCap]
    ? `同样涉及「${CAP_TITLE[b.sharedCap]}」`
    : b.sharedTrack
      ? `同属 ${TRACK_LABELS[b.sharedTrack as TrackFilter]} 轨道`
      : '下一片未探索星云';
  return { project: b.p, reason };
}
