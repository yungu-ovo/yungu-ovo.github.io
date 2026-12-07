import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

/** 允许出现在公开作品集中的唯一公开 GitHub 仓库白名单 */
export const ALLOWED_PUBLIC_REPO_URLS = new Set([
  'https://github.com/yungu-ovo',
  'https://github.com/yungu-ovo/Token-usage-mertering',
  'https://github.com/yungu-ovo/Campus-Credit-OS',
]);
const ALLOWED_REPO_URLS_LOWER = new Set([...ALLOWED_PUBLIC_REPO_URLS].map((u) => u.toLowerCase()));

/** 允许出现在公开作品集中的公开邮箱白名单 */
export const ALLOWED_PUBLIC_EMAILS = new Set(['2810193018@qq.com']);

const TEXT_EXTENSIONS = new Set([
  '.ts',
  '.tsx',
  '.js',
  '.jsx',
  '.mjs',
  '.cjs',
  '.json',
  '.html',
  '.css',
  '.md',
  '.txt',
  '.svg',
]);

const GENERIC_PATTERNS = [
  {
    id: 'secret-token',
    label: '疑似密钥或访问令牌前缀',
    regex: /\b(?:gho_[A-Za-z0-9]{12,}|ghp_[A-Za-z0-9]{12,}|github_pat_[A-Za-z0-9_]{16,}|AKIA[0-9A-Z]{16}|sk-[A-Za-z0-9]{24,})\b/g,
  },
  {
    id: 'private-key-block',
    label: '疑似私钥文本块',
    regex: /-----BEGIN [A-Z ]*PRIVATE KEY-----/g,
  },
  {
    id: 'cn-mobile-number',
    label: '疑似真实手机号',
    regex: /(?<!\d)1[3-9]\d{9}(?!\d)/g,
  },
  {
    id: 'internal-staging-host',
    label: '疑似内部测试/预发环境域名',
    regex: /\b(?:https?:\/\/)?[a-z0-9-]+-(?:sit|uat|staging|internal)\.[a-z0-9.-]+\b/gi,
  },
];

const GITHUB_URL_REGEX = /https?:\/\/github\.com\/[A-Za-z0-9_.-]+(?:\/[A-Za-z0-9_.-]+)?/gi;
const EMAIL_REGEX = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g;

/**
 * 纯函数扫描文本内容，便于 CLI 与 Vitest 复用。
 * @param {string} content
 * @param {{ filePath: string, localDenylist?: string[] }} options
 */
export function scanContentForPrivacy(content, { filePath, localDenylist = [] }) {
  /** @type {{ filePath: string, ruleId: string, message: string, match: string }[]} */
  const findings = [];

  for (const rule of GENERIC_PATTERNS) {
    rule.regex.lastIndex = 0;
    let m;
    while ((m = rule.regex.exec(content)) !== null) {
      findings.push({
        filePath,
        ruleId: rule.id,
        message: rule.label,
        match: m[0],
      });
    }
  }

  GITHUB_URL_REGEX.lastIndex = 0;
  let ghMatch;
  while ((ghMatch = GITHUB_URL_REGEX.exec(content)) !== null) {
    const normalized = ghMatch[0].replace(/[./]+$/, '');
    if (!ALLOWED_REPO_URLS_LOWER.has(normalized.toLowerCase())) {
      findings.push({
        filePath,
        ruleId: 'unauthorized-github-url',
        message: '发现不在公开白名单内的 GitHub 仓库链接',
        match: normalized,
      });
    }
  }

  EMAIL_REGEX.lastIndex = 0;
  let emailMatch;
  while ((emailMatch = EMAIL_REGEX.exec(content)) !== null) {
    const addr = emailMatch[0].toLowerCase();
    if (!ALLOWED_PUBLIC_EMAILS.has(addr) && !addr.endsWith('@example.com')) {
      findings.push({
        filePath,
        ruleId: 'unauthorized-email',
        message: '发现非白名单邮箱地址',
        match: emailMatch[0],
      });
    }
  }

  const lowerContent = content.toLowerCase();
  for (const rawTerm of localDenylist) {
    const term = rawTerm.trim();
    if (!term || term.startsWith('#')) continue;
    if (lowerContent.includes(term.toLowerCase())) {
      findings.push({
        filePath,
        ruleId: 'local-denylist-hit',
        message: '命中本地隐私脱敏红线词表（词条已掩码隐藏）',
        match: `[REDACTED:${term.length}chars]`,
      });
    }
  }

  return findings;
}

