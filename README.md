# Root Cause

Logic puzzles for learning cyber-security, in the spirit of Murdoku.

Every puzzle is a breach investigation. A system has been compromised, by an attacker or by someone's mistake, and a handful of people were working on it at the time. Place each suspect on the system map and use the clues to work out who was positioned to cause the breach. The clues can only be cracked with real security knowledge: which port belongs to which protocol, what a DMZ or bastion host is, what MFA means. Every puzzle lists those facts as **knowledge cards**, so it doubles as teaching material.

Today's puzzles are set on IT networks. The format and solver don't assume a network, so larger systems such as a smart grid, an industrial plant or a cloud platform work just as well.

**Play online:** https://charlesmorisset.github.io/root-cause/

| Puzzle | Level | Suspects | Clues |
|---|---|---|---|
| [Who let the ransomware in?](puzzles/friday-ransomware.json) | beginner | 4 | 2 |
| [The 2 a.m. database leak](puzzles/2am-database-leak.json) | intermediate | 6 | 5 |

## How the puzzles work

1. **One person per host.**
2. **Port match:** a suspect can only work on a host with an open port for their protocol.
3. **Coverage** (optional): every segment of the system holds at least one suspect.
4. **Breach rule:** the culprit is the only suspect on a host directly linked to the breached asset.
5. **Clues** narrow it down to a single answer.

## Repository layout

```
puzzles/            one JSON file per puzzle (the source of truth)
data/               shared protocol table and knowledge cards
lib/root-cause.js   validator and solver: one ES module, no dependencies, runs in browsers and Node
bin/root-cause.js   command line: validate, solve, build, serve
site/               the web player and the puzzle lab (plain HTML, CSS and JavaScript)
schema/             JSON Schema for editor autocompletion
docs/FORMAT.md      full description of the puzzle format
test/               tests (node:test)
.github/            CI: test, validate, build and deploy to GitHub Pages
```

## Working on puzzles

You need Node.js 18 or newer. There is nothing to install: the project has no dependencies.

```bash
npm test                     # run the tests
npm run validate             # check every puzzle: well-formed, one solution, no redundant clues
npm run serve                # build the site and open it at http://localhost:8000

node bin/root-cause.js solve puzzles/friday-ransomware.json    # solve one puzzle, see which clues are needed
node bin/root-cause.js validate --allow-redundant puzzles/my-draft.json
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

Edit its JSON file, then run `solve` (or paste it into the puzzle lab). You'll see how many solutions there are, and for each clue how many solutions remain if you remove it. A clue marked `REDUNDANT` can be dropped or made weaker. If there's more than one solution, add or tighten a clue.

### Creating a new puzzle

1. Copy `puzzles/friday-ransomware.json` to `puzzles/<your-id>.json` and change its `id`.
2. Draw the system: `nodes` with positions, `edges`, and `segments` if you want zones.
3. Add `suspects`, each with a `protocol` and a description that hints at it without naming it.
4. Write clues. Each clue has player-facing `text`, a `constraint` the solver checks, and the `knowledge` cards it relies on. Reuse cards from `data/knowledge.json`, or add new ones there (or in the puzzle's `extra_knowledge`).
5. Solve it until there is exactly one solution and every clue is needed.
6. Write the `explanation` steps and push. CI validates the puzzle and publishes it.

See [docs/FORMAT.md](docs/FORMAT.md) for every field and constraint type.

## Publishing on GitHub Pages

In the repository's **Settings → Pages**, set **Source** to **GitHub Actions**. Every push to `main` runs the tests, validates all puzzles, builds the site and deploys it. Pull requests are validated but not deployed, so a broken or ambiguous puzzle can't go live.

## Contributing

New puzzles are welcome. A pull request will be accepted when CI passes and the knowledge cards it uses are accurate. Keep facts uncontroversial and well established. A puzzle should teach, not trick.
