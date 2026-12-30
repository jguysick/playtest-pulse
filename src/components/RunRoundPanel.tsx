import { useEffect, useState } from 'react';
import { copyPlainText } from '../lib/clipboard';

type CopyState = 'idle' | 'copied' | 'failed';

function buildInvite(testerLink: string): string {
  return `I'm running a short playtest for [game name]. Please play for about 15-20 minutes and send one report for each problem you find.

Short answers are fine: what happened, what you expected, where you were in the game, and how bad it was (1 = minor, 5 = can't play).

Use the tester page here:
${testerLink}

It runs in your browser. Nothing is sent from the page. Copy your finished report and send it back to me by [email or chat].`;
}

/** Plain steps a maker can follow to run a test round with no extra setup. */
export default function RunRoundPanel() {
  const [testerLink, setTesterLink] = useState('');
  const [linkState, setLinkState] = useState<CopyState>('idle');
  const [inviteState, setInviteState] = useState<CopyState>('idle');

  useEffect(() => {
    const base = `${window.location.origin}${window.location.pathname}${window.location.search}`;
    setTesterLink(`${base}#tester`);
  }, []);

  const invite = buildInvite(testerLink || '[tester link]');

  async function copyLink() {
    if (!testerLink) return;
    const copied = await copyPlainText(testerLink);
    setLinkState(copied ? 'copied' : 'failed');
  }

  async function copyInvite() {
    const copied = await copyPlainText(invite);
    setInviteState(copied ? 'copied' : 'failed');
  }

  return (
    <section className="round-panel" aria-labelledby="round-heading">
      <div className="round-head">
        <p className="kicker kicker-ink">For the maker</p>
        <h2 id="round-heading" className="round-title">
          Run a test round <span>without a spreadsheet.</span>
        </h2>
        <p className="round-lede">
          Three steps. No accounts to make, no forms to set up, no links that expire.
        </p>
      </div>

      <div className="round-steps">
        <article className="round-step">
          <span className="step-number" aria-hidden="true">
            1
          </span>
          <h3>Send the tester link.</h3>
          <p>Give testers this link with your build. It opens the tester side of this page.</p>
          <div className="link-box">
            <code data-testid="tester-link">{testerLink || 'Building link…'}</code>
          </div>
          <div className="button-row">
            <button
              type="button"
              className="button-secondary"
              onClick={copyLink}
              disabled={!testerLink}
            >
              {linkState === 'copied' ? 'Link copied' : 'Copy link'}
            </button>
            <a className="text-link" href="#tester">
              Open tester side <span aria-hidden="true">→</span>
            </a>
          </div>
          <p className="copy-status" role="status">
            {linkState === 'copied' && 'Copied. Paste it into your message to testers.'}
            {linkState === 'failed' && 'Copy did not work. Select the link and copy it yourself.'}
          </p>
        </article>

        <article className="round-step">
          <span className="step-number" aria-hidden="true">
            2
          </span>
          <h3>Tell testers what you need.</h3>
          <p>
            Copy this note. Change <strong>[game name]</strong> and{' '}
            <strong>[email or chat]</strong> before you send it.
          </p>
          <pre className="invite-text" data-testid="invite-text">
            {invite}
          </pre>
          <div className="button-row">
            <button type="button" className="button-secondary" onClick={copyInvite}>
              {inviteState === 'copied' ? 'Invite copied' : 'Copy invite'}
            </button>
          </div>
          <p className="copy-status" role="status">
            {inviteState === 'copied' && 'Copied. Paste it into your message to testers.'}
            {inviteState === 'failed' && 'Copy did not work. Select the note and copy it yourself.'}
          </p>
        </article>

        <article className="round-step">
          <span className="step-number" aria-hidden="true">
            3
          </span>
          <h3>Sort what comes back.</h3>
          <p>
            Gather the finished reports in one place. Paste them into the Reports box, one report
            per block. Press <strong>Sort the pile</strong>. Start at number 1.
          </p>
          <p className="step-tip">
            The top problem is not the only problem. It is the one the most testers hit and the one
            that hurts the most. Fix it first, then sort the rest again.
          </p>
        </article>
      </div>
    </section>
  );
}
