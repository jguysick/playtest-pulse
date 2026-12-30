# Playtest Pulse

Playtest Pulse is a free web page from Accidental Competence Studios. Testers write short reports about a game. The maker pastes those reports into the page and gets a ranked short list of the top problems.

Nothing is uploaded. There is no server, account, database, payment, or tracking. All grouping and ranking run in the browser tab. Close the tab and the text is gone. All fonts and icons are built in, so the finished page makes no network calls.

## What is on the page

There are two sides. Use the big buttons at the top to switch between them.

- **Tester side.** A short form: what happened, what the tester expected, where in the game it happened, how bad it was, and optional device and level. Pressing **Make my report** turns the answers into plain text. The tester copies that text and sends it to the maker.
- **Maker side.** Paste reports into the Reports box or drop a small `.txt` file on it. Press **Sort the pile**. The page groups reports that describe the same problem, counts testers, weighs severity, and shows the top problems in order. Each problem has one plain summary line, a reason it ranks where it does, and the tester quotes under it. **Copy shortlist** copies the list as plain text for a bug tracker, notes, or a message.
- **Run a test round panel.** On the maker side, under the work area. It has the tester link to hand out, a short invite note to copy, and three plain steps for running a round.

The maker side opens with nine sample reports already sorted, so a visitor can try it at once. The first problem is a crash hit by three testers.

## Run it on your computer

