# 项目界面截图补录手册

本目录用于存放作品集项目详情弹窗中展示的**脱敏界面实景截图**（推荐 `.webp` 或 `.png`，宽屏建议 `1600×1000`，移动端建议 `880×1560`）。

> **生产智能无痕机制**：
> - 未配置真实图片前，公网访问默认只展示项目专属的原创星空 SVG 架构图，不会露出“待补图”半成品痕迹；
> - 在本地 `pnpm dev` 或公网地址附带 `?slots=1` 时，界面会自动显示全部补图占位卡与隐私打码检查项；
> - 当你把打码后的图片放入本目录，并在 `src/data/projects.ts` 对应槽位填入 `src: '/screenshots/<文件名>'` 后，项目弹窗会自动点亮「界面实景」画廊与点击放大灯箱。

## 推荐文件清单与打码要求

| 文件名 | 对应项目 | 建议截取画面 | 隐私打码红线 |
| :--- | :--- | :--- | :--- |
| `globalcare-stage.webp` | GlobalCare | 双栏追踪台（情绪档 / 资格锁 / 承诺计数） | 仅使用脱敏 mock 数据，遮挡地址栏 IP/端口 |
| `globalcare-decision.webp` | GlobalCare | 决策卡两阶段提交与回执页面 | 确认无真实订单号与客户个人信息 |
| `sciagent-canvas.webp` | SciAgent | 研究构思「结构画布 ↔ 图谱视图」双态界面 | **必打码**：左上角品牌 Logo、浏览器域名、账号头像与姓名 |
| `sciagent-workspace.webp` | SciAgent | 科研任务流与六类资产管理工作台 | **必打码**：项目真实名称、组织成员真名与域名 |
| `geopulse-report.webp` | GEO Pulse | 多引擎品牌诊断报告与提及率看板 | **必打码**：仅用示例品牌数据，遮挡域名与租户真名 |
| `geopulse-monitor.webp` | GEO Pulse | 采集中台节点与任务分发监控面板 | **必打码**：隐藏节点内网 IP、域名与租户 ID |
| `aiops-dashboard.webp` | Enterprise AI Ops | 本地 Mock 数据运营工作台总览 | **强脱敏**：使用虚拟演示数据，严禁露出机构名、财务数值与手机号 |
| `token-metering-dashboard.webp` | Token Usage Metering | 运行 `seed_demo.py` 的合成演示看板全屏图 | 无隐私风险（确认顶栏为示例数据模式） |
| `fujutong-card.webp` | 辅具通 | 440px 移动端六方承运人对比与核验凭证卡 | 使用内置示例商品，无隐私风险 |
| `shopinsight-shelf.webp` | ShopInsight Agent | 运营归因面板（公式权重+行为时间线）与 C 端货架 | 使用默认 mock 数据，无 PII |
| `cookie-timetable.webp` | Cookie 课程表 | 宋瓷青釉主题周视图课表 | 使用虚拟课程名，不露真实高校名称与学号 |
| `campus-credit-os.webp` | 加分参谋部 | 打开 `加分参谋部.html` 截取核心主屏 | 无隐私风险 |

## 补图完成后上线前检查

```powershell
pnpm run verify
```
