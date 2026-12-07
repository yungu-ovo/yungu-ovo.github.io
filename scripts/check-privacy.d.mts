export interface PrivacyFinding {
  filePath: string;
  ruleId: string;
  message: string;
  match: string;
}

export interface PrivacyAuditResult {
  scannedCount: number;
  localDenylistLoaded: boolean;
  localDenylistCount: number;
  findings: PrivacyFinding[];
}

export declare const ALLOWED_PUBLIC_REPO_URLS: Set<string>;
export declare const ALLOWED_PUBLIC_EMAILS: Set<string>;

export declare function scanContentForPrivacy(
  content: string,
  options: { filePath: string; localDenylist?: string[] },
): PrivacyFinding[];

export declare function checkProjectsStructure(projectsSource: string): PrivacyFinding[];

export declare function runPrivacyAudit(options?: {
  rootDir?: string;
  includeDist?: boolean;
}): PrivacyAuditResult;
