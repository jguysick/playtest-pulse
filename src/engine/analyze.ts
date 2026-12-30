import { defaultRubric } from './rubric';
import type { AnalyzedReport, Concept, ParsedReport, Rubric } from './types';

/** Lower-case text, drop apostrophes, and turn punctuation into spaces. */
export function normalizeForSearch(text: string): string {
  return text
    .toLowerCase()
    .replace(/[’'`]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function escapeRegExp(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/** Like normalizeForSearch, but keeps a trailing * so wildcard terms work. */
function normalizeTerm(term: string): string {
  return term
    .toLowerCase()
    .replace(/[’'`]/g, '')
    .replace(/[^a-z0-9*]+/g, ' ')
    .replace(/\s*\*\s*/g, '*')
    .trim();
}

function makeTermMatcher(term: string): RegExp | null {
  const normalized = normalizeTerm(term);
  if (!normalized) return null;
  const pattern = normalized
    .split(' ')
    .map((part) => {
      if (part === '*') return '[a-z0-9]*';
      if (part.endsWith('*')) return `${escapeRegExp(part.slice(0, -1))}[a-z0-9]*`;
      return escapeRegExp(part);
    })
    .join(' ');
  return new RegExp(`(?:^| )${pattern}(?= |$)`);
}

function termWeight(term: string): number {
  const normalized = normalizeTerm(term);
  return normalized.includes(' ') ? 2 : normalized.includes('*') ? 1.5 : 1;
}

/** Score each concept by the terms it matches in a report. Longer phrases count more. */
export function scoreConcepts(text: string, rubric: Rubric = defaultRubric): Record<string, number> {
  const search = normalizeForSearch(text);
  const scores: Record<string, number> = {};

  for (const concept of rubric.concepts) {
    let score = 0;
    for (const term of concept.terms) {
      const matcher = makeTermMatcher(term);
      if (matcher?.test(search)) score += termWeight(term);
    }
    if (score > 0) scores[concept.id] = score;
  }
  return scores;
}

/** A small, predictable stemmer so "crash", "crashes" and "crashed" meet. */
export function stemToken(token: string): string {
  let word = token;

  if (word.length > 4 && word.endsWith('ies')) {
    word = `${word.slice(0, -3)}y`;
  } else if (word.length > 5 && word.endsWith('ing')) {
    word = word.slice(0, -3);
  } else if (word.length > 4 && word.endsWith('ed')) {
    word = word.slice(0, -2);
  } else if (word.length > 4 && word.endsWith('es')) {
    word = word.slice(0, -2);
  } else if (
    word.length > 3 &&
    word.endsWith('s') &&
    !word.endsWith('ss') &&
    !word.endsWith('us') &&
    !word.endsWith('is')
  ) {
    word = word.slice(0, -1);
  }

  // stopped -> stopp -> stop; getting -> gett -> get. Keep "pass", "call", "fall" whole.
  if (
    word.length > 3 &&
    word.at(-1) === word.at(-2) &&
    !['s', 'l', 'z'].includes(word.at(-1) ?? '')
  ) {
    word = word.slice(0, -1);
  }

  // close -> clos, move -> mov, so "closed", "closes", "closing" and "move", "moving" agree.
  if (word.length > 3 && word.endsWith('e')) word = word.slice(0, -1);

  return word;
}

/** Words used for the fallback "these reports sound alike" grouping. */
export function similarityTokens(text: string, stopWords: string[]): string[] {
  const stop = new Set(stopWords.map((word) => normalizeForSearch(word)));
  const seen = new Set<string>();

  for (const token of normalizeForSearch(text).match(/[a-z0-9]+/g) ?? []) {
    if (token.length <= 2 || /^\d+$/.test(token) || stop.has(token)) continue;
    seen.add(stemToken(token));
  }

  return [...seen].sort();
}

export function jaccardSimilarity(a: Iterable<string>, b: Set<string>): number {
  const left = new Set(a);
  let shared = 0;
  for (const token of left) {
    if (b.has(token)) shared += 1;
  }
  const total = left.size + b.size - shared;
  return total === 0 ? 0 : shared / total;
}

/** Work out which problem type a report belongs to, if any. */
export function analyzeReport(
  report: ParsedReport,
  rubric: Rubric = defaultRubric,
): AnalyzedReport {
  const narrative = [report.whatHappened, report.expected, report.where].filter(Boolean).join(' ');
  const conceptScores = scoreConcepts(narrative, rubric);

  let primaryConcept: string | null = null;
  let best = 0;
  for (const concept of rubric.concepts) {
    const score = conceptScores[concept.id] ?? 0;
    if (score > best) {
      best = score;
      primaryConcept = concept.id;
    }
  }

  return {
    ...report,
    tokens: similarityTokens(narrative, rubric.stopWords),
    conceptScores,
    primaryConcept,
  };
}

export function conceptById(id: string | null, rubric: Rubric = defaultRubric): Concept | undefined {
  if (!id) return undefined;
  return rubric.concepts.find((concept) => concept.id === id);
}
