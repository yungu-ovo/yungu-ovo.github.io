import fs from 'node:fs';
import path from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { App } from '../src/App';
import { CapabilitiesOverlay } from '../src/components/capabilities/CapabilitiesOverlay';
import { StarfieldDirectory } from '../src/components/directory/StarfieldDirectory';
import { SpatialHud } from '../src/components/hud/SpatialHud';
import { ArchitectureDiagram, wrapSvgSubtitle } from '../src/components/project/ArchitectureDiagram';
import { ProjectModal } from '../src/components/project/ProjectModal';
import { SiteEngineeringModal } from '../src/components/project/SiteEngineeringModal';
import { CAPABILITY_PILLARS } from '../src/data/capabilities';
import {
  CAPABILITIES_NEBULA,
  METHODOLOGY_PILLARS,
  PROFILE,
  SKILL_CLUSTERS,
  TIMELINE_MILESTONES,
} from '../src/data/profile';
import { getProjectBySlug, PROJECTS } from '../src/data/projects';

describe('React component render smoke suite', () => {
  it('renders full <App /> star-map cleanly with personal identity, all 11 nebulae, controls, and zero job-hunting framing', () => {
    const html = renderToStaticMarkup(<App />);

    expect(html).toContain(PROFILE.displayName);
    expect(html).toContain(PROFILE.handle);
    expect(html).toContain(PROFILE.email);
    expect(html).toContain(PROFILE.githubUrl);
    expect(html).toContain(CAPABILITIES_NEBULA.title);
    expect(html).toContain('关于本站的工程实现');
    expect(html).toMatch(/静谧模式|动态星空/);
    expect(html).toContain('动态星空');
    expect(html).toContain('role="switch"');
    expect(html).toContain('aria-checked="false"');

    for (const project of PROJECTS) {
      expect(html).toContain(project.nebula.shortName);
    }

    expect(html).not.toContain('简历下载');
    expect(html).not.toContain('腾讯');
    expect(html).not.toContain('字节');
    expect(html).not.toContain('岗位');
    expect(html).not.toMatch(/\bJD\b/);
  });

  it('renders <CapabilitiesOverlay /> with 8 capability pillars, 5 skill constellations, 3 methodology pillars, timeline, and bidirectional project links', () => {
    const html = renderToStaticMarkup(
      <CapabilitiesOverlay
        open={true}
        focusCapabilityId="cap-agent-guardrails"
        calmMode={false}
        onClose={() => {}}
        onOpenProject={() => {}}
        onOpenSiteEngineering={() => {}}
      />,
    );

    expect(html).toContain('技术栈与工程能力全景');
    expect(html).toContain('返回主星域');
    expect(html).toContain('<svg');
    expect(html).not.toContain('NaN');
    expect(html).not.toContain('undefined');

    const decodedHtml = html.replace(/&amp;/g, '&');

    for (const pillar of CAPABILITY_PILLARS) {
      expect(decodedHtml).toContain(pillar.title);
    }
    for (const cluster of SKILL_CLUSTERS) {
      expect(decodedHtml).toContain(cluster.name);
    }
    for (const method of METHODOLOGY_PILLARS) {
      expect(decodedHtml).toContain(method.title);
    }
    for (const milestone of TIMELINE_MILESTONES) {
      expect(decodedHtml).toContain(milestone.title);
    }
    for (const project of PROJECTS) {
      expect(decodedHtml).toContain(project.nebula.shortName);
    }
  });

  it('renders all 10 bespoke SVG architecture diagrams with zero NaN coordinates', () => {
    for (const project of PROJECTS) {
      const svgHtml = renderToStaticMarkup(
        <ArchitectureDiagram diagramKey={project.architectureKey} />,
      );
      expect(svgHtml).toContain('<svg');
      expect(svgHtml).not.toContain('NaN');
      expect(svgHtml).not.toContain('undefined');
    }
  });

  it('renders ProjectModal capabilityTags, inter-nebula navigation, and hides/reveals maintainer screenshot slots cleanly', () => {
    const sciagent = getProjectBySlug('sciagent')!;
    const visitorHtml = renderToStaticMarkup(
      <ProjectModal
        project={sciagent}
        maintainerMode={false}
        onClose={() => {}}
        onSelectProject={() => {}}
        onOpenCapabilities={() => {}}
      />,
    );

    expect(visitorHtml).toContain('SciAgent');
    expect(visitorHtml).toContain('系统架构图');
    expect(visitorHtml).toContain('返回主星域');
    expect(visitorHtml).toContain('上一片星云');
    expect(visitorHtml).toContain('下一片星云');
    expect(visitorHtml).toContain('查看技术栈与能力星云');
    expect(visitorHtml).toContain('关联工程能力与关键技术');
    for (const tag of sciagent.capabilityTags) {
      expect(visitorHtml).toContain(`#${tag}`);
    }
    expect(visitorHtml).not.toContain('维护者补图指引');
    expect(visitorHtml).not.toContain('待补');

    const maintainerHtml = renderToStaticMarkup(
      <ProjectModal
        project={sciagent}
        maintainerMode={true}
        onClose={() => {}}
        onSelectProject={() => {}}
        onOpenCapabilities={() => {}}
      />,
    );
    expect(maintainerHtml).toContain('维护者补图指引');
  });

  it('renders public repo link only for public projects and shows desensitization note for private ones', () => {
    const tokenProject = getProjectBySlug('token-metering')!;
    const pubHtml = renderToStaticMarkup(
      <ProjectModal project={tokenProject} maintainerMode={false} onClose={() => {}} />,
    );
    expect(pubHtml).toContain('https://github.com/yungu-ovo/Token-usage-mertering');
    expect(pubHtml).toContain('访问 GitHub 开源仓库');

    const globalcare = getProjectBySlug('globalcare')!;
    const privHtml = renderToStaticMarkup(
      <ProjectModal project={globalcare} maintainerMode={false} onClose={() => {}} />,
    );
    expect(privHtml).not.toContain('访问 GitHub 开源仓库');
    expect(privHtml).toContain('竞赛私有架构复盘');
  });

  it('renders SiteEngineeringModal with updated spatial/starfield pillars and ?slots=1 notice without job-hunting wording', () => {
    const html = renderToStaticMarkup(<SiteEngineeringModal onClose={() => {}} />);

    expect(html).toContain('WebGL GLSL 银河与多星云着色器');
    expect(html).toContain('3D 轨道俯瞰星云引擎与程序化星系纹理');
    expect(html).toContain('自由拖拽俯瞰与景深推进转场状态机');
    expect(html).toContain('双层零明文泄漏隐私红线门禁');
    expect(html).toContain('生产无痕架构图 + ?slots=1 维护者模式');
    expect(html).toContain('?slots=1');
    expect(html).not.toContain('面试官');
  });

  it('uses depth-of-field transitions and 3D universe stage without any white warp flash overlay', () => {
    const rootDir = path.resolve(import.meta.dirname, '..');
    const indexCss = fs.readFileSync(path.join(rootDir, 'src', 'index.css'), 'utf8');
    const appHtml = renderToStaticMarkup(<App />);

    expect(indexCss).not.toContain('warp-flash-overlay');
    expect(indexCss).toContain('depthPanelReveal');
    expect(appHtml).toContain('universe-stage');
    expect(appHtml).toContain('depth-stage');
    expect(appHtml).toContain('重置俯瞰视角');
    expect(appHtml).not.toContain('warp-flash-overlay');
  });

  it('prevents CSS body background occlusion of CosmicBackground and preserves z-0 -> z-10 stacking order', () => {
    const rootDir = path.resolve(import.meta.dirname, '..');
    const indexHtml = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
    const indexCss = fs.readFileSync(path.join(rootDir, 'src', 'index.css'), 'utf8');

    const bodyTagMatch = indexHtml.match(/<body\b[^>]*>/i);
    expect(bodyTagMatch).not.toBeNull();
    expect(bodyTagMatch![0]).not.toContain('bg-[#030712]');

    const bodyCssMatch = indexCss.match(/body\s*\{[^}]*\}/);
    expect(bodyCssMatch).not.toBeNull();
    expect(bodyCssMatch![0]).not.toContain('background-color: #030712');
    expect(bodyCssMatch![0]).toContain('background-color: transparent');

    const appHtml = renderToStaticMarkup(<App />);
    const skyIndex = appHtml.indexOf('class="fixed inset-0 z-0 pointer-events-none overflow-hidden"');
    const mainIndex = appHtml.indexOf('<main class="relative z-10">');
    expect(skyIndex).toBeGreaterThan(-1);
    expect(mainIndex).toBeGreaterThan(skyIndex);
  });

  it('preserves non-wrapping Bottom HUD / Maintainer Pill clearance and mobile ArchitectureDiagram header wrap', () => {
    const hudHtml = renderToStaticMarkup(
      <SpatialHud
        activeTrack="all"
        onTrackChange={() => {}}
        calmMode={false}
        onToggleCalmMode={() => {}}
        maintainerMode={true}
        slotStats={{ ready: 0, total: 12 }}
        onOpenCapabilities={() => {}}
        onOpenSiteEngineering={() => {}}
      />,
    );

    expect(hudHtml).toContain('data-testid="maintainer-pill"');
    expect(hudHtml).toMatch(/class="[^"]*bottom-\[4\.5rem\][^"]*"[^>]*data-testid="maintainer-pill"/);
    expect(hudHtml).toMatch(/class="[^"]*whitespace-nowrap[^"]*" data-testid="hud-footer-actions"/);
    expect(hudHtml).toContain('维护者补图模式 · 实景截图 0/12');

    const diagramHtml = renderToStaticMarkup(<ArchitectureDiagram diagramKey="globalcare" />);
    expect(diagramHtml).toMatch(/class="[^"]*flex-wrap[^"]*" data-testid="diagram-header"/);
    expect(diagramHtml).toContain('放大');
  });

  it('prevents top HUD brand overlap and preserves 2xl rail alignment when reset-view expands', () => {
    const movedHtml = renderToStaticMarkup(
      <SpatialHud
        activeTrack="all"
        onTrackChange={() => {}}
        calmMode={false}
        onToggleCalmMode={() => {}}
        maintainerMode={false}
        slotStats={{ ready: 0, total: 12 }}
        canResetView={true}
        onResetView={() => {}}
        onOpenCapabilities={() => {}}
        onOpenDirectory={() => {}}
        onOpenSiteEngineering={() => {}}
      />,
    );

    expect(movedHtml).toMatch(/class="[^"]*min-w-0[^"]*overflow-hidden[^"]*" data-testid="hud-brand"/);
    expect(movedHtml).toMatch(/<h1 class="[^"]*shrink-0[^"]*whitespace-nowrap[^"]*">yungu<\/h1>/);
    expect(movedHtml).not.toContain(`(${PROFILE.handle})`);
    expect(movedHtml).toMatch(/<p class="[^"]*truncate[^"]*" data-testid="hud-brand-sub">[^]*AI 全栈 &amp; AI Agent 工程师[^]*仰望星海，落地工程[^]*<\/p>/);
    expect(movedHtml.match(/2xl:max-w-\[90rem\]/g)).toHaveLength(2);
    expect(movedHtml).toContain('grid-cols-[1fr]');

    const idleHtml = renderToStaticMarkup(
      <SpatialHud
        activeTrack="all"
        onTrackChange={() => {}}
        calmMode={false}
        onToggleCalmMode={() => {}}
        maintainerMode={false}
        slotStats={{ ready: 0, total: 12 }}
        canResetView={false}
        onResetView={() => {}}
        onOpenCapabilities={() => {}}
        onOpenDirectory={() => {}}
        onOpenSiteEngineering={() => {}}
      />,
    );
    expect(idleHtml).toContain('grid-cols-[0fr]');
  });

  it('renders semantic h1, StarfieldDirectory fast-scan index, adaptive 3-metric grid, and wraps long SVG subtitles cleanly', () => {
    const appHtml = renderToStaticMarkup(<App />);
    expect(appHtml).toContain('<h1 ');

    const dirHtml = renderToStaticMarkup(
      <StarfieldDirectory
        open={true}
        activeTrack="all"
        exploredIds={new Set(['globalcare'])}
        onTrackChange={() => {}}
        onClose={() => {}}
        onSelectProject={() => {}}
        onOpenCapabilities={() => {}}
      />,
    );
    expect(dirHtml).toContain('星域全景目录');
    expect(dirHtml).toContain('已探索 1/10');
    expect(dirHtml).toContain('GlobalCare');

    const spotlight = getProjectBySlug('cookie-app')!;
    const spotHtml = renderToStaticMarkup(
      <ProjectModal project={spotlight} maintainerMode={false} onClose={() => {}} />,
    );
    expect(spotHtml).toContain('sm:grid-cols-3');
    expect(spotHtml).not.toContain('role="tablist"');

    const wrapped = wrapSvgSubtitle('Glance 桌面组件 · 本地提醒 · 快捷方式', 162, 10.5);
    expect(wrapped).toHaveLength(2);
    expect(wrapped[0]).toBe('Glance 桌面组件');
    expect(wrapped[1]).toBe('本地提醒 · 快捷方式');
  });

  it('renders the directory as an accessible combobox + listbox with data-driven copy', () => {
    const dirHtml = renderToStaticMarkup(
      <StarfieldDirectory
        open={true} activeTrack="all" exploredIds={new Set()}
        onTrackChange={() => {}} onClose={() => {}} onSelectProject={() => {}} onOpenCapabilities={() => {}}
      />,
    );
    expect(dirHtml).toContain('role="combobox"');
    expect(dirHtml).toContain('role="listbox"');
    expect(dirHtml).toContain('aria-activedescendant="dir-opt-capabilities"');
    expect(dirHtml).toContain('role="option"');
    expect(dirHtml).toContain(`${CAPABILITY_PILLARS.length} 大核心能力支柱`);
    expect(dirHtml).toContain('aria-pressed="true"');
  });

  it('renders unified dialog breadcrumb, next-destination recommendation and completion state in ProjectModal', () => {
    const p = getProjectBySlug('globalcare')!;
    const html = renderToStaticMarkup(<ProjectModal project={p} maintainerMode={false} onClose={() => {}} onSelectProject={() => {}} onOpenCapabilities={() => {}} />);
    expect(html).toContain('aria-label="当前位置"');
    expect(html).toContain('aria-label="返回主星域"');
    expect(html).toContain('data-testid="next-destination"');
    expect(html).toContain('下一站推荐');
    expect(html).not.toContain('data-testid="explore-complete"');

    const allExplored = new Set(PROJECTS.map((x) => x.slug));
    const doneHtml = renderToStaticMarkup(
      <ProjectModal project={p} maintainerMode={false} exploredIds={allExplored} onClose={() => {}} onSelectProject={() => {}} onOpenCapabilities={() => {}} />,
    );
    expect(doneHtml).toContain('data-testid="explore-complete"');
    expect(doneHtml).toContain(`已探索全部 ${PROJECTS.length} 片项目星云`);
  });

  it('uses proper tablist/tabpanel semantics only when multiple visual tabs exist, and focus-visible SVG constellation nodes', () => {
    const sciagent = getProjectBySlug('sciagent')!;
    const maintainerHtml = renderToStaticMarkup(<ProjectModal project={sciagent} maintainerMode={true} onClose={() => {}} />);
    expect(maintainerHtml).toContain('role="tablist"');
    expect(maintainerHtml).toContain('role="tabpanel"');
    expect(maintainerHtml).toContain('aria-controls="pm-tabpanel"');

    const capHtml = renderToStaticMarkup(
      <CapabilitiesOverlay open={true} calmMode={false} onClose={() => {}} onOpenProject={() => {}} onOpenSiteEngineering={() => {}} />,
    );
    expect(capHtml).toContain('cluster-node');
    expect(capHtml).toContain('cluster-focus');
    expect(capHtml).not.toContain('role="tab"');
  });

  it('keeps CSS motion/layout invariants: flex-centred toast, dvh-only modals, calm-mode coverage', () => {
    const rootDir = path.resolve(import.meta.dirname, '..');
    const css = fs.readFileSync(path.join(rootDir, 'src', 'index.css'), 'utf8');
    const toastKf = css.match(/@keyframes toastIn\s*\{[^}]*\}[^}]*\}/);
    expect(toastKf).not.toBeNull();
    expect(toastKf![0]).not.toContain('-50%');
    expect(css).toContain('@custom-variant coarse');
    expect(css).toMatch(/\[data-calm="true"\][^{]*\.panel-swap/);
    expect(css).toContain('.depth-stage.is-swapping .depth-backdrop { animation: none; }');

    const srcDir = path.join(rootDir, 'src');
    const walk = (dir: string): string[] => fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
      d.isDirectory() ? walk(path.join(dir, d.name)) : d.name.endsWith('.tsx') ? [path.join(dir, d.name)] : []);
    for (const file of walk(srcDir)) {
      const code = fs.readFileSync(file, 'utf8');
      expect(code, file).not.toMatch(/\d+vh\]/);
      expect(code, file).not.toContain('window.prompt');
    }
  });
});
