// Node helpers to read and write the puzzle and data scripts (RootCause.puzzle({...}) etc.).
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { dirname, join, resolve as resolvePath } from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = resolvePath(dirname(fileURLToPath(import.meta.url)), '..');

/** Run one of the data/puzzle scripts in a sandbox and return what it registered. */
export function readScript(file) {
  let value;
  const RootCause = { puzzle: p => (value = p), data: (_, v) => (value = v) };
  runInNewContext(readFileSync(file, 'utf8'), { RootCause }, { filename: file });
  if (value === undefined) throw new Error(`${file} doesn't call RootCause.puzzle(...) or RootCause.data(...)`);
  return JSON.parse(JSON.stringify(value)); // plain objects from this realm
}

export const readPuzzle = readScript;

/** Rewrite a puzzle file (used by `solve --write`). Comments in the file are not kept. */
export function writePuzzle(file, puzzle) {
  writeFileSync(file, `RootCause.puzzle(${JSON.stringify(puzzle, null, 2)});\n`);
}

export const library = () => [readScript(join(ROOT, 'data/protocols.js')), readScript(join(ROOT, 'data/knowledge.js'))];
export const catalog = () => readScript(join(ROOT, 'puzzles/catalog.js'));
/** Puzzle files on disk (paths relative to the repository root). */
export const puzzleFiles = () => readdirSync(join(ROOT, 'puzzles'))
  .filter(f => f.endsWith('.js') && f !== 'catalog.js').sort().map(f => join('puzzles', f));
