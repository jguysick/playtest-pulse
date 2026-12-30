import type { RankedProblem, ReportInput, Shortlist } from './types';
import { defaultRubric } from './rubric';
import type { Rubric } from './types';

/** Collapse all runs of whitespace to single spaces. */
export function oneLine(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

/** Cut a long line at a word boundary and add an ellipsis. */
export function clipSummary(text: string, maxLength = 96): string {
  const flat = oneLine(text);
  if (flat.length <= maxLength) return flat;
  const cut = flat.slice(0, maxLength - 1);
  const lastSpace = cut.lastIndexOf(' ');
  const base = (lastSpace > maxLength * 0.55 ? cut.slice(0, lastSpace) : cut).replace(
    /[\s,.;:!?-]+$/,
    '',
  );
  return `${base}…`;
}

/**
 * Write one report in the small labelled text format the page explains.
 * The output of this function can be pasted back into the maker side.
 */
export function formatReport(report: ReportInput): string {
  const lines: string[] = [];
  if (report.tester?.trim()) lines.push(`Tester: ${oneLine(report.tester)}`);
  lines.push(`What happened: ${report.whatHappened.trim()}`);
  if (report.expected?.trim()) lines.push(`Expected: ${report.expected.trim()}`);
  if (report.where?.trim()) lines.push(`Where: ${oneLine(report.where)}`);
  lines.push(`Severity: ${report.severity}`);
  if (report.device?.trim()) lines.push(`Device: ${oneLine(report.device)}`);
  if (report.level?.trim()) lines.push(`Level: ${oneLine(report.level)}`);
  return lines.join('\n');
}

/** Plain-language arithmetic behind one rank score. */
export function formatScoreBreakdown(
  problem: Pick<RankedProblem, 'testerCount' | 'averageSeverity' | 'blockerCount' | 'score'>,
  rubric: Rubric = defaultRubric,
): string {
  const { weights } = rubric;
  const testers = problem.testerCount === 1 ? '1 tester' : `${problem.testerCount} testers`;
  const blockers =
    problem.blockerCount === 1 ? '1 blocker' : `${problem.blockerCount} blockers`;
  return (
    `${testers} × ${weights.testers} + ${problem.averageSeverity.toFixed(2)} average severity × ${weights.averageSeverity}` +
    ` + ${blockers} × ${weights.blockers} = ${problem.score.toFixed(2)}`
  );
}

function plural(count: number, singular: string, pluralWord: string): string {
  return count === 1 ? singular : pluralWord;
}

function reportMeta(report: RankedProblem['reports'][number]): string {
  const parts: string[] = [];
  if (report.device?.trim()) parts.push(`Device: ${oneLine(report.device)}`);
  if (report.where?.trim()) parts.push(`Where: ${oneLine(report.where)}`);
  if (report.level?.trim()) parts.push(`Level: ${oneLine(report.level)}`);
  parts.push(`Severity ${report.severity}`);
  return parts.join(' | ');
}

/**
 * Turn a shortlist into plain text for a bug tracker, a note, or a chat message.
 * It uses ASCII arrows and hyphens so it stays clean when pasted anywhere.
 */
export function formatShortlistForCopy(
  shortlist: Shortlist,
  rubric: Rubric = defaultRubric,
): string {
  const lines: string[] = ['PLAYTEST PULSE - TOP PROBLEMS'];
  const hidden = shortlist.problemCount - shortlist.problems.length;
  const summary = `${shortlist.reportCount} ${plural(shortlist.reportCount, 'report', 'reports')} in -> ${shortlist.problemCount} ${plural(shortlist.problemCount, 'problem', 'problems')} found`;
  lines.push(hidden > 0 ? `${summary} (showing the top ${shortlist.problems.length})` : summary);
  lines.push('');

  if (shortlist.problems.length === 0) {
    lines.push('No problems to show.');
    return lines.join('\n').trimEnd();
  }

  for (const problem of shortlist.problems) {
    lines.push(`${problem.rank}. ${problem.summary}`);
    lines.push(
      `   ${problem.testerCount} ${plural(problem.testerCount, 'tester', 'testers')} | average severity ${problem.averageSeverity.toFixed(2)} / 5 | ${problem.blockerCount} ${plural(problem.blockerCount, 'blocker', 'blockers')} | rank score ${problem.score.toFixed(2)}`,
    );
    lines.push(`   ${problem.matchNote}`);
    lines.push(`   Why the rank: ${formatScoreBreakdown(problem, rubric)}`);
    for (const report of problem.reports) {
      const who = report.tester?.trim() || `Tester ${report.index + 1}`;
      lines.push(`   - "${oneLine(report.whatHappened)}" - ${who} (${reportMeta(report)})`);
    }
    lines.push('');
  }

  return lines.join('\n').trimEnd();
}
