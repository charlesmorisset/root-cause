import { Solver } from './root-cause.js';

{
const app = document.getElementById('app');
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const NS = 'http://www.w3.org/2000/svg';
const mk = (t, a, p) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); p.appendChild(e); return e; };
const cache = {};
const getJSON = async url => cache[url] ??= fetch(url).then(r => { if (!r.ok) throw new Error(url + ' ' + r.status); return r.json(); });

async function route() {
  const id = decodeURIComponent(location.hash.slice(1));
  try {
    if (id) await showPuzzle(id); else await showList();
  } catch (e) {
    app.innerHTML = `<section class="band"><div class="wrap"><h1>Couldn't load that</h1><p class="lede">${esc(e.message)}</p><p><a href="#">Back to all puzzles</a></p></div></section>`;
  }
  window.scrollTo(0, 0);
}

async function showList() {
  const list = await getJSON('puzzles/index.json');
  document.title = 'Root Cause';
  app.innerHTML = `<section class="band"><div class="wrap">
    <h1>Root Cause</h1>
    <p class="lede">Logic puzzles for learning cyber-security. Each one is a breach investigation: place the suspects on the system, use real security knowledge to read the clues, and find who was positioned to cause it.</p>
    <div class="plist">${list.map(p => `<a class="pcard" href="#${esc(p.id)}">
      <span class="tag">${esc(p.difficulty)}</span><h3>${esc(p.title)}</h3><p>${esc(p.summary)}</p>
      <span class="meta">${p.suspects} suspects · ${p.clues} clues</span></a>`).join('')}</div>
  </div></section>`;
}

