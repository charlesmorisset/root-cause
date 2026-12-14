RootCause.puzzle({
  "id": "bank-details",
  "title": "Who changed the bank details?",
  "difficulty": "beginner",
  "order": 3,
  "summary": "Four suspects, six files, two clues. Read Unix file permissions to find who could tamper with the payroll data.",
  "story": "Payday, 7 a.m.: the payroll run has just sent someone's salary to a stranger's bank account. Payroll reads two files from the finance team's shared drive. Overnight, four people were each editing one file on that drive. Read each file's permissions to work out who could edit what, and find who changed the payroll data.",
  "board": { "width": 680, "height": 400 },
  "segments": [
    { "id": "drive", "label": "Shared drive /srv/finance", "rect": [15, 20, 650, 230], "tone": 2 }
  ],
  "nodes": [
    { "id": "pay", "kind": "target", "label": "Payroll run", "sub": "Paid a stranger", "pos": [340, 345], "w": 160 },
    { "id": "minutes", "label": "minutes.docx", "role": "Meeting minutes", "segment": "drive", "acl": { "owner": "tom", "group": "finance", "mode": "r--rw----" }, "pos": [120, 85], "w": 190 },
    { "id": "budget", "label": "budget.xlsx", "role": "Team budget", "segment": "drive", "acl": { "owner": "priya", "group": "finance", "mode": "rw-rw----" }, "pos": [340, 85], "w": 190 },
    { "id": "handbook", "label": "handbook.pdf", "role": "Staff handbook", "segment": "drive", "acl": { "owner": "jo", "group": "hr", "mode": "rw-r--r--" }, "pos": [560, 85], "w": 190 },
    { "id": "salaries", "label": "salaries.csv", "role": "Payroll input: salaries", "segment": "drive", "acl": { "owner": "jo", "group": "payroll", "mode": "rw-r-----" }, "pos": [120, 195], "w": 190 },
    { "id": "rota", "label": "rota.xlsx", "role": "Holiday rota", "segment": "drive", "acl": { "owner": "sam", "group": "interns", "mode": "rw-rw-r--" }, "pos": [340, 195], "w": 190 },
    { "id": "bank", "label": "bank-details.csv", "role": "Payroll input: bank accounts (world-writable)", "segment": "drive", "acl": { "owner": "tom", "group": "payroll", "mode": "rw-rw-rw-" }, "pos": [560, 195], "w": 190 }
  ],
  "edges": [
    { "from": "salaries", "to": "pay", "style": "data", "via": [[120, 345]], "label": "read by payroll", "label_pos": [130, 285] },
    { "from": "bank", "to": "pay", "style": "data", "via": [[560, 345]], "label": "read by payroll", "label_pos": [570, 285] }
  ],
  "suspects": [
    { "id": "tom", "name": "Tom", "role": "Finance manager", "description": "Runs the finance team.", "action": "write", "account": { "user": "tom", "groups": ["finance", "payroll"] } },
    { "id": "priya", "name": "Priya", "role": "Accountant", "description": "Keeps the books balanced.", "action": "write", "account": { "user": "priya", "groups": ["finance"] } },
    { "id": "jo", "name": "Jo", "role": "HR officer", "description": "Handles salaries and staff policies.", "action": "write", "account": { "user": "jo", "groups": ["hr", "payroll"] } },
    { "id": "sam", "name": "Sam", "role": "Intern", "description": "Started on Monday, with the most basic account.", "action": "write", "account": { "user": "sam", "groups": ["interns"] } }
  ],
  "rules": {
    "protocol_match": false,
    "access": { "model": "unix" },
    "breach": { "target": "pay", "mode": "only_adjacent" }
  },
  "clues": [
    {
      "text": "Jo edited a file as its owner.",
      "knowledge": ["unix-permission-classes"],
      "constraint": { "type": "on", "suspect": "jo", "where": { "nodes": ["handbook", "salaries"] } }
    },
    {
      "text": "Exactly two of the four were editing a file that every account on the drive can read.",
      "knowledge": ["unix-permissions"],
      "constraint": { "type": "occupied", "where": { "nodes": ["handbook", "rota", "bank"] }, "exactly": 2 }
    }
  ],
  "knowledge": ["unix-permissions", "unix-permission-classes", "world-writable", "least-privilege"],
  "explanation": [
    {
      "title": "Read the permissions",
      "text": "Each string has three sets: owner, group, others. Only the first set that matches a person applies, so check whether they own the file, then whether they're in its group.",
      "knowledge": ["unix-permissions", "unix-permission-classes"]
    },
    {
      "title": "Who can edit what",
      "text": "Tom: budget.xlsx (finance group, rw-) and bank-details.csv (owner, rw-). Tom owns minutes.docx, but its owner bits are r--, so Tom can't edit it even though the finance group can. Priya: budget.xlsx (owner), minutes.docx (finance group) and bank-details.csv (others, rw-). Jo: handbook.pdf and salaries.csv (owner) and bank-details.csv (payroll group). Sam: rota.xlsx (owner) and bank-details.csv (others).",
      "knowledge": ["unix-permission-classes", "world-writable"]
    },
    {
      "title": "What we know about Jo",
      "text": "Jo owns handbook.pdf and salaries.csv, so Jo is on one of those.",
      "knowledge": ["unix-permission-classes"]
    },
    {
      "title": "If Jo were on salaries.csv",
      "text": "Then nobody else may be on bank-details.csv (breach rule), so Tom is on budget.xlsx, Priya on minutes.docx and Sam on rota.xlsx. Only rota.xlsx of the files everyone can read (r in the last set: handbook.pdf, rota.xlsx, bank-details.csv) is then in use, not two. That contradicts intelligence item 1.",
      "knowledge": ["unix-permissions"]
    },
    {
      "title": "So Jo is on handbook.pdf",
      "text": "salaries.csv is empty, so by the breach rule someone must be on bank-details.csv. With handbook.pdf and bank-details.csv both in use, intelligence item 1 says rota.xlsx is empty, so Sam (who can only edit rota.xlsx or bank-details.csv) is on bank-details.csv. Tom takes budget.xlsx and Priya minutes.docx.",
      "knowledge": []
    }
  ],
  "verdict": "Sam, the intern, through the world-writable bank-details.csv.",
  "teaching": {
    "objectives": [
      "Read a Unix permission string: owner, group and others.",
      "Know that only one of the three sets applies, checked in order.",
      "See why world-writable files break least privilege."
    ],
    "running": [
      "Five to ten minutes. Ask players to write down who can edit each file before reading the clues."
    ],
    "questions": [
      "What permissions should bank-details.csv have? Who should be able to write it?",
      "Tom owns minutes.docx but can't edit it. How could Tom fix that, and should Tom?",
      "Unix permissions are discretionary: the owner decides. What does that mean for a file like bank-details.csv?"
    ]
  }
});
