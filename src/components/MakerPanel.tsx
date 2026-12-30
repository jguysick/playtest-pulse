import {
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from 'react';
import {
  createShortlist,
  defaultRubric,
  formatScoreBreakdown,
  formatShortlistForCopy,
  getSeverityOption,
  oneLine,
} from '../engine';
import type { Shortlist } from '../engine';
import { SAMPLE_REPORTS } from '../data/samples';
import { copyPlainText } from '../lib/clipboard';
import {
  MAX_REPORT_FILE_BYTES,
  MAX_REPORT_TEXT_LENGTH,
  readReportFile,
} from '../lib/files';
import RunRoundPanel from './RunRoundPanel';

type InputSource = 'sample' | 'pasted' | 'file';
type CopyState = 'idle' | 'copied' | 'failed';

interface LoadedResult {
  shortlist: Shortlist;
  sourceLabel: InputSource;
  analyzedInput: string;
}

function plural(count: number, singular: string, pluralWord: string): string {
  return count === 1 ? singular : pluralWord;
}

function sourceMessage(source: InputSource): string {
  if (source === 'sample') {
    return 'Sample reports are loaded. Change the text or paste your own, then press Sort the pile.';
  }
  if (source === 'file') {
    return 'Showing results from the file. Edit the text and press Sort the pile to update.';
  }
  return 'Showing results for your reports.';
}

export default function MakerPanel() {
  const [input, setInput] = useState(SAMPLE_REPORTS);
  const [inputSource, setInputSource] = useState<InputSource>('sample');
  const [loaded, setLoaded] = useState<LoadedResult | null>(() => ({
    shortlist: createShortlist(SAMPLE_REPORTS),
    sourceLabel: 'sample',
    analyzedInput: SAMPLE_REPORTS,
  }));
  const [error, setError] = useState('');
  const [fileError, setFileError] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [copyState, setCopyState] = useState<CopyState>('idle');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const stale = loaded !== null && input !== loaded.analyzedInput;

  function analyzeText(text: string, source: InputSource) {
    if (text.length > MAX_REPORT_TEXT_LENGTH) {
      setError('That is more than 250,000 characters. Split the feedback into smaller piles.');
      return;
    }

    const next = createShortlist(text);
    if (next.reportCount === 0) {
      setError('No reports found. Paste at least one block of feedback, then press Sort the pile.');
      setLoaded(null);
      setCopyState('idle');
      return;
    }

    setError('');
    setLoaded({ shortlist: next, sourceLabel: source, analyzedInput: text });
    setCopyState('idle');
  }

  function sortPile() {
    analyzeText(input, inputSource);
  }

  function handleInputChange(event: ChangeEvent<HTMLTextAreaElement>) {
    setInput(event.target.value);
    setInputSource('pasted');
    setError('');
    setFileError('');
    setCopyState('idle');
  }

  function loadSample() {
    setInput(SAMPLE_REPORTS);
    setInputSource('sample');
    setError('');
    setFileError('');
    analyzeText(SAMPLE_REPORTS, 'sample');
  }

  function clearAll() {
    setInput('');
    setInputSource('pasted');
    setLoaded(null);
    setError('');
    setFileError('');
    setCopyState('idle');
    if (fileInputRef.current) fileInputRef.current.value = '';
  }

  async function loadFile(file: File) {
    setFileError('');
    try {
      const text = await readReportFile(file);
      setInput(text);
      setInputSource('file');
      analyzeText(text, 'file');
    } catch (caught) {
      setFileError(caught instanceof Error ? caught.message : 'The browser could not read that file.');
    }
  }

  function handleFileInput(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (file) void loadFile(file);
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file) void loadFile(file);
  }

  async function copyShortlist() {
    if (!loaded || stale) return;
    const copied = await copyPlainText(formatShortlistForCopy(loaded.shortlist, defaultRubric));
    setCopyState(copied ? 'copied' : 'failed');
  }

  const shortlist = loaded?.shortlist;
  const hiddenCount = shortlist ? shortlist.problemCount - shortlist.problems.length : 0;
  const resultsHeading = shortlist
    ? hiddenCount > 0
      ? `Top ${shortlist.problems.length} problems.`
      : `${shortlist.problemCount} ${plural(shortlist.problemCount, 'problem', 'problems')} found.`
    : '';

  return (
    <section className="maker-side" aria-labelledby="maker-heading">
      <div className="workbench">
        <div className="work-grid">
          <div className="work-copy">
            <p className="kicker">Maker side</p>
            <h2 id="maker-heading" className="panel-title">
              <span>Turn the pile into</span>
              <span className="title-accent">a short list.</span>
            </h2>
            <p className="lead">
              Paste the reports your testers sent. The tool groups repeats, counts testers, weighs
              how bad each problem is, and shows where to start.
            </p>

            <div className="paste-box">
              <div className="field-head">
                <label className="field-label" htmlFor="reports-input">
                  Reports
                </label>
                <span className="optional">One report per block</span>
              </div>

              <div
                className={`drop-zone${isDragging ? ' is-dragging' : ''}`}
                data-testid="drop-zone"
                onDragOver={(event) => {
                  event.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
              >
                <textarea
                  id="reports-input"
                  className="reports-input"
                  value={input}
                  onChange={handleInputChange}
                  rows={16}
                  spellCheck={false}
                  aria-describedby="paste-hint"
                  placeholder={
                    'Paste reports here, one per block.\n\nTester: Mira\nWhat happened: The game closed when I opened the map.\nExpected: The map should open.\nWhere: Market district\nSeverity: 5'
                  }
                />
                {isDragging && (
                  <div className="drop-overlay" aria-hidden="true">
                    Drop the .txt file to load the reports
                  </div>
                )}
              </div>

              <p id="paste-hint" className="hint">
                Paste into the box, or drag a small .txt file onto it. Leave a blank line between
                reports. Open the layout guide below for the labels.
              </p>

              <div className="input-actions">
                <button type="button" className="button-primary" onClick={sortPile}>
                  Sort the pile <span aria-hidden="true">↓</span>
                </button>
                <div className="input-tools">
                  <label className="button-secondary file-button">
                    Open .txt
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".txt,.md,text/plain"
                      onChange={handleFileInput}
                    />
                  </label>
                  <button type="button" className="button-quiet" onClick={loadSample}>
                    Load sample
                  </button>
                  <button type="button" className="button-quiet" onClick={clearAll}>
                    Clear
                  </button>
                </div>
              </div>

              <p className="privacy-line">
                Your text stays in this tab. Nothing is uploaded. Files up to{' '}
                {Math.round(MAX_REPORT_FILE_BYTES / 1000)} KB work.
              </p>
              {fileError && (
                <p className="form-error" role="alert">
                  {fileError}
                </p>
              )}
              {error && (
                <p className="form-error" role="alert">
                  {error}
                </p>
              )}
            </div>

            <details className="format-help">
              <summary>How to lay out the text</summary>
              <div className="format-help-body">
                <p>
                  Leave one blank line between reports. A report can be a plain paragraph, or use
                  these labels, one per line:
                </p>
                <pre>{`Tester: Mira
What happened: The game closed when I opened the map.
Expected: The map should open.
Where: Market district
Severity: 5
Device: Windows PC
Level: Chapter 2`}</pre>
                <ul>
                  <li>
                    <strong>Labels are optional.</strong> A plain block becomes "What happened" and
                    gets severity 3.
                  </li>
                  <li>
                    <strong>Severity runs from 1 to 5.</strong> You can also write words such as
                    "minor", "high", or "blocker".
                  </li>
                  <li>
                    <strong>A line of three dashes (---)</strong> also starts a new report.
                  </li>
                  <li>
                    <strong>Only "What happened" is required.</strong> Missing labels simply leave
                    that detail out of the brief.
                  </li>
                </ul>
              </div>
            </details>
          </div>

          <div className="result-col maker-result-col" aria-labelledby="shortlist-heading">
            {shortlist ? (
              <div className="shortlist-wrap">
                {stale ? (
                  <div className="stale-banner" role="status">
                    Reports changed. Press <strong>Sort the pile</strong> to update these results.
                  </div>
                ) : (
                  <div
                    className={`source-banner source-${loaded?.sourceLabel ?? 'pasted'}`}
                    role="status"
                  >
                    <span className="source-dot" aria-hidden="true" />
                    <span>{loaded ? sourceMessage(loaded.sourceLabel) : ''}</span>
                  </div>
                )}

                <div className="shortlist-head">
                  <div>
                    <p className="result-kicker">Your shortlist</p>
                    <h3 id="shortlist-heading">{resultsHeading}</h3>
                    <p className="shortlist-count">
                      {shortlist.reportCount}{' '}
                      {plural(shortlist.reportCount, 'report', 'reports')} in{' '}
                      <span aria-hidden="true">→</span>{' '}
                      <span className="sr-only">to</span> {shortlist.problemCount}{' '}
                      {plural(shortlist.problemCount, 'problem', 'problems')} found
                      {hiddenCount > 0 ? ` · top ${shortlist.problems.length} shown` : ''}
                    </p>
                  </div>
                  <button
                    type="button"
                    className="button-primary copy-button"
                    onClick={copyShortlist}
                    disabled={stale}
                    title={stale ? 'Press Sort the pile first' : undefined}
                  >
                    {copyState === 'copied' ? 'Copied shortlist' : 'Copy shortlist'}
                  </button>
                </div>

                <p className="copy-status copy-status-dark" role="status">
                  {copyState === 'copied' &&
                    'Copied. Paste it into your bug list, notes, or chat.'}
                  {copyState === 'failed' &&
                    'Copy did not work. Select the shortlist text and copy it yourself.'}
                </p>

                {shortlist.warnings.length > 0 && (
                  <div className="warning-box" role="status">
                    <strong>Read these notes about the paste:</strong>
                    <ul>
                      {shortlist.warnings.map((warning) => (
                        <li key={warning}>{warning}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <ol className="result-list" aria-label="Ranked problems">
                  {shortlist.problems.map((problem) => (
                    <li key={`${problem.rank}-${problem.summary}`} className="problem-card">
                      <div className="problem-top">
                        <div className="problem-flags">
                          <span className="problem-rank" aria-label={`Rank ${problem.rank}`}>
                            #{problem.rank}
                          </span>
                          {problem.rank === 1 && <span className="top-flag">Start here</span>}
                        </div>
                        <span className="score-pill">Score {problem.score.toFixed(2)}</span>
                      </div>

                      <h4 className="problem-summary">{problem.summary}</h4>
                      <p className="match-note">{problem.matchNote}</p>

                      <div className="stat-row">
                        <span className="stat-chip stat-chip-strong">
                          {problem.testerCount}{' '}
                          {plural(problem.testerCount, 'tester', 'testers')}
                        </span>
                        <span className="stat-chip">
                          Avg severity {problem.averageSeverity.toFixed(2)} / 5
                        </span>
                        <span className="stat-chip">
                          {problem.blockerCount}{' '}
                          {plural(problem.blockerCount, 'blocker', 'blockers')}
                        </span>
                      </div>

                      <div className="why-box">
                        <span className="why-label">Why it ranks here</span>
                        <p className="why-formula">
                          {formatScoreBreakdown(problem, defaultRubric)}
                        </p>
                        <p className="why-note">
                          A blocker is severity {defaultRubric.blockerSeverity} or higher. More
                          testers and worse reports push a problem up.
                        </p>
                      </div>

                      <div className="quotes">
                        <p className="quotes-title">What testers said</p>
                        <ul className="quote-list">
                          {problem.reports.map((report) => {
                            const who = report.tester?.trim() || `Tester ${report.index + 1}`;
                            const severityLabel = getSeverityOption(
                              report.severity,
                              defaultRubric,
                            ).shortLabel;
                            const meta = [
                              report.device?.trim(),
                              report.level?.trim(),
                              `Severity ${report.severity} (${severityLabel})`,
                            ]
                              .filter(Boolean)
                              .join(' · ');

                            return (
                              <li key={report.index} className="quote-card">
                                <blockquote>
                                  <p>“{oneLine(report.whatHappened)}”</p>
                                </blockquote>
                                <p className="quote-meta">
                                  <strong>{who}</strong>
                                  <span>{meta}</span>
                                </p>
                                {report.where?.trim() && (
                                  <p className="quote-where">
                                    <span>Where:</span> {oneLine(report.where)}
                                  </p>
                                )}
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            ) : (
              <aside className="result-card result-empty maker-empty" aria-labelledby="maker-empty-heading">
                <p className="result-kicker">Your shortlist</p>
                <h3 id="maker-empty-heading">
                  {error ? 'Nothing to sort yet.' : 'Nothing sorted yet.'}
                </h3>
                <p className="result-help">
                  Paste reports in the box, drop a .txt file, or press <strong>Load sample</strong>.
                  Then press <strong>Sort the pile</strong>.
                </p>
                <ol className="empty-steps">
                  <li>
                    <span className="empty-number">1</span>
                    Collect tester reports in one text.
                  </li>
                  <li>
                    <span className="empty-number">2</span>
                    Press <strong>Sort the pile</strong>.
                  </li>
                  <li>
                    <span className="empty-number">3</span>
                    Read the top problem and the reason it sits there.
                  </li>
                </ol>
                <p className="empty-foot">
                  The shortlist shows up here, with tester quotes under each problem.
                </p>
              </aside>
            )}
          </div>
        </div>
      </div>

      <RunRoundPanel />
    </section>
  );
}
