import type { MethodologyPillar, SkillCluster, TimelineMilestone } from '../types/portfolio';

export const PROFILE = {
  handle: 'yungu-ovo',
  displayName: 'yungu',
  tagline: '仰望星海，落地工程',
  roleBadge: 'AI 全栈 & AI Agent 工程师',
  backgroundBadge: '本科计算机相关背景 · 端到端 AI-Native 工程实践者',
  heroHeadline: '让大模型从「生成内容」走向「可靠完成任务」',
  heroDescription:
    '聚焦 AI 全栈应用架构与可控 Multi-Agent 系统落地。覆盖 React / Vue / TypeScript 前端、Python FastAPI / Flask 后端、Kotlin 原生 Android 与 Electron 跨端工程；深耕 LangGraph 状态编排、两阶段工具安全提交、RAG / MCP 协议与 AgentOps 可观测治理。',
  email: '2810193018@qq.com',
  githubUrl: 'https://github.com/yungu-ovo',
  metrics: [
    {
      value: '1,100+',
      label: '真实项目核心代码提交',
      detail: '覆盖多端商业中台、科研智能体与开源工具',
    },
    {
      value: '10 项',
      label: '全栈与 Agent 工程交付',
      detail: '5 大核心旗舰架构 + 5 项专题跨栈探索',
    },
    {
      value: '4 端',
      label: '全链路跨栈工程能力',
      detail: 'Web 前端 · 后端服务 · Android 原生 · Electron',
    },
    {
      value: '5 层',
      label: '自动化测试与隐私门禁',
      detail: '172 单测 + 56 契约 + 42 渲染 + 13 隐私红线',
    },
  ],
} as const;

export const CAPABILITIES_NEBULA = {
  id: 'capabilities',
  code: 'CORE · NEXUS',
  title: '技术栈与工程能力',
  subtitle: 'AI 全栈 · Multi-Agent · 工程体系全景',
  x: 50,
  y: 49,
  accent: 'emerald' as const,
  sector: 'core' as const,
} as const;

export const METHODOLOGY_PILLARS: MethodologyPillar[] = [
  {
    id: 'layered-context',
    badge: 'AI Coding 工程范式',
    title: 'L1–L4 分层知识治理体系',
    subtitle: '让 AI 编程工具在 60MB+ 多仓工程中持续稳定输出',
    description:
      '面对跨前后端与知识库的超大规模业务代码，抛弃“把全部规则堆进单份 Prompt”的脆弱做法，在多套企业与个人项目中落地四层按需加载的知识架构（AGENTS.md 规范），显著压降上下文幻觉与回归风险。',
    layers: [
      {
        label: 'L1 · 热启动内核',
        detail: '极短硬约束、架构入口与红线清单，每次会话必载，严格禁止长文档回流',
      },
      {
        label: 'L1.5 · 业务域铁律',
        detail: '按业务域拆分的强不变量（数据类型、时区、资金口径），修改对应域前按需读取',
      },
      {
        label: 'L2 · 领域代码索引',
        detail: '业务对象命名映射、表结构字典与模块所有权边界，快速定位跨端变更范围',
      },
      {
        label: 'L3–L4 · 权威规范与冷文档',
        detail: '完整状态机流程图、接口契约、ADR 决策记录与发布排障手册',
      },
    ],
    engineeringOutcome:
      '在 60MB+ 三仓并行演进中维持强不变量与字段口径一致，降低长程协作下的上下文幻觉与跨模块回归风险。',
    relatedSlugs: ['aiops-platform', 'sciagent'],
  },
  {
    id: 'five-layer-gate',
    badge: '高可靠质量门禁',
    title: '五层自动化验证与隐私红线',
    subtitle: '以确定性工程护栏兜住大模型与全栈交付底线',
    description:
      '在 LLM FinOps 看板、科研平台与可控 Agent 系统中坚持“不变量驱动验证”——把资金精度、时区口径、接口契约、前端渲染与隐私边界全部写进自动化检查脚本，在合入前自动拦截 silent failure。',
    layers: [
      {
        label: 'Layer 1 · 核心领域单测',
        detail: '172 项 pytest 覆盖微美元 Decimal 核算、流式去重与状态机边界',
      },
      {
        label: 'Layer 2 · HTTP 契约冒烟',
        detail: '56 项端到端 API 契约断言，保障前后端接口零静默漂移',
      },
      {
        label: 'Layer 3 · 前端渲染校验',
        detail: '42 项 Node DOM 桩渲染检查，在无浏览器环境下快速验证数据看板逻辑',
      },
      {
        label: 'Layer 4–5 · 隐私红线 & 试点验收',
        detail: '13 项隐私静态检查 + 7 条试点验收报告，确保零凭据与零敏感数据外泄',
      },
    ],
    engineeringOutcome:
      '以五层确定性自动门禁拦截静默精度误差、契约漂移与隐私泄露，保证端到端可回放、可审计交付。',
    relatedSlugs: ['token-metering', 'globalcare', 'geopulse'],
  },
  {
    id: 'deterministic-guardrails',
    badge: '可控 Agent 设计哲学',
    title: '大模型能力与确定性规则解耦',
    subtitle: '看得清、分得对、办得成、不乱办',
    description:
      '生产环境最危险的不是模型答不出，而是“自信地乱承诺、乱调用”。在多套 Agent 系统中统一采用“语义理解交给 LLM，关键裁决与资金动作交回确定性引擎 + 两阶段提交”的分层设计。',
    layers: [
      {
        label: '语义与感知层（LLM / VLM）',
        detail: '意图识别、多轮最少追问、铭牌 OCR 提取与证据化自然语言表达',
      },
      {
        label: '政策与规则层（Deterministic）',
        detail: 'SOP YAML 政策图、资格锁、合规公式引擎，模型输出不可覆盖裁决结论',
      },
      {
        label: '执行与沙箱层（Tool Guardrails）',
        detail: '工具白名单默认拦截高危写操作，敏感执行必须经由决策卡两阶段确认',
      },
      {
        label: '观测与回放层（AgentOps）',
        detail: '双栏追踪台、回放对照与解析健康监控，让每一次 Agent 决策皆可审计',
      },
    ],
    engineeringOutcome:
      '实现高对抗场景下无存根越权承诺严格归零、合规数值算式 100% 锁定确定性规则引擎。',
    relatedSlugs: ['globalcare', 'fujutong', 'secbench-runner'],
  },
];

