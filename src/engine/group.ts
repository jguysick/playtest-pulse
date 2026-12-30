import { analyzeReport, conceptById, jaccardSimilarity } from './analyze';
import { clipSummary, oneLine } from './format';
import { defaultRubric } from './rubric';
import type { ParsedReport, ProblemGroup, Rubric } from './types';

interface WorkingGroup {
  kind: 'concept' | 'similar';
  conceptId: string | null;
  summary: string;
  reports: ParsedReport[];
  tokens: Set<string>;
}

function summaryForSimilarGroup(reports: ParsedReport[]): string {
  const shortest = reports.reduce((best, report) => {
    const candidate = oneLine(report.whatHappened);
    return candidate.length < best.length ? candidate : best;
  }, oneLine(reports[0].whatHappened));

  return clipSummary(shortest, 92);
}

function matchNoteFor(group: WorkingGroup, rubric: Rubric): string {
  const count = group.reports.length;

  if (group.kind === 'concept') {
    const concept = conceptById(group.conceptId, rubric);
    const reason = concept?.groupReason ?? 'the same problem type';
    if (count === 1) return `Single report so far: it mentions ${reason}.`;
    return `Grouped because ${count} reports mention ${reason}.`;
  }

  if (count === 1) return 'Kept on its own: no other report uses closely matching words.';
  return `Grouped because these ${count} reports use closely matching words.`;
}

/**
 * Put reports about the same problem into one group.
 *
 * The rules, in order:
 * 1. If a report matches the problem type of an existing group, it joins the
 *    group with the strongest matching problem type.
 * 2. Otherwise, if its words are close enough to an existing group, it joins
 *    the closest one.
 * 3. Otherwise it starts a new group.
 *
 * Nothing here is random. The same input always gives the same groups.
 */
export function groupReports(
  reports: ParsedReport[],
  rubric: Rubric = defaultRubric,
): ProblemGroup[] {
  const groups: WorkingGroup[] = [];

  for (const report of reports) {
    const analyzed = analyzeReport(report, rubric);
    let target: WorkingGroup | undefined;

    // Rule 1: share a problem type (for example, both are crashes).
    let bestConceptScore = -1;
    for (const group of groups) {
      if (group.kind !== 'concept' || !group.conceptId) continue;
      const score = analyzed.conceptScores[group.conceptId];
      if (score !== undefined && score > bestConceptScore) {
        bestConceptScore = score;
        target = group;
      }
    }

    // Rule 2: fall back to word overlap when no problem type is shared.
    if (!target) {
      let bestSimilarity = -1;
      for (const group of groups) {
        const similarity = jaccardSimilarity(analyzed.tokens, group.tokens);
        if (similarity >= rubric.similarityThreshold && similarity > bestSimilarity) {
          bestSimilarity = similarity;
          target = group;
        }
      }
    }

    // Rule 3: start a new group.
    if (!target) {
      const concept = conceptById(analyzed.primaryConcept, rubric);
      target = {
        kind: concept ? 'concept' : 'similar',
        conceptId: concept?.id ?? null,
        summary: concept?.summary ?? '',
        reports: [],
        tokens: new Set<string>(),
      };
      groups.push(target);
    }

    target.reports.push(report);
    for (const token of analyzed.tokens) target.tokens.add(token);
  }

  return groups.map((group) => {
    const summary =
      group.kind === 'concept' && group.summary
        ? group.summary
        : summaryForSimilarGroup(group.reports);

    return {
      kind: group.kind,
      conceptId: group.conceptId,
      summary,
      matchNote: matchNoteFor(group, rubric),
      reports: group.reports,
    };
  });
}
