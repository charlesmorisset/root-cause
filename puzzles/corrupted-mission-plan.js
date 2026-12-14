RootCause.puzzle({
  "id": "corrupted-mission-plan",
  "title": "The corrupted mission plan",
  "difficulty": "intermediate",
  "order": 4,
  "summary": "Six suspects, eight classified systems, five clues. Apply the Bell-LaPadula model to find who corrupted the mission planner.",
  "story": "06:00 at a defence agency: the mission planner has filled the day's orders with nonsense. Overnight it took in data from two Secret systems, the intel reports and the archive. Every system enforces mandatory access control with the Bell-LaPadula model, and six people were each working on a different system: some reading, some writing. Work out where everyone was, and who corrupted the planner's data.",
  "board": { "width": 680, "height": 485 },
  "segments": [
    { "id": "low", "label": "Low-side network", "rect": [15, 15, 650, 120], "tone": 1 },
    { "id": "high", "label": "High-side network", "rect": [15, 155, 650, 210], "tone": 3 }
  ],
  "nodes": [
    { "id": "plan", "kind": "target", "label": "Mission planner", "sub": "Corrupted", "pos": [340, 430], "w": 160 },
    { "id": "web", "label": "Public website", "role": "Public-facing", "segment": "low", "classification": { "level": "unclassified" }, "pos": [120, 80], "w": 180 },
    { "id": "mail", "label": "Staff email", "role": "Internal email", "segment": "low", "classification": { "level": "confidential" }, "pos": [340, 80], "w": 180 },
    { "id": "hr", "label": "Personnel records", "role": "Staff records", "segment": "low", "classification": { "level": "confidential", "categories": ["personnel"] }, "pos": [560, 80], "w": 180 },
    { "id": "sat", "label": "Satellite imagery", "role": "Imagery for operations", "segment": "high", "classification": { "level": "top-secret", "categories": ["ops"] }, "pos": [120, 215], "w": 180 },
    { "id": "keys", "label": "Key management", "role": "Encryption keys", "segment": "high", "classification": { "level": "secret", "categories": ["crypto"] }, "pos": [340, 215], "w": 180 },
    { "id": "comms", "label": "Comms gateway", "role": "Secure communications", "segment": "high", "classification": { "level": "top-secret", "categories": ["crypto", "ops"] }, "pos": [560, 215], "w": 180 },
    { "id": "intel", "label": "Intel reports", "role": "Feeds the planner", "segment": "high", "classification": { "level": "secret", "categories": ["ops"] }, "pos": [120, 310], "w": 180 },
    { "id": "archive", "label": "Archive", "role": "Feeds the planner", "segment": "high", "classification": { "level": "secret" }, "pos": [560, 310], "w": 180 }
  ],
  "edges": [
    { "from": "intel", "to": "plan", "style": "data", "via": [[120, 430]], "label": "feeds the planner", "label_pos": [130, 400] },
    { "from": "archive", "to": "plan", "style": "data", "via": [[560, 430]], "label": "feeds the planner", "label_pos": [570, 400] }
  ],
  "suspects": [
    { "id": "ada", "name": "Ada", "role": "Director", "description": "Signs off the day's orders.", "action": "write", "clearance": { "level": "top-secret", "categories": ["crypto", "ops"] } },
    { "id": "ben", "name": "Ben", "role": "Analyst", "description": "Reads widely to spot trends.", "action": "read", "clearance": { "level": "secret", "categories": ["ops"] } },
    { "id": "cy", "name": "Cy", "role": "Cryptographer", "description": "Looks after the agency's encryption.", "action": "read", "clearance": { "level": "top-secret", "categories": ["crypto"] } },
    { "id": "dee", "name": "Dee", "role": "HR clerk", "description": "Keeps staff records up to date.", "action": "read", "clearance": { "level": "confidential", "categories": ["personnel"] } },
    { "id": "eli", "name": "Eli", "role": "Contractor", "description": "Brought in to tidy up old data.", "action": "write", "clearance": { "level": "unclassified" } },
    { "id": "fay", "name": "Fay", "role": "Ops officer", "description": "Files reports from the field.", "action": "write", "clearance": { "level": "secret", "categories": ["ops"] } }
  ],
  "rules": {
    "protocol_match": false,
    "access": { "model": "mls", "levels": ["unclassified", "confidential", "secret", "top-secret"] },
    "breach": { "target": "plan", "mode": "only_adjacent" }
  },
  "clues": [
    {
      "text": "Fay wrote something that, under the policy, Fay can't read back.",
      "knowledge": ["blp-no-read-up", "blp-no-write-down"],
      "constraint": { "type": "not_on", "suspect": "fay", "where": { "node": "intel" } }
    },
    {
      "text": "Eli wrote to a system whose label has no categories.",
      "knowledge": ["mls-categories"],
      "constraint": { "type": "on", "suspect": "eli", "where": { "nodes": ["web", "mail", "archive"] } }
    },
    {
      "text": "Ben was reading something classified exactly two levels below Ben's clearance.",
      "knowledge": ["mls-levels"],
      "constraint": { "type": "on", "suspect": "ben", "where": { "nodes": ["mail", "hr"] } }
    },
    {
      "text": "What Cy was reading needs a category in the reader's clearance, not just a high enough level.",
      "knowledge": ["mls-categories"],
      "constraint": { "type": "not_on", "suspect": "cy", "where": { "nodes": ["web", "mail", "archive"] } }
    },
    {
      "text": "Dee was reading something at exactly Dee's own clearance level.",
      "knowledge": ["mls-levels"],
      "constraint": { "type": "on", "suspect": "dee", "where": { "nodes": ["mail", "hr"] } }
    }
  ],
  "knowledge": ["mls-levels", "mls-categories", "blp-no-read-up", "blp-no-write-down", "blp-integrity"],
  "explanation": [
    {
      "title": "Ada",
      "text": "Ada (Top Secret {CRYPTO, OPS}) was writing. No write down means the system's label must dominate Ada's clearance, and only the comms gateway (Top Secret {CRYPTO, OPS}) does. Ada is on the comms gateway.",
      "knowledge": ["blp-no-write-down", "mls-categories"]
    },
    {
      "title": "What we know about Fay",
      "text": "Fay (Secret {OPS}) was writing, so Fay needs a label that dominates Secret {OPS}: intel reports, satellite imagery or the comms gateway, which Ada has taken. Fay can read back only what is labelled exactly Secret {OPS}, which is intel reports. So Fay is on satellite imagery.",
      "knowledge": ["blp-no-read-up", "blp-no-write-down"]
    },
    {
      "title": "What we know about Ben",
      "text": "Ben (Secret {OPS}) was reading, so no read up. Two levels below Secret is Confidential: staff email or personnel records. Ben lacks the PERSONNEL category, so Ben is on staff email.",
      "knowledge": ["mls-levels", "blp-no-read-up"]
    },
    {
      "title": "What we know about Cy",
      "text": "Cy (Top Secret {CRYPTO}) can read the public website, staff email, key management and the archive, but not anything carrying OPS. Only key management needs a category, so Cy is on key management.",
      "knowledge": ["mls-categories"]
    },
    {
      "title": "What we know about Dee",
      "text": "Dee (Confidential {PERSONNEL}) can read the public website, staff email and personnel records. At exactly Confidential, with staff email taken, Dee is on personnel records.",
      "knowledge": ["mls-levels"]
    },
    {
      "title": "Eli and the breach rule",
      "text": "Eli has no clearance but was writing, and Bell-LaPadula lets anyone write up. What we know about Eli leaves the public website and the archive (staff email is taken). Intel reports is empty, so by the breach rule someone must be on the archive, and the only one left is Eli. Eli wrote junk into Secret data that Eli can't even read.",
      "knowledge": ["blp-integrity"]
    }
  ],
  "verdict": "Eli, the uncleared contractor, writing up into the Secret archive.",
  "teaching": {
    "objectives": [
      "Compare security labels with levels and categories (dominance).",
      "Apply Bell-LaPadula's no read up and no write down rules.",
      "See that Bell-LaPadula protects confidentiality, not integrity."
    ],
    "running": [
      "Fifteen to twenty minutes. Start by listing, for each person, every system they may use, before reading the clues.",
      "Pairs work well: one checks reading rules, the other writing rules."
    ],
    "questions": [
      "Why can the Director only write to one system? Is that practical, and how do real systems cope?",
      "Which model would have stopped Eli, and what would it have blocked instead?",
      "Should the archive accept writes from uncleared accounts at all? What other control would help?"
    ]
  }
});
