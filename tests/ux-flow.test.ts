import { describe, expect, it } from 'vitest';
import { resolveSwapDirection } from '../src/App';
import { matchHint, matchesQuery } from '../src/components/directory/StarfieldDirectory';
import { getProjectBySlug, PROJECTS } from '../src/data/projects';
import { PORTFOLIO_STATS, TRACK_COUNTS, TRACK_OPTIONS } from '../src/data/tracks';
import { pickNextDestination } from '../src/utils/journey';
import { formatShortcut } from '../src/utils/platform';
import { summarizeUxEvents, type UxEventRecord } from '../src/utils/uxTelemetry';

describe('journey: next destination recommendation', () => {
  const gc = getProjectBySlug('globalcare')!;

  it('never recommends the current or an already-explored project', () => {
    const explored = new Set(['globalcare', 'sciagent']);
    const next = pickNextDestination(gc, explored);
    expect(next).not.toBeNull();
    expect(next!.project.slug).not.toBe('globalcare');
    expect(explored.has(next!.project.slug)).toBe(false);
    expect(next!.reason.length).toBeGreaterThan(0);
  });

  it('prefers projects in the active track filter', () => {
    const next = pickNextDestination(gc, new Set(['globalcare']), 'cross-platform');
    expect(next!.project.tracks).toContain('cross-platform');
  });

  it('returns null once everything else is explored', () => {
    expect(pickNextDestination(gc, new Set(PROJECTS.map((p) => p.slug)))).toBeNull();
  });

  it('can walk the full catalogue without dead-ends or repeats', () => {
    const explored = new Set<string>(['globalcare']);
    let cur = gc;
    for (let i = 1; i < PROJECTS.length; i++) {
      const n = pickNextDestination(cur, explored);
      expect(n).not.toBeNull();
      expect(explored.has(n!.project.slug)).toBe(false);
      explored.add(n!.project.slug);
      cur = n!.project;
    }
    expect(explored.size).toBe(PROJECTS.length);
    expect(pickNextDestination(cur, explored)).toBeNull();
  });
});

describe('navigation: overlay swap direction', () => {
  const star = { kind: 'starfield' } as const;
  const a = { kind: 'project', slug: 'globalcare' } as const;
  const b = { kind: 'project', slug: 'sciagent' } as const;
  const cap = { kind: 'capabilities', focusCapabilityId: null } as const;

  it('keeps the cinematic flight for starfield ↔ overlay', () => {
    expect(resolveSwapDirection(star, a)).toBe('none');
    expect(resolveSwapDirection(a, star)).toBe('none');
  });
  it('slides directionally between projects and cross-fades between panel kinds', () => {
    expect(resolveSwapDirection(a, b, 'arrow-next')).toBe('next');
    expect(resolveSwapDirection(a, b, 'button-prev')).toBe('prev');
    expect(resolveSwapDirection(a, b, 'recommend')).toBe('next');
    expect(resolveSwapDirection(a, cap, 'chip')).toBe('cross');
    expect(resolveSwapDirection(cap, b, 'chip')).toBe('cross');
  });
});

describe('directory search helpers', () => {
  const gc = getProjectBySlug('globalcare')!;
  it('matches case-insensitively and explains hidden tech hits', () => {
    const tech = gc.techStack[0].toLowerCase();
    expect(matchesQuery(gc, tech)).toBe(true);
    expect(matchesQuery(gc, 'zzz-no-such-term')).toBe(false);
    const visibleQ = gc.nebula.shortName.toLowerCase();
    expect(matchHint(gc, visibleQ)).toBeNull();
  });
});

describe('shared data & platform helpers', () => {
  it('derives catalogue counts instead of hard-coding them', () => {
    expect(PORTFOLIO_STATS.projects).toBe(PROJECTS.length);
    expect(TRACK_COUNTS.all).toBe(PROJECTS.length);
    expect(TRACK_OPTIONS.map((o) => o.value)).toEqual(['all', 'ai-fullstack', 'ai-agent', 'observability', 'cross-platform']);
  });
  it('formats shortcuts for non-Apple environments (SSR/Node default)', () => {
    expect(formatShortcut('mod+k')).toBe('Ctrl K');
    expect(formatShortcut('esc')).toBe('Esc');
  });
});

describe('telemetry funnel summary', () => {
  it('aggregates zero-PII session events', () => {
    const ev = (name: UxEventRecord['name'], meta?: UxEventRecord['meta']): UxEventRecord => ({ name, ts: 0, meta });
    const s = summarizeUxEvents([
      ev('first_nebula', { ms: 4200 }),
      ev('nebula_open'), ev('nebula_open'), ev('nebula_open'), ev('nebula_open'),
      ev('flight_interrupt'),
      ev('project_step', { via: 'arrow-next' }), ev('project_step', { via: 'arrow-next' }), ev('project_step', { via: 'recommend' }),
      ev('directory_search', { length: 3, results: 0, zero: true }), ev('directory_search', { length: 4, results: 2, zero: false }),
      ev('panel_dwell', { id: 'globalcare', ms: 9000 }), ev('panel_dwell', { id: 'sciagent', ms: 3000 }), ev('panel_dwell', { id: 'globalcare', ms: 1000 }),
      ev('recommend_click'),
    ]);
    expect(s.firstNebulaMs).toBe(4200);
    expect(s.interruptRate).toBeCloseTo(0.25);
    expect(s.stepsByVia).toEqual({ 'arrow-next': 2, recommend: 1 });
    expect(s.zeroResultSearches).toBe(1);
    expect(s.medianDwellMs).toBe(3000);
    expect(s.topDwell[0]).toEqual({ id: 'globalcare', ms: 10000 });
    expect(s.recommendClicks).toBe(1);
  });
});
