/**
 * Root Cause: puzzle model, validator and solver.
 *
 * A plain script with no dependencies, no build step and no I/O. In a browser
 * load it with <script src="lib/root-cause.js"> (it works from file:// too);
 * in Node, import lib/index.js. Either way it defines the global `RootCause`.
 *
 * Puzzles and shared data are plain scripts as well. They register themselves:
 *   RootCause.puzzle({...})              in puzzles/<id>.js
 *   RootCause.data('protocols', {...})   in data/protocols.js (and 'knowledge')
 */
(() => {
const CONSTRAINT_TYPES = new Set([
  'occupied', 'on', 'not_on', 'requires_trait', 'same_segment', 'different_segment',
  'distance', 'adjacent', 'not_adjacent', 'not', 'all', 'any',
]);
const WHERE_KEYS = new Set(['node', 'nodes', 'segment', 'service', 'adjacent_to', 'kind', 'not', 'all', 'any']);
const BREACH_MODES = new Set(['only_adjacent', 'only_within']);

const edgeEnds = e => (Array.isArray(e) ? e : [e.from, e.to]);
const isOccupiable = n => n.occupiable ?? ((n.kind ?? 'host') === 'host');

/*
 * Access-control models for the optional `rules.access` rule. Each suspect has an
 * `action` ("read" or "write") and may only stand on a host that lets them do it.
 *
 * unix: host `acl: { owner, group, mode: "rw-r-----" }`, suspect `account: { user, groups }`.
 *       The owner gets the owner bits, else a member of the group gets the group bits,
 *       else the "others" bits apply. Only one class is ever used (as in Unix).
 * mls:  rule `levels` (lowest first); host `classification: { level, categories }`,
 *       suspect `clearance: { level, categories }`. Bell-LaPadula: read needs the
 *       clearance to dominate the classification (no read up); write needs the
 *       classification to dominate the clearance (no write down).
 */
const ACCESS_MODELS = new Set(['unix', 'mls']);
const ACTIONS = new Set(['read', 'write']);
const MODE_RE = /^[r-][w-][x-][r-][w-][x-][r-][w-][x-]$/;

/** Which of a Unix mode's three classes applies to an account: 0 owner, 1 group, 2 others. */
function unixClass(acl, account) {
  if (account.user === acl.owner) return 0;
  if ((account.groups ?? []).includes(acl.group)) return 1;
  return 2;
}

/** Does label a dominate label b? (level at least as high, and every category of b) */
function dominates(levels, a, b) {
  return levels.indexOf(a.level) >= levels.indexOf(b.level)
    && (b.categories ?? []).every(c => (a.categories ?? []).includes(c));
}

/** May this suspect do their `action` on this node under the puzzle's access rule? */
function canAccess(access, node, suspect) {
  if (!access) return true;
  if (access.model === 'unix') {
    if (!node.acl) return false;
    const bits = node.acl.mode.slice(3 * unixClass(node.acl, suspect.account), 3 * unixClass(node.acl, suspect.account) + 3);
    return bits[suspect.action === 'write' ? 1 : 0] !== '-';
  }
  if (access.model === 'mls') {
    if (!node.classification) return false;
    const [subject, object] = [suspect.clearance, node.classification];
    return suspect.action === 'write' ? dominates(access.levels, object, subject) : dominates(access.levels, subject, object);
  }
  throw new Error(`unknown access model ${access.model}`);
}

/** Text for a security label: "SECRET {CRYPTO, NATO}". */
function labelText(l) {
  const cats = l.categories?.length ? ` {${l.categories.join(', ').toUpperCase()}}` : '';
  return l.level.replace(/-/g, ' ').toUpperCase() + cats;
}

/** Display text for a protocol's port: "22", "UDP 500", "802.11". */
function portLabel(proto) {
  if (proto.port == null) return proto.transport;
  return proto.transport === 'tcp' ? String(proto.port) : `${proto.transport.toUpperCase()} ${proto.port}`;
}

/** Shared knowledge cards plus the ones a puzzle defines for itself. */
function knowledgeTable(puzzle, knowledge) {
  return { ...knowledge, ...(puzzle.extra_knowledge ?? {}) };
}

/** Structural checks. Returns a list of readable problems; empty means valid. */
function validate(puzzle, protocols, knowledge) {
  const errs = [];
  for (const key of ['id', 'title', 'nodes', 'edges', 'suspects', 'rules', 'clues']) {
    if (!(key in puzzle)) errs.push(`missing top-level field '${key}'`);
  }
  if (errs.length) return errs;

  const kn = knowledgeTable(puzzle, knowledge);
  const segIds = new Set((puzzle.segments ?? []).map(s => s.id));
  const nodes = new Map(puzzle.nodes.map(n => [n.id, n]));
  const susIds = new Set(puzzle.suspects.map(s => s.id));

  for (const [list, what] of [[puzzle.nodes, 'node'], [puzzle.suspects, 'suspect']]) {
    const seen = new Set();
    for (const { id } of list) {
      if (seen.has(id)) errs.push(`duplicate ${what} id '${id}'`);
      seen.add(id);
    }
  }
  for (const n of puzzle.nodes) {
    if (n.segment && !segIds.has(n.segment)) errs.push(`node '${n.id}' uses unknown segment '${n.segment}'`);
    for (const s of n.services ?? []) if (!(s in protocols)) errs.push(`node '${n.id}' uses unknown service '${s}'`);
    if (!n.pos) errs.push(`node '${n.id}' has no 'pos' for drawing`);
  }
  for (const e of puzzle.edges) {
    for (const end of edgeEnds(e)) if (!nodes.has(end)) errs.push(`edge refers to unknown node '${end}'`);
  }
  for (const s of puzzle.suspects) {
    if (s.protocol === undefined) {
      if (puzzle.rules.protocol_match !== false) errs.push(`suspect '${s.id}' needs a 'protocol' (or set rules.protocol_match to false)`);
    } else if (!(s.protocol in protocols)) errs.push(`suspect '${s.id}' has unknown protocol '${s.protocol}'`);
  }

  const access = puzzle.rules.access;
  if (access) {
    if (!ACCESS_MODELS.has(access.model)) errs.push(`rules.access: unknown model '${access.model}'`);
    const levels = access.levels ?? [];
    if (access.model === 'mls' && !levels.length) errs.push(`rules.access: the mls model needs 'levels', lowest first`);
    const checkLabel = (l, ctx) => {
      if (!l || !levels.includes(l.level)) errs.push(`${ctx}: level '${l?.level}' is not in rules.access.levels`);
    };
    for (const n of puzzle.nodes.filter(isOccupiable)) {
      if (access.model === 'unix') {
        const a = n.acl;
        if (!a?.owner || !a?.group || !MODE_RE.test(a?.mode ?? '')) errs.push(`node '${n.id}' needs acl { owner, group, mode like "rw-r-----" }`);
      }
      if (access.model === 'mls') checkLabel(n.classification, `node '${n.id}' classification`);
    }
    for (const s of puzzle.suspects) {
      if (!ACTIONS.has(s.action)) errs.push(`suspect '${s.id}' needs an action: "read" or "write"`);
      if (access.model === 'unix' && !s.account?.user) errs.push(`suspect '${s.id}' needs account { user, groups }`);
      if (access.model === 'mls') checkLabel(s.clearance, `suspect '${s.id}' clearance`);
    }
  }

  const breach = puzzle.rules.breach;
  if (!breach) errs.push('rules.breach is required');
  else {
    if (!nodes.has(breach.target)) errs.push(`breach target '${breach.target}' is not a node`);
    if (!BREACH_MODES.has(breach.mode ?? 'only_adjacent')) errs.push(`unknown breach mode '${breach.mode}'`);
  }
  if (puzzle.rules.segment_coverage && !segIds.size) errs.push('segment_coverage is on but the puzzle has no segments');

  const checkWhere = (w, ctx) => {
    const keys = w && typeof w === 'object' ? Object.keys(w) : [];
    if (keys.length !== 1 || !WHERE_KEYS.has(keys[0])) { errs.push(`${ctx}: bad 'where' selector ${JSON.stringify(w)}`); return; }
    const [k] = keys, v = w[k];
    if ((k === 'node' || k === 'adjacent_to') && !nodes.has(v)) errs.push(`${ctx}: unknown node '${v}'`);
    if (k === 'nodes') for (const x of v) if (!nodes.has(x)) errs.push(`${ctx}: unknown node '${x}'`);
    if (k === 'segment' && !segIds.has(v)) errs.push(`${ctx}: unknown segment '${v}'`);
    if (k === 'service' && !(v in protocols)) errs.push(`${ctx}: unknown service '${v}'`);
    if (k === 'not') checkWhere(v, ctx);
    if (k === 'all' || k === 'any') for (const x of v) checkWhere(x, ctx);
  };
  const checkConstraint = (c, ctx) => {
    if (!CONSTRAINT_TYPES.has(c?.type)) { errs.push(`${ctx}: unknown constraint type '${c?.type}'`); return; }
    if ('where' in c) checkWhere(c.where, ctx);
    if ('suspect' in c && !susIds.has(c.suspect)) errs.push(`${ctx}: unknown suspect '${c.suspect}'`);
    for (const x of c.suspects ?? []) if (!susIds.has(x)) errs.push(`${ctx}: unknown suspect '${x}'`);
    if (c.type === 'not') checkConstraint(c.constraint, ctx);
    if (c.type === 'all' || c.type === 'any') for (const x of c.constraints) checkConstraint(x, ctx);
  };

  puzzle.clues.forEach((clue, i) => {
    const ctx = `clue ${i + 1}`;
    if (!clue.text) errs.push(`${ctx}: missing 'text'`);
    if (!clue.constraint) errs.push(`${ctx}: missing 'constraint'`);
    else checkConstraint(clue.constraint, ctx);
    for (const k of clue.knowledge ?? []) if (!(k in kn)) errs.push(`${ctx}: unknown knowledge card '${k}'`);
  });
  for (const k of puzzle.knowledge ?? []) if (!(k in kn)) errs.push(`knowledge list: unknown card '${k}'`);
  return errs;
}

class Solver {
  constructor(puzzle, protocols) {
    this.p = puzzle;
    this.protocols = protocols;
    this.nodes = new Map(puzzle.nodes.map(n => [n.id, n]));
    this.suspects = new Map(puzzle.suspects.map(s => [s.id, s]));
    this.adj = new Map(puzzle.nodes.map(n => [n.id, new Set()]));
    for (const e of puzzle.edges) {
      const [a, b] = edgeEnds(e);
      this.adj.get(a).add(b);
      this.adj.get(b).add(a);
    }
    this.dist = new Map([...this.nodes.keys()].map(n => [n, this.#bfs(n)]));
    this.hosts = puzzle.nodes.filter(isOccupiable).map(n => n.id);
    this.rules = puzzle.rules;
    this.segments = new Set((puzzle.segments ?? []).map(s => s.id));
  }

  #bfs(start) {
    const d = new Map([[start, 0]]);
    const q = [start];
    while (q.length) {
      const u = q.shift();
      for (const v of this.adj.get(u)) if (!d.has(v)) { d.set(v, d.get(u) + 1); q.push(v); }
    }
    return d;
  }

  hops(a, b) { return this.dist.get(a).get(b) ?? Infinity; }

  matches(nodeId, where) {
    const [[k, v]] = Object.entries(where);
    const n = this.nodes.get(nodeId);
    switch (k) {
      case 'node': return nodeId === v;
      case 'nodes': return v.includes(nodeId);
      case 'segment': return n.segment === v;
      case 'service': return (n.services ?? []).includes(v);
      case 'adjacent_to': return this.adj.get(nodeId).has(v);
      case 'kind': return (n.kind ?? 'host') === v;
      case 'not': return !this.matches(nodeId, v);
      case 'all': return v.every(x => this.matches(nodeId, x));
      case 'any': return v.some(x => this.matches(nodeId, x));
      default: throw new Error(`unknown selector ${k}`);
    }
  }

  /** Is constraint c true for assignment a ({suspectId: nodeId})? */
  holds(c, a) {
    const seg = s => this.nodes.get(a[s]).segment;
    switch (c.type) {
      case 'occupied': {
        const count = Object.values(a).filter(h => this.matches(h, c.where)).length;
        if ('exactly' in c) return count === c.exactly;
        return (c.min ?? 1) <= count && count <= (c.max ?? Infinity);
      }
      case 'on': return this.matches(a[c.suspect], c.where);
      case 'not_on': return !this.matches(a[c.suspect], c.where);
      case 'requires_trait': {
        const want = c.value ?? true;
        return Object.entries(a).every(([s, h]) =>
          !this.matches(h, c.where) || this.suspects.get(s).traits?.[c.trait] === want);
      }
      case 'same_segment': return seg(c.suspects[0]) === seg(c.suspects[1]);
      case 'different_segment': return seg(c.suspects[0]) !== seg(c.suspects[1]);
      case 'adjacent': return this.adj.get(a[c.suspects[0]]).has(a[c.suspects[1]]);
      case 'not_adjacent': return !this.adj.get(a[c.suspects[0]]).has(a[c.suspects[1]]);
      case 'distance': {
        const d = this.hops(a[c.suspects[0]], a[c.suspects[1]]), n = c.hops;
        return { eq: d === n, le: d <= n, lt: d < n, ge: d >= n, gt: d > n }[c.op ?? 'eq'];
      }
      case 'not': return !this.holds(c.constraint, a);
      case 'all': return c.constraints.every(x => this.holds(x, a));
      case 'any': return c.constraints.some(x => this.holds(x, a));
      default: throw new Error(`unknown constraint ${c.type}`);
    }
  }

  /** Hosts a suspect may stand on under the port-match and access rules. */
  domain(sid) {
    const s = this.suspects.get(sid);
    return this.hosts.filter(h => {
      const n = this.nodes.get(h);
      if (this.rules.protocol_match !== false && !(n.services ?? []).includes(s.protocol)) return false;
      return canAccess(this.rules.access, n, s);
    });
  }

  /** Suspects positioned to cause the breach in assignment a. */
  breachSuspects(a) {
    const b = this.rules.breach;
    const limit = (b.mode ?? 'only_adjacent') === 'only_adjacent' ? 1 : (b.hops ?? 1);
    return Object.keys(a).filter(s => this.hops(a[s], b.target) <= limit);
  }

  segmentsCovered(a) {
    const used = new Set(Object.values(a).map(h => this.nodes.get(h).segment));
    return [...this.segments].every(s => used.has(s));
  }

  rulesHold(a) {
    if (this.rules.segment_coverage && !this.segmentsCovered(a)) return false;
    return this.breachSuspects(a).length === 1;
  }

  /** Enumerate solutions (up to cap). Pass a subset of clues to test them. */
  solve(clues = this.p.clues, cap = 50) {
    const order = [...this.suspects.keys()].sort((x, y) => this.domain(x).length - this.domain(y).length);
    const doms = new Map(order.map(s => [s, this.domain(s)]));
    const ids = this.p.suspects.map(s => s.id);
    const out = [], a = {}, used = new Set();
    const rec = i => {
      if (i === order.length) {
        if (this.rulesHold(a) && clues.every(c => this.holds(c.constraint, a))) {
          out.push(Object.fromEntries(ids.map(k => [k, a[k]])));
          return out.length >= cap;
        }
        return false;
      }
      const s = order[i];
      for (const h of doms.get(s)) {
        if (used.has(h)) continue;
        a[s] = h; used.add(h);
        const stop = rec(i + 1);
        used.delete(h); delete a[s];
        if (stop) return true;
      }
      return false;
    };
    const capped = rec(0);
    return { solutions: out, capped };
  }

  /** Solutions, culprits, and how many solutions remain without each clue. */
  analyze(cap = 50) {
    const { solutions, capped } = this.solve(this.p.clues, cap);
    const clues = this.p.clues;
    const clueNecessity = clues.map((_, i) => this.solve(clues.filter((__, j) => j !== i), cap).solutions.length);
    return {
      solutions, capped, clueNecessity,
      unique: solutions.length === 1 && !capped,
      culprits: [...new Set(solutions.map(s => this.breachSuspects(s)[0]))],
    };
  }

  /**
   * Which rules and clues a (possibly incomplete) placement breaks.
   * Rules are numbered as the player shows them; clues from 1.
   */
  violations(a) {
    const out = { rules: [], clues: [], complete: false };
    const placed = Object.keys(a).filter(s => a[s]);
    out.complete = placed.length === this.suspects.size;
    const hosts = placed.map(s => a[s]);
    if (new Set(hosts).size !== hosts.length) out.rules.push('one-per-host');
    if (this.rules.protocol_match !== false && placed.some(s => !(this.nodes.get(a[s]).services ?? []).includes(this.suspects.get(s).protocol))) out.rules.push('port-match');
    if (this.rules.access && placed.some(s => !canAccess(this.rules.access, this.nodes.get(a[s]), this.suspects.get(s)))) out.rules.push('access');
    if (!out.complete) return out;
    if (this.rules.segment_coverage && !this.segmentsCovered(a)) out.rules.push('coverage');
    if (this.breachSuspects(a).length !== 1) out.rules.push('breach');
    this.p.clues.forEach((c, i) => { if (!this.holds(c.constraint, a)) out.clues.push(i + 1); });
    return out;
  }
}

/** Knowledge cards in display order: explicit list, else order of first use. */
function cardOrder(puzzle, protocols) {
  if (puzzle.knowledge?.length) return [...puzzle.knowledge];
  const order = [];
  const add = k => { if (k && !order.includes(k)) order.push(k); };
  for (const c of puzzle.clues) (c.knowledge ?? []).forEach(add);
  for (const s of puzzle.suspects) add(protocols[s.protocol]?.knowledge);
  return order;
}

/**
 * A copy of the puzzle ready for the player: port labels, numbered knowledge
 * cards and the solution. Throws if the puzzle is invalid or not unique.
 */
function resolve(puzzle, protocols, knowledge) {
  const errs = validate(puzzle, protocols, knowledge);
  if (errs.length) throw new Error(`${puzzle.id}: ${errs.join('; ')}`);
  const solver = new Solver(puzzle, protocols);
  const an = solver.analyze();
  if (!an.unique) throw new Error(`${puzzle.id}: expected exactly one solution, found ${an.solutions.length}${an.capped ? '+' : ''}`);

  const out = structuredClone(puzzle);
  delete out.$schema;
  for (const n of out.nodes) {
    if (n.display) continue;
    if (n.acl) n.display = `-${n.acl.mode} ${n.acl.owner} ${n.acl.group}`;
    else if (n.classification) n.display = labelText(n.classification);
    else if (n.services?.length) n.display = n.services.map(s => portLabel(protocols[s])).join(' · ');
  }
  const kn = knowledgeTable(puzzle, knowledge);
  const order = cardOrder(puzzle, protocols);
  const num = Object.fromEntries(order.map((k, i) => [k, `K${i + 1}`]));
  out.knowledge_cards = order.map(k => ({ id: k, num: num[k], ...kn[k] }));
  for (const c of out.clues) c.knowledge_nums = (c.knowledge ?? []).filter(k => num[k]).map(k => num[k]);
  const sol = an.solutions[0];
  out.solution = { placement: sol, culprit: solver.breachSuspects(sol)[0] };
  out.analysis = { clue_necessity: an.clueNecessity };
  delete out.extra_knowledge;
  return out;
}

const DATA_NAMES = ['protocols', 'knowledge', 'catalog'];

/**
 * Load scripts in order with <script> tags (which, unlike fetch or modules,
 * also work for pages opened straight from disk). Resolves when all have run.
 */
function loadScripts(urls) {
  return urls.reduce((prev, url) => prev.then(() => new Promise((ok, fail) => {
    const el = document.createElement('script');
    el.src = url;
    el.onload = ok;
    el.onerror = () => fail(new Error(`Couldn't load ${url}`));
    document.head.appendChild(el);
  })), Promise.resolve());
}

const RootCause = {
  CONSTRAINT_TYPES, WHERE_KEYS, BREACH_MODES, portLabel, knowledgeTable, validate, Solver, cardOrder, resolve,
  canAccess, labelText,
  /** Registered puzzles, by id, as written (not resolved). */
  puzzles: {},
  protocols: {},
  knowledge: {},
  /** Puzzle ids listed in puzzles/catalog.js, in no particular order. */
  catalog: [],
  /** Called by each puzzles/<id>.js file. */
  puzzle(p) { RootCause.puzzles[p.id] = p; return p; },
  /** Called by data/*.js and puzzles/catalog.js. */
  data(name, value) {
    if (!DATA_NAMES.includes(name)) throw new Error(`unknown data set "${name}"`);
    RootCause[name] = value;
    return value;
  },
  /** Browser only: load every puzzle in the catalog. `base` is the path to the puzzles/ folder. */
  loadCatalog(base) {
    return loadScripts(RootCause.catalog.map(id => `${base}${encodeURIComponent(id)}.js`));
  },
};
globalThis.RootCause = RootCause;
})();
