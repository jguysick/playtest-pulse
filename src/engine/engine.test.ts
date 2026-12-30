import { describe, expect, it } from 'vitest';
import {
  createShortlist,
  defaultRubric,
  formatReport,
  formatScoreBreakdown,
  formatShortlistForCopy,
  groupReports,
  parseReports,
  parseSeverity,
  rankProblems,
} from './index';
import type { ReportInput, Rubric } from './index';
import { SAMPLE_REPORTS } from '../data/samples';

const THREE_CRASHES = `Tester: Mira
What happened: The game closed to my desktop when I opened the map.
Severity: 5

Tester: Dev
What happened: It crashed as soon as I opened the map from the pause screen.
Severity: 4

Tester: Priya
What happened: My game shut down when I pressed the map button.
Severity: 5

Tester: Sam
What happened: The music stops after I leave the market.
Severity: 2`;

describe('paste format', () => {
  it('reads plain blocks separated by blank lines and uses severity 3', () => {
    const parsed = parseReports(
      'The gate will not open after I pull the lever.\nI tried it three times.\n\nThe music stops when I enter the cave.',
    );

    expect(parsed.reports).toHaveLength(2);
    expect(parsed.reports[0]).toMatchObject({
      whatHappened: 'The gate will not open after I pull the lever.\nI tried it three times.',
      severity: 3,
      index: 0,
    });
    expect(parsed.reports[1]).toMatchObject({
      whatHappened: 'The music stops when I enter the cave.',
      severity: 3,
      index: 1,
    });
    expect(parsed.warnings).toEqual([]);
  });

  it('reads every labelled field, continuation lines, case, and dash separators', () => {
    const parsed = parseReports(
      `tester: Mira
What happened: The lighthouse gate will not open.
I tried the lever three times.
What did you expect: I can walk through the gate.
Where in the game?: Lighthouse gate
HOW BAD IS IT: high
Device: Windows PC, keyboard
Level: Chapter 3
---
Tester: Sam
What happened: The menu text is tiny.
Severity: critical`,
    );

    expect(parsed.reports).toHaveLength(2);
    expect(parsed.reports[0]).toEqual({
      index: 0,
      tester: 'Mira',
      whatHappened: 'The lighthouse gate will not open.\nI tried the lever three times.',
      expected: 'I can walk through the gate.',
      where: 'Lighthouse gate',
      severity: 4,
      device: 'Windows PC, keyboard',
      level: 'Chapter 3',
    });
    expect(parsed.reports[1]).toMatchObject({
      index: 1,
      tester: 'Sam',
      whatHappened: 'The menu text is tiny.',
      severity: 5,
    });
    expect(parsed.warnings).toEqual([]);
  });

  it('keeps a colon inside a plain paragraph as part of the story', () => {
    const parsed = parseReports('What happened: I opened the map: the game crashed.');
    expect(parsed.reports[0].whatHappened).toBe('I opened the map: the game crashed.');
  });

  it('reads severity numbers and words, and warns on unclear values', () => {
    expect(parseSeverity('1')).toEqual({ severity: 1 });
    expect(parseSeverity('minor')).toEqual({ severity: 1 });
    expect(parseSeverity('annoying')).toEqual({ severity: 2 });
    expect(parseSeverity('medium')).toEqual({ severity: 3 });
    expect(parseSeverity('4 - blocks my progress')).toEqual({ severity: 4 });
    expect(parseSeverity('high')).toEqual({ severity: 4 });
    expect(parseSeverity('blocker')).toEqual({ severity: 5 });
    expect(parseSeverity('critical')).toEqual({ severity: 5 });
    expect(parseSeverity('4/5')).toEqual({ severity: 4 });
    expect(parseSeverity(undefined)).toEqual({ severity: 3 });

    const unclear = parseSeverity('very bad');
    expect(unclear.severity).toBe(3);
    expect(unclear.warning).toContain('very bad');

    const outOfRange = parseSeverity('10');
    expect(outOfRange.severity).toBe(3);
    expect(outOfRange.warning).toContain('10');
  });

  it('skips a block with no story and warns about an unclear severity', () => {
    const parsed = parseReports(
      'Severity: 4\n\nWhat happened: A real bug.\nSeverity: catastrophic',
    );

    expect(parsed.reports).toHaveLength(1);
    expect(parsed.reports[0].index).toBe(0);
    expect(parsed.warnings).toHaveLength(2);
    expect(parsed.warnings[0]).toMatch(/Block 1:.*skipped/);
    expect(parsed.warnings[1]).toMatch(/Report 1:.*catastrophic.*3 was used/);
  });

  it('writes a report that reads back as the same report', () => {
    const input: ReportInput = {
      tester: 'Mira',
      whatHappened: 'The game closed when I opened the map.\nIt happened twice.',
      expected: 'The map should open.',
      where: 'Market district',
      severity: 5,
      device: 'Windows PC',
      level: 'Chapter 2',
    };

    const parsed = parseReports(formatReport(input));
    expect(parsed.warnings).toEqual([]);
    expect(parsed.reports[0]).toEqual({ ...input, index: 0 });
  });

  it('reads a labelled block followed by plain lines as What happened', () => {
    const parsed = parseReports(
      'Tester: Mira\nSeverity: 4\nThe map screen closed the game.\nIt happened twice.',
    );

    expect(parsed.reports[0]).toMatchObject({
      tester: 'Mira',
      severity: 4,
      whatHappened: 'The map screen closed the game.\nIt happened twice.',
    });
  });
});

