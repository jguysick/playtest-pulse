import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import App from './App';
import { SAMPLE_REPORTS } from './data/samples';

let writeText: ReturnType<typeof vi.fn>;

beforeEach(() => {
  writeText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: { writeText },
  });
});

function openMaker() {
  fireEvent.click(screen.getByRole('button', { name: /Maker/ }));
}

function problemCards(): HTMLElement[] {
  const list = screen.getByRole('list', { name: 'Ranked problems' });
  return Array.from(list.children) as HTMLElement[];
}

describe('tester side', () => {
  it('turns the short form into a plain-text report that can be copied', async () => {
    render(<App />);

    expect(
      screen.getByRole('heading', { level: 2, name: /Something broke\?/ }),
    ).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'It shows up here.' })).toBeInTheDocument();

    fireEvent.change(screen.getByRole('textbox', { name: /Your name or tester number/ }), {
      target: { value: 'Mira' },
    });
    fireEvent.change(screen.getByRole('textbox', { name: 'What happened?' }), {
      target: { value: 'I opened the map and the game closed to my desktop.' },
    });
    fireEvent.change(screen.getByRole('textbox', { name: 'What did you expect?' }), {
      target: { value: 'The map screen should open.' },
    });
    fireEvent.change(screen.getByRole('textbox', { name: 'Where in the game?' }), {
      target: { value: 'Market district' },
    });
    fireEvent.click(screen.getByRole('radio', { name: 'It blocks my progress' }));
    fireEvent.change(screen.getByRole('textbox', { name: /^Device/ }), {
      target: { value: 'Windows PC, keyboard' },
    });
    fireEvent.change(screen.getByRole('textbox', { name: /^Level or chapter/ }), {
      target: { value: 'Chapter 2 - Market' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Make my report/ }));

    expect(screen.getByRole('heading', { level: 3, name: 'Your report' })).toBeInTheDocument();
    const preview = document.querySelector('.report-preview');
    expect(preview).toHaveTextContent('Tester: Mira');
    expect(preview).toHaveTextContent(
      'What happened: I opened the map and the game closed to my desktop.',
    );
    expect(preview).toHaveTextContent('Expected: The map screen should open.');
    expect(preview).toHaveTextContent('Where: Market district');
    expect(preview).toHaveTextContent('Severity: 4');
    expect(preview).toHaveTextContent('Device: Windows PC, keyboard');
    expect(preview).toHaveTextContent('Level: Chapter 2 - Market');

    fireEvent.click(screen.getByRole('button', { name: 'Copy my report' }));
    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(1));
    expect(writeText.mock.calls[0][0]).toContain('Severity: 4');
    expect(screen.getByText(/Copied\. Paste it into a chat/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Copied' })).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Write another' }));
    expect(screen.getByRole('heading', { name: 'It shows up here.' })).toBeInTheDocument();
    expect(document.querySelector('.report-preview')).not.toBeInTheDocument();
  });

  it('does not make a report until the story, place, and severity are filled in', () => {
    render(<App />);
    fireEvent.change(screen.getByRole('textbox', { name: 'What happened?' }), {
      target: { value: 'Something went wrong.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Make my report/ }));

    expect(screen.queryByRole('heading', { name: 'Your report' })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'It shows up here.' })).toBeInTheDocument();
  });
});

