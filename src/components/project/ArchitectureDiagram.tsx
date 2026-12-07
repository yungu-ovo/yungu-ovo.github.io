import type { ArchitectureDiagramKey } from '../../types/portfolio';

type Accent = 'emerald' | 'cyan' | 'violet' | 'amber' | 'slate';

const ACCENT_MAP: Record<Accent, { stroke: string; fill: string; text: string; badge: string }> = {
  emerald: {
    stroke: '#2ee6a6',
    fill: 'rgba(16, 185, 129, 0.11)',
    text: '#a7f3d0',
    badge: '#34d399',
  },
  cyan: {
    stroke: '#22d3ee',
    fill: 'rgba(34, 211, 238, 0.11)',
    text: '#bae6fd',
    badge: '#38bdf8',
  },
  violet: {
    stroke: '#a78bfa',
    fill: 'rgba(139, 92, 246, 0.12)',
    text: '#ddd6fe',
    badge: '#a78bfa',
  },
  amber: {
    stroke: '#fbbf24',
    fill: 'rgba(251, 191, 36, 0.10)',
    text: '#fde68a',
    badge: '#fbbf24',
  },
  slate: {
    stroke: 'rgba(148, 163, 184, 0.42)',
    fill: 'rgba(15, 23, 42, 0.72)',
    text: '#cbd5e1',
    badge: '#94a3b8',
  },
};

function NodeBox({
  x,
  y,
  w,
  h,
  title,
  sub,
  accent = 'slate',
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  title: string;
  sub?: string;
  accent?: Accent;
}) {
  const c = ACCENT_MAP[accent];
  const cx = x + w / 2;
  const titleY = sub ? y + h / 2 - 6 : y + h / 2 + 4;
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={12}
        fill={c.fill}
        stroke={c.stroke}
        strokeWidth={1.25}
      />
      <circle cx={x + 12} cy={y + 12} r={2.5} fill={c.badge} opacity={0.85} />
      <text
        x={cx}
        y={titleY}
        textAnchor="middle"
        fill="#f8fafc"
        fontSize={13}
        fontWeight={600}
      >
        {title}
      </text>
      {sub && (
        <text
          x={cx}
          y={y + h / 2 + 12}
          textAnchor="middle"
          fill={c.text}
          fontSize={10.5}
          opacity={0.9}
        >
          {sub}
        </text>
      )}
    </g>
  );
}

function ZoneBox({
  x,
  y,
  w,
  h,
  label,
  accent = 'slate',
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  accent?: Accent;
}) {
  const c = ACCENT_MAP[accent];
  return (
    <g>
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={16}
        fill="rgba(7, 15, 32, 0.42)"
        stroke={c.stroke}
        strokeOpacity={0.38}
        strokeWidth={1}
        strokeDasharray="5 5"
      />
      <text x={x + 14} y={y + 19} fill={c.text} fontSize={10.5} fontWeight={600} opacity={0.88}>
        {label}
      </text>
    </g>
  );
}

function FlowLine({
  x1,
  y1,
  x2,
  y2,
  accent = 'cyan',
  label,
  labelDx = 0,
  labelDy = -7,
}: {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  accent?: Accent;
  label?: string;
  labelDx?: number;
  labelDy?: number;
}) {
  const c = ACCENT_MAP[accent];
  const mx = (x1 + x2) / 2 + labelDx;
  const my = (y1 + y2) / 2 + labelDy;
  return (
    <g>
      <line
        x1={x1}
        y1={y1}
        x2={x2}
        y2={y2}
        stroke={c.stroke}
        strokeWidth={1.5}
        strokeOpacity={0.75}
        markerEnd={`url(#arrow-${accent})`}
        className="svg-flow-line"
      />
      {label && (
        <text x={mx} y={my} textAnchor="middle" fill={c.text} fontSize={10} opacity={0.9}>
          {label}
        </text>
      )}
    </g>
  );
}