/**
 * 校验 projects.ts 结构不变量：所有私有脱敏项目禁止配置 repoUrl。
 * @param {string} projectsSource
 */
export function checkProjectsStructure(projectsSource) {
  const findings = [];
  const blocks = projectsSource.split(/slug:\s*['"]/).slice(1);

  for (const block of blocks) {
    const slug = block.split(/['"]/)[0] || 'unknown';
    const isPrivate = /visibility:\s*['"`]private-desensitized['"`]/.test(block);
    const hasRepoUrl = /repoUrl:\s*['"`][^'"`]+['"`]/.test(block);
    if (isPrivate && hasRepoUrl) {
      findings.push({
        filePath: 'src/data/projects.ts',
        ruleId: 'private-project-repo-url',
        message: `私有脱敏项目 "${slug}" 严禁配置 repoUrl`,
        match: slug,
      });
    }
  }

  return findings;
}

function loadLocalDenylist(rootDir) {
  const localPath = path.join(rootDir, '.privacy-denylist.local.txt');
  if (!fs.existsSync(localPath)) {
    return { loaded: false, terms: [] };
  }
  const raw = fs.readFileSync(localPath, 'utf8');
  const terms = raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith('#'));
  return { loaded: true, terms };
}

function collectFiles(dirPath, acc = []) {
  if (!fs.existsSync(dirPath)) return acc;
  for (const entry of fs.readdirSync(dirPath, { withFileTypes: true })) {
    const full = path.join(dirPath, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules' || entry.name === '.git') continue;
      collectFiles(full, acc);
    } else if (TEXT_EXTENSIONS.has(path.extname(entry.name).toLowerCase())) {
      acc.push(full);
    }
  }
  return acc;
}

export function runPrivacyAudit({ rootDir = ROOT_DIR, includeDist = false } = {}) {
  const { loaded, terms } = loadLocalDenylist(rootDir);
  const targets = [
    path.join(rootDir, 'src'),
    path.join(rootDir, 'public'),
    path.join(rootDir, 'index.html'),
    path.join(rootDir, 'README.md'),
  ];
  if (includeDist) {
    targets.push(path.join(rootDir, 'dist'));
  }

  const files = [];
  for (const t of targets) {
    if (!fs.existsSync(t)) continue;
    const stat = fs.statSync(t);
    if (stat.isDirectory()) {
      collectFiles(t, files);
    } else {
      files.push(t);
    }
  }

  const findings = [];
  for (const absPath of files) {
    const relPath = path.relative(rootDir, absPath).replace(/\\/g, '/');
    const content = fs.readFileSync(absPath, 'utf8');
    findings.push(...scanContentForPrivacy(content, { filePath: relPath, localDenylist: terms }));
  }

  const projectsFile = path.join(rootDir, 'src/data/projects.ts');
  if (fs.existsSync(projectsFile)) {
    const projectsSource = fs.readFileSync(projectsFile, 'utf8');
    findings.push(...checkProjectsStructure(projectsSource));
  }

  return {
    scannedCount: files.length,
    localDenylistLoaded: loaded,
    localDenylistCount: terms.length,
    findings,
  };
}

const isCliEntry =
  Boolean(process.argv[1]) &&
  (process.platform === 'win32'
    ? path.resolve(process.argv[1]).toLowerCase() === __filename.toLowerCase()
    : path.resolve(process.argv[1]) === __filename);

if (isCliEntry) {
  const includeDist = process.argv.includes('--include-dist');
  const result = runPrivacyAudit({ includeDist });

  console.log(
    `[privacy-guard] Scanned ${result.scannedCount} files (local denylist: ${
      result.localDenylistLoaded ? `${result.localDenylistCount} rules active` : 'not present, generic rules only'
    }).`,
  );

  if (result.findings.length > 0) {
    console.error(`[privacy-guard] FAILED with ${result.findings.length} violation(s):`);
    for (const f of result.findings) {
      console.error(`  - [${f.ruleId}] ${f.filePath}: ${f.message} (${f.match})`);
    }
    process.exit(1);
  }

  console.log('[privacy-guard] PASS — 0 privacy violations detected.');
}