describe('maker side', () => {
  it('shows the sample shortlist at once, with three crash testers as one problem', () => {
    render(<App />);
    openMaker();

    expect(screen.getByRole('heading', { level: 2, name: /Turn the pile into/ })).toBeInTheDocument();
    expect(screen.getByText(/Sample reports are loaded/)).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: '5 problems found.' })).toBeInTheDocument();

    const cards = problemCards();
    expect(cards).toHaveLength(5);

    const top = within(cards[0]);
    expect(top.getByRole('heading', { level: 4, name: 'The game closes or crashes.' })).toBeInTheDocument();
    expect(top.getByText('3 testers')).toBeInTheDocument();
    expect(top.getByText('Avg severity 4.67 / 5')).toBeInTheDocument();
    expect(top.getByText('3 blockers')).toBeInTheDocument();
    expect(top.getByText('Start here')).toBeInTheDocument();
    expect(
      top.getByText('Grouped because 3 reports mention a crash or forced close.'),
    ).toBeInTheDocument();
    expect(top.getByText('Mira')).toBeInTheDocument();
    expect(top.getByText('Dev')).toBeInTheDocument();
    expect(top.getByText('Priya')).toBeInTheDocument();
    expect(top.queryByText('Sam')).not.toBeInTheDocument();
    expect(top.getByText('Why it ranks here')).toBeInTheDocument();
    expect(
      top.getByText(
        '3 testers × 2.2 + 4.67 average severity × 1.4 + 3 blockers × 0.9 = 15.84',
      ),
    ).toBeInTheDocument();

    const second = within(cards[1]);
    expect(second.getByRole('heading', { level: 4, name: 'A character gets stuck or stops moving.' })).toBeInTheDocument();
    expect(second.getByText('2 testers')).toBeInTheDocument();
  });

  it('copies the sample shortlist as plain text with counts, reasons, quotes, and the formula', async () => {
    render(<App />);
    openMaker();

    fireEvent.click(screen.getByRole('button', { name: 'Copy shortlist' }));
    await waitFor(() => expect(writeText).toHaveBeenCalledTimes(1));

    const copied = writeText.mock.calls[0][0] as string;
    expect(copied).toContain('PLAYTEST PULSE - TOP PROBLEMS');
    expect(copied).toContain('9 reports in -> 5 problems found');
    expect(copied).toContain('1. The game closes or crashes.');
    expect(copied).toContain(
      '3 testers | average severity 4.67 / 5 | 3 blockers | rank score 15.84',
    );
    expect(copied).toContain(
      'Why the rank: 3 testers × 2.2 + 4.67 average severity × 1.4 + 3 blockers × 0.9 = 15.84',
    );
    expect(copied).toContain('Mira (Device: Windows PC, keyboard | Where: Market district, after the second bell');
    expect(copied).toContain('The game closed to my desktop the moment I opened the map at the market.');
    const topSection = copied.split('\n2. ')[0];
    expect(topSection).toContain('3 testers');
    expect(topSection).not.toContain('Sam (');
    expect(screen.getByRole('button', { name: 'Copied shortlist' })).toBeInTheDocument();
    expect(screen.getByText(/Copied\. Paste it into your bug list/)).toBeInTheDocument();
  });

  it('groups three pasted crash reports into one problem with a count of three and sorts them first', () => {
    render(<App />);
    openMaker();

    const text = `Tester: Ana
What happened: The game crashed when I opened the map.
Severity: 5

Tester: Ben
What happened: It closed to my desktop every time I pressed the map button.
Severity: 4

Tester: Cal
What happened: My game shut down at the map screen.
Severity: 5

Tester: Di
What happened: The music stops after the first fight.
Severity: 2`;

    const input = screen.getByRole('textbox', { name: 'Reports' });
    fireEvent.change(input, { target: { value: text } });

    // The old sample results are marked out of date until the maker sorts again.
    expect(screen.getByText(/Reports changed\. Press/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Copy shortlist' })).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: /Sort the pile/ }));

    expect(screen.queryByText(/Reports changed\. Press/)).not.toBeInTheDocument();
    expect(screen.getByText('Showing results for your reports.')).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: '2 problems found.' })).toBeInTheDocument();

    const cards = problemCards();
    expect(cards).toHaveLength(2);

    const top = within(cards[0]);
    expect(top.getByRole('heading', { level: 4, name: 'The game closes or crashes.' })).toBeInTheDocument();
    expect(top.getByText('3 testers')).toBeInTheDocument();
    expect(top.getByText('Avg severity 4.67 / 5')).toBeInTheDocument();
    expect(top.getByText('3 blockers')).toBeInTheDocument();
    expect(top.getByText('Ana')).toBeInTheDocument();
    expect(top.getByText('Ben')).toBeInTheDocument();
    expect(top.getByText('Cal')).toBeInTheDocument();
    expect(top.queryByText('Di')).not.toBeInTheDocument();

    const second = within(cards[1]);
    expect(second.getByRole('heading', { level: 4, name: 'Sound cuts out or plays at the wrong time.' })).toBeInTheDocument();
    expect(second.getByText('1 tester')).toBeInTheDocument();
    expect(second.getByText('Di')).toBeInTheDocument();

    expect(screen.getByRole('button', { name: 'Copy shortlist' })).toBeEnabled();
  });

  it('reports empty input and clears the old shortlist', () => {
    render(<App />);
    openMaker();

    fireEvent.change(screen.getByRole('textbox', { name: 'Reports' }), {
      target: { value: '   \n\n   ' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Sort the pile/ }));

    expect(screen.getByRole('alert')).toHaveTextContent('No reports found.');
    expect(screen.queryByRole('list', { name: 'Ranked problems' })).not.toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: 'Nothing to sort yet.' })).toBeInTheDocument();
  });

  it('loads the sample again and clears it', () => {
    render(<App />);
    openMaker();

    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(screen.getByRole('textbox', { name: 'Reports' })).toHaveValue('');
    expect(screen.getByRole('heading', { level: 3, name: 'Nothing sorted yet.' })).toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Ranked problems' })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Load sample' }));
    expect(screen.getByRole('textbox', { name: 'Reports' })).toHaveValue(SAMPLE_REPORTS);
    expect(screen.getByText(/Sample reports are loaded/)).toBeInTheDocument();
    expect(problemCards()).toHaveLength(5);
  });

  it('loads a chosen .txt file and sorts it', async () => {
    render(<App />);
    openMaker();

    const fileText = `Tester: Ana
What happened: The game crashed when I opened the map.
Severity: 5

Tester: Ben
What happened: It closed to my desktop when I pressed the map button.
Severity: 4

Tester: Cal
What happened: My game shut down at the map screen.
Severity: 5`;
    const file = new File([fileText], 'round-one.txt', { type: 'text/plain' });

    fireEvent.change(screen.getByLabelText('Open .txt'), { target: { files: [file] } });

    await waitFor(() =>
      expect(screen.getByRole('textbox', { name: 'Reports' })).toHaveValue(fileText),
    );
    await waitFor(() =>
      expect(screen.getByText(/Showing results from the file/)).toBeInTheDocument(),
    );
    expect(screen.getByRole('heading', { level: 3, name: '1 problem found.' })).toBeInTheDocument();
    const top = within(problemCards()[0]);
    expect(top.getByRole('heading', { level: 4, name: 'The game closes or crashes.' })).toBeInTheDocument();
    expect(top.getByText('3 testers')).toBeInTheDocument();
  });

  it('loads reports from a dropped .txt file', async () => {
    render(<App />);
    openMaker();

    const fileText = `Tester: Ana
What happened: The game crashed when I opened the map.
Severity: 5

Tester: Ben
What happened: It crashed again at the same map.
Severity: 4`;
    const file = new File([fileText], 'dropped-reports.txt', { type: 'text/plain' });
    const zone = screen.getByTestId('drop-zone');

    fireEvent.dragOver(zone, { dataTransfer: { files: [file] } });
    expect(screen.getByText('Drop the .txt file to load the reports')).toBeInTheDocument();
    fireEvent.drop(zone, { dataTransfer: { files: [file] } });

    await waitFor(() =>
      expect(screen.getByRole('textbox', { name: 'Reports' })).toHaveValue(fileText),
    );
    await waitFor(() =>
      expect(screen.getByText(/Showing results from the file/)).toBeInTheDocument(),
    );
    expect(screen.queryByText('Drop the .txt file to load the reports')).not.toBeInTheDocument();
    const top = within(problemCards()[0]);
    expect(top.getByRole('heading', { level: 4, name: 'The game closes or crashes.' })).toBeInTheDocument();
    expect(top.getByText('2 testers')).toBeInTheDocument();
  });

  it('rejects a file that is not plain text', async () => {
    render(<App />);
    openMaker();

    const file = new File(['not a text file'], 'build.zip', { type: 'application/zip' });
    fireEvent.change(screen.getByLabelText('Open .txt'), { target: { files: [file] } });

    await waitFor(() =>
      expect(screen.getByRole('alert')).toHaveTextContent('does not look like a text file'),
    );
    expect(screen.getByRole('textbox', { name: 'Reports' })).toHaveValue(SAMPLE_REPORTS);
  });

  it('explains the paste format in a panel that opens', () => {
    render(<App />);
    openMaker();

    const summary = screen.getByText('How to lay out the text');
    const details = summary.closest('details');
    expect(details).not.toHaveAttribute('open');

    fireEvent.click(summary);
    expect(details).toHaveAttribute('open');
    expect(within(details as HTMLElement).getByText(/Labels are optional\./)).toBeInTheDocument();
    expect(within(details as HTMLElement).getByText(/Severity runs from 1 to 5\./)).toBeInTheDocument();
    expect(within(details as HTMLElement).getByText(/A line of three dashes/)).toBeInTheDocument();
  });
});