function DiagramFrame({
  title,
  badge,
  children,
}: {
  title: string;
  badge: string;
  children: React.ReactNode;
}) {
  return (
    <div className="relative overflow-hidden rounded-2xl border border-sky-200/15 bg-[#040917]/90">
      <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-sky-200/10 bg-slate-950/60 px-4 py-2.5 text-xs">
        <span className="font-mono text-slate-300">{title}</span>
        <span className="rounded-full border border-emerald-400/25 bg-emerald-400/10 px-2.5 py-0.5 font-mono text-[11px] text-emerald-300">
          {badge}
        </span>
      </div>
      <svg
        viewBox="0 0 880 340"
        className="block h-auto w-full select-none"
        role="img"
        aria-label={title}
      >
        <defs>
          <pattern id="cosmic-grid" width="32" height="32" patternUnits="userSpaceOnUse">
            <path
              d="M 32 0 L 0 0 0 32"
              fill="none"
              stroke="rgba(148, 197, 255, 0.055)"
              strokeWidth="0.7"
            />
          </pattern>
          {(['emerald', 'cyan', 'violet', 'amber', 'slate'] as Accent[]).map((key) => (
            <marker
              key={key}
              id={`arrow-${key}`}
              viewBox="0 0 10 10"
              refX="8"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill={ACCENT_MAP[key].stroke} />
            </marker>
          ))}
        </defs>
        <rect width="880" height="340" fill="url(#cosmic-grid)" />
        {/* Ambient cosmic starlight dots */}
        <circle cx="64" cy="36" r="1.4" fill="#99f6e4" opacity="0.55" className="svg-star-pulse" />
        <circle cx="826" cy="48" r="1.6" fill="#c4b5fd" opacity="0.5" className="svg-star-pulse" />
        <circle cx="442" cy="24" r="1.2" fill="#fde68a" opacity="0.45" />
        <circle cx="790" cy="316" r="1.3" fill="#7dd3fc" opacity="0.5" />
        {children}
      </svg>
    </div>
  );
}

