import { useEffect, useId, useState } from 'react';
import { Maximize2 } from 'lucide-react';
import type { ArchitectureDiagramKey } from '../../types/portfolio';
import { trackUxEvent } from '../../utils/uxTelemetry';
import { ModalCloseBtn, ModalShell } from '../ui';

type Accent = 'emerald' | 'cyan' | 'violet' | 'amber' | 'slate';
type Zone = readonly [number, number, number, number, string, Accent?];
type Node = readonly [number, number, number, number, string, string?, Accent?];
type Flow = readonly [number, number, number, number, Accent?, string?];
interface DiagramSpec { title: string; badge: string; zones?: readonly Zone[]; nodes: readonly Node[]; flows: readonly Flow[]; }

const ACCENT_MAP: Record<Accent, { stroke: string; fill: string; text: string; badge: string }> = {
  emerald: { stroke: '#2ee6a6', fill: 'rgba(16, 185, 129, 0.11)', text: '#a7f3d0', badge: '#34d399' },
  cyan: { stroke: '#22d3ee', fill: 'rgba(34, 211, 238, 0.11)', text: '#bae6fd', badge: '#38bdf8' },
  violet: { stroke: '#a78bfa', fill: 'rgba(139, 92, 246, 0.12)', text: '#ddd6fe', badge: '#a78bfa' },
  amber: { stroke: '#fbbf24', fill: 'rgba(251, 191, 36, 0.10)', text: '#fde68a', badge: '#fbbf24' },
  slate: { stroke: 'rgba(148, 163, 184, 0.42)', fill: 'rgba(15, 23, 42, 0.72)', text: '#cbd5e1', badge: '#94a3b8' },
};

