#!/usr/bin/env node
// Root Cause command line: validate, solve, build and serve puzzles.
import { readFileSync, writeFileSync, readdirSync, mkdirSync, rmSync, cpSync, existsSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { dirname, join, resolve as resolvePath, extname, basename } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Solver, validate, resolve } from '../lib/root-cause.js';

const ROOT = resolvePath(dirname(fileURLToPath(import.meta.url)), '..');
const readJSON = p => JSON.parse(readFileSync(p, 'utf8'));
const library = () => [readJSON(join(ROOT, 'data/protocols.json')), readJSON(join(ROOT, 'data/knowledge.json'))];
const puzzleFiles = () => readdirSync(join(ROOT, 'puzzles')).filter(f => f.endsWith('.json')).sort().map(f => join('puzzles', f));

function parse(argv) {
  const flags = {}, rest = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith('--')) {
      const [k, v] = a.slice(2).split('=');
      if (v !== undefined) flags[k] = v;
      else if (argv[i + 1] && !argv[i + 1].startsWith('--') && ['out', 'cap', 'show', 'port'].includes(k)) flags[k] = argv[++i];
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
    const p = readJSON(f);
    const errs = validate(p, protocols, knowledge);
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
  if (!file) { console.error('usage: root-cause solve <puzzle.json> [--write] [--cap N] [--show N]'); return 1; }
  const [protocols, knowledge] = library();
  const p = readJSON(file);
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
    writeFileSync(file, JSON.stringify(p, null, 2) + '\n');
    console.log(`\nWrote solution into ${file}`);
  }
  return a.unique ? 0 : 2;
}

function cmdBuild(_, flags) {
  const out = resolvePath(flags.out ?? '_site');
  const [protocols, knowledge] = library();
  rmSync(out, { recursive: true, force: true });
  cpSync(join(ROOT, 'site'), out, { recursive: true });
  cpSync(join(ROOT, 'lib/root-cause.js'), join(out, 'root-cause.js'));
  cpSync(join(ROOT, 'data'), join(out, 'data'), { recursive: true });
  cpSync(join(ROOT, 'schema'), join(out, 'schema'), { recursive: true });
  mkdirSync(join(out, 'puzzles'), { recursive: true });
  mkdirSync(join(out, 'source'), { recursive: true });
  const index = [];
  try {
    for (const f of puzzleFiles()) {
      const p = readJSON(join(ROOT, f));
      writeFileSync(join(out, 'puzzles', `${p.id}.json`), JSON.stringify(resolve(p, protocols, knowledge)));
      cpSync(join(ROOT, f), join(out, 'source', basename(f)));
      index.push({ id: p.id, title: p.title, difficulty: p.difficulty, summary: p.summary,
        suspects: p.suspects.length, clues: p.clues.length, order: p.order ?? 99 });
    }
  } catch (e) { console.error(`build failed: ${e.message}`); return 1; }
  index.sort((a, b) => a.order - b.order || a.title.localeCompare(b.title));
  writeFileSync(join(out, 'puzzles', 'index.json'), JSON.stringify(index, null, 1));
  console.log(`built ${index.length} puzzle(s) into ${out}: ${index.map(i => i.id).join(', ')}`);
  return 0;
}

function cmdServe(_, flags) {
  const dir = resolvePath(flags.out ?? '_site');
  if (cmdBuild(_, { out: dir })) return 1;
  const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png' };
  const port = Number(flags.port ?? 8000);
  createServer((req, res) => {
    let p = join(dir, decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (!p.startsWith(dir)) { res.writeHead(403).end(); return; }
    if (existsSync(p) && statSync(p).isDirectory()) p = join(p, 'index.html');
    if (!existsSync(p)) { res.writeHead(404).end('not found'); return; }
    res.writeHead(200, { 'content-type': types[extname(p)] ?? 'application/octet-stream' });
    res.end(readFileSync(p));
  }).listen(port, () => console.log(`serving ${dir} at http://localhost:${port}`));
  return null;
}

const HELP = `root-cause <command>

  validate [files...]   check puzzles: well-formed, one solution, no redundant clues
                        (default: every file in puzzles/; --allow-redundant while drafting)
  solve <file>          list solutions and which clues are needed (--write, --cap, --show)
  build [--out _site]   build the static website
  serve [--port 8000]   build, then serve the site locally`;

const { flags, rest: [cmd, ...args] } = parse(process.argv.slice(2));
const commands = { validate: cmdValidate, solve: cmdSolve, build: cmdBuild, serve: cmdServe };
if (!commands[cmd]) { console.log(HELP); process.exit(cmd ? 1 : 0); }
const code = commands[cmd](args, flags);
if (code !== null) process.exit(code);
