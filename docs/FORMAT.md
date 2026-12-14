# Puzzle format

Each puzzle is one file in `puzzles/`, `<id>.js`, holding a single call: `RootCause.puzzle({ ... })`. Inside the call is a JSON object (JavaScript comments are allowed too). Because it is a script rather than a `.json` file, browsers can load it from a page opened straight from disk. Each puzzle also has a page, `<id>.html`, and its id is listed in `puzzles/catalog.js`. The node and segment vocabulary below talks about networks, but nothing in the solver is network-specific: a node can be a substation, a PLC, a cloud service or a person's phone, and a segment any zone of a larger system. The file name should match its `id`.
Shared facts live in `data/`:

- `data/protocols.js` maps a protocol id (`ssh`, `rdp`, `smb`…) to its name, port and transport, plus the knowledge card that explains it.
- `data/knowledge.js` holds the knowledge cards (`title`, `fact`, `why`). Puzzles refer to cards by id, so a fact is written once and reused everywhere.

`schema/puzzle.schema.json` describes the puzzle object as a JSON Schema. The puzzle lab shows a puzzle as plain JSON, which you can paste back between `RootCause.puzzle(` and `);`.

## Top level

| Field | Required | Meaning |
|---|---|---|
| `id` | yes | Short slug, used in the URL (`…/#friday-ransomware`). |
| `title`, `summary`, `story` | yes | Shown on the list page and above the board. |
| `difficulty` | no | Free text, for example `beginner`, `intermediate`. |
| `order` | no | Sort position on the list page (lower first). |
| `board` | yes | `{ "width": 680, "height": 500 }`, the drawing area for node positions. |
| `segments` | no | Network zones (see below). Can be an empty list. |
| `nodes` | yes | Every box on the map. |
| `edges` | yes | Network links. Adjacency and hop distance come from these. |
| `suspects` | yes | The people to place. |
| `rules` | yes | Which standard rules apply. |
| `clues` | yes | Clue text plus a machine-checkable constraint. |
| `knowledge` | no | Ordered list of card ids to show (numbered K1, K2…). If you leave it out, it's built from the clues and the suspects' protocols. |
| `extra_knowledge` | no | Cards that only this puzzle needs, in the same shape as `data/knowledge.js`. |
| `explanation` | no | Answer-key steps: `{ "title", "text", "knowledge": [ids] }`. |
| `verdict` | no | One-line answer shown at the end of the answer key. |
| `terms` | no | What the board's places are called, for example `{ "host": "file", "hosts": "files", "map": "Map of files" }`. Defaults: `file` for the Unix access model, `system` for the MLS model, `host` otherwise. |
| `teaching` | no | `{ "objectives": [], "running": [], "questions": [] }`. |
| `solution` | generated | Optional. Written by `root-cause solve --write` (the player works it out itself). Don't edit it by hand. |

## Segments

```json
{ "id": "dmz", "label": "Segment 1", "name": "DMZ", "rect": [15, 160, 270, 122], "tone": 1 }
```

`label` is what players see. `name` is the real identity, which you can keep hidden so players have to work it out. `rect` is `[x, y, width, height]` on the board. `tone` (1–3) picks the background colour.

## Nodes

```json
{ "id": "vpn", "label": "Host G", "role": "VPN gateway", "segment": "dmz",
  "services": ["https", "ike", "ipsec-nat-t"], "pos": [210, 225], "w": 140 }
```

- `kind` is `host` (default; suspects can stand here), `infra` (internet, firewall, switch: never occupied) or `target` (the breached asset: never occupied).
- `services` are protocol ids from `data/protocols.js`. The board shows their ports automatically. To show something else, set `display`, for example `"802.11 · WPA2"`.
- `role` is the hidden truth, shown only in the answer key.
- `pos` is the centre of the box. `w` and `h` are optional sizes.
- `occupiable` overrides the default from `kind`.
- A target can have a `sub` line, such as `"Breached"`.

## Edges

Write an edge either as `["a", "b"]`, or as an object for more control:

```json
{ "from": "sw", "to": "ws1", "via": [[462, 215], [462, 180]] }
{ "from": "web", "to": "db", "style": "data", "label": "SQL from web app", "label_pos": [438, 424] }
```

`via` adds bend points for drawing. `style: "data"` draws a dashed application-level link. Every edge counts as a direct link for the rules.

## Suspects

```json
{ "id": "bob", "name": "Bob", "role": "Helpdesk",
  "description": "Takes over Windows desktops graphically to fix users' problems.",
  "protocol": "rdp", "traits": { "mfa": false } }
```

Describe the protocol indirectly in `description`, so players need to know the fact. `traits` is free-form: any key can be used by `requires_trait` clues. The player shows `mfa` if it's present.

## Rules

```json
"rules": {
  "protocol_match": true,
  "segment_coverage": true,
  "breach": { "target": "db", "mode": "only_adjacent" }
}
```

