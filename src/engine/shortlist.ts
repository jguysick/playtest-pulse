import { groupReports } from './group';
import { parseReports } from './paste';
import { rankProblems } from './rank';
import { defaultRubric } from './rubric';
import type { Rubric, Shortlist } from './types';

/** Paste text in, get a clean, ranked shortlist out. No page code lives here. */
export function createShortlist(text: string, rubric: Rubric = defaultRubric): Shortlist {
  const parsed = parseReports(text, rubric);
  const groups = groupReports(parsed.reports, rubric);
  const ranking = rankProblems(groups, rubric);

  return {
    reportCount: parsed.reports.length,
    problemCount: ranking.problemCount,
    shortlistLimit: rubric.shortlistLimit,
    problems: ranking.problems,
    warnings: parsed.warnings,
  };
}