describe('grouping', () => {
  it('groups three differently worded crash reports as one problem', () => {
    const parsed = parseReports(THREE_CRASHES);
    const groups = groupReports(parsed.reports);
    const crashes = groups.filter((group) => group.conceptId === 'crash');

    expect(groups).toHaveLength(2);
    expect(crashes).toHaveLength(1);
    expect(crashes[0].reports).toHaveLength(3);
    expect(crashes[0].reports.map((report) => report.tester)).toEqual(['Mira', 'Dev', 'Priya']);
    expect(crashes[0].summary).toBe('The game closes or crashes.');
    expect(crashes[0].matchNote).toBe(
      'Grouped because 3 reports mention a crash or forced close.',
    );

    const audio = groups.find((group) => group.conceptId === 'audio');
    expect(audio?.reports.map((report) => report.tester)).toEqual(['Sam']);
    expect(audio?.matchNote).toBe(
      'Single report so far: it mentions sound that cuts out or plays at the wrong time.',
    );
  });

  it('does not group reports that only share a device label', () => {
    const parsed = parseReports(
      `Tester: A
What happened: The music stops in the market.
Device: Steam Deck

Tester: B
What happened: The tiny menu text is unreadable on the train.
Device: Steam Deck`,
    );

    const groups = groupReports(parsed.reports);
    expect(groups).toHaveLength(2);
    expect(groups.map((group) => group.conceptId)).toEqual(['audio', 'text_small']);
  });

  it('falls back to word overlap when no problem type word matches', () => {
    const parsed = parseReports(
      `The ferry bell rings twice and the boat leaves early.

The boat leaves early when the ferry bell rings twice.`,
    );

    const groups = groupReports(parsed.reports);
    expect(groups).toHaveLength(1);
    expect(groups[0].kind).toBe('similar');
    expect(groups[0].conceptId).toBeNull();
    expect(groups[0].reports).toHaveLength(2);
    expect(groups[0].summary).toBe('The ferry bell rings twice and the boat leaves early.');
    expect(groups[0].matchNote).toBe(
      'Grouped because these 2 reports use closely matching words.',
    );
  });

  it('keeps unrelated reports without a problem type word apart', () => {
    const parsed = parseReports(
      `The ferry bell rings twice and the boat leaves early at dawn.

A red lantern hangs beside the old wooden bridge.`,
    );

    const groups = groupReports(parsed.reports);
    expect(groups).toHaveLength(2);
    expect(groups.map((group) => group.kind)).toEqual(['similar', 'similar']);
    expect(groups[0].matchNote).toBe(
      'Kept on its own: no other report uses closely matching words.',
    );
  });

  it('is deterministic for the same input', () => {
    const first = createShortlist(THREE_CRASHES);
    const second = createShortlist(THREE_CRASHES);
    expect(second).toEqual(first);
  });

  it('puts the supplied sample reports into five sensible groups', () => {
    const shortlist = createShortlist(SAMPLE_REPORTS);

    expect(shortlist.warnings).toEqual([]);
    expect(shortlist.reportCount).toBe(9);
    expect(shortlist.problemCount).toBe(5);
    expect(shortlist.problems[0]).toMatchObject({
      rank: 1,
      summary: 'The game closes or crashes.',
      testerCount: 3,
      averageSeverity: 4.67,
      blockerCount: 3,
      score: 15.84,
    });
    expect(shortlist.problems[0].reports.map((report) => report.tester)).toEqual([
      'Mira',
      'Dev',
      'Priya',
    ]);
    expect(shortlist.problems[1]).toMatchObject({
      summary: 'A character gets stuck or stops moving.',
      testerCount: 2,
      averageSeverity: 4,
      blockerCount: 2,
      score: 11.8,
    });
  });
});

