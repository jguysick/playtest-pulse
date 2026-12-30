import { oneLine } from './format';
import { defaultRubric } from './rubric';
import type { ParseResult, ParsedReport, ReportInput, Rubric, Severity } from './types';

type Field =
  | 'tester'
  | 'whatHappened'
  | 'expected'
  | 'where'
  | 'severity'
  | 'device'
  | 'level';

const FIELD_ALIASES: Record<string, Field> = {
  tester: 'tester',
  name: 'tester',
  from: 'tester',
  'what happened': 'whatHappened',
  happened: 'whatHappened',
  problem: 'whatHappened',
  bug: 'whatHappened',
  feedback: 'whatHappened',
  expected: 'expected',
  'what i expected': 'expected',
  'what did you expect': 'expected',
  'what did you expect to happen': 'expected',
  'expected result': 'expected',
  'expected behavior': 'expected',
  'i expected': 'expected',
  where: 'where',
  'where in the game': 'where',
  location: 'where',
  severity: 'severity',
  'how bad': 'severity',
  'how bad is it': 'severity',
  priority: 'severity',
  device: 'device',
  platform: 'device',
  setup: 'device',
  level: 'level',
  chapter: 'level',
  stage: 'level',
};

// A label such as "What happened:" or "Where in the game?".
const LABEL_PATTERN = /^\s*([A-Za-z][A-Za-z ?/'-]{0,34}?)\s*:\s*(.*)$/;
const RULE_PATTERN = /^\s*[-=_*]{3,}\s*$/;

function normalizeLabel(label: string): string {
  return label.toLowerCase().replace(/\?/g, '').replace(/\s+/g, ' ').trim();
}

function splitBlocks(text: string): string[][] {
  const blocks: string[][] = [];
  let current: string[] = [];

  const flush = () => {
    if (current.some((line) => line.trim().length > 0)) blocks.push(current);
    current = [];
  };

  for (const line of text.replace(/\r\n?/g, '\n').split('\n')) {
    if (!line.trim() || RULE_PATTERN.test(line)) {
      flush();
    } else {
      current.push(line);
    }
  }
  flush();
  return blocks;
}

function appendField(fields: Partial<Record<Field, string>>, field: Field, value: string): void {
  const clean = value.trim();
  if (!clean) return;
  fields[field] = fields[field] ? `${fields[field]}\n${clean}` : clean;
}

function defaultSeverity(rubric: Rubric): Severity {
  if (rubric.severities.some((option) => option.value === 3)) return 3;
  return rubric.severities[0]?.value ?? 3;
}

/** Read a severity written as a number (1-5) or as a configured word such as "blocker". */
export function parseSeverity(
  raw: string | undefined,
  rubric: Rubric = defaultRubric,
): { severity: Severity; warning?: string } {
  const fallback = defaultSeverity(rubric);
  if (raw === undefined || !raw.trim()) return { severity: fallback };

  const digit = raw.match(/(?:^|\D)([1-5])(?=\D|$)/);
  if (digit) return { severity: Number(digit[1]) as Severity };

  const search = ` ${raw.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, ' ').trim()} `;
  const options = [...rubric.severities].sort((a, b) => b.value - a.value);
  for (const option of options) {
    for (const word of option.matches) {
      const needle = ` ${word.toLowerCase().replace(/[’']/g, '').replace(/[^a-z0-9]+/g, ' ').trim()} `;
      if (needle.trim() && search.includes(needle)) return { severity: option.value };
    }
  }

  const shown = oneLine(raw).slice(0, 40);
  return {
    severity: fallback,
    warning: `Could not read severity "${shown}", so ${fallback} was used.`,
  };
}

function trimOptional(value: string | undefined): string | undefined {
  if (value === undefined) return undefined;
  const flat = oneLine(value);
  return flat.length > 0 ? flat : undefined;
}

interface ParsedBlock {
  report?: ReportInput;
  warning?: string;
}

function parseBlock(lines: string[], rubric: Rubric): ParsedBlock {
  const fields: Partial<Record<Field, string>> = {};
  let openNarrative: Field | null = null;

  for (const line of lines) {
    const match = line.match(LABEL_PATTERN);
    const field = match ? FIELD_ALIASES[normalizeLabel(match[1])] : undefined;

    if (match && field) {
      appendField(fields, field, match[2]);
      // Only the story fields take plain continuation lines.
      openNarrative = field === 'whatHappened' || field === 'expected' || field === 'where' ? field : null;
      continue;
    }

    const target = openNarrative ?? 'whatHappened';
    appendField(fields, target, line);
  }

  const whatHappened = fields.whatHappened?.trim();
  if (!whatHappened) {
    return { warning: "A block had no 'What happened' text and was skipped." };
  }

  const parsedSeverity = parseSeverity(fields.severity, rubric);

  const report: ReportInput = {
    whatHappened,
    severity: parsedSeverity.severity,
  };
  const tester = trimOptional(fields.tester);
  const expected = fields.expected?.trim();
  const where = trimOptional(fields.where);
  const device = trimOptional(fields.device);
  const level = trimOptional(fields.level);
  if (tester) report.tester = tester;
  if (expected) report.expected = expected;
  if (where) report.where = where;
  if (device) report.device = device;
  if (level) report.level = level;

  return { report, warning: parsedSeverity.warning };
}

/**
 * Parse pasted feedback.
 *
 * Rules:
 * - Reports are separated by a blank line or a line of three or more dashes.
 * - A plain block becomes "What happened", with severity 3.
 * - A labelled block can use: Tester, What happened, Expected, Where, Severity,
 *   Device, Level. Labels are case-insensitive.
 */
export function parseReports(text: string, rubric: Rubric = defaultRubric): ParseResult {
  const blocks = splitBlocks(text);
  const reports: ParsedReport[] = [];
  const warnings: string[] = [];

  blocks.forEach((lines, blockIndex) => {
    const parsed = parseBlock(lines, rubric);
    if (!parsed.report) {
      warnings.push(`Block ${blockIndex + 1}: ${parsed.warning ?? 'No feedback was found.'}`);
      return;
    }

    const reportNumber = reports.length + 1;
    if (parsed.warning) warnings.push(`Report ${reportNumber}: ${parsed.warning}`);

    reports.push({ ...parsed.report, index: reportNumber - 1 });
  });

  return { reports, warnings };
}
