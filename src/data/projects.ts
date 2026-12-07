import type { ProjectCaseStudy } from '../types/portfolio';

export const PROJECTS: ProjectCaseStudy[] = [
  // =========================================================================
  // 旗舰代表作（5 项）
  // =========================================================================
  {
    slug: 'globalcare',
    tier: 'flagship',
    visibility: 'private-desensitized',
    tracks: ['ai-agent', 'ai-fullstack'],
    title: 'GlobalCare · 跨境售后可控 Multi-Agent 系统',
    subtitle: '看得清、分得对、办得成、不乱办的跨境硬件售后多智能体与评测追踪台',
    period: '2026.09 — 2026.10',
    role: '核心架构负责人 / 第一贡献者',
    contributionBadge: '第一贡献者 · 59 次提交',
    summary:
      '面向复杂跨境硬件售后场景构建的端到端可控 Multi-Agent 系统。基于 FastAPI + LangGraph 编排多意图分流与国家/渠道 SOP 政策图，通过工具白名单与「决策卡两阶段提交」杜绝越权退款与无根据承诺，并配套双栏客户面/追踪台实现情绪、资格锁与回放对照的全链路观测。',
    metrics: [
      { label: '核心贡献', value: '59 commits (#1)' },
      { label: '无存根越权承诺', value: '0 句' },
      { label: '压力对照验证', value: '4 级升压 + 诱导' },
      { label: '系统形态', value: 'LangGraph + PWA' },
    ],
    techStack: [
      'Python',
      'FastAPI',
      'LangGraph',
      'Pydantic',
      'Hybrid Retrieval',
      'SOP YAML',
      'React / TS',
      'PWA',
      'Docker',
    ],
    capabilityTags: ['Multi-Agent', 'LangGraph', '两阶段提交', '安全护栏', '混合检索 RAG', 'AgentOps 追踪台'],
    capabilityIds: [
      'cap-agent-orchestration',
      'cap-agent-guardrails',
      'cap-rag-mcp-memory',
      'cap-agentops-observability',
    ],
    nebula: {
      code: 'F-02 · AGENT',
      shortName: 'GlobalCare',
      accent: 'cyan',
      x: 17,
      y: 25,
      sector: 'inner-ring',
    },
    architectureKey: 'globalcare',
    architectureSummary:
      'PWA 双栏客户端（客户面 / 追踪台）→ FastAPI + LangGraph 状态机 → SOP 政策图与混合检索重排 → 工具白名单 + 决策卡两阶段确认执行。',
    highlights: [
      {
        challenge:
          '高对抗客服场景（连续情绪升压、要求特批退款、话术诱导“你们不是都给换新吗”）下，普通 LLM 极易产生幻觉承诺或误调高危退款接口。',
        solution:
          '设计 SOP YAML 政策图 + Pydantic 资格锁 + 工具白名单（create_refund 默认硬拦截）+「决策卡两阶段提交」机制，区分“建议草稿”与“确认执行”，并增加情绪/安全停手闸门。',
        impact:
          '在四轮情绪升压与话术诱导回放对照测试中（对照组出现 12 句越权承诺），系统保持资格锁稳定且客户可见无存根承诺严格为 0，准确触发专席升级与 RMA/ESC 回执。',
      },
      {
        challenge:
          '跨国购买/使用政策复杂、用户描述常缺型号或仅附经销商小票图片，传统单轮检索易产生误判或反复冗长追问。',
        solution:
          '构建过滤 + 混合召回 + 重排 + 引用校验 + 空结果自动升级的检索包，结合服务护照取证、型号点选、小票原文框选核验与“最少追问”状态流转，对无售后信号的闲聊自然放行不误进取证。',
        impact:
          '跑通自助排障结案、小票授权核验发 RMA 回执、过保/安全红线正确拒办升级等全链路闭环，消除伪造订单号风险。',
      },
      {
        challenge:
          '多智能体决策过程黑盒难调试，现场演示与离线评测缺乏可视化对照手段。',
        solution:
          '打造左侧客户对话 + 右侧实时追踪台双栏界面，暴露情绪档、资格锁与承诺计数，并提供 /api/evals/summary 评测摘要与固定回放 / 实时模型双模式对照。',
        impact:
          '完整沉淀可观测、可复现的 AgentOps 调试与演示基线，支撑端到端质量门禁验证。',
      },
    ],
    desensitizationNote:
      '本项目为竞赛私有架构复盘，已隐去原始仓库链接、部署地址与未公开测试样例，仅展示通用架构设计与脱敏工程方法。',
    screenshots: [
      {
        id: 'globalcare-stage',
        targetFilename: 'globalcare-stage.webp',
        title: '双栏追踪台 · 情绪档与资格锁监控',
        caption: '左侧客户多轮升压对话，右侧实时追踪情绪档、资格锁与对照组承诺差异。',
        captureHint: '使用脱敏回放模式打开 ?ops=1 或 ?stage=1 双栏视图，截取升压对照完成后的整屏画面。',
        maskingChecklist: ['确认使用本地脱敏 mock 数据', '裁切或遮挡浏览器地址栏 IP 与端口'],
        aspectRatio: '16/10',
      },
      {
        id: 'globalcare-decision',
        targetFilename: 'globalcare-decision.webp',
        title: '决策卡两阶段提交与小票框选核验',
        caption: '展示服务护照取证、经销商小票原文对齐框选及两阶段确认生成的模拟回执。',
        captureHint: '触发经销商小票无订单路径，截取决策卡确认与 RMA 模拟回执画面。',
        maskingChecklist: ['确认画面均为模拟回执号，无真实用户信息'],
        aspectRatio: '16/10',
      },
    ],
  },
  {
    slug: 'sciagent',
    tier: 'flagship',
    visibility: 'private-desensitized',
    tracks: ['ai-fullstack', 'ai-agent'],
    title: 'SciAgent · 学术科研智能体全栈协作平台',
    subtitle: '多仓协同的科研行业全栈外壳、图谱双视图画布、高速模型直返与 MCP 资产协议',
    period: '2026.10 — 2026.12',
    role: '核心全栈开发工程师',
    contributionBadge: '跨三仓核心交付 · 177 次提交',
    summary:
      '支撑“教师派发任务 → 学生协同 AI 开展研究 → 产出快照回收与评阅”闭环的学术科研智能体全栈平台。跨越 Vue 3 + TypeScript 前端（68 commits）、Flask + MySQL 后端（39 commits）与接入知识库（70 commits），主导「研究构思」图谱双视图、模型同步直返优化、会话并发防重与嵌入式鉴权预热。',
    metrics: [
      { label: '跨三仓提交', value: '177 commits' },
      { label: '全栈覆盖', value: '11 页双端 + 7 表' },
      { label: '协议集成', value: 'MCP get_reference' },
      { label: '并发治理', value: '行锁串行 + 409 重试' },
    ],
    techStack: [
      'Vue 3',
      'TypeScript',
      'Element Plus',
      'Vite',
      'Python',
      'Flask',
      'SQLAlchemy',
      'MySQL',
      'MCP',
      'HMAC 鉴权',
      'EdgeOne',
    ],
    capabilityTags: ['AI 全栈闭环', 'Vue 3 + Flask', 'MCP 工具端点', '并发与行锁', 'LLM 响应提速', '鉴权治理'],
    capabilityIds: [
      'cap-fullstack-e2e',
      'cap-ai-native-ux',
      'cap-concurrency-finance',
      'cap-rag-mcp-memory',
    ],
    nebula: {
      code: 'F-03 · RESEARCH',
      shortName: 'SciAgent',
      accent: 'violet',
      x: 81,
      y: 24,
      sector: 'inner-ring',
    },
    architectureKey: 'sciagent',
    architectureSummary:
      '教师/学生 11 页 Vue 3 液态玻璃外壳 → 边缘网关与直连路由（mipUrl）→ Flask 自治库 7 表 + MCP 资产端点 ↔ 基座模型中台与会话引擎。',
    highlights: [
      {
        challenge:
          '「研究构思 · 推荐方向换一批」原先经由通用 Agent 异步轮询，首响等待长；同一会话高频触发首次建稿时还存在并发生成双份产物的竞态缺陷。',
        solution:
          '将换一批链路重构为直连中台高速模型并关闭非必要思考模式实现同步直返（保留加速降级轮询兜底），同时在服务端引入会话行锁串行化首次建稿与方向题名判重。',
        impact:
          '显著缩短方向刷新等待时间，前端新增挖掘缺口进度提示并彻底消除并发双写脏数据。',
      },
      {
        challenge:
          '科研外壳以嵌入式模式接入上游能力基座，令牌冷启动时易触发 409 未授权中断，且跨组织选人弹窗角色核验不一致。',
        solution:
          '在前端实现嵌入式令牌后台静默预热并在 409 时自动预热重试，后端透传预热状态并补齐基座成员目录自适应融合与 JIT 角色复核。',
        impact:
          '消除用户首次点击 AI 功能的冷启动报错，统一三处选人弹窗的账号搜索、分组置顶与权限一致性。',
      },
      {
        challenge:
          '科研人员需要同时以结构化列表和关联图谱推演研究变量，并让对话模型安全读取文献、实验方案、数据分析等六类存量资产。',
        solution:
          '在研究构思画布新增「图谱视图」并支持编辑态按列增删改变量与双视图实时同步；后端开放 MCP get_reference 工具端点按会话发起人鉴权读取资产全文。',
        impact:
          '打通“资产沉淀 → 对话框加号引用 → 模型经 MCP 读全文 → 新产物写回”的完整科研 AI 飞轮。',
      },
    ],
    desensitizationNote:
      '商业项目强脱敏复盘：已彻底隐去合作方及客户品牌名称、内网/测试域名、服务码、GitLab 内部路径与接口凭据，仅阐述通用全栈架构与个人核心贡献。',
    screenshots: [
      {
        id: 'sciagent-canvas',
        targetFilename: 'sciagent-canvas.webp',
        title: '研究构思 · 结构画布与图谱双视图',
        caption: '展示结构化变量画布与关联图谱双视图实时编辑同步及方向推荐进度反馈。',
        captureHint: '使用本地演示账号打开研究构思页面，切换至图谱视图并展开推荐方向面板截屏。',
        maskingChecklist: [
          '必须遮挡左上角品牌 Logo 与名称',
          '必须裁切浏览器地址栏真实域名',
          '遮挡右上角用户头像与真实姓名',
        ],
        aspectRatio: '16/10',
      },
      {
        id: 'sciagent-workspace',
        targetFilename: 'sciagent-workspace.webp',
        title: '科研任务闭环与六类资产管理台',
        caption: '展示五态任务流转、快照提交与文献/实验/数据分析等科研资产管理。',
        captureHint: '进入教师/学生项目工作台，展示任务状态列表与资产引用面板。',
        maskingChecklist: ['隐藏真实项目名、院校名与成员账号信息', '不露出测试环境域名'],
        aspectRatio: '16/10',
      },
    ],
  },
  {
    slug: 'geopulse',
    tier: 'flagship',
    visibility: 'private-desensitized',
    tracks: ['ai-fullstack', 'observability'],
    title: 'GEO Pulse · 生成式引擎品牌监测与优化平台',
    subtitle: '六端 Monorepo 架构的多模型问答监测、采集中台监控、实时计费与智能诊断工作台',
    period: '2026.11 — 2026.12',
    role: '核心全栈开发工程师',
    contributionBadge: '六端全栈核心 · 48 次提交',
    summary:
      '面向生成式搜索时代（GEO）的品牌表现监测与内容优化平台。按预设问题定期向 6 大主流大模型真实提问、记录完整回答与引用来源，自动核算提及率、排名与口碑并生成多章节诊断报告与优化闭环。全栈涵盖 React/TS 工作台、运营监控后台、FastAPI 双库后端、按月分区采集中台与 Electron 采集节点。',
    metrics: [
      { label: '核心提交', value: '48 commits' },
      { label: '工程规模', value: '6 端 Monorepo' },
      { label: '监测覆盖', value: '6 大主流 AI 引擎' },
      { label: '页面体量', value: '13 工作台 + 16 后台' },
    ],
    techStack: [
      'TypeScript',
      'React',
      'FastAPI',
      'PostgreSQL 18',
      'psycopg 3',
      'Electron',
      'Playwright',
      'Caddy',
      'Docker',
      'EdgeOne',
    ],
    capabilityTags: ['多端 Monorepo', 'AI 评测与监测', '实时扣费计费', '按月分区大表', 'Electron 采集', 'PDF 报告工程'],
    capabilityIds: [
      'cap-fullstack-e2e',
      'cap-ai-native-ux',
      'cap-concurrency-finance',
      'cap-agentops-observability',
      'cap-ai-coding-cross-stack',
    ],
    nebula: {
      code: 'F-04 · PULSE',
      shortName: 'GEO Pulse',
      accent: 'amber',
      x: 21,
      y: 74,
      sector: 'inner-ring',
    },
    architectureKey: 'geopulse',
    architectureSummary:
      '官网 / 用户工作台（13 页）/ 运营后台（16 页）→ 核心 API（业务库）+ 独立采集中台（PG 按月分区库）↔ Electron 多账号桌面采集节点 → 6 大 AI 引擎。',
    highlights: [
      {
        challenge:
          '多引擎采集与报告生成涉及高并发任务调度、按成功结果精准扣点及多端登录态一致，任何环节脱节都会引发多扣费或节点失联。',
        solution:
          '落地登录滑块风控与各端统一 7 天会话，实现全量 6 引擎 7 档标准分档扣点及“采集成功实时扣费”机制；在运营端建设采集中心监控模块（总览、节点在线状态与任务分发追踪）。',
        impact:
          '打通从官网套餐选购、充值弹窗、实时计费到后台租户管理/搜索/导出的商业闭环与可观测体系。',
      },
      {
        challenge:
          'AI 品牌诊断报告章节繁多（00–08 共九节），原导出流程需反复新开标签页且长报告阅读导航困难。',
        solution:
          '接入智能体品牌诊断接口，重构顶部一体化吸顶筛选与章节页签，并将 PDF 导出改造为当前页原地打印排版；同步升级三栏内容优化编辑器（支持粘贴拖拽插图与引用追踪拆分）。',
        impact:
          '大幅提升报告浏览与一键打印导出体验，打通“监测诊断 → 内容生产 → 媒体投放 → 引用追踪”全链路。',
      },
    ],
    desensitizationNote:
      '商业项目强脱敏复盘：已全面移除商业客户及合作方标识、正式与测试域名、外部需求文档链接与真实租户监测数据，仅保留脱敏架构与个人全栈工程实践。',
    screenshots: [
      {
        id: 'geopulse-report',
        targetFilename: 'geopulse-report.webp',
        title: 'AI 品牌诊断报告与多引擎提及率看板',
        caption: '展示吸顶章节导航、多模型提及率/口碑统计与一体化诊断报告排版。',
        captureHint: '切换至演示品牌账号，截取诊断报告主视图或三栏内容优化编辑器。',
        maskingChecklist: ['仅使用示例/演示品牌数据', '遮挡真实域名、Logo 与租户名称'],
        aspectRatio: '16/10',
      },
      {
        id: 'geopulse-monitor',
        targetFilename: 'geopulse-monitor.webp',
        title: '采集中台监控 · 节点状态与任务分发',
        caption: '运营管理后台的采集总览、多引擎节点健康状态与任务调度追踪列表。',
        captureHint: '进入运营后台采集中心监控页，截取总览卡片与节点任务表。',
        maskingChecklist: ['隐藏真实节点 IP、内网主机名、租户 ID 与域名'],
        aspectRatio: '16/10',
      },
    ],
  },
  {
    slug: 'aiops-platform',
    tier: 'flagship',
    visibility: 'private-desensitized',
    tracks: ['ai-fullstack', 'ai-agent'],
    title: 'Enterprise AI Ops · 企业级 AI 数字员工与结算中台',
    subtitle: '超大规模多仓商业中台（FastAPI + LangGraph + React/TS）与 L1–L4 AI 协同治理',
    period: '2025.12 — 2026.09',
    role: '核心全栈开发工程师',
    contributionBadge: '长期核心全栈 · 715 次提交',
    summary:
      '面向企业级业务自动化的 AI 数字员工与全栈运营中台，秉持“事件感知 → 系统建议/AI 决策 → 确认/自动执行 → 多方通知”架构演进路线。长期深度参与后端（278 commits）、前端工作台（255 commits）与业务知识库（182 commits）三仓协同交付，沉淀复杂资金结算幂等工程与 L1–L4 AI-Native 知识分层治理体系。',
    metrics: [
      { label: '跨三仓真实提交', value: '715 commits' },
      { label: '架构技术栈', value: 'FastAPI + LangGraph' },
      { label: '代码仓体量', value: '>60MB 多仓协同' },
      { label: '知识治理', value: 'L1–L4 分层内核' },
    ],
    techStack: [
      'Python',
      'FastAPI',
      'LangGraph',
      'PostgreSQL',
      'PL/pgSQL',
      'React',
      'TypeScript',
      'TanStack Router',
      'Bun',
      'Cloudflare R2',
      'Read-only MCP',
      'Sentry',
    ],
    capabilityTags: ['大规模全栈', 'LangGraph', '多模型/视觉路由', '资金结算幂等', 'AI Coding 治理', '可观测性'],
    capabilityIds: [
      'cap-fullstack-e2e',
      'cap-concurrency-finance',
      'cap-agent-orchestration',
      'cap-rag-mcp-memory',
      'cap-ai-coding-cross-stack',
    ],
    nebula: {
      code: 'F-05 · AI-OPS',
      shortName: 'Enterprise AI Ops',
      accent: 'blue',
      x: 75,
      y: 73,
      sector: 'inner-ring',
    },
    architectureKey: 'aiops-platform',
    architectureSummary:
      'React/TS 运营工作台（EdgeOne Pages）→ FastAPI + LangGraph 后端（多模型/视觉通道 + 只读 MCP + 调度器 + PDF Worker）→ PostgreSQL + R2 对象存储。',
    highlights: [
      {
        challenge:
          '企业运营涉及多条业务线、阶梯佣金核算、多收款渠道费率、跨周期发薪窗口与审批链路由，任何类型混用、时区漂移或重复同步都会直接造成财务资损。',
        solution:
          '严格落实强数据类型与时区铁律（禁用裸本地时间/混表 JOIN），重构财务批次定价防呆（禁止未定价单据进入打款批次）、实现幂等同步回填与按业务归属动态命中的审批链路由，消除硬编码名单回落隐患。',
        impact:
          '保障数百次迭代中财务结算、考勤与审批核心链路零资损交付，并实现前后端规则口径完全对齐。',
      },
      {
        challenge:
          '代码规模超过 60MB 且跨前后端与知识库三仓并行演进，多人借助 AI 编程工具协作时容易产生字段口径漂移与跨模块回归。',
        solution:
          '深度实践并维护 L1（热启动内核）→ L1.5（业务铁律）→ L2（领域代码索引与对象命名）→ L3/L4（流程状态机与审计文档）四层知识架构，配合只读 MCP、请求指标埋点与 Sentry 告警闭环。',
        impact:
          '让团队成员与 AI Coding 代理都能按需精准定位业务不变量，大幅提升大型复杂商业系统的迭代效率与稳定性。',
      },
    ],
    desensitizationNote:
      '商业中台强脱敏复盘：已彻底隐去所属教育机构及子品牌名称、员工与审批人姓名、真实费率与薪资比例、生产域名、第三方密钥配置与内部仓库地址。',
    screenshots: [
      {
        id: 'aiops-dashboard',
        targetFilename: 'aiops-dashboard.webp',
        title: '企业运营中台脱敏工作台总览',
        caption: '展示多模块运营工作台、审批流与 AI 辅助任务队列（本地脱敏模拟数据）。',
        captureHint: '务必在本地使用纯虚构 Mock 数据启动后截屏，展示脱敏后的工作台布局。',
        maskingChecklist: [
          '严禁出现任何真实机构名、品牌名与人名',
          '严禁出现真实财务金额、薪资比例与手机号',
          '裁切浏览器域名栏与控制台信息',
        ],
        aspectRatio: '16/10',
      },
    ],
  },
  {
    slug: 'token-metering',
    tier: 'flagship',
    visibility: 'public',
    repoUrl: 'https://github.com/yungu-ovo/Token-usage-mertering',
    tracks: ['observability', 'ai-fullstack', 'ai-agent'],
    title: 'Token Usage Metering · 本地优先 LLM 成本可观测看板',
    subtitle: '零侵入、金融级微美元精度、水位增量采集与五层自动化门禁的 LLM FinOps 开源作品',
    period: '2026.10',
    role: '独立产品设计 & 全栈开发',
    contributionBadge: '公开开源 · 独立端到端交付',
    summary:
      '从零调研 15+ 个同类项目后独立设计与落地的本地优先 LLM 用量与成本可观测平台。采用日志解析侧零侵入路线，基于 FastAPI + SQLite（WAL + STRICT 表）+ APScheduler 与零构建原生 SVG 看板，重点攻克流式日志重复计数、价格表调价失真与告警口径漂移等真实 FinOps 顽疾。',
    metrics: [
      { label: '自动化测试', value: '172+56+42+13' },
      { label: '金额精度', value: 'INTEGER 微美元' },
      { label: '前端依赖', value: '零构建 / 零 CDN' },
      { label: '开源协议', value: 'MIT Public' },
    ],
    techStack: [
      'Python 3.11+',
      'FastAPI',
      'SQLite WAL',
      'APScheduler',
      'Pydantic',
      'Decimal FinOps',
      '原生 JS + SVG',
      'pytest',
    ],
    capabilityTags: ['AgentOps', 'LLM FinOps', '数据可观测', '增量采集', '五层自动化测试', '开源代表作'],
    capabilityIds: [
      'cap-concurrency-finance',
      'cap-agentops-observability',
      'cap-ai-coding-cross-stack',
    ],
    nebula: {
      code: 'F-01 · FINOPS',
      shortName: 'Token Metering',
      accent: 'emerald',
      x: 48,
      y: 22,
      sector: 'inner-ring',
    },
    architectureKey: 'token-metering',
    architectureSummary:
      '本机会话转录 → 文件水位增量扫描（半行保护/截断自愈）→ request_id 去重与版本化微美元定价 → SQLite WAL 聚合与三档预算告警 → FastAPI + 零构建内联 SVG 看板。',
    highlights: [
      {
        challenge:
          '日志解析路线普遍存在两大致命陷阱：流式输出对同一 request_id 写入多条记录导致重复计费，以及模型调价后历史成本失真或浮点累加漂移。',
        solution:
          '实现同组保留最大 output_tokens 的幂等去重、版本化价格表写入每条账单记录，以及全链路 INTEGER 微美元（1e-6 USD）+ Decimal apportion() 分摊算法（全仓禁用二进制浮点）。',
        impact:
          '确保每笔请求、日汇总与下钻归因（模型 → 会话 → 单请求）100% 账实相符且可回溯审计。',
      },
      {
        challenge:
          '常驻后台采集面临文件半行写入、日志截断、UTC 时区差 8 小时及“已自动恢复但前端仍挂旧告警”的可信度缺陷。',
        solution:
          '构建文件水位增量扫描引擎（半行保护/截断检测/自愈）、解析成功率健康监控与数据新鲜度指标；重构告警三态收敛与静态时区检查，建立“未确认且未解除告警必处于激活态”的不变量断言。',
        impact:
          '落地 172 pytest + 56 HTTP 契约冒烟 + 42 Node DOM 渲染 + 13 隐私红线检查 + 7 条试点验收五层回归全绿，真正做到“不向用户说谎”。',
      },
    ],
    screenshots: [
      {
        id: 'token-metering-dashboard',
        targetFilename: 'token-metering-dashboard.webp',
        title: 'LLM Token 消耗与预算预警看板（演示数据）',
        caption: '5 张北极星 KPI 卡、双基准成本趋势图（日预算虚线 + 7 日均值）与模型成本归因下钻。',
        captureHint: '在开源仓库执行 scripts/seed_demo.py 并以 --demo 启动，全屏截取 16:10 看板首页。',
        maskingChecklist: ['确认使用合成演示数据启动（无真实本机路径与会话信息）'],
        aspectRatio: '16/10',
      },
    ],
  },

  // =========================================================================
  // 专题工程与跨栈探索（5 项）
  // =========================================================================
  {
    slug: 'secbench-runner',
    tier: 'spotlight',
    visibility: 'private-desensitized',
    tracks: ['ai-agent', 'observability'],
    title: 'SecBench Runner · 自主解题与受控调度 Agent 框架',
    subtitle: '长时托管预算调度、沙箱白名单隔离与 Grounded 防幻觉结果提交的自主执行 Agent',
    period: '2026.10',
    role: '核心架构与调度研发',
    contributionBadge: '自主执行 Agent Runtime',
    summary:
      '面向自动化安全靶场评测场景构建的托管型自主解题 Agent 运行时。围绕“长时稳定跑完、不越界请求、不编造结果、不泄密日志”四条硬工程边界，实现 6 小时时间窗预算调度、单题容错与部分分留存、缺模型熔断停机及响应实证校验。',
    metrics: [
      { label: '预算调度窗口', value: '6h 托管跑分' },
      { label: '防幻觉校验', value: 'Grounded Flag' },
      { label: '运行环境', value: 'Python + Docker' },
    ],
    techStack: ['Python', 'Docker', 'Agent Runtime', 'Sandbox Allowlist', 'pytest', 'Audit Redaction'],
    capabilityTags: ['Agent Runtime', 'Sandbox 沙箱', '任务调度', '防幻觉校验', '安全审计'],
    capabilityIds: [
      'cap-agent-orchestration',
      'cap-agent-guardrails',
      'cap-agentops-observability',
    ],
    nebula: {
      code: 'S-03 · SANDBOX',
      shortName: 'SecBench Runner',
      accent: 'amber',
      x: 14,
      y: 49,
      sector: 'outer-rim',
    },
    architectureKey: 'secbench-runner',
    architectureSummary:
      '预算调度器（6h 窗口 + 重试配额）→ 自主解题 Agent → HTTP 目标白名单沙箱（禁跳转）→ Grounded 响应实证校验器 → 脱敏审计日志。',
    highlights: [
      {
        challenge:
          '无人值守的长时 Agent 评测常因单题卡死拖垮整场、模型不可用时无效空转，或模型凭空编造假 Flag 污染提交记录。',
        solution:
          '拆分为 schedule / bench / agent / audit 四大模块：单题失败隔离并保留已得部分分、允许剩余时间内二次重启、缺模型时主动熔断停住；提交器强制校验目标字符串必须真实存在于靶场 HTTP 响应正文中。',
        impact:
          '容器网络严格锁定当题分配地址且禁止跨名单跳转，审计日志自动剔除凭据与提示正文，显著提升无人值守跑分的可靠性与安全性。',
      },
    ],
    desensitizationNote:
      '竞赛私有架构复盘：已隐去赛事专属标识、靶场地址、鉴权 Token 名称及具体赛题内容，仅保留 Agent 调度与安全护栏架构。',
    screenshots: [],
  },
  {
    slug: 'fujutong',
    tier: 'spotlight',
    visibility: 'private-desensitized',
    tracks: ['ai-fullstack', 'ai-agent'],
    title: '辅具通 · 规则引擎与多模态防幻觉无障碍出行平台',
    subtitle: 'VLM 铭牌参数识别与确定性合规规则引擎彻底解耦的公益无障碍 AI 全栈应用',
    period: '2026.10',
    role: '核心全栈开发（公益黑客松）',
    contributionBadge: '多模态防幻觉全栈交付',
    summary:
      '面向视障与残障群体的辅具商品解读及航空/铁路出行合规助手。针对“电池瓦时算错即无法登机”的零容错痛点，建立严密的职责隔离：多模态模型仅负责读取铭牌电压/容量与保留规则编号的文案改写，所有瓦时计算与六家承运人合规结论 100% 由服务端确定性规则引擎裁决。',
    metrics: [
      { label: '承运人规则对比', value: '6 方横向预览' },
      { label: '防幻觉设计', value: '丢弃模型算值' },
      { label: '弱网/无密钥降级', value: '100% 可用' },
    ],
    techStack: ['Python', 'FastAPI', 'TypeScript', 'React', 'Vite', 'Qwen VLM', 'Deterministic Rules', 'pytest'],
    capabilityTags: ['多模态 VLM', '规则引擎解耦', '防幻觉工程', '无障碍体验', 'AI 全栈'],
    capabilityIds: ['cap-ai-native-ux', 'cap-agent-guardrails'],
    nebula: {
      code: 'S-01 · ACCESS',
      shortName: '辅具通',
      accent: 'cyan',
      x: 32,
      y: 39,
      sector: 'outer-rim',
    },
    architectureKey: 'fujutong',
    architectureSummary:
      '440px 移动端无障碍界面 → 铭牌图片 / 参数输入 → VLM 仅抽参（丢弃模型 Wh 结论）⊥ 服务端确定性规则引擎计算 → 六方承运人凭证卡与工作人员核验视图。',
    highlights: [
      {
        challenge:
          '出行承运合规属于高敏感强规则场景，若直接由大模型计算电池瓦时并输出“能否登机”，幻觉风险极高且不可追溯。',
        solution:
          '后端由确定性规则引擎统一计算 Wh（如 24V×10Ah=240Wh）与承运人条款编号；若多模态模型返回瓦时值则显式标记丢弃；参数缺失时严格输出“不能下结论”而绝不放行。',
        impact:
          '支持 URL 与二维码状态一致分享、一键切换「出示给工作人员」精简首屏视图，且在无外部模型密钥时无缝降级为模板说明走通全流程。',
      },
    ],
    desensitizationNote:
      '公益黑客松私有仓库脱敏复盘：已采用脱敏通用项目描述，隐藏私有仓库地址与内部评审链接。',
    screenshots: [
      {
        id: 'fujutong-card',
        targetFilename: 'fujutong-card.webp',
        title: '移动端六方承运人对比与工作人员核验卡',
        caption: '440px 无障碍视口下的规则编号、申请截止倒计时、行前清单与二维码核验视图。',
        captureHint: '在浏览器 440px 移动视口下选择「可拆锂电池电动轮椅」截取凭证卡与工作人员视图。',
        maskingChecklist: ['使用内置样例商品数据，无需额外打码'],
        aspectRatio: '9/16',
      },
    ],
  },
  {
    slug: 'shopinsight',
    tier: 'spotlight',
    visibility: 'private-desensitized',
    tracks: ['ai-agent', 'observability'],
    title: 'ShopInsight Agent · 可解释电商画像与推荐归因系统',
    subtitle: '行为时间衰减建模、影子数据源对照与不篡改排序的对话式推荐归因全栈平台',
    period: '2026.08 — 2026.09',
    role: '独立全栈设计与开发',
    contributionBadge: '独立 20 阶段迭代交付',
    summary:
      '围绕“推荐结果为何如此排序”打造的可解释数据分析与推荐 Agent。支持基于浏览/加购/购买时间衰减权重实时重算品类、价格带与品牌画像，内置运营归因面板、C 端「猜你喜欢」货架，以及内存 Mock / SQLite / 脱敏 Shadow 影子表三模数据源无缝切换对照。',
    metrics: [
      { label: '迭代周期', value: '20 阶段完整闭环' },
      { label: '数据源模式', value: 'Mock / SQLite / Shadow' },
      { label: '解释约束', value: '零篡改排序' },
    ],
    techStack: ['Python', 'FastAPI', 'SQLite', 'TypeScript', 'Vite', 'Shadow Mapping', 'uv', 'pytest'],
    capabilityTags: ['推荐可解释性', '影子表对照', '数据工程', '用户画像', '全栈看板'],
    capabilityIds: ['cap-rag-mcp-memory', 'cap-agentops-observability'],
    nebula: {
      code: 'S-02 · INSIGHT',
      shortName: 'ShopInsight',
      accent: 'violet',
      x: 68,
      y: 39,
      sector: 'outer-rim',
    },
    architectureKey: 'shopinsight',
    architectureSummary:
      'Mock / SQLite / Shadow 脱敏源表 → 行为时间衰减权重与价格带画像引擎 → 推荐召回排序 → 只读公式透明暴露 + 不改序问答解释 Agent → 运营台 & C 端货架。',
    highlights: [
      {
        challenge:
          '传统推荐系统对运营与用户均为黑盒，且在接入脱敏源表试点时难以验证口径迁移是否引入排序偏差。',
        solution:
          '将 Top N、活跃度阈值、价格带放宽标记与事件衰减权重以只读公式面板完全透明化，新增脱敏不含 PII 的影子表映射层（CATALOG_BACKEND=shadow）与 API Key 试点鉴权；解释对话按问题类型归因且严格禁止改写推荐排序。',
        impact:
          '记录单条实时交互行为即可驱动画像、货架排序、洞察与时间线同步重算，实现公式可审计、迁移可对照。',
      },
    ],
    desensitizationNote:
      '个人私有项目复盘：全链路使用本地合成与脱敏影子数据，不含任何真实用户 PII。',
    screenshots: [
      {
        id: 'shopinsight-shelf',
        targetFilename: 'shopinsight-shelf.webp',
        title: '运营归因公式面板与 C 端推荐货架',
        caption: '展示用户行为衰减时间线、只读权重公式与追问式推荐归因对话。',
        captureHint: '本地启动 API 与 dashboard，截取运营归因主面板或 #/shelf 货架页。',
        maskingChecklist: ['确认使用本地 mock / shadow 示例用户数据'],
        aspectRatio: '16/10',
      },
    ],
  },
  {
    slug: 'cookie-app',
    tier: 'spotlight',
    visibility: 'private-desensitized',
    tracks: ['cross-platform'],
    title: 'Cookie 课程表 · 本地优先 Android 原生跨栈应用',
    subtitle: 'Kotlin + Jetpack Compose 多模块客户端、WebView SSO 教务解析与 ADR 协作工程基线',
    period: '2026.07 — 2026.08',
    role: '核心架构与客户端主程（第一贡献者）',
    contributionBadge: '第一贡献者 · 40 次提交',
    summary:
      '面向高校学生的本地优先、无广告、重隐私原生 Android 课程表客户端。验证跨越 Web/Python 之外的原生移动端工程落地能力：基于 Kotlin + Jetpack Compose + Material 3 + Room + Hilt + Glance 小组件构建多模块架构，并建立 14 份工程基线文档、ADR 架构决策记录与多人+AI 协同工作流。',
    metrics: [
      { label: '核心贡献', value: '40 commits (#1)' },
      { label: '工程规范', value: '14 份基线 + ADR' },
      { label: '质量门禁', value: 'Gradle CI + Detekt' },
    ],
    techStack: [
      'Kotlin',
      'Jetpack Compose',
      'Material 3',
      'Room / SQLite',
      'Hilt',
      'Coroutines / Flow',
      'Glance Widgets',
      'WebView SSO',
      'Detekt CI',
    ],
    capabilityTags: ['Android 原生跨栈', 'Kotlin Compose', 'Local-First 架构', 'ADR 工程规范', 'CI 质量门禁'],
    capabilityIds: ['cap-fullstack-e2e', 'cap-ai-coding-cross-stack'],
    nebula: {
      code: 'S-05 · ANDROID',
      shortName: 'Cookie 课程表',
      accent: 'blue',
      x: 44,
      y: 75,
      sector: 'outer-rim',
    },
    architectureKey: 'cookie-app',
    architectureSummary:
      'Jetpack Compose + Material 3（宋瓷青釉视觉）→ 纯 JVM 领域规则模块（周次/调课/冲突）→ Room 本地单一事实源 → WebView SSO & Excel 导入器 + Glance 桌面小组件。',
    highlights: [
      {
        challenge:
          '跨栈进入原生 Android 领域需同时处理复杂周次/临时调课领域规则、高校教务系统 WebView 登录与 HTML/Excel 多源解析，以及多机型的稳定交付。',
        solution:
          '将核心排课与冲突检测抽离为独立纯 JVM 领域模块便于快速单测，落地 Room 本地单一事实源、WebView SSO 兼容适配与网格 Excel 解析器；打通 GitHub Actions Gradle 缓存重试与 Detekt 静态格式门禁。',
        impact:
          '完成宋瓷青釉紧凑课表视觉打磨与高版本 Android 真机冒烟验证，沉淀可复用的多人+AI 任务台账（CK-*）协作范式。',
      },
    ],
    desensitizationNote:
      '协作私有项目轻脱敏复盘：已隐去特定高校名称、教务系统内网地址与个人测试设备型号。',
    screenshots: [
      {
        id: 'cookie-timetable',
        targetFilename: 'cookie-timetable.webp',
        title: '宋瓷青釉主题紧凑周视图课表',
        caption: 'Android 原生 Jetpack Compose 渲染的本地优先周课表与节次自适应界面。',
        captureHint: '在模拟器或真机中使用虚构课程表数据截取宋瓷青釉主题周视图。',
        maskingChecklist: ['使用虚拟课程名', '不露出真实高校名称、学号或系统通知栏隐私'],
        aspectRatio: '9/16',
      },
    ],
  },
  {
    slug: 'campus-credit-os',
    tier: 'spotlight',
    visibility: 'public',
    repoUrl: 'https://github.com/yungu-ovo/Campus-Credit-OS',
    tracks: ['cross-platform', 'ai-fullstack'],
    title: '加分参谋部 · Campus Credit OS 高校学业决策原型',
    subtitle: '以「加分机会 × 证明材料 × 分数缺口 × 文书草稿」重构本科生综测评优体验',
    period: '2026.09',
    role: '独立产品建模 & 交互原型开发',
    contributionBadge: '公开开源 · 产品抽象力作品',
    summary:
      '把散落在群聊里的综测、奖学金、竞赛、讲座与志愿信息，抽象为能算分、能补缺、能交材料的私人教务决策系统。跳出传统 Todo 清单思维，以“加分机会 + 证明材料 + 分数缺口 + 申请文书草稿”四类核心对象建模，以单文件零依赖高保真交互 Web 应用开源交付。',
    metrics: [
      { label: '交互体量', value: '95KB 单文件原型' },
      { label: '领域建模', value: '4 大核心实体' },
      { label: '开源状态', value: 'Public GitHub' },
    ],
    techStack: ['HTML5', 'CSS3', 'Vanilla JS', 'Product Modeling', 'Interactive Prototype'],
    capabilityTags: ['产品需求定义', '交互体验设计', '领域建模', '零依赖原型', '开源作品'],
    capabilityIds: ['cap-ai-native-ux', 'cap-ai-coding-cross-stack'],
    nebula: {
      code: 'S-04 · CREDIT',
      shortName: '加分参谋部',
      accent: 'emerald',
      x: 86,
      y: 48,
      sector: 'outer-rim',
    },
    architectureKey: 'campus-credit-os',
    architectureSummary:
      '群聊碎片信息输入 → 四大领域实体（机会 / 材料 / 缺口 / 文书）→ 实时综测分差计算与补缺建议 → 材料打包与文书草稿输出。',
    highlights: [
      {
        challenge:
          '高校综测与奖学金评审痛点不在于“记不住待办”，而在于难以量化当前分数缺口、对应证明材料是否齐全以及如何转化为申请文书。',
        solution:
          '围绕目标用户（大二至大四本科生）重新定义领域核心对象，构建单文件零构建高保真交互原型，一键直连算分模拟、缺口诊断与材料状态追踪。',
        impact:
          '直观展现从用户痛点洞察、信息架构抽象到高保真前端交互落地的产品全栈思维。',
      },
    ],
    screenshots: [
      {
        id: 'campus-credit-os',
        targetFilename: 'campus-credit-os.webp',
        title: '加分参谋部 · 分数缺口与材料管理主屏',
        caption: '展示综测分数缺口核算、加分机会池与证明材料完备度追踪界面。',
        captureHint: '浏览器打开开源仓库中的 加分参谋部.html，截取 16:10 主工作区界面。',
        maskingChecklist: ['内置演示数据，无个人隐私信息'],
        aspectRatio: '16/10',
      },
    ],
  },
];

export function getProjectBySlug(slug: string): ProjectCaseStudy | undefined {
  return PROJECTS.find((p) => p.slug === slug);
}
