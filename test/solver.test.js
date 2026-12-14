import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { Solver, validate, resolve, canAccess } from '../lib/index.js';
import { ROOT, library, catalog, puzzleFiles, readPuzzle } from '../lib/files.js';

const [protocols, knowledge] = library();
const puzzle = name => readPuzzle(join(ROOT, 'puzzles', `${name}.js`));
const all = puzzleFiles().map(f => f.slice('puzzles/'.length));

test('every puzzle is valid, unique, and needs every clue', () => {
  for (const f of all) {
    const p = readPuzzle(join(ROOT, 'puzzles', f));
    assert.deepEqual(validate(p, protocols, knowledge), [], f);
    const a = new Solver(p, protocols).analyze();
    assert.ok(a.unique, `${f}: ${a.solutions.length} solutions`);
    assert.ok(a.clueNecessity.every(n => n > 1), `${f}: ${a.clueNecessity}`);
  }
});

test('known answers', () => {
  for (const [name, culprit] of [['2am-database-leak', 'alice'], ['friday-ransomware', 'ben'], ['bank-details', 'sam'], ['corrupted-mission-plan', 'eli']]) {
    const s = new Solver(puzzle(name), protocols);
    const { solutions } = s.solve();
    assert.deepEqual(s.breachSuspects(solutions[0]), [culprit]);
  }
});

test('removing a clue breaks uniqueness', () => {
  const p = puzzle('friday-ransomware');
  p.clues = p.clues.slice(0, 1);
  assert.ok(new Solver(p, protocols).solve().solutions.length > 1);
});

test('validation catches bad references', () => {
  const p = puzzle('friday-ransomware');
  p.clues[0].constraint.suspect = 'nobody';
  p.suspects[0].protocol = 'carrier-pigeon';
  const errs = validate(p, protocols, knowledge);
  assert.ok(errs.some(e => e.includes('nobody')));
  assert.ok(errs.some(e => e.includes('carrier-pigeon')));
});

test('composite and distance constraints', () => {
  const s = new Solver(puzzle('friday-ransomware'), protocols);
  const a = { ana: 'h1', ben: 'h4', cleo: 'h6', dev: 'h5' };
  assert.ok(s.holds({ type: 'distance', suspects: ['ana', 'ben'], op: 'eq', hops: 2 }, a));
  assert.ok(s.holds({ type: 'not', constraint: { type: 'adjacent', suspects: ['ana', 'ben'] } }, a));
  assert.ok(s.holds({ type: 'any', constraints: [
    { type: 'on', suspect: 'dev', where: { service: 'telnet' } },
    { type: 'on', suspect: 'dev', where: { node: 'h1' } }] }, a));
});

test('violations explain a wrong placement', () => {
  const s = new Solver(puzzle('friday-ransomware'), protocols);
  assert.deepEqual(s.violations({ ana: 'h1', ben: 'h4', cleo: 'h6', dev: 'h5' }), { rules: [], clues: [], complete: true });
  const v = s.violations({ ana: 'h4', ben: 'h2', cleo: 'h6', dev: 'h5' });
  assert.deepEqual(v.clues, [1]);
  assert.deepEqual(s.violations({ ana: 'h2' }).rules, ['port-match']);
});

test('resolve adds solution, cards and port labels', () => {
  const r = resolve(puzzle('2am-database-leak'), protocols, knowledge);
  assert.equal(r.solution.culprit, 'alice');
  assert.equal(r.knowledge_cards[0].num, 'K1');
  assert.equal(r.nodes.find(n => n.id === 'web').display, '443 · 22');
});

test('every puzzle is in the catalog and has a page that loads it', () => {
  const ids = all.map(f => f.replace(/\.js$/, ''));
  assert.deepEqual([...catalog()].sort(), [...ids].sort());
  for (const id of ids) {
    assert.equal(puzzle(id).id, id, `${id}.js: id should match the file name`);
    const page = join(ROOT, 'puzzles', `${id}.html`);
    assert.ok(existsSync(page), `missing puzzles/${id}.html`);
    assert.ok(readFileSync(page, 'utf8').includes(`<script src="${id}.js"></script>`), `${id}.html doesn't load ${id}.js`);
  }
});

test('unix access: only the first matching class of permissions applies', () => {
  const unix = { model: 'unix' };
  const node = { acl: { owner: 'tom', group: 'finance', mode: 'r--rw-r--' } };
  const who = (user, groups, action) => ({ account: { user, groups }, action });
  assert.equal(canAccess(unix, node, who('tom', ['finance'], 'write')), false, 'owner bits r-- win over the group');
  assert.equal(canAccess(unix, node, who('tom', ['finance'], 'read')), true);
  assert.equal(canAccess(unix, node, who('priya', ['finance'], 'write')), true, 'group bits rw-');
  assert.equal(canAccess(unix, node, who('sam', [], 'write')), false, 'others r--');
  assert.equal(canAccess(unix, node, who('sam', [], 'read')), true);
});

test('mls access: no read up, no write down, categories', () => {
  const mls = { model: 'mls', levels: ['u', 'c', 's', 'ts'] };
  const obj = { classification: { level: 's', categories: ['ops'] } };
  const who = (level, categories, action) => ({ clearance: { level, categories }, action });
  assert.equal(canAccess(mls, obj, who('ts', ['ops'], 'read')), true);
  assert.equal(canAccess(mls, obj, who('ts', [], 'read')), false, 'missing category');
  assert.equal(canAccess(mls, obj, who('c', ['ops'], 'read')), false, 'read up');
  assert.equal(canAccess(mls, obj, who('ts', ['ops'], 'write')), false, 'write down');
  assert.equal(canAccess(mls, obj, who('u', [], 'write')), true, 'write up is allowed');
  assert.equal(canAccess(mls, obj, who('s', ['ops', 'crypto'], 'write')), false, 'write down in categories');
});

test('puzzles without ports need no protocol', () => {
  const p = puzzle('bank-details');
  assert.deepEqual(validate(p, protocols, knowledge), []);
  p.rules.protocol_match = true;
  assert.ok(validate(p, protocols, knowledge).some(e => e.includes('needs a \'protocol\'')));
});
