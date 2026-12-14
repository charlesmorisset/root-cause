RootCause.puzzle({
  "id": "friday-ransomware",
  "title": "Who let the ransomware in?",
  "difficulty": "beginner",
  "order": 1,
  "summary": "Four suspects, six hosts, two clues. A two-minute warm-up about common ports.",
  "story": "Friday, 6 p.m.: ransomware encrypts the payroll server. Four people were logged in, each on a different host. The attacker came in through the session of the one person whose host links directly to the payroll server. Who was it?",
  "board": {
    "width": 680,
    "height": 420
  },
  "segments": [],
  "nodes": [
    {
      "id": "inet",
      "kind": "infra",
      "label": "Internet",
      "pos": [
        340,
        36
      ],
      "w": 120,
      "h": 36
    },
    {
      "id": "fw",
      "kind": "infra",
      "label": "Firewall",
      "pos": [
        340,
        104
      ],
      "w": 110
    },
    {
      "id": "sw",
      "kind": "infra",
      "label": "Switch",
      "pos": [
        340,
        172
      ],
      "w": 110
    },
    {
      "id": "pay",
      "kind": "target",
      "label": "Payroll server",
      "sub": "Encrypted",
      "pos": [
        340,
        372
      ],
      "w": 150
    },
    {
      "id": "h1",
      "label": "Host 1",
      "role": "Linux workstation",
      "services": [
        "ssh"
      ],
      "pos": [
        65,
        262
      ],
      "w": 100
    },
    {
      "id": "h2",
      "label": "Host 2",
      "role": "Windows PC",
      "services": [
        "rdp"
      ],
      "pos": [
        175,
        262
      ],
      "w": 100
    },
    {
      "id": "h3",
      "label": "Host 3",
      "role": "Intranet web server",
      "services": [
        "https"
      ],
      "pos": [
        285,
        262
      ],
      "w": 100
    },
    {
      "id": "h4",
      "label": "Host 4",
      "role": "Admin server",
      "services": [
        "ssh",
        "rdp"
      ],
      "pos": [
        395,
        262
      ],
      "w": 100
    },
    {
      "id": "h5",
      "label": "Host 5",
      "role": "Old network switch console",
      "services": [
        "telnet"
      ],
      "pos": [
        505,
        262
      ],
      "w": 100
    },
    {
      "id": "h6",
      "label": "Host 6",
      "role": "Public website",
      "services": [
        "https",
        "http"
      ],
      "pos": [
        615,
        262
      ],
      "w": 100
    }
  ],
  "edges": [
    [
      "inet",
      "fw"
    ],
    [
      "fw",
      "sw"
    ],
    {
      "from": "sw",
      "to": "h1",
      "via": [
        [
          340,
          214
        ],
        [
          65,
          214
        ]
      ]
    },
    {
      "from": "sw",
      "to": "h2",
      "via": [
        [
          340,
          214
        ],
        [
          175,
          214
        ]
      ]
    },
    {
      "from": "sw",
      "to": "h3",
      "via": [
        [
          340,
          214
        ],
        [
          285,
          214
        ]
      ]
    },
    {
      "from": "sw",
      "to": "h4",
      "via": [
        [
          340,
          214
        ],
        [
          395,
          214
        ]
      ]
    },
    {
      "from": "sw",
      "to": "h5",
      "via": [
        [
          340,
          214
        ],
        [
          505,
          214
        ]
      ]
    },
    {
      "from": "sw",
      "to": "h6",
      "via": [
        [
          340,
          214
        ],
        [
          615,
          214
        ]
      ]
    },
    {
      "from": "h3",
      "to": "pay",
      "via": [
        [
          285,
          372
        ]
      ]
    },
    {
      "from": "h4",
      "to": "pay",
      "via": [
        [
          395,
          372
        ]
      ]
    }
  ],
  "suspects": [
    {
      "id": "ana",
      "name": "Ana",
      "role": "Sysadmin",
      "description": "Administers Linux servers through an encrypted command line.",
      "protocol": "ssh",
      "traits": {
        "mfa": true
      }
    },
    {
      "id": "ben",
      "name": "Ben",
      "role": "Helpdesk",
      "description": "Remotely takes over Windows desktops to help colleagues.",
      "protocol": "rdp",
      "traits": {
        "mfa": false
      }
    },
    {
      "id": "cleo",
      "name": "Cleo",
      "role": "Marketing",
      "description": "Lives in the browser, always over a secure connection.",
      "protocol": "https",
      "traits": {
        "mfa": true
      }
    },
    {
      "id": "dev",
      "name": "Dev",
      "role": "Contractor",
      "description": "Still uses an old remote terminal that sends passwords in plain text.",
      "protocol": "telnet",
      "traits": {
        "mfa": false
      }
    }
  ],
  "rules": {
    "protocol_match": true,
    "segment_coverage": false,
    "breach": {
      "target": "pay",
      "mode": "only_adjacent"
    }
  },
  "clues": [
    {
      "text": "Ana never logs in to a machine that offers remote desktop.",
      "knowledge": [
        "port-rdp"
      ],
      "constraint": {
        "type": "not_on",
        "suspect": "ana",
        "where": {
          "service": "rdp"
        }
      }
    },
    {
      "text": "Cleo's host also serves web pages without encryption.",
      "knowledge": [
        "port-http"
      ],
      "constraint": {
        "type": "on",
        "suspect": "cleo",
        "where": {
          "service": "http"
        }
      }
    }
  ],
  "knowledge": [
    "port-ssh",
    "port-rdp",
    "port-https",
    "port-http",
    "telnet-cleartext"
  ],
  "explanation": [
    {
      "title": "Read the ports",
      "text": "22 is SSH, 3389 is RDP, 443 is HTTPS, 80 is plain HTTP and 23 is Telnet. Ana uses SSH, Ben RDP, Cleo HTTPS and Dev Telnet.",
      "knowledge": [
        "port-ssh",
        "port-rdp",
        "port-https",
        "port-http",
        "telnet-cleartext"
      ]
    },
    {
      "title": "Dev",
      "text": "Only Host 5 has port 23 open, so Dev is on Host 5.",
      "knowledge": [
        "telnet-cleartext"
      ]
    },
    {
      "title": "What we know about Ana",
      "text": "Ana needs port 22: Host 1 or Host 4. Host 4 also offers RDP (3389), so Ana is on Host 1.",
      "knowledge": [
        "port-rdp"
      ]
    },
    {
      "title": "What we know about Cleo",
      "text": "Cleo needs 443: Host 3 or Host 6. Only Host 6 also has port 80 open, so Cleo is on Host 6.",
      "knowledge": [
        "port-http"
      ]
    },
    {
      "title": "Breach rule",
      "text": "Hosts 3 and 4 link to the payroll server, and exactly one of them must be occupied. Host 3 is now empty, so someone is on Host 4. Ana is already placed, so it's Ben, over RDP, with no MFA.",
      "knowledge": []
    }
  ],
  "verdict": "Ben, the helpdesk account with RDP and no MFA, on the admin server.",
  "teaching": {
    "objectives": [
      "Recognise the ports for SSH, RDP, HTTPS, HTTP and Telnet.",
      "See why exposed RDP without MFA is a classic ransomware entry point."
    ],
    "running": [
      "Two to five minutes. Works well as a social media teaser or a lesson warm-up."
    ],
    "questions": [
      "Why do ransomware groups love RDP accounts without MFA?",
      "What should replace Dev's Telnet session?"
    ]
  }
});