const DIAGRAMS: Record<ArchitectureDiagramKey, DiagramSpec> = {
  globalcare: {
    title: 'ARCHITECTURE // GLOBALCARE MULTI-AGENT', badge: 'LangGraph · Two-Stage Commit',
    zones: [[22, 32, 190, 276, '双栏 PWA 客户端', 'cyan'], [246, 32, 354, 276, 'FastAPI + LangGraph 编排内核', 'emerald'], [634, 32, 224, 276, '受控执行边界', 'violet']],
    nodes: [
      [38, 76, 158, 72, '客户对话面', '多语言 · 型号点选 · 小票框选', 'cyan'],
      [38, 178, 158, 96, '实时追踪与评测台', '情绪档 · 资格锁 · 承诺对照', 'amber'],
      [266, 68, 314, 56, '多意图分流 & 最少追问状态机', '自然闲聊放行 · 服务护照取证 · 情绪/安全停手闸', 'emerald'],
      [266, 148, 148, 62, 'Hybrid RAG 检索包', '过滤 · 混合召回 · 引用校验', 'cyan'],
      [432, 148, 148, 62, 'SOP YAML 政策图', '跨国规则 · Pydantic 资格锁', 'violet'],
      [266, 232, 314, 56, '回放 / 实时模型双模对照引擎', '/api/evals/summary · 0 句无存根承诺校验', 'slate'],
      [650, 78, 192, 74, '决策卡两阶段提交', '草稿预览 → 显式确认后执行', 'violet'],
      [650, 182, 192, 92, '工具白名单适配器', 'create_refund 默认硬拦截 · RMA/ESC 回执', 'emerald'],
    ],
    flows: [[196, 108, 264, 98, 'cyan', 'SSE/REST'], [264, 248, 198, 232, 'amber', 'Trace'], [340, 124, 340, 146, 'cyan'], [506, 124, 506, 146, 'violet'], [580, 102, 648, 112, 'emerald', '策略门禁'], [746, 152, 746, 180, 'violet', '确认提交']],
  },
  sciagent: {
    title: 'ARCHITECTURE // SCIAGENT RESEARCH PLATFORM', badge: 'Vue 3 · Flask · MCP',
    zones: [[22, 30, 206, 280, '科研整机双端外壳（11 页）', 'cyan'], [262, 30, 332, 280, '行业自治后端（Flask + MySQL）', 'emerald'], [628, 30, 230, 280, '协议开放面与基座中台', 'violet']],
    nodes: [
      [38, 72, 174, 62, '教师端（4 页）', '派发任务 · 进度监控 · 评阅回收', 'cyan'],
      [38, 150, 174, 66, '研究构思双视图画布', '结构画布 ↔ 图谱视图实时编辑同步', 'emerald'],
      [38, 232, 174, 58, '学生端（6 页）', '六类资产引用 · 409 令牌预热', 'slate'],
      [280, 68, 296, 54, '边缘网关 & mipUrl 统一路由', 'HMAC 鉴权 · JIT 成员角色复核', 'slate'],
      [280, 142, 296, 68, '方向推荐高速模型同步直返', '关闭非必要思考 · 降级轮询 · 会话行锁防双写', 'emerald'],
      [280, 230, 296, 60, '行业自治库 7 表（SQLAlchemy）', '五态任务机 · 快照指针 · 会话↔资产映射', 'violet'],
      [644, 78, 198, 84, 'MCP get_reference 端点', '按发起人鉴权读取六类科研资产全文', 'violet'],
      [644, 190, 198, 88, '上游模型与会话基座', '嵌入式 /workspace · 许可模型直连', 'amber'],
    ],
    flows: [[212, 174, 278, 174, 'emerald', '直返/预热'], [212, 102, 278, 95, 'cyan'], [428, 122, 428, 140, 'slate'], [428, 210, 428, 228, 'violet', '行锁落库'], [576, 164, 642, 122, 'violet', 'MCP'], [576, 188, 642, 226, 'amber', 'LLM 中台']],
  },
  geopulse: {
    title: 'ARCHITECTURE // GEO PULSE MONOREPO', badge: '6 Apps · PG Partition · Electron',
    zones: [[20, 30, 184, 280, '多端 Web 应用', 'cyan'], [236, 30, 322, 280, '双库服务端架构（FastAPI + PG 18）', 'emerald'], [590, 30, 270, 280, '分布式采集与多模型评测', 'violet']],
    nodes: [
      [34, 72, 156, 62, '用户工作台（13 页）', '00–08 PDF诊断 · 三栏编辑', 'cyan'],
      [34, 150, 156, 62, '运营后台（16 页）', '采集监控 · 节点分发 · 租户', 'violet'],
      [34, 228, 156, 62, '官网与共享 SDK', '套餐充值 · 设计令牌 · createApi', 'slate'],
      [254, 70, 286, 92, '核心业务 API（主库）', '滑块风控 · 7天会话 · 7档标准成功实时扣点', 'emerald'],
      [254, 188, 286, 100, '独立采集中台（大表按月分区）', '任务编排分发 · 规则包热更新 · 指标聚合', 'amber'],
      [608, 78, 234, 84, 'Electron + Playwright 采集端', '同机多账号 · 本地 JSON · 规则热更', 'violet'],
      [608, 192, 234, 88, '6 大主流 AI 引擎真实提问', '回答全文 + 引用来源 → 提及率/口碑', 'cyan'],
    ],
    flows: [[190, 104, 252, 108, 'cyan', 'REST'], [190, 182, 252, 224, 'violet', '监控'], [397, 162, 397, 186, 'emerald', '任务/扣费联动'], [540, 232, 606, 128, 'amber', '下发任务'], [725, 162, 725, 190, 'violet', '采集回传']],
  },
  'aiops-platform': {
    title: 'ARCHITECTURE // ENTERPRISE AI OPS PLATFORM', badge: '715 Commits · LangGraph · L1-L4',
    zones: [[232, 24, 374, 206, 'FastAPI + LangGraph 数字员工大脑', 'emerald'], [24, 248, 832, 72, 'AI-Native 知识治理底座（跨三仓协同演进）', 'amber']],
    nodes: [
      [24, 56, 176, 158, 'React / TS 运营工作台', 'TanStack Router · EdgeOne Pages', 'cyan'],
      [250, 60, 162, 66, '多模型与视觉路由', '文本推理 / 独立识图通道', 'emerald'],
      [426, 60, 162, 66, '只读 MCP & 调度器', 'PDF Worker · Sentry 指标', 'violet'],
      [250, 144, 338, 68, '财务结算与审批链引擎', '批次定价防呆 · 幂等同步回填 · 强时区/数据类型不变量', 'amber'],
      [638, 56, 218, 72, 'PostgreSQL 权威数据层', 'PL/pgSQL · 唯一连接通道', 'violet'],
      [638, 144, 218, 70, 'Cloudflare R2 对象存储', '分桶凭证与静态资产托管', 'slate'],
      [40, 276, 184, 34, 'L1 热启动内核', undefined, 'emerald'],
      [244, 276, 184, 34, 'L1.5 业务铁律', undefined, 'cyan'],
      [448, 276, 184, 34, 'L2 领域代码索引', undefined, 'violet'],
      [652, 276, 188, 34, 'L3–L4 流程状态机/审计', undefined, 'amber'],
    ],
    flows: [[200, 134, 248, 134, 'cyan', 'API'], [588, 94, 636, 92, 'violet'], [588, 176, 636, 176, 'amber']],
  },
  'token-metering': {
    title: 'ARCHITECTURE // TOKEN USAGE METERING (OPEN SOURCE)', badge: 'Public MIT · 5-Layer Gates',
    zones: [[24, 208, 834, 104, '五层自动化回归与隐私门禁（一键 run_regression.py 全绿）', 'emerald']],
    nodes: [
      [24, 66, 144, 108, '本机会话转录', '零侵入只读 · 不出本机', 'slate'],
      [198, 66, 164, 108, '水位增量采集引擎', '半行保护 · 截断自愈 · 15s', 'cyan'],
      [392, 66, 172, 108, '去重与金融级定价', 'max(output) · 版本价 · 微美元', 'emerald'],
      [594, 66, 122, 108, 'SQLite WAL', 'STRICT 表 · 告警收敛', 'violet'],
      [744, 66, 114, 108, '零构建看板', '内联 SVG · 下钻', 'amber'],
      [42, 242, 146, 54, '172 pytest', 'Decimal · 去重 · 告警', 'emerald'],
      [204, 242, 146, 54, '56 HTTP 冒烟', 'API 契约断言', 'cyan'],
      [366, 242, 146, 54, '42 DOM 渲染', 'Node 桩零浏览器验证', 'violet'],
      [528, 242, 146, 54, '13 隐私红线', '零敏感数据泄漏', 'amber'],
      [690, 242, 152, 54, '7 条试点验收', '新鲜度 & 解析健康度', 'slate'],
    ],
    flows: [[168, 120, 196, 120, 'cyan'], [362, 120, 390, 120, 'emerald'], [564, 120, 592, 120, 'violet'], [716, 120, 742, 120, 'amber']],
  },
  'secbench-runner': {
    title: 'ARCHITECTURE // SECBENCH AUTONOMOUS RUNNER', badge: 'Sandbox · Grounded Flag',
    nodes: [
      [26, 96, 172, 132, '6h 托管预算调度器', '单题容错 · 部分分留存 · 缺模型熔断', 'cyan'],
      [236, 96, 176, 132, '自主解题 Agent', '推理循环 · 剩余时间二次重试', 'emerald'],
      [450, 56, 194, 92, 'HTTP 目标白名单沙箱', '仅请求 start 分配地址 · 禁止跳转', 'violet'],
      [450, 176, 194, 92, 'Grounded Flag 校验', '仅提交响应正文实存 Flag · 防编造', 'amber'],
      [682, 96, 172, 132, '脱敏审计与评分', '只记动作/错误 · 绝不落密钥与正文', 'slate'],
    ],
    flows: [[198, 162, 234, 162, 'cyan', '派题'], [412, 134, 448, 106, 'violet'], [412, 190, 448, 216, 'amber'], [644, 106, 680, 142, 'violet'], [644, 216, 680, 182, 'amber']],
  },
  fujutong: {
    title: 'ARCHITECTURE // FUJUTONG ACCESSIBILITY AI', badge: 'VLM ⊥ Deterministic Rules',
    zones: [[240, 32, 362, 272, '大模型感知与确定性裁决严格隔离', 'violet']],
    nodes: [
      [26, 96, 176, 134, '440px 无障碍前端', '商品对照 · 铭牌上传 · 降级手填', 'cyan'],
      [260, 70, 322, 84, '多模态 Qwen VLM（只读感知层）', '提取电压/容量/可拆性 · 模型返回的 Wh 显式标记丢弃', 'violet'],
      [260, 194, 322, 90, '服务端确定性合规规则引擎（权威裁决）', 'Wh 算式 (V×Ah) · 缺参拒放行 · 规则编号绑定', 'emerald'],
      [642, 66, 212, 86, '六方承运人横向对照', '航司/铁路申请时限即时切换', 'amber'],
      [642, 182, 212, 92, '工作人员核验凭证卡', 'URL/二维码一致 · 首屏精简条款', 'cyan'],
    ],
    flows: [[202, 132, 258, 114, 'violet', '铭牌图'], [202, 194, 258, 236, 'emerald', '参数确认'], [421, 154, 421, 192, 'amber', '仅传结构化参数'], [582, 220, 640, 116, 'emerald'], [582, 246, 640, 232, 'cyan']],
  },
  shopinsight: {
    title: 'ARCHITECTURE // SHOPINSIGHT EXPLAINABLE AGENT', badge: 'Shadow Validation · Zero Rerank',
    nodes: [
      [24, 64, 176, 204, '三模可切换数据源', 'Mock · SQLite · 脱敏 Shadow 表', 'slate'],
      [238, 64, 204, 204, '实时画像与推荐引擎', '时间衰减权重 · 品类/价格带/品牌', 'emerald'],
      [480, 56, 174, 96, '只读公式透明面板', 'Top N · 衰减系数 · 价格放宽', 'cyan'],
      [480, 180, 174, 96, '解释型归因对话', '按问归因 · 严格不篡改排序', 'violet'],
      [690, 64, 166, 204, '双端交互看板', '运营归因台 & C 端猜你喜欢货架', 'amber'],
    ],
    flows: [[200, 166, 236, 166, 'emerald', '无 PII'], [442, 126, 478, 106, 'cyan'], [442, 204, 478, 224, 'violet'], [654, 106, 688, 140, 'cyan'], [654, 224, 688, 192, 'violet']],
  },
  'cookie-app': {
    title: 'ARCHITECTURE // COOKIE ANDROID NATIVE APP', badge: 'Kotlin · Jetpack Compose · Local-First',
    zones: [[26, 236, 830, 74, '工程协作与质量基线', 'emerald']],
    nodes: [
      [26, 52, 184, 160, 'Jetpack Compose UI', 'Material 3 · 宋瓷青釉 · 周/日视图', 'cyan'],
      [248, 52, 196, 160, '纯 JVM 领域规则模块', '周次规则 · 临时调课 · 冲突检测单测', 'emerald'],
      [482, 44, 178, 76, 'Room 单一事实源', '离线优先 · 备份导出 · Hilt 注入', 'violet'],
      [482, 138, 178, 76, '多源教务导入器', 'WebView SSO · HTML & Excel', 'amber'],
      [694, 52, 162, 160, 'Android 原生扩展', 'Glance 桌面组件 · 本地提醒 · 快捷方式', 'slate'],
      [44, 264, 248, 36, '14 份基线文档 + ADR 架构决策', undefined, 'emerald'],
      [316, 264, 248, 36, 'CK-* 多人 + AI 协作工作项台账', undefined, 'cyan'],
      [588, 264, 250, 36, 'Gradle CI 缓存 + Detekt + 真机冒烟', undefined, 'violet'],
    ],
    flows: [[210, 132, 246, 132, 'cyan'], [444, 104, 480, 84, 'violet'], [444, 160, 480, 176, 'amber'], [660, 84, 692, 122, 'slate']],
  },
  'campus-credit-os': {
    title: 'ARCHITECTURE // CAMPUS CREDIT OS (OPEN SOURCE)', badge: 'Public · Single-File Prototype',
    zones: [[238, 34, 386, 264, '四大核心领域实体建模（替代传统 Todo）', 'emerald']],
    nodes: [
      [26, 98, 174, 134, '群聊碎片通知流', '综测 · 奖学金 · 竞赛 · 讲座 · 志愿', 'slate'],
      [258, 76, 164, 84, '加分机会池', '规则映射 · 截止倒计时', 'emerald'],
      [442, 76, 164, 84, '证明材料库', '缺件预警 · 状态追踪', 'cyan'],
      [258, 188, 164, 84, '分数缺口诊断', '目标分差实时核算与补缺', 'amber'],
      [442, 188, 164, 84, '申请文书草稿', '材料联动生成评优/保研底稿', 'violet'],
      [662, 98, 192, 134, '零构建交互决策台', '95KB 单文件 · 浏览器即开即用', 'cyan'],
    ],
    flows: [[200, 165, 236, 165, 'emerald', '结构化'], [624, 165, 660, 165, 'cyan', '一屏决策']],
  },
};