export const SKILL_CLUSTERS: SkillCluster[] = [
  {
    id: 'ai-agent',
    name: 'AI Agent & 大模型工程',
    constellationCode: 'α · ORION',
    accent: 'emerald',
    description: '多智能体编排、可控工具调用、混合检索与评测体系',
    x: 24,
    y: 26,
    skills: [
      { name: 'LangGraph 状态机', core: true },
      { name: 'Multi-Agent 编排', core: true },
      { name: 'MCP 协议接入', core: true },
      { name: 'Hybrid RAG / 重排', core: true },
      { name: 'Two-Stage Commit', core: true },
      { name: 'Prompt & SOP 政策图' },
      { name: '多模型与视觉路由' },
      { name: 'AgentOps / FinOps' },
    ],
    relatedSlugs: ['globalcare', 'sciagent', 'secbench-runner', 'shopinsight'],
  },
  {
    id: 'frontend-cross',
    name: '前端交互 & 多端跨栈',
    constellationCode: 'β · CYGNUS',
    accent: 'cyan',
    description: '现代 Web 应用、复杂画布交互、原生移动端与桌面采集端',
    x: 74,
    y: 24,
    skills: [
      { name: 'TypeScript', core: true },
      { name: 'React 19 / TanStack', core: true },
      { name: 'Vue 3 / Element Plus', core: true },
      { name: 'Vite / Tailwind CSS', core: true },
      { name: 'Kotlin / Jetpack Compose', core: true },
      { name: 'Electron + Playwright' },
      { name: 'PWA / WebGL / SVG 架构可视化' },
      { name: '双视图交互画布' },
    ],
    relatedSlugs: ['sciagent', 'geopulse', 'cookie-app', 'campus-credit-os'],
  },
  {
    id: 'backend-data',
    name: '后端服务 & 数据存储',
    constellationCode: 'γ · LYRA',
    accent: 'violet',
    description: '高可靠业务 API、并发控制、金融级精度与大表治理',
    x: 50,
    y: 52,
    skills: [
      { name: 'Python 3.11+', core: true },
      { name: 'FastAPI / Pydantic', core: true },
      { name: 'Flask / SQLAlchemy', core: true },
      { name: 'PostgreSQL / 分区表', core: true },
      { name: 'MySQL / SQLite WAL', core: true },
      { name: '行锁并发与幂等设计' },
      { name: '微美元 Decimal 核算' },
      { name: 'APScheduler 调度引擎' },
    ],
    relatedSlugs: ['aiops-platform', 'token-metering', 'geopulse', 'sciagent'],
  },
  {
    id: 'infra-ops',
    name: '架构安全 & 可观测运维',
    constellationCode: 'δ · CASSIOPEIA',
    accent: 'blue',
    description: '边缘部署、鉴权预热、沙箱边界与全链路追踪',
    x: 24,
    y: 78,
    skills: [
      { name: 'Docker / Compose', core: true },
      { name: 'EdgeOne / Caddy 网关', core: true },
      { name: 'HMAC / 令牌预热鉴权', core: true },
      { name: '对象存储（R2 / COS）' },
      { name: 'Sentry & 指标埋点' },
      { name: 'HTTP 目标白名单沙箱' },
      { name: 'GitHub Actions CI/CD' },
    ],
    relatedSlugs: ['geopulse', 'sciagent', 'aiops-platform', 'secbench-runner'],
  },
  {
    id: 'ai-coding',
    name: 'AI-Native 研发与质量工程',
    constellationCode: 'ε · AQUILA',
    accent: 'amber',
    description: '人机协同提效、分层知识管理与多层次自动化门禁',
    x: 76,
    y: 78,
    skills: [
      { name: 'L1–L4 分层 AGENTS.md', core: true },
      { name: 'pytest / Vitest / 契约冒烟', core: true },
      { name: '隐私红线静态扫描', core: true },
      { name: 'ADR 架构决策基线' },
      { name: '影子数据源对照验证' },
      { name: 'Gradle CI & Detekt' },
    ],
    relatedSlugs: ['aiops-platform', 'token-metering', 'cookie-app', 'fujutong'],
  },
];

