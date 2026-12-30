export type Severity = 1 | 2 | 3 | 4 | 5;

export interface SeverityOption {
  value: Severity;
  label: string;
  shortLabel: string;
  matches: string[];
}

export interface Concept {
  id: string;
  summary: string;
  groupReason: string;
  terms: string[];
}

export interface Rubric {
  version: number;
  shortlistLimit: number;
  similarityThreshold: number;
  blockerSeverity: Severity;
  weights: {
    testers: number;
    averageSeverity: number;
    blockers: number;
  };
  severities: SeverityOption[];
  stopWords: string[];
  concepts: Concept[];
}

/** A feedback report, already parsed and safe to analyze. */
export interface ReportInput {
  tester?: string;
  whatHappened: string;
  expected?: string;
  where?: string;
  severity: Severity;
  device?: string;
  level?: string;
}

export interface ParsedReport extends ReportInput {
  /** Zero-based position among the reports that parsed correctly. */
  index: number;
}

export interface ParseResult {
  reports: ParsedReport[];
  warnings: string[];
}

export interface AnalyzedReport extends ParsedReport {
  tokens: string[];
  conceptScores: Record<string, number>;
  primaryConcept: string | null;
}

export interface ProblemGroup {
  kind: 'concept' | 'similar';
  conceptId: string | null;
  summary: string;
  /** One sentence that says why these reports sit together. */
  matchNote: string;
  reports: ParsedReport[];
}

export interface RankedProblem extends ProblemGroup {
  rank: number;
  testerCount: number;
  averageSeverity: number;
  blockerCount: number;
  score: number;
}

export interface Shortlist {
  reportCount: number;
  problemCount: number;
  shortlistLimit: number;
  problems: RankedProblem[];
  warnings: string[];
}