const ACCENT_KEYS: Accent[] = ['emerald', 'cyan', 'violet', 'amber', 'slate'];

function estimateSvgTextWidth(text: string, fontSize: number): number {
  let width = 0;
  for (const ch of text) {
    if (/[\u4e00-\u9fff\u3000-\u303f\uff00-\uffef]/.test(ch)) width += fontSize;
    else if (ch === ' ') width += fontSize * 0.32;
    else width += fontSize * 0.58;
  }
  return width;
}

/** Wraps long node subtitle into at most 2 balanced lines on semantic separators (` · ` / ` / ` / space). */
export function wrapSvgSubtitle(text: string, boxWidth: number, fontSize = 10.5): string[] {
  const maxW = Math.max(40, boxWidth - 18);
  if (estimateSvgTextWidth(text, fontSize) <= maxW) return [text];

  const sep = text.includes(' · ') ? ' · ' : text.includes(' / ') ? ' / ' : ' ';
  const parts = text.split(sep);
  if (parts.length >= 2) {
    let bestSplit = 1;
    let bestScore = Infinity;
    for (let i = 1; i < parts.length; i++) {
      const left = parts.slice(0, i).join(sep);
      const right = parts.slice(i).join(sep);
      const lw = estimateSvgTextWidth(left, fontSize);
      const rw = estimateSvgTextWidth(right, fontSize);
      const overflow = Math.max(0, lw - maxW) + Math.max(0, rw - maxW);
      const score = overflow * 10 + Math.abs(lw - rw);
      if (score < bestScore) {
        bestScore = score;
        bestSplit = i;
      }
    }
    return [parts.slice(0, bestSplit).join(sep), parts.slice(bestSplit).join(sep)];
  }
  const mid = Math.ceil(text.length / 2);
  return [text.slice(0, mid), text.slice(mid)];
}