- `protocol_match`: a suspect can only stand on a host whose `services` include their `protocol`. Set it to `false` for puzzles that aren't about ports; suspects then need no `protocol`.
- `access` (optional): an access-control rule, described below.
- `segment_coverage`: every segment holds at least one suspect.
- `breach.mode`:
  - `only_adjacent`: exactly one suspect is on a node directly linked to the target, and that suspect is the culprit.
  - `only_within`: the same, but within `hops` links.
- One suspect per host always applies.

## Access control

Puzzles about access control set `rules.access` and give every suspect an `action`, `"read"` or `"write"`: what they were doing on the host they stand on. A suspect can only stand where the model lets them do that. The board shows each host's permissions or label automatically, and each suspect's card shows their action and account or clearance.

**Unix permissions** (`"access": { "model": "unix" }`):

```json
{ "id": "bank", "label": "bank-details.csv", "acl": { "owner": "tom", "group": "payroll", "mode": "rw-rw-rw-" }, "pos": [560, 195] }
{ "id": "sam", "name": "Sam", "role": "Intern", "description": "…", "action": "write", "account": { "user": "sam", "groups": ["interns"] } }
```

The owner gets the first three characters of `mode`, otherwise a member of `group` gets the middle three, otherwise everyone else gets the last three. Only that one set is checked, as in Unix. Read needs `r`, write needs `w`.

**Multi-level security, Bell-LaPadula** (`"access": { "model": "mls", "levels": ["unclassified", "confidential", "secret", "top-secret"] }`, lowest level first):

```json
{ "id": "intel", "label": "Intel reports", "classification": { "level": "secret", "categories": ["ops"] }, "pos": [120, 310] }
{ "id": "ben", "name": "Ben", "role": "Analyst", "description": "…", "action": "read", "clearance": { "level": "secret", "categories": ["ops"] } }
```

A label dominates another when its level is at least as high and it has all of the other's categories. Reading needs the clearance to dominate the classification (no read up). Writing needs the classification to dominate the clearance (no write down).

## Clues and constraints

```json
{ "text": "The bastion host refuses any login that isn't protected by MFA.",
  "knowledge": ["bastion-host", "mfa"],
  "constraint": { "type": "requires_trait", "where": { "node": "jump" }, "trait": "mfa", "value": true } }
```

`text` is what players read. `constraint` is what the solver checks. Keep them saying the same thing.

Players see each clue where it belongs. A clue about one suspect (an `on` or `not_on` constraint) appears on that suspect's card, under "What we know". Every other clue appears in an "Additional intelligence" box under the suspects, numbered from 1. Set `"about": "<suspect id>"` on a clue to put it on a particular card, or `"about": null` to put it in the box. Refer to clues the same way in the `explanation`, for example "What we know about Jo" or "Intelligence item 1".

### Constraint types

| `type` | Fields | True when |
|---|---|---|
| `occupied` | `where`, plus `exactly`, or `min` / `max` (default min 1) | The number of suspects on matching hosts is in range. |
| `on` | `suspect`, `where` | The suspect's host matches. |
| `not_on` | `suspect`, `where` | The suspect's host doesn't match. |
| `requires_trait` | `where`, `trait`, `value` (default true) | Everyone on a matching host has that trait value. |
| `same_segment` / `different_segment` | `suspects: [a, b]` | Both suspects are in the same segment (or in different ones). |
| `adjacent` / `not_adjacent` | `suspects: [a, b]` | The two suspects' hosts share an edge (or don't). |
| `distance` | `suspects: [a, b]`, `op` (`eq`, `le`, `lt`, `ge`, `gt`), `hops` | The hop count between their hosts compares as stated. Hops count every node, switches included. |
| `not` | `constraint` | The inner constraint is false. |
| `all` / `any` | `constraints: [...]` | All of them hold, or at least one does. |

### `where` selectors (pick one key)

| Selector | Matches |
|---|---|
| `{ "node": "jump" }` | That node. |
| `{ "nodes": ["a", "b"] }` | Any of these nodes. |
| `{ "segment": "dmz" }` | Nodes in a segment. |
| `{ "service": "rdp" }` | Nodes offering a protocol. |
| `{ "adjacent_to": "db" }` | Nodes directly linked to a node. |
| `{ "kind": "host" }` | Nodes of a kind. |
| `{ "not": {…} }`, `{ "all": [ … ] }`, `{ "any": [ … ] }` | Combinations of the above. |

## Quality bar (enforced by `npm run validate` and CI)

1. Every reference (node, segment, protocol, suspect, knowledge card) exists.
2. There is exactly one solution.
3. Every clue is needed: removing any one gives more than one solution. Use `node bin/root-cause.js validate --allow-redundant` while drafting, or the puzzle lab page on the site.
