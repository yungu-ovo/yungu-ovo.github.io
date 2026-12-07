import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  checkProjectsStructure,
  runPrivacyAudit,
  scanContentForPrivacy,
} from '../scripts/check-privacy.mjs';

const ROOT_DIR = path.resolve(import.meta.dirname, '..');

function collectFilesRecursive(dirPath: string): string[] {
  if (!fs.existsSync(dirPath)) return [];
  const entries = fs.readdirSync(dirPath, { withFileTypes: true });
  const results: string[] = [];
  for (const entry of entries) {
    const fullPath = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectFilesRecursive(fullPath));
    } else if (entry.isFile()) {
      results.push(fullPath);
    }
  }
  return results;
}

describe('privacy redline guard', () => {
  it('passes cleanly on the actual portfolio workspace', () => {
    const result = runPrivacyAudit({ includeDist: false });
    expect(result.scannedCount).toBeGreaterThan(10);
    expect(result.findings).toEqual([]);
  });

  it('catches secret tokens, unauthorized GitHub repo URLs, phones, emails, and staging domains', () => {
    const sample = `
      repo: https://github.com/some-private-org/secret-repo
      token: ghp_1234567890abcdefghijklmnop
      phone: 13812345678
      email: leak@corp-internal.cn
      host: https://portal-sit.internal-corp.com
    `;
    const findings = scanContentForPrivacy(sample, {
      filePath: 'synthetic.ts',
      localDenylist: ['ConfidentialClientName'],
    });
    const ruleIds = new Set(findings.map((f) => f.ruleId));

    expect(ruleIds.has('unauthorized-github-url')).toBe(true);
    expect(ruleIds.has('secret-token')).toBe(true);
    expect(ruleIds.has('cn-mobile-number')).toBe(true);
    expect(ruleIds.has('unauthorized-email')).toBe(true);
    expect(ruleIds.has('internal-staging-host')).toBe(true);
  });

  it('catches local denylist hits without echoing raw sensitive terms', () => {
    const findings = scanContentForPrivacy('Powered by ConfidentialClientName in production', {
      filePath: 'synthetic.ts',
      localDenylist: ['ConfidentialClientName'],
    });
    expect(findings).toHaveLength(1);
    expect(findings[0].ruleId).toBe('local-denylist-hit');
    expect(findings[0].match).not.toContain('ConfidentialClientName');
  });

  it('flags any private-desensitized project that mistakenly specifies repoUrl', () => {
    const badProjectsTs = `
      {
        slug: 'bad-private',
        visibility: 'private-desensitized',
        repoUrl: 'https://github.com/org/private-repo',
      }
    `;
    const findings = checkProjectsStructure(badProjectsTs);
    expect(findings).toHaveLength(1);
    expect(findings[0].ruleId).toBe('private-project-repo-url');

    const badTemplateLiteral = `
      {
        slug: 'bad-private-tpl',
        visibility: \`private-desensitized\`,
        repoUrl: \`https://github.com/org/private-repo\`,
      }
    `;
    expect(checkProjectsStructure(badTemplateLiteral)).toHaveLength(1);
  });

  it('allows whitelisted public URLs (case-insensitive & trailing prose punctuation) and public contact email', () => {
    const clean = `
      https://github.com/yungu-ovo.
      HTTPS://GITHUB.COM/yungu-ovo/Token-usage-mertering/
      https://github.com/yungu-ovo/Campus-Credit-OS
      2810193018@qq.com
    `;
    const findings = scanContentForPrivacy(clean, { filePath: 'clean.ts' });
    expect(findings).toEqual([]);
  });

  it('ensures zero company, JD, or job-hunting terminology remains in source and documentation files', () => {
    const targetFiles = [
      ...collectFilesRecursive(path.join(ROOT_DIR, 'src')),
      path.join(ROOT_DIR, 'index.html'),
      path.join(ROOT_DIR, 'README.md'),
      path.join(ROOT_DIR, 'public', 'screenshots', 'README.md'),
    ].filter((filePath) => fs.existsSync(filePath));

    expect(targetFiles.length).toBeGreaterThan(10);

    const forbiddenRules: { label: string; pattern: RegExp }[] = [
      { label: '腾讯', pattern: /腾讯/ },
      { label: '字节', pattern: /字节/ },
      { label: '岗位', pattern: /岗位/ },
      { label: '求职', pattern: /求职/ },
      { label: '招聘', pattern: /招聘/ },
      { label: 'jdTags', pattern: /jdTags/ },
      { label: 'roleLenses', pattern: /roleLenses/ },
      { label: 'RoleLens', pattern: /RoleLens/ },
      { label: 'CapabilityMatrix', pattern: /CapabilityMatrix/ },
      { label: 'targetJdFocus', pattern: /targetJdFocus/ },
      { label: 'jdAlignment', pattern: /jdAlignment/ },
      { label: '面试官', pattern: /面试官/ },
      { label: '贴入简历', pattern: /贴入简历/ },
      { label: 'JD (standalone)', pattern: /\bJD\b/ },
    ];

    const violations: { file: string; term: string }[] = [];

    for (const filePath of targetFiles) {
      const content = fs.readFileSync(filePath, 'utf8');
      const relPath = path.relative(ROOT_DIR, filePath);
      for (const rule of forbiddenRules) {
        if (rule.pattern.test(content)) {
          violations.push({ file: relPath, term: rule.label });
        }
      }
    }

    expect(violations).toEqual([]);
  });
});
