import type { CapabilityPillar } from '../types/portfolio';

export const CAPABILITY_PILLARS: CapabilityPillar[] = [
  // ============ AI 全栈架构 (ai-fullstack) ============
  {
    id: 'cap-fullstack-e2e',
    domain: 'ai-fullstack',
    domainLabel: 'AI 全栈架构',
    title: '端到端多端全栈闭环交付',
    subtitle: 'Web · 服务端 · 原生 Android · Electron 桌面端全链路贯通',
    description:
      '不局限于单一语言或技术层，能够在 Web（React/Vue/TS）、服务端（FastAPI/Flask/PG/MySQL）、原生 Android（Kotlin）与 Electron 桌面端之间快速打通完整业务链路。',
    techHighlights: ['React 19 / Vue 3 / TS', 'FastAPI / Flask', 'PostgreSQL / MySQL', 'Kotlin / Electron'],
    proofPoints: [
      '六端 Monorepo（工作台 / 后台 / 官网 / API / 采集中台 / Electron 端）全链路开发',
      'Vue 3 结构画布 ↔ 图谱双视图实时同步编辑 + Flask 自治库 7 表联动',
      'Kotlin + Jetpack Compose 原生 Android 多模块架构与 WebView SSO 解析',
    ],
    projectSlugs: ['sciagent', 'geopulse', 'aiops-platform', 'cookie-app'],
    accent: 'emerald',
  },
  {
    id: 'cap-ai-native-ux',
    domain: 'ai-fullstack',
    domainLabel: 'AI 全栈架构',
    title: 'AI 原生体验优化与推理提速降级',
    subtitle: '低延迟同步直返、优雅降级与确定性产品体验打磨',
    description:
      '聚焦真实业务里的延迟、幻觉与弱网痛点，通过高速模型同步直返、优雅降级轮询、确定性规则隔离与流式体验设计，把大模型能力打磨成稳定可用的产品。',
    techHighlights: ['高速模型同步直返', '自动降级轮询', '多章节原地 PDF 排版', '零依赖高保真原型'],
    proofPoints: [
      '方向推荐从轮询重构为直连高速模型同步直返 + 自动降级轮询与缺口进度反馈',
      'VLM 铭牌识别与确定性 Wh 合规规则引擎彻底解耦，无密钥也能完整降级体验',
      '智能体诊断报告 00–08 多章节 PDF 原地排版导出与三栏拖拽内容工作台',
    ],
    projectSlugs: ['sciagent', 'geopulse', 'fujutong', 'campus-credit-os'],
    accent: 'cyan',
  },
  {
    id: 'cap-concurrency-finance',
    domain: 'ai-fullstack',
    domainLabel: 'AI 全栈架构',
    title: '高并发、资金安全与数据可信工程',
    subtitle: '行锁串行化、幂等结算、按月分区与微美元金融级精度',
    description:
      '对并发冲突、金额精度与跨端鉴权保持敬畏，在企业结算中台、实时扣费引擎与成本看板中落实行锁、幂等、分表分区与金融级精度核算。',
    techHighlights: ['行锁防重 + 409 预热重试', 'INTEGER 微美元 Decimal', '幂等资金结算', 'PG 按月分区大表'],
    proofPoints: [
      '会话行锁串行化首次建稿 + 服务端判重 + 嵌入式令牌 409 静默预热重试',
      '全链路 INTEGER 微美元（1e-6 USD）+ Decimal 分摊，彻底消除二进制浮点误差',
      '企业级多渠道费率/提成/批次定价幂等结算 + PG 按月分区采集中台实时扣点',
    ],
    projectSlugs: ['aiops-platform', 'token-metering', 'geopulse', 'sciagent'],
    accent: 'violet',
  },

  // ============ AI Agent 系统 (ai-agent) ============
  {
    id: 'cap-agent-orchestration',
    domain: 'ai-agent',
    domainLabel: 'AI Agent 系统',
    title: 'Multi-Agent 状态编排与任务规划',
    subtitle: 'LangGraph 显式状态机、多意图路由与长时预算调度',
    description:
      '深入实践基于 LangGraph 的显式状态机编排、多意图分流路由与任务生命周期管理，让复杂长链路场景下的 Agent 具备可预测的规划与恢复能力。',
    techHighlights: ['LangGraph 状态机', '多意图 SOP 路由', '6h 预算调度器', '多模型/视觉调度'],
    proofPoints: [
      'LangGraph Case 状态机承载多意图分流、国家/渠道 SOP 路由、最少追问与专席升级',
      '6 小时托管预算调度器，支持单题异常隔离、部分分留存与缺模型熔断停机',
      '生产级 FastAPI + LangGraph 内容与业务流引擎支撑多模型/视觉任务调度',
    ],
    projectSlugs: ['globalcare', 'secbench-runner', 'aiops-platform'],
    accent: 'emerald',
  },
  {
    id: 'cap-agent-guardrails',
    domain: 'ai-agent',
    domainLabel: 'AI Agent 系统',
    title: '工具安全执行、沙箱边界与防幻觉',
    subtitle: '政策图、两阶段提交、网络白名单与 Grounded 实证校验',
    description:
      '针对高风险工具调用与模型越权承诺，构建政策图、工具白名单、两阶段提交、网络白名单与 Grounded 证据校验等硬性护栏。',
    techHighlights: ['SOP YAML 政策图', '决策卡两阶段提交', 'HTTP 白名单沙箱', 'Grounded Flag 校验'],
    proofPoints: [
      'SOP YAML 政策图 + 高危退款工具默认拦截 + 决策卡两阶段提交，情绪升压测试 0 越界承诺',
      '受控靶场 HTTP 目标白名单禁跳转 + 仅提交响应正文实存 Flag（拦截模型编造）',
      '多模态读取铭牌参数，算式与合规裁决 100% 锁定服务端规则引擎并显式丢弃模型算值',
    ],
    projectSlugs: ['globalcare', 'secbench-runner', 'fujutong'],
    accent: 'violet',
  },
  {
    id: 'cap-rag-mcp-memory',
    domain: 'ai-agent',
    domainLabel: 'AI Agent 系统',
    title: '混合检索 RAG、MCP 协议与可解释画像',
    subtitle: '混合召回重排、MCP 权限资产引用与时间衰减归因',
    description:
      '打通外部知识与结构化业务上下文：涵盖混合召回重排与引用校验、MCP 工具协议按权限读取领域资产，以及时间衰减用户记忆画像。',
    techHighlights: ['Hybrid RAG 重排校验', 'MCP get_reference', '时间衰减用户画像', '影子表对照映射'],
    proofPoints: [
      '过滤 + 混合召回 + 重排 + 引用校验 + 空结果自动升级转人工的闭环检索链路',
      '科研平台集成 MCP get_reference 端点，按会话发起人鉴权读取六类结构化科研资产',
      '电商推荐 Agent 引入时间衰减权重、影子表对照与不篡改排序的解释型对话',
    ],
    projectSlugs: ['globalcare', 'sciagent', 'shopinsight', 'aiops-platform'],
    accent: 'cyan',
  },

  // ============ 可观测与数据工程 (observability) ============
  {
    id: 'cap-agentops-observability',
    domain: 'observability',
    domainLabel: '可观测与数据工程',
    title: 'AgentOps 可观测性、评测与成本治理',
    subtitle: '水位增量采集、双栏回放追踪台、脱敏审计与指标埋点',
    description:
      '把黑盒大模型变成“可观测、可回放、可算账”的生产系统：覆盖日志水位增量采集、流式去重定价、预算预警与回放对照评测台。',
    techHighlights: ['水位增量扫描 & 去重', '双栏追踪回放台', '三档预算告警收敛', '脱敏审计 & Sentry'],
    proofPoints: [
      '开源本地优先 LLM Token 成本看板：版本化价格表、烧钱速率预测、解析健康度与数据新鲜度',
      '双栏客户面 / 实时追踪台持续观测情绪档、资格锁与承诺计数，支持回放 vs 实时模型对照',
      '审计日志红线脱敏（只记动作与错误类型，不落密钥与提示正文）+ 影子表迁移口径对照',
    ],
    projectSlugs: ['token-metering', 'globalcare', 'secbench-runner', 'geopulse', 'shopinsight'],
    accent: 'amber',
  },

  // ============ 跨端与研发工程体系 (cross-platform) ============
  {
    id: 'cap-ai-coding-cross-stack',
    domain: 'cross-platform',
    domainLabel: '跨端与研发工程体系',
    title: '跨端协同与 AI-Native 研发质量门禁',
    subtitle: 'L1–L4 分层知识治理、五层自动化验证与原生移动端工程规范',
    description:
      '把 AI 编程工具与多端协同从经验驱动升级为受控工程流，通过分层知识内核、ADR 架构决策记录与五层自动化测试/隐私红线，保障高速迭代下的跨端可维护性。',
    techHighlights: ['L1–L4 AGENTS.md', '五层自动化门禁', 'ADR 决策 & Detekt CI', 'Electron / Android / Web'],
    proofPoints: [
      '在 60MB+ 多仓体系中维护 L1–L4 分层知识库（AGENTS.md），统一领域语义与硬不变量',
      '五层自动化回归体系（172 pytest + 56 契约 + 42 DOM 渲染 + 13 隐私红线 + 7 验收）',
      'Android 端落地 14 份基线文档 + ADR 决策记录 + Gradle CI/Detekt 与单文件原型工程抽象',
    ],
    projectSlugs: ['aiops-platform', 'token-metering', 'cookie-app', 'campus-credit-os', 'geopulse'],
    accent: 'amber',
  },
];
