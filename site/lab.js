import { Solver, validate } from './root-cause.js';

const $ = id => document.getElementById(id);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const getJSON = url => fetch(url).then(r => { if (!r.ok) throw new Error(`${url}: ${r.status}`); return r.json(); });
const out = $('out'), src = $('src'), pick = $('pick');
const DRAFT = 'rootcause:lab-draft';
const save = () => { try { localStorage.setItem(DRAFT, src.value); } catch {} };

const [protocols, knowledge, index] = await Promise.all([
  getJSON('data/protocols.json'), getJSON('data/knowledge.json'), getJSON('puzzles/index.json'),
]);

pick.innerHTML = '<option value="">Your draft</option>' + index.map(p => `<option value="${esc(p.id)}">${esc(p.title)}</option>`).join('');
let draft = null;
try { draft = localStorage.getItem(DRAFT); } catch {}
if (draft) src.value = draft;
else { pick.value = index[0]?.id ?? ''; await load(pick.value); }

async function load(id) {
  if (!id) return;
  const p = await getJSON(`source/${encodeURIComponent(id)}.json`);
  src.value = JSON.stringify(p, null, 2);
  save();
}

pick.addEventListener('change', () => load(pick.value));
src.addEventListener('input', () => { pick.value = ''; save(); });
$('bFormat').addEventListener('click', () => {
  try { src.value = JSON.stringify(JSON.parse(src.value), null, 2); save(); }
  catch (e) { show(`<p class="bad">That isn't valid JSON yet: ${esc(e.message)}</p>`); }
});
$('bSolve').addEventListener('click', solve);

function show(html) { out.innerHTML = html; }

function solve() {
  let p;
  try { p = JSON.parse(src.value); } catch (e) { show(`<p class="bad">That isn't valid JSON yet: ${esc(e.message)}</p>`); return; }
  const errs = validate(p, protocols, knowledge);
  if (errs.length) {
    show(`<h3>Fix these first</h3><ul>${errs.map(e => `<li class="bad">${esc(e)}</li>`).join('')}</ul>`);
    return;
  }
  const t0 = performance.now();
  const s = new Solver(p, protocols);
  const a = s.analyze(50);
  const ms = Math.round(performance.now() - t0);
  const name = id => p.suspects.find(x => x.id === id).name;
  const host = id => { const n = p.nodes.find(x => x.id === id); return n.label + (n.role ? ` (${n.role})` : ''); };
  const count = `${a.solutions.length}${a.capped ? '+' : ''}`;
  const head = a.unique
    ? `<p class="good">Exactly one solution. The root cause is ${esc(name(s.breachSuspects(a.solutions[0])[0]))}.</p>`
    : a.solutions.length === 0
      ? `<p class="bad">No solution: the rules and clues contradict each other.</p>`
      : `<p class="bad">${count} solutions. Add or tighten a clue.</p>`;
  const sols = a.solutions.slice(0, 3).map((sol, i) => `<h3>Solution ${i + 1}: ${esc(name(s.breachSuspects(sol)[0]))}</h3>
    <div class="tw"><table><tbody>${Object.entries(sol).map(([k, v]) => `<tr><td>${esc(name(k))}</td><td>${esc(host(v))}</td></tr>`).join('')}</tbody></table></div>`).join('');
  const clues = p.clues.map((c, i) => {
    const k = a.clueNecessity[i];
    const verdict = k > 1 ? `needed (${k >= 50 ? '50+' : k} solutions without it)` : k === 1 ? 'redundant: the puzzle stays unique without it' : 'nothing is left without it';
    return `<li><span class="${k === 1 ? 'bad' : ''}">${esc(verdict)}</span><br>${esc(c.text)}</li>`;
  }).join('');
  show(`${head}<p class="meta">Solved in ${ms} ms.</p>${sols}<h3>Clues</h3><ol>${clues}</ol>`);
}
