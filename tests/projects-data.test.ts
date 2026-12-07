import { describe, expect, it } from 'vitest';
import { CAPABILITY_PILLARS } from '../src/data/capabilities';
import {
  CAPABILITIES_NEBULA,
  METHODOLOGY_PILLARS,
  PROFILE,
  SKILL_CLUSTERS,
  TIMELINE_MILESTONES,
} from '../src/data/profile';
import { getProjectBySlug, PROJECTS } from '../src/data/projects';

describe('portfolio data integrity', () => {
  it('contains exactly 10 curated projects (5 flagship + 5 spotlight) with unique slugs', () => {
    expect(PROJECTS).toHaveLength(10);
    const flagships = PROJECTS.filter((p) => p.tier === 'flagship');
    const spotlights = PROJECTS.filter((p) => p.tier === 'spotlight');

    expect(flagships).toHaveLength(5);
    expect(spotlights).toHaveLength(5);

    expect(flagships.map((p) => p.slug).sort()).toEqual([
      'aiops-platform',
      'geopulse',
      'globalcare',
      'sciagent',
      'token-metering',
    ]);
    expect(spotlights.map((p) => p.slug).sort()).toEqual([
      'campus-credit-os',
      'cookie-app',
      'fujutong',
      'secbench-runner',
      'shopinsight',
    ]);

    const slugs = new Set(PROJECTS.map((p) => p.slug));
    expect(slugs.size).toBe(10);
  });

  it('assigns a dedicated architecture diagram key and capability tags to every project', () => {
    const keys = new Set(PROJECTS.map((p) => p.architectureKey));
    expect(keys.size).toBe(10);

    for (const project of PROJECTS) {
      expect(project.capabilityTags.length).toBeGreaterThan(0);
      expect(project.capabilityIds.length).toBeGreaterThan(0);
      expect(project.tracks.length).toBeGreaterThan(0);
    }
  });

  it('enforces public/private visibility boundaries strictly', () => {
    const publicProjects = PROJECTS.filter((p) => p.visibility === 'public');
    const privateProjects = PROJECTS.filter((p) => p.visibility === 'private-desensitized');

    expect(publicProjects.map((p) => p.slug).sort()).toEqual([
      'campus-credit-os',
      'token-metering',
    ]);
    expect(privateProjects).toHaveLength(8);

    for (const pub of publicProjects) {
      expect(pub.repoUrl).toMatch(/^https:\/\/github\.com\/yungu-ovo\/[A-Za-z0-9_.-]+$/);
    }

    for (const priv of privateProjects) {
      expect(priv.repoUrl).toBeUndefined();
      expect(priv.desensitizationNote?.length).toBeGreaterThan(10);
    }
  });

  it('enforces strict 1:1 bidirectional symmetry between CAPABILITY_PILLARS and PROJECTS[].capabilityIds', () => {
    expect(CAPABILITIES_NEBULA.id).toBe('capabilities');
    expect(CAPABILITIES_NEBULA.code).toBe('CORE · NEXUS');
    expect(CAPABILITIES_NEBULA.title).toBe('技术栈与工程能力');
    expect(CAPABILITIES_NEBULA.sector).toBe('core');

    expect(CAPABILITY_PILLARS).toHaveLength(8);
    expect(new Set(CAPABILITY_PILLARS.map((c) => c.domain))).toEqual(
      new Set(['ai-fullstack', 'ai-agent', 'observability', 'cross-platform']),
    );

    const pillarById = new Map(CAPABILITY_PILLARS.map((p) => [p.id, p]));
    expect(pillarById.size).toBe(CAPABILITY_PILLARS.length);

    // Forward: CAPABILITY_PILLARS[].projectSlugs -> PROJECTS[].capabilityIds
    for (const pillar of CAPABILITY_PILLARS) {
      expect(pillar.projectSlugs.length).toBeGreaterThan(0);
      expect(new Set(pillar.projectSlugs).size).toBe(pillar.projectSlugs.length);

      for (const slug of pillar.projectSlugs) {
        const project = getProjectBySlug(slug);
        expect(project).toBeDefined();
        expect(project!.capabilityIds).toContain(pillar.id);
      }
    }

    // Reverse: PROJECTS[].capabilityIds -> CAPABILITY_PILLARS[].projectSlugs
    for (const project of PROJECTS) {
      expect(project.capabilityIds.length).toBeGreaterThanOrEqual(1);
      expect(new Set(project.capabilityIds).size).toBe(project.capabilityIds.length);

      for (const capId of project.capabilityIds) {
        const pillar = pillarById.get(capId);
        expect(pillar).toBeDefined();
        expect(pillar!.projectSlugs).toContain(project.slug);
      }
    }
  });

  it('keeps skill clusters, methodology pillars, timeline milestones, and profile info aligned', () => {
    expect(PROFILE.displayName).toBe('yungu');
    expect(PROFILE.handle).toBe('yungu-ovo');
    expect(PROFILE.email).toBe('2810193018@qq.com');
    expect(PROFILE.githubUrl).toBe('https://github.com/yungu-ovo');
    expect(PROFILE.metrics).toHaveLength(4);

    expect(SKILL_CLUSTERS).toHaveLength(5);
    for (const cluster of SKILL_CLUSTERS) {
      expect(cluster.x).toBeGreaterThan(0);
      expect(cluster.x).toBeLessThan(100);
      expect(cluster.y).toBeGreaterThan(0);
      expect(cluster.y).toBeLessThan(100);
      expect(cluster.relatedSlugs.length).toBeGreaterThan(0);
      for (const slug of cluster.relatedSlugs) {
        expect(getProjectBySlug(slug)).toBeDefined();
      }
    }

    expect(METHODOLOGY_PILLARS).toHaveLength(3);
    for (const pillar of METHODOLOGY_PILLARS) {
      expect(pillar.engineeringOutcome.length).toBeGreaterThan(10);
      expect(pillar.relatedSlugs.length).toBeGreaterThan(0);
      for (const slug of pillar.relatedSlugs) {
        expect(getProjectBySlug(slug)).toBeDefined();
      }
    }

    expect(TIMELINE_MILESTONES).toHaveLength(4);
    for (const milestone of TIMELINE_MILESTONES) {
      expect(milestone.relatedSlugs.length).toBeGreaterThan(0);
      for (const slug of milestone.relatedSlugs) {
        expect(getProjectBySlug(slug)).toBeDefined();
      }
    }
  });

  it('positions all 11 desktop nebulae within safe bounds with >= 15% pairwise Euclidean spacing', () => {
    const nodes = [
      { id: CAPABILITIES_NEBULA.id, x: CAPABILITIES_NEBULA.x, y: CAPABILITIES_NEBULA.y },
      ...PROJECTS.map((p) => ({ id: p.slug, x: p.nebula.x, y: p.nebula.y })),
    ];

    expect(nodes).toHaveLength(11);

    for (const node of nodes) {
      expect(node.x).toBeGreaterThanOrEqual(10);
      expect(node.x).toBeLessThanOrEqual(90);
      expect(node.y).toBeGreaterThanOrEqual(18);
      expect(node.y).toBeLessThanOrEqual(80);
    }

    for (let i = 0; i < nodes.length; i += 1) {
      for (let j = i + 1; j < nodes.length; j += 1) {
        const a = nodes[i];
        const b = nodes[j];
        const distance = Math.hypot(a.x - b.x, a.y - b.y);
        expect(
          distance,
          `Nebulae ${a.id} (${a.x}, ${a.y}) and ${b.id} (${b.x}, ${b.y}) too close: ${distance.toFixed(2)}%`,
        ).toBeGreaterThanOrEqual(15);
      }
    }
  });
});
