export interface TestCase {
  id: string;
  name: string;
  filePath: string;
  directory: string;
  category: string;
  testType: TestType;
  complexity: Complexity;
  priority: Priority;
  status: TestStatus;
  lineNumber: number;
  codeSnippet: string;
}

export interface GitHubRepository {
  owner: string;
  repo: string;
  path: string;
  branch?: string;
}

export interface ExportOptions {
  repository: GitHubRepository;
  outputFormat: 'google-sheets' | 'csv' | 'json';
  googleSheetsId?: string;
  includeCodeSnippets: boolean;
  categorizeByDirectory: boolean;
  enableSmartCategorization: boolean;
  force?: boolean;
}

export interface TestFileInfo {
  path: string;
  content: string;
  size: number;
  lastModified: string;
}

export interface CategoryRule {
  pattern: RegExp;
  category: string;
  priority: number;
}

export enum TestType {
  UNIT = 'Unit',
  INTEGRATION = 'Integration',
  E2E = 'End-to-End',
  API = 'API',
  UI = 'UI',
  PERFORMANCE = 'Performance',
  SMOKE = 'Smoke',
  REGRESSION = 'Regression',
  UNKNOWN = 'Unknown'
}

export enum Complexity {
  LOW = 'Low',
  MEDIUM = 'Medium',
  HIGH = 'High'
}

export enum Priority {
  LOW = 'Low',
  MEDIUM = 'Medium',
  HIGH = 'High',
  CRITICAL = 'Critical'
}

export enum TestStatus {
  ENABLED = 'Enabled',
  SKIPPED = 'Skipped',
  FIXME = 'Fixme',
  SLOW = 'Slow',
  ONLY = 'Only',
  FAIL = 'Fail'
}

export interface ParsedTestFile {
  filePath: string;
  testCases: TestCase[];
  imports: string[];
  totalTests: number;
  suites: string[];
}

export interface CategorizationResult {
  category: string;
  confidence: number;
  reason: string;
}

export interface ExportResult {
  success: boolean;
  exportedCount: number;
  errors: string[];
  outputLocation?: string;
}
