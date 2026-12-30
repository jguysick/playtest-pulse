import { useEffect, useRef, useState, type FormEvent } from 'react';
import { defaultRubric, formatReport } from '../engine';
import type { Severity } from '../engine';
import { copyPlainText } from '../lib/clipboard';

type CopyState = 'idle' | 'copied' | 'failed';

export default function TesterPanel() {
  const [tester, setTester] = useState('');
  const [whatHappened, setWhatHappened] = useState('');
  const [expected, setExpected] = useState('');
  const [where, setWhere] = useState('');
  const [device, setDevice] = useState('');
  const [level, setLevel] = useState('');
  const [severity, setSeverity] = useState<Severity | null>(null);
  const [reportText, setReportText] = useState('');
  const [copyState, setCopyState] = useState<CopyState>('idle');
  const resultHeadingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (reportText) resultHeadingRef.current?.focus();
  }, [reportText]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!whatHappened.trim() || !expected.trim() || !where.trim() || severity === null) {
      return;
    }

    setReportText(
      formatReport({
        tester,
        whatHappened,
        expected,
        where,
        severity,
        device,
        level,
      }),
    );
    setCopyState('idle');
  }

  async function handleCopy() {
    const copied = await copyPlainText(reportText);
    setCopyState(copied ? 'copied' : 'failed');
  }

  function writeAnother() {
    setTester('');
    setWhatHappened('');
    setExpected('');
    setWhere('');
    setDevice('');
    setLevel('');
    setSeverity(null);
    setReportText('');
    setCopyState('idle');
  }

  return (
    <section className="workbench" aria-labelledby="tester-heading">
      <div className="work-grid">
        <div className="work-copy">
          <p className="kicker">Tester side</p>
          <h2 id="tester-heading" className="panel-title">
            <span>Something broke?</span>
            <span className="title-accent">Tell us plainly.</span>
          </h2>
          <p className="lead">
            Short answers are fine. Send one report for each problem you hit. Your report becomes
            plain text you can copy and send to the maker.
          </p>

          <form className="tester-form" onSubmit={handleSubmit}>
            <div className="field">
              <label className="field-label" htmlFor="tester-name">
                Your name or tester number <span className="optional">Optional</span>
              </label>
              <input
                id="tester-name"
                type="text"
                value={tester}
                onChange={(event) => setTester(event.target.value)}
                placeholder="Mira, or Tester 4"
                autoComplete="off"
              />
            </div>

            <div className="field">
              <label className="field-label" htmlFor="what-happened">
                What happened?
              </label>
              <textarea
                id="what-happened"
                value={whatHappened}
                onChange={(event) => setWhatHappened(event.target.value)}
                placeholder="I opened the map at the market and the game closed to my desktop."
                rows={4}
                required
              />
              <p className="hint">The thing you saw. One problem per report.</p>
            </div>

            <div className="field">
              <label className="field-label" htmlFor="expected">
                What did you expect?
              </label>
              <textarea
                id="expected"
                value={expected}
                onChange={(event) => setExpected(event.target.value)}
                placeholder="The map screen should open."
                rows={3}
                required
              />
            </div>

            <div className="field">
              <label className="field-label" htmlFor="where">
                Where in the game?
              </label>
              <input
                id="where"
                type="text"
                value={where}
                onChange={(event) => setWhere(event.target.value)}
                placeholder="Market district, right after the second bell"
                autoComplete="off"
                required
              />
              <p className="hint">The room, menu, level, or moment it happened.</p>
            </div>

            <fieldset className="field severity-field">
              <legend className="field-label">
                How bad was it? <span className="required-note">Pick one</span>
              </legend>
              <div className="severity-grid">
                {defaultRubric.severities.map((option) => (
                  <label
                    key={option.value}
                    className={`severity-option${severity === option.value ? ' is-checked' : ''}`}
                  >
                    <input
                      type="radio"
                      name="severity"
                      value={option.value}
                      checked={severity === option.value}
                      onChange={() => setSeverity(option.value)}
                      required
                    />
                    <span className="severity-number" aria-hidden="true">
                      {option.value}
                    </span>
                    <span className="severity-label">{option.label}</span>
                  </label>
                ))}
              </div>
              <p className="hint">4 and 5 count as blockers when the maker sorts the pile.</p>
            </fieldset>

            <div className="field-pair">
              <div className="field">
                <label className="field-label" htmlFor="device">
                  Device <span className="optional">Optional</span>
                </label>
                <input
                  id="device"
                  type="text"
                  value={device}
                  onChange={(event) => setDevice(event.target.value)}
                  placeholder="Windows PC, keyboard"
                  autoComplete="off"
                />
              </div>
              <div className="field">
                <label className="field-label" htmlFor="level">
                  Level or chapter <span className="optional">Optional</span>
                </label>
                <input
                  id="level"
                  type="text"
                  value={level}
                  onChange={(event) => setLevel(event.target.value)}
                  placeholder="Chapter 2 - Market"
                  autoComplete="off"
                />
              </div>
            </div>

            <button type="submit" className="button-primary button-wide">
              Make my report <span aria-hidden="true">→</span>
            </button>
            <p className="privacy-line">
              Nothing is sent from this page. Your report appears beside the form for you to copy.
            </p>
          </form>
        </div>

        <div className="result-col">
          {reportText ? (
            <aside className="result-card tester-result" aria-labelledby="your-report-heading">
              <p className="result-kicker">Ready to send</p>
              <h3 id="your-report-heading" ref={resultHeadingRef} tabIndex={-1}>
                Your report
              </h3>
              <p className="result-help">
                Copy this text and send it to the maker the usual way.
              </p>
              <pre className="report-preview">{reportText}</pre>
              <div className="button-row">
                <button type="button" className="button-primary" onClick={handleCopy}>
                  {copyState === 'copied' ? 'Copied' : 'Copy my report'}
                </button>
                <button type="button" className="button-secondary" onClick={writeAnother}>
                  Write another
                </button>
              </div>
              <p className="copy-status" role="status">
                {copyState === 'copied' && 'Copied. Paste it into a chat, email, or form.'}
                {copyState === 'failed' &&
                  'Copy did not work. Select the text above and copy it yourself.'}
              </p>
              <div className="plain-note">
                <strong>One problem per report.</strong> If you found two different problems, write
                two short reports. It helps the maker see what is one bug and what is two.
              </div>
            </aside>
          ) : (
            <aside className="result-card result-empty" aria-labelledby="tester-empty-heading">
              <p className="result-kicker">Your report</p>
              <h3 id="tester-empty-heading">It shows up here.</h3>
              <ol className="empty-steps">
                <li>
                  <span className="empty-number">1</span>
                  Answer the short questions.
                </li>
                <li>
                  <span className="empty-number">2</span>
                  Press <strong>Make my report</strong>.
                </li>
                <li>
                  <span className="empty-number">3</span>
                  Copy the text and send it to the maker.
                </li>
              </ol>
              <p className="empty-foot">
                No account. No upload. If you close this tab before copying, the report is gone.
              </p>
            </aside>
          )}
        </div>
      </div>
    </section>
  );
}