export function ArchitectureDiagram({ diagramKey }: { diagramKey: ArchitectureDiagramKey }) {
  switch (diagramKey) {
    case 'globalcare':
      return (
        <DiagramFrame title="ARCHITECTURE // GLOBALCARE MULTI-AGENT" badge="LangGraph · Two-Stage Commit">
          <ZoneBox x={22} y={32} w={190} h={276} label="双栏 PWA 客户端" accent="cyan" />
          <NodeBox x={38} y={76} w={158} h={72} title="客户对话面" sub="多语言 · 型号点选 · 小票框选" accent="cyan" />
          <NodeBox x={38} y={178} w={158} h={96} title="实时追踪与评测台" sub="情绪档 · 资格锁 · 承诺对照" accent="amber" />

          <ZoneBox x={246} y={32} w={354} h={276} label="FastAPI + LangGraph 编排内核" accent="emerald" />
          <NodeBox x={266} y={68} w={314} h={56} title="多意图分流 & 最少追问状态机" sub="自然闲聊放行 · 服务护照取证 · 情绪/安全停手闸" accent="emerald" />
          <NodeBox x={266} y={148} w={148} h={62} title="Hybrid RAG 检索包" sub="过滤 · 混合召回 · 引用校验" accent="cyan" />
          <NodeBox x={432} y={148} w={148} h={62} title="SOP YAML 政策图" sub="跨国规则 · Pydantic 资格锁" accent="violet" />
          <NodeBox x={266} y={232} w={314} h={56} title="回放 / 实时模型双模对照引擎" sub="/api/evals/summary · 0 句无存根承诺校验" accent="slate" />

          <ZoneBox x={634} y={32} w={224} h={276} label="受控执行边界" accent="violet" />
          <NodeBox x={650} y={78} w={192} h={74} title="决策卡两阶段提交" sub="草稿预览 → 显式确认后执行" accent="violet" />
          <NodeBox x={650} y={182} w={192} h={92} title="工具白名单适配器" sub="create_refund 默认硬拦截 · RMA/ESC 回执" accent="emerald" />

          <FlowLine x1={196} y1={108} x2={264} y2={98} accent="cyan" label="SSE/REST" />
          <FlowLine x1={264} y1={248} x2={198} y2={232} accent="amber" label="Trace" />
          <FlowLine x1={340} y1={124} x2={340} y2={146} accent="cyan" />
          <FlowLine x1={506} y1={124} x2={506} y2={146} accent="violet" />
          <FlowLine x1={580} y1={102} x2={648} y2={112} accent="emerald" label="策略门禁" />
          <FlowLine x1={746} y1={152} x2={746} y2={180} accent="violet" label="确认提交" />
        </DiagramFrame>
      );

    case 'sciagent':
      return (
        <DiagramFrame title="ARCHITECTURE // SCIAGENT RESEARCH PLATFORM" badge="Vue 3 · Flask · MCP">
          <ZoneBox x={22} y={30} w={206} h={280} label="科研整机双端外壳（11 页）" accent="cyan" />
          <NodeBox x={38} y={72} w={174} h={62} title="教师端（4 页）" sub="派发任务 · 进度监控 · 评阅回收" accent="cyan" />
          <NodeBox x={38} y={150} w={174} h={66} title="研究构思双视图画布" sub="结构画布 ↔ 图谱视图实时编辑同步" accent="emerald" />
          <NodeBox x={38} y={232} w={174} h={58} title="学生端（6 页）" sub="六类资产引用 · 409 令牌预热" accent="slate" />

          <ZoneBox x={262} y={30} w={332} h={280} label="行业自治后端（Flask + MySQL）" accent="emerald" />
          <NodeBox x={280} y={68} w={296} h={54} title="边缘网关 & mipUrl 统一路由" sub="HMAC 鉴权 · JIT 成员角色复核" accent="slate" />
          <NodeBox x={280} y={142} w={296} h={68} title="方向推荐高速模型同步直返" sub="关闭非必要思考 · 降级轮询 · 会话行锁防双写" accent="emerald" />
          <NodeBox x={280} y={230} w={296} h={60} title="行业自治库 7 表（SQLAlchemy）" sub="五态任务机 · 快照指针 · 会话↔资产映射" accent="violet" />

          <ZoneBox x={628} y={30} w={230} h={280} label="协议开放面与基座中台" accent="violet" />
          <NodeBox x={644} y={78} w={198} h={84} title="MCP get_reference 端点" sub="按发起人鉴权读取六类科研资产全文" accent="violet" />
          <NodeBox x={644} y={190} w={198} h={88} title="上游模型与会话基座" sub="嵌入式 /workspace · 许可模型直连" accent="amber" />

          <FlowLine x1={212} y1={174} x2={278} y2={174} accent="emerald" label="直返/预热" />
          <FlowLine x1={212} y1={102} x2={278} y2={95} accent="cyan" />
          <FlowLine x1={428} y1={122} x2={428} y2={140} accent="slate" />
          <FlowLine x1={428} y1={210} x2={428} y2={228} accent="violet" label="行锁落库" />
          <FlowLine x1={576} y1={164} x2={642} y2={122} accent="violet" label="MCP" />
          <FlowLine x1={576} y1={188} x2={642} y2={226} accent="amber" label="LLM 中台" />
        </DiagramFrame>
      );

    case 'geopulse':
      return (
        <DiagramFrame title="ARCHITECTURE // GEO PULSE MONOREPO" badge="6 Apps · PG Partition · Electron">
          <ZoneBox x={20} y={30} w={184} h={280} label="多端 Web 应用" accent="cyan" />
          <NodeBox x={34} y={72} w={156} h={62} title="用户工作台（13 页）" sub="00–08 PDF诊断 · 三栏编辑" accent="cyan" />
          <NodeBox x={34} y={150} w={156} h={62} title="运营后台（16 页）" sub="采集监控 · 节点分发 · 租户" accent="violet" />
          <NodeBox x={34} y={228} w={156} h={62} title="官网与共享 SDK" sub="套餐充值 · 设计令牌 · createApi" accent="slate" />

          <ZoneBox x={236} y={30} w={322} h={280} label="双库服务端架构（FastAPI + PG 18）" accent="emerald" />
          <NodeBox x={254} y={70} w={286} h={92} title="核心业务 API（主库）" sub="滑块风控 · 7天会话 · 7档标准成功实时扣点" accent="emerald" />
          <NodeBox x={254} y={188} w={286} h={100} title="独立采集中台（大表按月分区）" sub="任务编排分发 · 规则包热更新 · 指标聚合" accent="amber" />

          <ZoneBox x={590} y={30} w={270} h={280} label="分布式采集与多模型评测" accent="violet" />
          <NodeBox x={608} y={78} w={234} h={84} title="Electron + Playwright 采集端" sub="同机多账号 · 本地 JSON · 规则热更" accent="violet" />
          <NodeBox x={608} y={192} w={234} h={88} title="6 大主流 AI 引擎真实提问" sub="回答全文 + 引用来源 → 提及率/口碑" accent="cyan" />

          <FlowLine x1={190} y1={104} x2={252} y2={108} accent="cyan" label="REST" />
          <FlowLine x1={190} y1={182} x2={252} y2={224} accent="violet" label="监控" />
          <FlowLine x1={397} y1={162} x2={397} y2={186} accent="emerald" label="任务/扣费联动" />
          <FlowLine x1={540} y1={232} x2={606} y2={128} accent="amber" label="下发任务" />
          <FlowLine x1={725} y1={162} x2={725} y2={190} accent="violet" label="采集回传" />
        </DiagramFrame>
      );

    case 'aiops-platform':
      return (
        <DiagramFrame title="ARCHITECTURE // ENTERPRISE AI OPS PLATFORM" badge="715 Commits · LangGraph · L1-L4">
          <NodeBox x={24} y={56} w={176} h={158} title="React / TS 运营工作台" sub="TanStack Router · EdgeOne Pages" accent="cyan" />

          <ZoneBox x={232} y={24} w={374} h={206} label="FastAPI + LangGraph 数字员工大脑" accent="emerald" />
          <NodeBox x={250} y={60} w={162} h={66} title="多模型与视觉路由" sub="文本推理 / 独立识图通道" accent="emerald" />
          <NodeBox x={426} y={60} w={162} h={66} title="只读 MCP & 调度器" sub="PDF Worker · Sentry 指标" accent="violet" />
          <NodeBox x={250} y={144} w={338} h={68} title="财务结算与审批链引擎" sub="批次定价防呆 · 幂等同步回填 · 强时区/数据类型不变量" accent="amber" />

          <NodeBox x={638} y={56} w={218} h={72} title="PostgreSQL 权威数据层" sub="PL/pgSQL · 唯一连接通道" accent="violet" />
          <NodeBox x={638} y={144} w={218} h={70} title="Cloudflare R2 对象存储" sub="分桶凭证与静态资产托管" accent="slate" />

          <ZoneBox x={24} y={248} w={832} h={72} label="AI-Native 知识治理底座（跨三仓协同演进）" accent="amber" />
          <NodeBox x={40} y={276} w={184} h={34} title="L1 热启动内核" accent="emerald" />
          <NodeBox x={244} y={276} w={184} h={34} title="L1.5 业务铁律" accent="cyan" />
          <NodeBox x={448} y={276} w={184} h={34} title="L2 领域代码索引" accent="violet" />
          <NodeBox x={652} y={276} w={188} h={34} title="L3–L4 流程状态机/审计" accent="amber" />

          <FlowLine x1={200} y1={134} x2={248} y2={134} accent="cyan" label="API" />
          <FlowLine x1={588} y1={94} x2={636} y2={92} accent="violet" />
          <FlowLine x1={588} y1={176} x2={636} y2={176} accent="amber" />
        </DiagramFrame>
      );

    case 'token-metering':
      return (
        <DiagramFrame title="ARCHITECTURE // TOKEN USAGE METERING (OPEN SOURCE)" badge="Public MIT · 5-Layer Gates">
          <NodeBox x={24} y={66} w={144} h={108} title="本机会话转录" sub="零侵入只读 · 不出本机" accent="slate" />
          <NodeBox x={198} y={66} w={164} h={108} title="水位增量采集引擎" sub="半行保护 · 截断自愈 · 15s" accent="cyan" />
          <NodeBox x={392} y={66} w={172} h={108} title="去重与金融级定价" sub="max(output) · 版本价 · 微美元" accent="emerald" />
          <NodeBox x={594} y={66} w={122} h={108} title="SQLite WAL" sub="STRICT 表 · 告警收敛" accent="violet" />
          <NodeBox x={744} y={66} w={114} h={108} title="零构建看板" sub="内联 SVG · 下钻" accent="amber" />

          <FlowLine x1={168} y1={120} x2={196} y2={120} accent="cyan" />
          <FlowLine x1={362} y1={120} x2={390} y2={120} accent="emerald" />
          <FlowLine x1={564} y1={120} x2={592} y2={120} accent="violet" />
          <FlowLine x1={716} y1={120} x2={742} y2={120} accent="amber" />

          <ZoneBox x={24} y={208} w={834} h={104} label="五层自动化回归与隐私门禁（一键 run_regression.py 全绿）" accent="emerald" />
          <NodeBox x={42} y={242} w={146} h={54} title="172 pytest" sub="Decimal · 去重 · 告警" accent="emerald" />
          <NodeBox x={204} y={242} w={146} h={54} title="56 HTTP 冒烟" sub="API 契约断言" accent="cyan" />
          <NodeBox x={366} y={242} w={146} h={54} title="42 DOM 渲染" sub="Node 桩零浏览器验证" accent="violet" />
          <NodeBox x={528} y={242} w={146} h={54} title="13 隐私红线" sub="零敏感数据泄漏" accent="amber" />
          <NodeBox x={690} y={242} w={152} h={54} title="7 条试点验收" sub="新鲜度 & 解析健康度" accent="slate" />
        </DiagramFrame>
      );

    case 'secbench-runner':
      return (
        <DiagramFrame title="ARCHITECTURE // SECBENCH AUTONOMOUS RUNNER" badge="Sandbox · Grounded Flag">
          <NodeBox x={26} y={96} w={172} h={132} title="6h 托管预算调度器" sub="单题容错 · 部分分留存 · 缺模型熔断" accent="cyan" />
          <NodeBox x={236} y={96} w={176} h={132} title="自主解题 Agent" sub="推理循环 · 剩余时间二次重试" accent="emerald" />
          <NodeBox x={450} y={56} w={194} h={92} title="HTTP 目标白名单沙箱" sub="仅请求 start 分配地址 · 禁止跳转" accent="violet" />
          <NodeBox x={450} y={176} w={194} h={92} title="Grounded Flag 校验" sub="仅提交响应正文实存 Flag · 防编造" accent="amber" />
          <NodeBox x={682} y={96} w={172} h={132} title="脱敏审计与评分" sub="只记动作/错误 · 绝不落密钥与正文" accent="slate" />

          <FlowLine x1={198} y1={162} x2={234} y2={162} accent="cyan" label="派题" />
          <FlowLine x1={412} y1={134} x2={448} y2={106} accent="violet" />
          <FlowLine x1={412} y1={190} x2={448} y2={216} accent="amber" />
          <FlowLine x1={644} y1={106} x2={680} y2={142} accent="violet" />
          <FlowLine x1={644} y1={216} x2={680} y2={182} accent="amber" />
        </DiagramFrame>
      );

    case 'fujutong':
      return (
        <DiagramFrame title="ARCHITECTURE // FUJUTONG ACCESSIBILITY AI" badge="VLM ⊥ Deterministic Rules">
          <NodeBox x={26} y={96} w={176} h={134} title="440px 无障碍前端" sub="商品对照 · 铭牌上传 · 降级手填" accent="cyan" />

          <ZoneBox x={240} y={32} w={362} h={272} label="大模型感知与确定性裁决严格隔离" accent="violet" />
          <NodeBox x={260} y={70} w={322} h={84} title="多模态 Qwen VLM（只读感知层）" sub="提取电压/容量/可拆性 · 模型返回的 Wh 显式标记丢弃" accent="violet" />
          <NodeBox x={260} y={194} w={322} h={90} title="服务端确定性合规规则引擎（权威裁决）" sub="Wh 算式 (V×Ah) · 缺参拒放行 · 规则编号绑定" accent="emerald" />

          <NodeBox x={642} y={66} w={212} h={86} title="六方承运人横向对照" sub="航司/铁路申请时限即时切换" accent="amber" />
          <NodeBox x={642} y={182} w={212} h={92} title="工作人员核验凭证卡" sub="URL/二维码一致 · 首屏精简条款" accent="cyan" />

          <FlowLine x1={202} y1={132} x2={258} y2={114} accent="violet" label="铭牌图" />
          <FlowLine x1={202} y1={194} x2={258} y2={236} accent="emerald" label="参数确认" />
          <FlowLine x1={421} y1={154} x2={421} y2={192} accent="amber" label="仅传结构化参数" />
          <FlowLine x1={582} y1={220} x2={640} y2={116} accent="emerald" />
          <FlowLine x1={582} y1={246} x2={640} y2={232} accent="cyan" />
        </DiagramFrame>
      );

    case 'shopinsight':
      return (
        <DiagramFrame title="ARCHITECTURE // SHOPINSIGHT EXPLAINABLE AGENT" badge="Shadow Validation · Zero Rerank">
          <NodeBox x={24} y={64} w={176} h={204} title="三模可切换数据源" sub="Mock · SQLite · 脱敏 Shadow 表" accent="slate" />
          <NodeBox x={238} y={64} w={204} h={204} title="实时画像与推荐引擎" sub="时间衰减权重 · 品类/价格带/品牌" accent="emerald" />
          <NodeBox x={480} y={56} w={174} h={96} title="只读公式透明面板" sub="Top N · 衰减系数 · 价格放宽" accent="cyan" />
          <NodeBox x={480} y={180} w={174} h={96} title="解释型归因对话" sub="按问归因 · 严格不篡改排序" accent="violet" />
          <NodeBox x={690} y={64} w={166} h={204} title="双端交互看板" sub="运营归因台 & C 端猜你喜欢货架" accent="amber" />

          <FlowLine x1={200} y1={166} x2={236} y2={166} accent="emerald" label="无 PII" />
          <FlowLine x1={442} y1={126} x2={478} y2={106} accent="cyan" />
          <FlowLine x1={442} y1={204} x2={478} y2={224} accent="violet" />
          <FlowLine x1={654} y1={106} x2={688} y2={140} accent="cyan" />
          <FlowLine x1={654} y1={224} x2={688} y2={192} accent="violet" />
        </DiagramFrame>
      );

    case 'cookie-app':
      return (
        <DiagramFrame title="ARCHITECTURE // COOKIE ANDROID NATIVE APP" badge="Kotlin · Jetpack Compose · Local-First">
          <NodeBox x={26} y={52} w={184} h={160} title="Jetpack Compose UI" sub="Material 3 · 宋瓷青釉 · 周/日视图" accent="cyan" />
          <NodeBox x={248} y={52} w={196} h={160} title="纯 JVM 领域规则模块" sub="周次规则 · 临时调课 · 冲突检测单测" accent="emerald" />
          <NodeBox x={482} y={44} w={178} h={76} title="Room 单一事实源" sub="离线优先 · 备份导出 · Hilt 注入" accent="violet" />
          <NodeBox x={482} y={138} w={178} h={76} title="多源教务导入器" sub="WebView SSO · HTML & Excel" accent="amber" />
          <NodeBox x={694} y={52} w={162} h={160} title="Android 原生扩展" sub="Glance 桌面组件 · 本地提醒 · 快捷方式" accent="slate" />

          <ZoneBox x={26} y={236} w={830} h={74} label="工程协作与质量基线" accent="emerald" />
          <NodeBox x={44} y={264} w={248} h={36} title="14 份基线文档 + ADR 架构决策" accent="emerald" />
          <NodeBox x={316} y={264} w={248} h={36} title="CK-* 多人 + AI 协作工作项台账" accent="cyan" />
          <NodeBox x={588} y={264} w={250} h={36} title="Gradle CI 缓存 + Detekt + 真机冒烟" accent="violet" />

          <FlowLine x1={210} y1={132} x2={246} y2={132} accent="cyan" />
          <FlowLine x1={444} y1={104} x2={480} y2={84} accent="violet" />
          <FlowLine x1={444} y1={160} x2={480} y2={176} accent="amber" />
          <FlowLine x1={660} y1={84} x2={692} y2={122} accent="slate" />
        </DiagramFrame>
      );

    case 'campus-credit-os':
      return (
        <DiagramFrame title="ARCHITECTURE // CAMPUS CREDIT OS (OPEN SOURCE)" badge="Public · Single-File Prototype">
          <NodeBox x={26} y={98} w={174} h={134} title="群聊碎片通知流" sub="综测 · 奖学金 · 竞赛 · 讲座 · 志愿" accent="slate" />

          <ZoneBox x={238} y={34} w={386} h={264} label="四大核心领域实体建模（替代传统 Todo）" accent="emerald" />
          <NodeBox x={258} y={76} w={164} h={84} title="加分机会池" sub="规则映射 · 截止倒计时" accent="emerald" />
          <NodeBox x={442} y={76} w={164} h={84} title="证明材料库" sub="缺件预警 · 状态追踪" accent="cyan" />
          <NodeBox x={258} y={188} w={164} h={84} title="分数缺口诊断" sub="目标分差实时核算与补缺" accent="amber" />
          <NodeBox x={442} y={188} w={164} h={84} title="申请文书草稿" sub="材料联动生成评优/保研底稿" accent="violet" />

          <NodeBox x={662} y={98} w={192} h={134} title="零构建交互决策台" sub="95KB 单文件 · 浏览器即开即用" accent="cyan" />

          <FlowLine x1={200} y1={165} x2={236} y2={165} accent="emerald" label="结构化" />
          <FlowLine x1={624} y1={165} x2={660} y2={165} accent="cyan" label="一屏决策" />
        </DiagramFrame>
      );
  }
}