export const TIMELINE_MILESTONES: TimelineMilestone[] = [
  {
    period: '2026.11 — 2026.12',
    title: '科研智能体全栈平台 & GEO 监测工作台深度交付',
    category: 'AI 全栈 · MCP · 分布式采集',
    summary:
      '跨三仓落地学术科研「研究构思」图谱双视图、高速模型同步直返、会话行锁与 MCP 资产引用；同步参与六端 Monorepo GEO 平台多引擎实时扣费、诊断报告导出与采集中台监控交付。',
    relatedSlugs: ['sciagent', 'geopulse'],
  },
  {
    period: '2026.10',
    title: '可控 Multi-Agent 密集攻坚与 LLM FinOps 开源发布',
    category: 'AI Agent · 安全护栏 · 开源',
    summary:
      '主导跨境售后可控 Multi-Agent 状态机与实时追踪台；完成受控安全靶场自主解题 Agent 与无障碍防幻觉出行平台；开源本地优先 LLM 成本看板（五层自动化测试全绿）。',
    relatedSlugs: ['globalcare', 'token-metering', 'secbench-runner', 'fujutong'],
  },
  {
    period: '2026.07 — 2026.09',
    title: '原生 Android 跨栈工程、可解释推荐 Agent 与产品原型',
    category: '跨端工程 · 推荐归因 · 产品建模',
    summary:
      '以第一贡献者主导 Kotlin + Jetpack Compose 本地优先课表客户端与 ADR 协作基线；独立构建影子对照可解释电商推荐 Agent；开源高校学业决策原型加分参谋部。',
    relatedSlugs: ['cookie-app', 'shopinsight', 'campus-credit-os'],
  },
  {
    period: '2025.12 — 2026.09',
    title: '企业级 AI 数字员工全栈中台持续迭代（715 次提交）',
    category: 'LangGraph · 资金结算 · 知识治理',
    summary:
      '深度参与大型多仓商业运营中台（FastAPI + LangGraph + PostgreSQL + React/TS）的前后端与知识库研发，锤炼高准确度财务结算幂等工程与 L1–L4 AI 协同规范。',
    relatedSlugs: ['aiops-platform'],
  },
];