You need Node.js 22 or newer (the LTS version from [nodejs.org](https://nodejs.org)) and npm, which comes with Node.js. The `.node-version` file asks hosting tools for Node 22.

Open a terminal in this folder, then run:

| What you want | Command |
| --- | --- |
| Install the tools once | `npm install` |
| Start the page while you work | `npm run dev` |
| Run the automated tests | `npm test` |
| Build the files to put online | `npm run build` |
| Preview the built files | `npm run preview` |

`npm run dev` prints a local address, usually `http://localhost:5173`. Open that address in a browser. The tester link for a local round is that address plus `#tester`, for example `http://localhost:5173/#tester`.

`npm run build` writes the finished static site into the `dist` folder. It runs the TypeScript check first, so a type error stops the build.

## How the sorting works

This is on purpose simple and explainable. There is no AI model.

1. **Read the paste.** Reports are separated by a blank line or a line of three or more dashes. Plain blocks become "What happened" with severity 3. Labelled blocks can use: `Tester`, `What happened`, `Expected`, `Where`, `Severity`, `Device`, `Level`. Only `What happened` is required.
2. **Find the problem type.** Each report is checked against the word lists in `rubric.json`. For example, "closed to my desktop", "crashed", and "shut down" all point to the crash problem type. Longer phrases count more than single words. The strongest match is the report's main problem type.
3. **Group reports.** A report joins an existing group when it shares that problem type. If it shares no problem type, the tool compares the words left after common words are removed. Enough overlap and it joins the closest group. Otherwise it starts a new group.
4. **Score each problem.**
   `score = testers × 2.2 + average severity × 1.4 + blockers × 0.9`
   A blocker is a report with severity 4 or 5. More testers and worse reports push a problem up. The score is rounded to two decimal places, and the average severity is rounded to two decimal places before the score is worked out, so the arithmetic shown on the page matches the result.
5. **Sort and cap the list.** Highest score is first. Ties go to higher average severity, then more blockers, then more testers, then the summary text. The list shows the top 5 problems by default. The page and the copied text both say when more problems were found than shown.

"Testers" means reports in the group. If one tester sends two reports about the same problem, that counts as two. Ask testers for one report per problem.

## Change the word list and weights

Open `src/engine/rubric.json` in any plain text editor. Everything in that one file is meant to be edited. Keep the commas and quotes valid.

- **`concepts`** is the list of problem types. Each one has:
  - `id`: a short name used in the code. Leave it alone unless you add a new problem type.
  - `summary`: the one plain line shown as the problem heading.
  - `groupReason`: the words used in "Grouped because 3 reports mention ...".
  - `terms`: words and phrases that point to this problem. Write them in lower case. A word ending in `*` matches any ending, so `crash*` matches crash, crashes, crashed, and crashing. A phrase with spaces adds 2 points, a wildcard word adds 1.5, and an exact word adds 1.
- **`weights`** are the three numbers in the score: `testers`, `averageSeverity`, and `blockers`. Raise `testers` to care more about how many people hit a problem. Raise `averageSeverity` to care more about how bad each report is. Raise `blockers` to push problems that stop play higher.
- **`blockerSeverity`** is the lowest severity that counts as a blocker. The default is 4.
- **`shortlistLimit`** is the most problems shown and copied. The default is 5.
- **`similarityThreshold`** is a number from 0 to 1 for the word-overlap fallback. Lower groups more easily; higher is stricter. The default is 0.42.
- **`severities`** are the five choices on the tester form, their short labels, and the words the paste reader accepts for each one.
- **`stopWords`** are ignored by the word-overlap fallback. They do not affect the `terms` lists.

Example: to teach the tool that "the game kicked me out" is a crash, add `"kicked me out"` to the `terms` list of the `crash` concept. Keep a comma between items.

After you edit the file, run `npm test` and `npm run build`. Tests check the default words and weights, so exact score and count checks may need new numbers when you change the defaults on purpose. The rule checks for grouping and parsing should still pass.

The grouping and ranking code lives in `src/engine/` and has no page code in it. It exports `parseReports`, `groupReports`, `rankProblems`, `createShortlist`, `formatReport`, and `formatShortlistForCopy`. Another project can reuse that folder and its JSON file. Only `rubric.ts`, `types.ts`, `paste.ts`, `analyze.ts`, `group.ts`, `rank.ts`, `format.ts`, `shortlist.ts`, and `rubric.json` are needed. Sample reports are separate, in `src/data/samples.ts`.

## Put it on Cloudflare Pages

You do not need a server or any environment variables.

### Option A: upload the built folder (no Git needed)

1. Run `npm run build` in this folder.
2. Sign in at the Cloudflare dashboard and go to **Workers & Pages**.
3. Choose **Create**, then **Pages**, then **Upload assets** (some dashboards call this **Direct Upload**).
4. Name the project `playtest-pulse`.
5. Drag the `dist` folder into the upload box and choose **Deploy site**.
6. Cloudflare gives you an address such as `https://playtest-pulse.pages.dev`. The tester link is that address plus `#tester`: `https://playtest-pulse.pages.dev/#tester`.

When you change the page later, run `npm run build` again and upload the new `dist` folder.

### Option B: connect the GitHub repository

1. Put the finished code on the `main` branch of `jguysick/playtest-pulse`.
2. In Cloudflare, go to **Workers & Pages**, choose **Create**, then **Pages**, then **Connect to Git**.
3. Pick the `playtest-pulse` repository.
4. Use these settings:
   - Production branch: `main`
   - Framework preset: Vite (if it is not listed, leave it as None)
   - Build command: `npm run build`
   - Build output directory: `dist`
   - Node version: the repo's `.node-version` file asks for Node 22. If the dashboard shows a Node version field, set it to 22.
5. Choose **Save and Deploy**. Every new push to `main` deploys again.

`develop` is the working branch. `main` is the released version. Tester links use the same address as the page, with `#tester` on the end, so no redirect rules are needed.

## Tests

`npm test` runs Vitest in a simulated browser. The tests cover:

- the paste format: plain blocks, every label, separators, severity words and numbers, warnings, skipped blocks, and a round trip through `formatReport`
- grouping: three different crash reports become one problem, unrelated reports stay apart, the word-overlap fallback works, and the result is repeatable
- ranking: a shared crash with three testers ranks above one severe report, the score formula matches the explanation, changing weights changes the order, and the top-five cap works
- the sample reports and the plain-text shortlist output
- the page: both sides, switching sides, the tester form and copy button, sample results, pasting three crash reports, copy shortlist, empty input, loading a chosen or dropped `.txt` file, clearing, the format help, and the run-a-test-round link and invite

The tests do not replace a look in a real browser. Run `npm run dev` and check the page at a phone width and a desktop width after a layout change.

## Files in this project

| Path | What it is |
| --- | --- |
| `src/engine/rubric.json` | Editable words, problem types, severity labels, and weights |
| `src/engine/` | Pure grouping, ranking, paste, and text-format code; no page code |
| `src/engine/engine.test.ts` | Automated tests for the engine |
| `src/data/samples.ts` | The nine sample reports |
| `src/components/TesterPanel.tsx` | Tester form and report preview |
| `src/components/MakerPanel.tsx` | Paste box, file loading, shortlist, and copy button |
| `src/components/RunRoundPanel.tsx` | The run-a-test-round panel |
| `src/App.tsx` | Header, role switch, and footer |
| `src/styles.css` | Mobile-first look and layout |
| `src/App.test.tsx` | Automated tests for the page |
| `README.md` | This guide |

## Limits of this first version

- Grouping uses word lists and word overlap, not meaning. If two reports describe the same problem with no shared problem-type words and few shared words, they can stay in separate groups. Add a word or phrase to `rubric.json` when you see that happen.
- The shortlist shows 5 problems by default. Change `shortlistLimit` if you want more.
- Nothing is saved between visits. To keep a shortlist, use **Copy shortlist** and paste it into your notes, bug list, or chat.
- There is no live sync, login, analytics, payment, or chat. That is on purpose.
