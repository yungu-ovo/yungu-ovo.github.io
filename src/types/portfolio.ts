export type ProjectTier = 'flagship' | 'spotlight';
export type ProjectVisibility = 'public' | 'private-desensitized';
export type ProjectTrack = 'ai-fullstack' | 'ai-agent' | 'observability' | 'cross-platform';
export type EngineeringDomain = ProjectTrack;
export type NebulaAccent = 'emerald' | 'cyan' | 'violet' | 'amber' | 'blue';

export type ArchitectureDiagramKey =
  | 'globalcare'
  | 'sciagent'
  | 'geopulse'
  | 'aiops-platform'
  | 'token-metering'
  | 'secbench-runner'
  | 'fujutong'
  | 'shopinsight'
  | 'cookie-app'
  | 'campus-credit-os';

export interface ScreenshotSlotSpec {
  id: string;
  /** 放入 public/screenshots/ 并配置此路径后自动点亮公网界面画廊，例如 '/screenshots/token-metering-dashboard.webp' */
  src?: string;
  targetFilename: string;
  title: string;
  caption: string;
  captureHint: string;
  maskingChecklist: string[];
  aspectRatio?: '16/10' | '16/9' | '9/16';
}

export interface StarHighlight {
  challenge: string;
  solution: string;
  impact: string;
}

export interface NebulaMeta {
  code: string;
  shortName: string;
  accent: NebulaAccent;
  /** Desktop spatial star-map coordinate (% of viewport width, 12..88) */
  x: number;
  /** Desktop spatial star-map coordinate (% of viewport height, 20..78) */
  y: number;
  sector: 'core' | 'inner-ring' | 'outer-rim';
}

export interface ProjectCaseStudy {
  slug: string;
  tier: ProjectTier;
  visibility: ProjectVisibility;
  /** 仅 public 仓库填写 GitHub 公开 URL；private-desensitized 项目严禁填写 */
  repoUrl?: string;
  tracks: ProjectTrack[];
  title: string;
  subtitle: string;
  period: string;
  role: string;
  contributionBadge: string;
  summary: string;
  metrics: { label: string; value: string }[];
  techStack: string[];
  /** Pure technical & architectural capability keywords */
  capabilityTags: string[];
  /** Bidirectional foreign keys referencing CAPABILITY_PILLARS[].id */
  capabilityIds: string[];
  nebula: NebulaMeta;
  architectureKey: ArchitectureDiagramKey;
  architectureSummary: string;
  highlights: StarHighlight[];
  desensitizationNote?: string;
  /** 可选预留：后续如需补充真实竞赛获奖名次或脱敏业务增长指标可直接填入 */
  awards?: string[];
  businessImpact?: string[];
  screenshots: ScreenshotSlotSpec[];
}

export interface CapabilityPillar {
  id: string;
  domain: EngineeringDomain;
  domainLabel: string;
  title: string;
  subtitle: string;
  description: string;
  techHighlights: string[];
  proofPoints: string[];
  /** Bidirectional foreign keys referencing PROJECTS[].slug */
  projectSlugs: string[];
  accent: Exclude<NebulaAccent, 'blue'>;
}

export interface MethodologyPillar {
  id: string;
  badge: string;
  title: string;
  subtitle: string;
  description: string;
  layers: { label: string; detail: string }[];
  engineeringOutcome: string;
  relatedSlugs: string[];
}

export interface SkillCluster {
  id: string;
  name: string;
  constellationCode: string;
  accent: NebulaAccent;
  description: string;
  x: number;
  y: number;
  skills: { name: string; core?: boolean }[];
  relatedSlugs: string[];
}

export interface TimelineMilestone {
  period: string;
  title: string;
  category: string;
  summary: string;
  relatedSlugs: string[];
}
