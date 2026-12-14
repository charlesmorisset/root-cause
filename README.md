# Root Cause

Logic puzzles for learning cyber-security, in the spirit of Murdoku.

Every puzzle is a breach investigation. A system has been compromised, by an attacker or by someone's mistake, and a handful of people were working on it at the time. Place each suspect on the system map and use the clues to work out who was positioned to cause the breach. The clues can only be cracked with real security knowledge: which port belongs to which protocol, what a DMZ or bastion host is, what MFA means. Every puzzle lists those facts as **knowledge cards**, so it doubles as teaching material.

Most puzzles are set on IT networks and turn on ports and protocols; others are about access control (Unix file permissions, the Bell-LaPadula model). The format and solver don't assume a network, so larger systems such as a smart grid, an industrial plant or a cloud platform work just as well.

**Play online:** https://charlesmorisset.github.io/root-cause/

**Play offline:** download or clone the repository and open `index.html` in your browser (double-click it). There is nothing to install, build or serve. Each puzzle is a page of its own, `puzzles/<id>.html`, which you can also open directly.

| Puzzle | Level | Suspects | Clues |
|---|---|---|---|
| [Who let the ransomware in?](https://charlesmorisset.github.io/root-cause/puzzles/friday-ransomware.html) | beginner | 4 | 2 |
| [The 2 a.m. database leak](https://charlesmorisset.github.io/root-cause/puzzles/2am-database-leak.html) | intermediate | 6 | 5 |
| [Who changed the bank details?](https://charlesmorisset.github.io/root-cause/puzzles/bank-details.html) | beginner | 4 | 2 |
| [The corrupted mission plan](https://charlesmorisset.github.io/root-cause/puzzles/corrupted-mission-plan.html) | intermediate | 6 | 5 |

## How the puzzles work

1. **One person per host.**
2. **Port match** or **access control:** a suspect can only work on a host with an open port for their protocol, or, in access-control puzzles, a host whose permissions or security label allow what they were doing.
3. **Coverage** (optional): every segment of the system holds at least one suspect.
4. **Breach rule:** the culprit is the only suspect on a host directly linked to the breached asset.
5. **Clues** narrow it down to a single answer.

## Repository layout

```
index.html          the list of puzzles (open it in a browser)
lab.html            the puzzle lab: edit a puzzle and run the solver in the browser
puzzles/<id>.js     one file per puzzle (the source of truth): RootCause.puzzle({ ...JSON... })
puzzles/<id>.html   the page that plays it
puzzles/catalog.js  the ids of every puzzle shown on the front page
data/               shared protocol table and knowledge cards (also plain scripts)
lib/root-cause.js   validator and solver: one plain script, no dependencies, runs in browsers and Node
lib/index.js        Node entry point (ES module) for lib/root-cause.js
lib/files.js        Node helpers that read and write the puzzle and data files
bin/root-cause.js   command line: validate, solve
site/               the player, front page and lab scripts, and the stylesheet
schema/             JSON Schema describing a puzzle object
docs/FORMAT.md      full description of the puzzle format
test/               tests (node:test)
.github/            CI: test and validate every push and pull request
```

## Working on puzzles

Playing needs only a browser. The checks below need Node.js 18 or newer; there is nothing to install, as the project has no dependencies.

```bash
npm test                     # run the tests
npm run validate             # check every puzzle: well-formed, one solution, no redundant clues

node bin/root-cause.js solve puzzles/friday-ransomware.js    # solve one puzzle, see which clues are needed
node bin/root-cause.js validate --allow-redundant puzzles/my-draft.js
```

You can also solve puzzles in the browser: the site's **puzzle lab** page loads any puzzle, lets you edit its JSON, and runs the same solver.

### Using the solver from your own code

```js
import { Solver, validate } from './lib/root-cause.js';

const problems = validate(puzzle, protocols, knowledge);   // [] when well-formed
const solver = new Solver(puzzle, protocols);
const { solutions, unique, clueNecessity } = solver.analyze();
solver.violations({ ana: 'h1', ben: 'h4', cleo: 'h6', dev: 'h5' });  // which rules and clues a placement breaks
```

### Changing a puzzle

Edit its `.js` file, then run `solve` (or paste it into the puzzle lab). You'll see how many solutions there are, and for each clue how many solutions remain if you remove it. A clue marked `REDUNDANT` can be dropped or made weaker. If there's more than one solution, add or tighten a clue.

### Creating a new puzzle

1. Copy `puzzles/friday-ransomware.js` to `puzzles/<your-id>.js` and change its `id`. Copy `puzzles/friday-ransomware.html` to `puzzles/<your-id>.html` and change the one line that loads `friday-ransomware.js`. Add your id to `puzzles/catalog.js`.
2. Draw the system: `nodes` with positions, `edges`, and `segments` if you want zones.
3. Add `suspects`, each with a `protocol` and a description that hints at it without naming it.
4. Write clues. Each clue has player-facing `text`, a `constraint` the solver checks, and the `knowledge` cards it relies on. Reuse cards from `data/knowledge.js`, or add new ones there (or in the puzzle's `extra_knowledge`).
5. Solve it until there is exactly one solution and every clue is needed.
6. Write the `explanation` steps, run `npm run validate`, and push.

See [docs/FORMAT.md](docs/FORMAT.md) for every field and constraint type.

## Publishing on GitHub Pages

The site is the repository itself: no build. In **Settings → Pages**, set **Source** to **Deploy from a branch**, branch `main`, folder `/ (root)`. The empty `.nojekyll` file tells GitHub to serve the files as they are. CI tests and validates every push and pull request, so check it passes before merging a new puzzle.

## Contributing

New puzzles are welcome. A pull request will be accepted when CI passes and the knowledge cards it uses are accurate. Keep facts uncontroversial and well established. A puzzle should teach, not trick.