describe('ranking', () => {
  it('ranks the shared crash above one severe report and shows three testers', () => {
    const shortlist = createShortlist(THREE_CRASHES);
    const top = shortlist.problems[0];

    expect(shortlist.reportCount).toBe(4);
    expect(shortlist.problemCount).toBe(2);
    expect(top.summary).toBe('The game closes or crashes.');
    expect(top.testerCount).toBe(3);
    expect(top.averageSeverity).toBe(4.67);
    expect(top.blockerCount).toBe(3);
    expect(top.score).toBeCloseTo(15.84, 5);
    expect(top.rank).toBe(1);
    expect(shortlist.problems[1]).toMatchObject({
      summary: 'Sound cuts out or plays at the wrong time.',
      testerCount: 1,
      averageSeverity: 2,
      blockerCount: 0,
      score: 5,
      rank: 2,
    });
  });

  it('uses a count of one for a single severe problem, not a count of three', () => {
    const shortlist = createShortlist(
      `Tester: A
What happened: The game will not start on my PC.
Severity: 5

Tester: B
What happened: The music stops after the first fight.
Severity: 3

Tester: C
What happened: The music stops after the first fight, again.
Severity: 3

Tester: D
What happened: The music stops after the first fight, always.
Severity: 3`,
    );

    // A single blocker (2.2 + 7.0 + 0.9 = 10.1) sits below three testers
    // who each reported the same level of problem (6.6 + 4.2 = 10.8).
    expect(shortlist.problems[0]).toMatchObject({
      summary: 'Sound cuts out or plays at the wrong time.',
      testerCount: 3,
      score: 10.8,
    });
    expect(shortlist.problems[1]).toMatchObject({
      summary: 'The game will not start.',
      testerCount: 1,
      score: 10.1,
    });
  });

  it('changes the order when the editable weights change', () => {
    const text = `Tester: A
What happened: The game will not start on my PC.
Severity: 5

Tester: B
What happened: The music stops after the first fight.
Severity: 3

Tester: C
What happened: The music stops after the first fight, again.
Severity: 3

Tester: D
What happened: The music stops after the first fight, always.
Severity: 3`;

    const severityHeavy: Rubric = {
      ...defaultRubric,
      weights: { testers: 1, averageSeverity: 3, blockers: 0.5 },
    };
    const shortlist = createShortlist(text, severityHeavy);

    // With these weights, one severe report (1 + 15 + 0.5 = 16.5) beats
    // three medium reports (3 + 9 = 12).
    expect(shortlist.problems[0]).toMatchObject({
      summary: 'The game will not start.',
      testerCount: 1,
      score: 16.5,
    });
    expect(shortlist.problems[1]).toMatchObject({
      summary: 'Sound cuts out or plays at the wrong time.',
      testerCount: 3,
      score: 12,
    });
  });

  it('caps the shortlist at shortlistLimit but counts every problem found', () => {
    const text = `What happened: The game crashed at the title.
Severity: 2

What happened: My character is stuck behind a crate.
Severity: 2

What happened: My progress was not saved.
Severity: 3

What happened: The jump button does nothing.
Severity: 3

What happened: The game wont launch.
Severity: 4

What happened: The music stops.
Severity: 4

What happened: The text is too small.
Severity: 5`;
    const parsed = parseReports(text);
    expect(parsed.reports).toHaveLength(7);

    const ranking = rankProblems(groupReports(parsed.reports));
    expect(ranking.problemCount).toBe(7);
    expect(ranking.problems).toHaveLength(5);
    expect(ranking.problems.map((problem) => problem.rank)).toEqual([1, 2, 3, 4, 5]);
    expect(ranking.problems[0].summary).toBe('Text is too small or hard to read.');
    expect(ranking.problems[0].score).toBe(10.1);

    const shortlist = createShortlist(text);
    const copied = formatShortlistForCopy(shortlist);
    expect(copied).toContain('7 reports in -> 7 problems found (showing the top 5)');
    expect(copied).not.toContain('What happened: My character');
    expect(copied).not.toContain('6. ');
  });

  it('explains the score with the same weights used for ranking', () => {
    const top = createShortlist(THREE_CRASHES).problems[0];
    expect(formatScoreBreakdown(top)).toBe(
      '3 testers × 2.2 + 4.67 average severity × 1.4 + 3 blockers × 0.9 = 15.84',
    );

    const single = createShortlist('What happened: The music stops.\nSeverity: 5').problems[0];
    expect(formatScoreBreakdown(single)).toBe(
      '1 tester × 2.2 + 5.00 average severity × 1.4 + 1 blocker × 0.9 = 10.10',
    );
  });

  it('writes a plain-text shortlist with the count, quotes, and reason', () => {
    const copied = formatShortlistForCopy(createShortlist(THREE_CRASHES));

    expect(copied).toContain('PLAYTEST PULSE - TOP PROBLEMS');
    expect(copied).toContain('4 reports in -> 2 problems found');
    expect(copied).toContain('1. The game closes or crashes.');
    expect(copied).toContain(
      '3 testers | average severity 4.67 / 5 | 3 blockers | rank score 15.84',
    );
    expect(copied).toContain('Grouped because 3 reports mention a crash or forced close.');
    expect(copied).toContain(
      'Why the rank: 3 testers × 2.2 + 4.67 average severity × 1.4 + 3 blockers × 0.9 = 15.84',
    );
    expect(copied).toContain(
      '- "The game closed to my desktop when I opened the map." - Mira (Severity 5)',
    );
    expect(copied).toContain(
      '- "It crashed as soon as I opened the map from the pause screen." - Dev (Severity 4)',
    );
    expect(copied).toContain('2. Sound cuts out or plays at the wrong time.');
  });
});
