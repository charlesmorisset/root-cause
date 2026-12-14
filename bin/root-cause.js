#!/usr/bin/env node
// Root Cause command line: validate and solve puzzles. (The website needs no build.)
import { existsSync, readFileSync } from 'node:fs';
import { join, basename } from 'node:path';
import { Solver, validate } from '../lib/index.js';
import { ROOT, library, catalog, puzzleFiles, readPuzzle, writePuzzle } from '../lib/files.js';

/** Problems with how a puzzle is wired into the site: its page and the catalog. */
function siteProblems(file, p) {
  const errs = [];
  if (basename(file) !== `${p.id}.js`) errs.push(`file name should be ${p.id}.js to match the puzzle id`);
  if (!catalog().includes(p.id)) errs.push(`"${p.id}" is missing from puzzles/catalog.js`);
  const page = join(ROOT, 'puzzles', `${p.id}.html`);
  if (!existsSync(page)) errs.push(`missing its page puzzles/${p.id}.html (copy another puzzle's page)`);
  else if (!readFileSync(page, 'utf8').includes(`src="${p.id}.js"`)) errs.push(`puzzles/${p.id}.html doesn't load ${p.id}.js`);
  return errs;
}

function parse(argv) {
  const flags = {}, rest = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const [k, v] = a.slice(2).split('=');
      if (v !== undefined) flags[k] = v;
      else if (argv[i + 1] && !argv[i + 1].startsWith('--') && ['cap', 'show'].includes(k)) flags[k] = argv[++i];
      else flags[k] = true;
    } else rest.push(a);
  }
  return { flags, rest };
}

const nameOf = (p, sid) => p.suspects.find(s => s.id === sid).name;
const labelOf = (p, nid) => { const n = p.nodes.find(x => x.id === nid); return n.label + (n.role ? ` (${n.role})` : ''); };

function cmdValidate(files, flags) {
  const [protocols, knowledge] = library();
  let bad = 0;
  for (const f of files.length ? files : puzzleFiles()) {
    const p = readPuzzle(f);
    const errs = validate(p, protocols, knowledge);
    if (!errs.length && !files.length) errs.push(...siteProblems(f, p));
    if (!errs.length) {
      const a = new Solver(p, protocols).analyze();
      if (!a.unique) errs.push(`expected exactly one solution, found ${a.solutions.length}${a.capped ? '+' : ''}`);
      const weak = a.clueNecessity.map((n, i) => (n === 1 ? i + 1 : 0)).filter(Boolean);
      if (weak.length && !flags['allow-redundant']) errs.push(`redundant clue(s): ${weak.join(', ')} (puzzle stays unique without them)`);
    }
    console.log(`${errs.length ? 'FAIL' : 'ok  '}  ${f}`);
    for (const e of errs) console.log(`      - ${e}`);
    if (errs.length) bad++;
  }
  return bad ? 1 : 0;
}

function cmdSolve([file], flags) {
  if (!file) { console.error('usage: root-cause solve <puzzles/id.js> [--write] [--cap N] [--show N]'); return 1; }
  const [protocols, knowledge] = library();
  const p = readPuzzle(file);
  const errs = validate(p, protocols, knowledge);
  if (errs.length) { console.log(errs.join('\n')); return 1; }
  const cap = Number(flags.cap ?? 50), show = Number(flags.show ?? 3);
  const s = new Solver(p, protocols);
  const a = s.analyze(cap);
  console.log(`${p.title}: ${a.solutions.length}${a.capped ? '+' : ''} solution(s)`);
  a.solutions.slice(0, show).forEach((sol, i) => {
    console.log(`\nSolution ${i + 1} - culprit: ${nameOf(p, s.breachSuspects(sol)[0])}`);
    for (const [sid, nid] of Object.entries(sol)) console.log(`  ${nameOf(p, sid).padEnd(10)} ${labelOf(p, nid)}`);
  });
  console.log('\nClue check (solutions if this clue is removed):');
  p.clues.forEach((c, i) => {
    const k = a.clueNecessity[i];
    const flag = k > 1 ? 'needed' : k === 1 ? 'REDUNDANT' : '?';
    console.log(`  ${i + 1}. [${k}${k >= cap ? '+' : ''} -> ${flag}] ${c.text}`);
  });
  if (flags.write && a.unique) {
    const sol = a.solutions[0];
    p.solution = { placement: sol, culprit: s.breachSuspects(sol)[0] };
    writePuzzle(file, p);
    console.log(`\nWrote solution into ${file}`);
  }
  return a.unique ? 0 : 2;
}

const HELP = `root-cause <command>

  validate [files...]   check puzzles: well-formed, one solution, no redundant clues,
                        listed in puzzles/catalog.js and given a page
                        (default: every puzzle in puzzles/; --allow-redundant while drafting)
  solve <file>          list solutions and which clues are needed (--write, --cap, --show)`;

const { flags, rest: [cmd, ...args] } = parse(process.argv.slice(2));
const commands = { validate: cmdValidate, solve: cmdSolve };
if (!commands[cmd]) { console.log(HELP); process.exit(cmd ? 1 : 0); }
process.exit(commands[cmd](args, flags));