function DiagramSvg({ spec, idPrefix, className }: { spec: DiagramSpec; idPrefix: string; className: string }) {
  const gridId = `${idPrefix}-grid`;
  return (
    <svg viewBox="0 0 880 340" className={className} role="img" aria-label={spec.title}>
      <defs>
        <pattern id={gridId} width="32" height="32" patternUnits="userSpaceOnUse">
          <path d="M 32 0 L 0 0 0 32" fill="none" stroke="rgba(148, 197, 255, 0.055)" strokeWidth="0.7" />
        </pattern>
        {ACCENT_KEYS.map((key) => (
          <marker key={key} id={`${idPrefix}-arrow-${key}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
            <path d="M 0 1.5 L 8.5 5 L 0 8.5 z" fill={ACCENT_MAP[key].stroke} />
          </marker>
        ))}
      </defs>
      <rect width="880" height="340" fill={`url(#${gridId})`} />
      <circle cx="64" cy="36" r="1.4" fill="#99f6e4" opacity="0.55" className="svg-star-pulse" />
      <circle cx="826" cy="48" r="1.6" fill="#c4b5fd" opacity="0.5" className="svg-star-pulse" />
      <circle cx="442" cy="24" r="1.2" fill="#fde68a" opacity="0.45" />
      <circle cx="790" cy="316" r="1.3" fill="#7dd3fc" opacity="0.5" />
      {spec.zones?.map(([x, y, w, h, label, acc = 'slate'], i) => (
        <g key={`z${i}`}>
          <rect x={x} y={y} width={w} height={h} rx={16} fill="rgba(7, 15, 32, 0.42)" stroke={ACCENT_MAP[acc].stroke} strokeOpacity={0.38} strokeWidth={1} strokeDasharray="5 5" />
          <text x={x + 14} y={y + 19} fill={ACCENT_MAP[acc].text} fontSize={10.5} fontWeight={600} opacity={0.88}>{label}</text>
        </g>
      ))}
      {spec.nodes.map(([x, y, w, h, title, sub, acc = 'slate'], i) => {
        const c = ACCENT_MAP[acc], cx = x + w / 2;
        const subLines = sub ? wrapSvgSubtitle(sub, w, 10.5) : [];
        const titleY = subLines.length === 0 ? y + h / 2 + 4.5 : subLines.length === 1 ? y + h / 2 - 6 : y + h / 2 - 12;
        return (
          <g key={`n${i}`}>
            <rect x={x} y={y} width={w} height={h} rx={12} fill={c.fill} stroke={c.stroke} strokeWidth={1.25} />
            <circle cx={x + 12} cy={y + 12} r={2.5} fill={c.badge} opacity={0.85} />
            <text x={cx} y={titleY} textAnchor="middle" fill="#f8fafc" fontSize={13} fontWeight={600}>{title}</text>
            {subLines.length === 1 && (
              <text x={cx} y={y + h / 2 + 12} textAnchor="middle" fill={c.text} fontSize={10.5} opacity={0.92}>{subLines[0]}</text>
            )}
            {subLines.length >= 2 && (
              <text x={cx} y={y + h / 2 + 5} textAnchor="middle" fill={c.text} fontSize={10.2} opacity={0.92}>
                <tspan x={cx} dy="0">{subLines[0]}</tspan>
                <tspan x={cx} dy="14">{subLines[1]}</tspan>
              </text>
            )}
          </g>
        );
      })}
      {spec.flows.map(([x1, y1, x2, y2, acc = 'cyan', label], i) => (
        <g key={`f${i}`}>
          <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={ACCENT_MAP[acc].stroke} strokeWidth={1.5} strokeOpacity={0.75} markerEnd={`url(#${idPrefix}-arrow-${acc})`} className="svg-flow-line" />
          {label && (
            <text x={(x1 + x2) / 2} y={(y1 + y2) / 2 - 7} textAnchor="middle" fill={ACCENT_MAP[acc].text} stroke="#040917" strokeWidth="3.5" strokeLinejoin="round" paintOrder="stroke" fontSize={10} opacity={0.95}>
              {label}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}

export function ArchitectureDiagram({ diagramKey }: { diagramKey: ArchitectureDiagramKey }) {
  const spec = DIAGRAMS[diagramKey];
  const uid = useId().replace(/:/g, '');
  const [zoomed, setZoomed] = useState(false);

  // Capture-phase Escape closes diagram lightbox without closing ProjectModal underneath
  useEffect(() => {
    if (!zoomed) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.preventDefault();
      e.stopImmediatePropagation();
      setZoomed(false);
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [zoomed]);

  const openZoom = () => {
    setZoomed(true);
    trackUxEvent('diagram_zoom', { diagramKey });
  };

  return (
    <>
      <div className="relative overflow-hidden rounded-2xl border border-sky-200/15 bg-[#040917]/90">
        <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-sky-200/10 bg-slate-950/60 px-4 py-2.5 text-xs">
          <span className="font-mono text-slate-300">{spec.title}</span>
          <div className="flex items-center gap-2">
            <span className="rounded-full border border-emerald-400/25 bg-emerald-400/10 px-2.5 py-0.5 font-mono text-[11px] text-emerald-300">{spec.badge}</span>
            <button
              type="button"
              onClick={openZoom}
              aria-label={`放大查看架构图：${spec.title}`}
              className="inline-flex min-h-[28px] cursor-pointer items-center gap-1 rounded-full border border-sky-200/18 bg-slate-900/85 px-2.5 py-0.5 text-[11px] font-medium text-slate-200 transition hover:border-cyan-300/45 hover:text-cyan-100"
            >
              <Maximize2 className="h-3 w-3" aria-hidden="true" />
              <span>放大</span>
            </button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <DiagramSvg spec={spec} idPrefix={`inline-${uid}`} className="block h-auto min-w-[660px] w-full select-none sm:min-w-0" />
        </div>
        <div className="border-t border-sky-200/10 bg-slate-950/50 px-3 py-1.5 text-center font-mono text-[10px] text-slate-400 sm:hidden">
          ← 左右滑动浏览完整架构，或点右上角放大检视 →
        </div>
      </div>

      {zoomed && (
        <ModalShell
          open={true} onClose={() => setZoomed(false)} ariaLabel={`全屏架构图：${spec.title}`} animated={true}
          backdropClass="fixed inset-0 z-[70] flex items-center justify-center bg-[#020612]/88 p-3 backdrop-blur-md sm:p-6"
          panelClass="relative flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-3xl border border-sky-200/22 bg-[#040917]/98 shadow-2xl"
        >
          <div className="flex items-center justify-between gap-3 border-b border-sky-200/12 bg-slate-950/80 px-4 py-3 sm:px-6">
            <div className="min-w-0">
              <div className="truncate font-mono text-xs text-slate-200">{spec.title}</div>
              <div className="mt-0.5 font-mono text-[10.5px] text-emerald-300">{spec.badge}</div>
            </div>
            <ModalCloseBtn onClick={() => setZoomed(false)} label="关闭架构图全屏预览" />
          </div>
          <div className="flex-1 overflow-auto p-3 sm:p-5">
            <DiagramSvg spec={spec} idPrefix={`zoom-${uid}`} className="mx-auto block h-auto min-w-[780px] w-full select-none lg:min-w-0" />
          </div>
        </ModalShell>
      )}
    </>
  );
}