describe('run a test round panel', () => {
  it('gives a tester link and invite text that can be copied', async () => {
    render(<App />);
    openMaker();

    const link = screen.getByTestId('tester-link');
    await waitFor(() => expect(link.textContent).toMatch(/#tester$/));
    const testerLink = link.textContent ?? '';
    expect(testerLink).toContain('http');

    fireEvent.click(screen.getByRole('button', { name: 'Copy link' }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(testerLink));
    expect(screen.getByText(/Copied\. Paste it into your message to testers\./)).toBeInTheDocument();

    const invite = screen.getByTestId('invite-text').textContent ?? '';
    expect(invite).toContain(testerLink);
    expect(invite).toContain('one report for each problem you find');
    expect(invite).toContain('what happened, what you expected, where you were in the game');
    expect(invite).toContain('[game name]');

    writeText.mockClear();
    fireEvent.click(screen.getByRole('button', { name: 'Copy invite' }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(invite));
    expect(screen.getByRole('button', { name: 'Invite copied' })).toBeInTheDocument();

    expect(screen.getByRole('heading', { level: 3, name: 'Send the tester link.' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: 'Tell testers what you need.' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 3, name: 'Sort what comes back.' })).toBeInTheDocument();
  });
});

describe('page sides', () => {
  it('opens the maker side from a #maker link and switches sides with the role buttons', () => {
    window.history.replaceState({}, '', '/#maker');
    render(<App />);

    expect(screen.getByRole('heading', { level: 2, name: /Turn the pile into/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Maker/ })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: /Tester/ })).toHaveAttribute('aria-pressed', 'false');

    fireEvent.click(screen.getByRole('button', { name: /Tester/ }));
    expect(window.location.hash).toBe('#tester');
    expect(screen.getByRole('heading', { level: 2, name: /Something broke\?/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Tester/ })).toHaveAttribute('aria-pressed', 'true');
  });

  it('keeps maker input when switching to the tester side and back', () => {
    render(<App />);
    openMaker();

    fireEvent.change(screen.getByRole('textbox', { name: 'Reports' }), {
      target: { value: 'My own report text.\n\nAnother report.' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Tester/ }));
    fireEvent.click(screen.getByRole('button', { name: /Maker/ }));

    expect(screen.getByRole('textbox', { name: 'Reports' })).toHaveValue(
      'My own report text.\n\nAnother report.',
    );
  });
});