async function showPuzzle(id) {
  const P = await getJSON(`puzzles/${encodeURIComponent(id)}.json`);
  document.title = P.title + ' · Root Cause';
  const nodes = Object.fromEntries(P.nodes.map(n => [n.id, n]));
  const kn = Object.fromEntries(P.knowledge_cards.map(k => [k.id, k.num]));
  const kchips = ids => (ids || []).filter(k => kn[k]).map(k => `<a class="k" href="#${esc(id)}" data-k="${esc(kn[k])}">${esc(kn[k])}</a>`).join('');
  const segs = P.segments || [];
  const sol = P.solution.placement;
  const hasSeg = segs.length > 0;

  app.innerHTML = `
  <section class="band"><div class="wrap">
    <nav class="scroll" aria-label="Sections"><a href="#">All puzzles</a><a href="#${esc(id)}" data-go="rules">Rules and clues</a><a href="#${esc(id)}" data-go="knowledge">Knowledge cards</a><a href="#${esc(id)}" data-go="key">Answer key</a>${P.teaching ? `<a href="#${esc(id)}" data-go="notes">Teaching notes</a>` : ''}</nav>
    <h1>${esc(P.title)}</h1><p class="lede">${esc(P.story)}</p>
    <div class="game">
      <div class="board"><svg id="svg" viewBox="0 0 ${P.board.width} ${P.board.height}" role="img" aria-label="Network map"></svg></div>
      <div><h3>Suspects</h3>
        <p class="meta" style="margin:0 0 10px">Pick a suspect, then click a host. Click a filled host again to clear it.</p>
        <div class="sus">${P.suspects.map(s => `<button class="chip" id="c-${esc(s.id)}" data-s="${esc(s.id)}" aria-pressed="false"><b>${esc(s.name)} · ${esc(s.role)}</b><span>${esc(s.description)}</span>${s.traits && 'mfa' in s.traits ? `<span>${s.traits.mfa ? 'MFA enabled' : 'No MFA'}</span>` : ''}</button>`).join('')}</div>
        <div class="ctl"><button id="bCheck">Check</button><button id="bReveal">Reveal</button><button id="bReset">Reset</button></div>
        <div class="msg" id="msg" role="status"></div>
      </div>
    </div>
  </div></section>

  <section class="band alt" id="rules"><div class="wrap two">
    <div><h2>Rules</h2><ol>
      <li><b>One person per host.</b> Each suspect works on a different host. Nobody is on the ${P.nodes.filter(n => n.kind === 'infra' || n.kind === 'target').map(n => esc(n.label.toLowerCase())).join(', ')}.</li>
      ${P.rules.protocol_match !== false ? `<li><b>Port match.</b> A suspect can only be on a host with an open port for the protocol they use.</li>` : ''}
      ${P.rules.segment_coverage ? `<li><b>Coverage.</b> Every segment holds at least one suspect.</li>` : ''}
      <li><b>Breach rule.</b> The culprit is the only suspect on a host ${P.rules.breach.mode === 'only_within' ? `within ${P.rules.breach.hops} hops of` : 'with a direct link to'} the ${esc(nodes[P.rules.breach.target].label.toLowerCase())}.</li>
    </ol></div>
    <div><h2>Clues</h2><ol class="cl">${P.clues.map(c => `<li>${esc(c.text)}${c.knowledge?.length ? `<div class="need">Knowledge needed: ${kchips(c.knowledge)}</div>` : ''}</li>`).join('')}</ol></div>
  </div></section>

  <section class="band" id="knowledge"><div class="wrap">
    <div class="row"><div><h2>Knowledge cards</h2><p class="lede" style="margin:0">The facts you need. Hide them to turn the puzzle into a research exercise.</p></div><button id="bHide" aria-pressed="false">Hide facts</button></div>
    <div class="cards" id="cards">${P.knowledge_cards.map(k => `<article class="card" id="${esc(k.num)}"><h3><span class="k">${esc(k.num)}</span>${esc(k.title)}</h3><p>${esc(k.fact)}</p><p class="why">Why it matters: ${esc(k.why)}</p></article>`).join('')}</div>
  </div></section>

  <section class="band alt" id="key"><div class="wrap">
    <h2>Answer key</h2><p class="lede" style="margin:0">Every step names the fact it relies on.</p>
    <details><summary>Show the full solution</summary>
      ${P.explanation ? `<ol class="steps">${P.explanation.map(s => `<li><b>${esc(s.title)}.</b> ${esc(s.text)} ${kchips(s.knowledge)}</li>`).join('')}</ol>` : ''}
      <div class="tw"><table><thead><tr><th>Suspect</th><th>Host</th><th>What the host is</th></tr></thead><tbody>
      ${P.suspects.map(s => `<tr><td>${esc(s.name)}</td><td>${esc(nodes[sol[s.id]].label)}</td><td>${esc(nodes[sol[s.id]].role || '')}</td></tr>`).join('')}
      </tbody></table></div>
      <p class="verdict">Culprit: ${esc(P.verdict || P.suspects.find(s => s.id === P.solution.culprit).name)}</p>
    </details>
  </div></section>
  ${P.teaching ? `<section class="band" id="notes"><div class="wrap"><h2>Teaching notes</h2><div class="notes">
    ${[['Learning objectives', P.teaching.objectives], ['Running it', P.teaching.running], ['Discussion questions', P.teaching.questions]].filter(x => x[1]?.length).map(([h, l]) => `<div><h3>${h}</h3><ul>${l.map(x => `<li>${esc(x)}</li>`).join('')}</ul></div>`).join('')}
  </div></div></section>` : ''}`;

  // jump links that keep the hash on the puzzle
  app.querySelectorAll('[data-go]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); document.getElementById(a.dataset.go).scrollIntoView(); }));
  app.querySelectorAll('[data-k]').forEach(a => a.addEventListener('click', e => { e.preventDefault(); document.getElementById(a.dataset.k).scrollIntoView(); }));

  // board
  const svg = document.getElementById('svg');
  for (const s of segs) {
    const [x, y, w, h] = s.rect;
    mk('rect', {x, y, width: w, height: h, rx: 12, fill: `var(--t${s.tone || 1})`}, svg);
    mk('text', {class: 'sm', x: x + 12, y: y + 20}, svg).textContent = s.label;
  }
  const eg = mk('g', {fill: 'none'}, svg);
  for (const e of P.edges) {
    const [a, b] = Array.isArray(e) ? e : [e.from, e.to];
    const pts = [nodes[a].pos, ...(e.via || []), nodes[b].pos];
    const data = e.style === 'data';
    mk('path', {d: 'M' + pts.map(p => p.join(' ')).join('L'), stroke: data ? 'var(--brick)' : 'var(--soft)', 'stroke-width': data ? 1.5 : 1.2, ...(data ? {'stroke-dasharray': '6 4'} : {})}, eg);
    if (e.label && e.label_pos) {
      const words = e.label.split(' '), half = Math.ceil(words.length / 2);
      [words.slice(0, half).join(' '), words.slice(half).join(' ')].forEach((t, i) => { if (t) mk('text', {class: 'sm', x: e.label_pos[0], y: e.label_pos[1] + i * 16}, svg).textContent = t; });
    }
  }
  const hostKeys = [];
  for (const n of P.nodes) {
    const w = n.w || 110, h = n.h || (n.kind === 'infra' ? 40 : 48), [x, y] = n.pos;
    if (n.kind === 'infra') {
      const g = mk('g', {class: 'infra'}, svg);
      mk('rect', {x: x - w / 2, y: y - h / 2, width: w, height: h, rx: 6}, g);
      mk('text', {class: 'hd', x, y: y + 5, 'text-anchor': 'middle'}, g).textContent = n.label;
    } else if (n.kind === 'target') {
      const g = mk('g', {}, svg);
      mk('rect', {x: x - w / 2, y: y - h / 2, width: w, height: h, rx: 6, fill: 'var(--brick)'}, g);
      mk('text', {class: 'hd', x, y: y - 4, 'text-anchor': 'middle', style: 'fill:#fff'}, g).textContent = n.label;
      if (n.sub) mk('text', {x, y: y + 14, 'text-anchor': 'middle', style: 'fill:#fff;font-size:12px'}, g).textContent = n.sub;
    } else {
      hostKeys.push(n.id);
      const g = mk('g', {class: 'host', tabindex: 0, role: 'button', 'aria-label': `${n.label}, ${n.display || ''}`}, svg);
      mk('rect', {x: x - w / 2, y: y - h / 2, width: w, height: h, rx: 6}, g);
      mk('text', {class: 'hd', x, y: y - 4, 'text-anchor': 'middle'}, g).textContent = n.label;
      mk('text', {class: 'sm', x, y: y + 14, 'text-anchor': 'middle'}, g).textContent = n.display || '';
      g.addEventListener('click', () => place(n.id));
      g.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); place(n.id); } });
    }
  }
  const badges = mk('g', {}, svg);

  // play state, remembered per puzzle in this browser
  const key = 'rootcause:' + id;
  const solver = new Solver(P, {});
  const ruleNo = {}; let rn = 1; ruleNo['one-per-host'] = rn++; if (P.rules.protocol_match !== false) ruleNo['port-match'] = rn++; if (P.rules.segment_coverage) ruleNo.coverage = rn++; ruleNo.breach = rn;
  let pos = {}, sel = null;
  try { pos = JSON.parse(localStorage.getItem(key)) || {}; } catch { pos = {}; }
  const save = () => { try { localStorage.setItem(key, JSON.stringify(pos)); } catch {} };
  const msg = document.getElementById('msg');
  const name = sid => P.suspects.find(s => s.id === sid).name;

  function place(nid) {
    const who = Object.keys(pos).find(k => pos[k] === nid);
    if (who && (!sel || sel === who)) { delete pos[who]; draw(); return; }
    if (!sel) { msg.style.color = ''; msg.textContent = 'Pick a suspect first.'; return; }
    if (who) delete pos[who];
    pos[sel] = nid; sel = null; draw();
  }
  function draw() {
    badges.innerHTML = '';
    for (const sid in pos) {
      const n = nodes[pos[sid]]; if (!n) continue;
      const w = n.w || 110, h = n.h || 48, [x, y] = n.pos, label = name(sid), bw = Math.max(52, label.length * 8 + 16);
      mk('rect', {x: x + w / 2 - bw + 6, y: y - h / 2 - 12, width: bw, height: 20, rx: 10, fill: 'var(--brick)'}, badges);
      mk('text', {x: x + w / 2 - bw / 2 + 6, y: y - h / 2 + 2, 'text-anchor': 'middle', style: 'fill:#fff;font-size:12px;font-weight:700'}, badges).textContent = label;
    }
    for (const s of P.suspects) {
      const c = document.getElementById('c-' + s.id);
      c.classList.toggle('sel', sel === s.id); c.classList.toggle('on', !!pos[s.id] && sel !== s.id); c.setAttribute('aria-pressed', sel === s.id);
    }
    msg.style.color = ''; msg.textContent = sel ? `Now click a host for ${name(sel)}.` : '';
    save();
  }
  app.querySelectorAll('.chip').forEach(c => c.addEventListener('click', () => { sel = sel === c.dataset.s ? null : c.dataset.s; draw(); }));
  document.getElementById('bCheck').addEventListener('click', () => {
    const n = Object.keys(pos).length, total = P.suspects.length;
    if (n < total) { msg.style.color = 'var(--brick)'; msg.textContent = `Place all ${total} suspects first (${n} of ${total}).`; return; }
    const v = solver.violations(pos);
    if (!v.rules.length && !v.clues.length) { msg.style.color = 'var(--ink)'; msg.textContent = `Solved. The root cause is ${name(P.solution.culprit)}.`; return; }
    const part = (word, xs) => xs.length ? `${word}${xs.length > 1 ? 's' : ''} ${xs.join(', ')}` : '';
    const broken = [part('rule', v.rules.map(r => ruleNo[r])), part('clue', v.clues)].filter(Boolean).join(' and ');
    msg.style.color = 'var(--soft)'; msg.textContent = `Not yet. This placement breaks ${broken}.`;
  });
  document.getElementById('bReveal').addEventListener('click', () => { pos = {...sol}; sel = null; draw(); msg.textContent = `Root cause: ${name(P.solution.culprit)}.`; });
  document.getElementById('bReset').addEventListener('click', () => { pos = {}; sel = null; draw(); });
  const bh = document.getElementById('bHide');
  bh.addEventListener('click', () => { const on = document.getElementById('cards').classList.toggle('hidek'); bh.textContent = on ? 'Show facts' : 'Hide facts'; bh.setAttribute('aria-pressed', on); });
  draw();
}

window.addEventListener('hashchange', route);
route();
}
