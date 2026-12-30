import { defaultRubric } from './rubric';
import type { ProblemGroup, RankedProblem, Rubric } from './types';

export interface RankingResult {
  /** Total number of problems before the shortlist limit is applied. */
  problemCount: number;
  /** The ranked shortlist, capped at rubric.shortlistLimit. */
  problems: RankedProblem[];
}

function round(value: number, places: number): number {
  const factor = 10 ** places;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

function compareProblems(a: RankedProblem, b: RankedProblem): number {
  if (b.score !== a.score) return b.score - a.score;
  if (b.averageSeverity !== a.averageSeverity) return b.averageSeverity - a.averageSeverity;
  if (b.blockerCount !== a.blockerCount) return b.blockerCount - a.blockerCount;
  if (b.testerCount !== a.testerCount) return b.testerCount - a.testerCount;
  return a.summary < b.summary ? -1 : a.summary > b.summary ? 1 : 0;
}

/**
 * Rank problem groups.
 *
 * score = testers × weights.testers
 *       + average severity × weights.averageSeverity
 *       + blockers × weights.blockers
 *
 * A blocker is a report at or above rubric.blockerSeverity.
 * Ties break by average severity, then blockers, then tester count, then summary.
 */
export function rankProblems(
  groups: ProblemGroup[],
  rubric: Rubric = defaultRubric,
): RankingResult {
  const scored: RankedProblem[] = groups.map((group) => {
    const testerCount = group.reports.length;
    const totalSeverity = group.reports.reduce((sum, report) => sum + report.severity, 0);
    const averageSeverity = round(totalSeverity / Math.max(testerCount, 1), 2);
    const blockerCount = group.reports.filter(
      (report) => report.severity >= rubric.blockerSeverity,
    ).length;
    const score = round(
      testerCount * rubric.weights.testers +
        averageSeverity * rubric.weights.averageSeverity +
        blockerCount * rubric.weights.blockers,
      2,
    );

    return {
      ...group,
      rank: 0,
      testerCount,
      averageSeverity,
      blockerCount,
      score,
    };
  });

  scored.sort(compareProblems);

  return {
    problemCount: scored.length,
    problems: scored
      .slice(0, Math.max(0, rubric.shortlistLimit))
      .map((problem, index) => ({ ...problem, rank: index + 1 })),
  };
}
