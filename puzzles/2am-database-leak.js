RootCause.puzzle({
  "id": "2am-database-leak",
  "title": "The 2 a.m. database leak",
  "difficulty": "intermediate",
  "order": 2,
  "summary": "Six suspects, nine anonymous hosts, three network segments. Identify hosts from their open ports and find who could reach the customer database.",
  "story": "At 2 a.m. the customer database was copied out of the network. Six people were logged into the network, each working from a single host. The hosts are only identified by their open ports. Use security knowledge to work out which host is which, place every suspect, and find out who was positioned to reach the database.",
  "board": {
    "width": 680,
    "height": 500
  },
  "segments": [
    {
      "id": "dmz",
      "label": "Segment 1",
      "name": "DMZ",
      "rect": [
        15,
        160,
        270,
        122
      ],
      "tone": 1
    },
    {
      "id": "lan",
      "label": "Segment 2",
      "name": "Corporate LAN",
      "rect": [
        450,
        130,
        215,
        268
      ],
      "tone": 2
    },
    {
      "id": "srv",
      "label": "Segment 3",
      "name": "Server VLAN",
      "rect": [
        15,
        296,
        400,
        180
      ],
      "tone": 3
    }
  ],
  "nodes": [
    {
      "id": "inet",
      "kind": "infra",
      "label": "Internet",
      "pos": [
        345,
        40
      ],
      "w": 120,
      "h": 36
    },
    {
      "id": "fw",
      "kind": "infra",
      "label": "Firewall",
      "pos": [
        345,
        115
      ],
      "w": 110
    },
    {
      "id": "sw",
      "kind": "infra",
      "label": "Core switch",
      "pos": [
        345,
        215
      ],
      "w": 110
    },
    {
      "id": "db",
      "kind": "target",
      "label": "Customer DB",
      "sub": "Breached",
      "services": [
        "postgres"
      ],
      "pos": [
        345,
        430
      ],
      "w": 110
    },
    {
      "id": "web",
      "label": "Host D",
      "role": "Web server",
      "segment": "dmz",
      "services": [
        "https",
        "ssh"
      ],
      "pos": [
        75,
        225
      ],
      "w": 100
    },
    {
      "id": "vpn",
      "label": "Host G",
      "role": "VPN gateway",
      "segment": "dmz",
      "services": [
        "https",
        "ike",
        "ipsec-nat-t"
      ],
      "display": "443 · UDP 500, 4500",
      "pos": [
        210,
        225
      ],
      "w": 140
    },
    {
      "id": "ws1",
      "label": "Host B",
      "role": "Windows workstation",
      "segment": "lan",
      "services": [
        "rdp",
        "smb"
      ],
      "pos": [
        557,
        180
      ],
      "w": 130
    },
    {
      "id": "ws2",
      "label": "Host H",
      "role": "Linux workstation",
      "segment": "lan",
      "services": [
        "ssh"
      ],
      "pos": [
        557,
        240
      ],
      "w": 130
    },
    {
      "id": "prn",
      "label": "Host A",
      "role": "Network printer",
      "segment": "lan",
      "services": [
        "telnet",
        "raw-print"
      ],
      "pos": [
        557,
        300
      ],
      "w": 130
    },
    {
      "id": "ap",
      "label": "Host F",
      "role": "Wi-Fi access point",
      "segment": "lan",
      "services": [
        "wifi"
      ],
      "display": "802.11 · WPA2",
      "pos": [
        557,
        360
      ],
      "w": 130
    },
    {
      "id": "jump",
      "label": "Host E",
      "role": "Bastion (jump) host",
      "segment": "srv",
      "services": [
        "ssh",
        "rdp"
      ],
      "pos": [
        345,
        336
      ],
      "w": 110
    },
    {
      "id": "dc",
      "label": "Host I",
      "role": "Domain controller",
      "segment": "srv",
      "services": [
        "kerberos",
        "ldap",
        "smb",
        "rdp"
      ],
      "pos": [
        90,
        430
      ],
      "w": 130
    },
    {
      "id": "fs",
      "label": "Host C",
      "role": "File server",
      "segment": "srv",
      "services": [
        "smb"
      ],
      "pos": [
        225,
        430
      ],
      "w": 100
    }
  ],
  "edges": [
    [
      "inet",
      "fw"
    ],
    {
      "from": "fw",
      "to": "web",
      "via": [
        [
          75,
          115
        ]
      ]
    },
    {
      "from": "fw",
      "to": "vpn",
      "via": [
        [
          210,
          115
        ]
      ]
    },
    [
      "fw",
      "sw"
    ],
    [
      "sw",
      "jump"
    ],
    {
      "from": "sw",
      "to": "ws1",
      "via": [
        [
          462,
          215
        ],
        [
          462,
          180
        ]
      ]
    },
    {
      "from": "sw",
      "to": "ws2",
      "via": [
        [
          462,
          215
        ],
        [
          462,
          240
        ]
      ]
    },
    {
      "from": "sw",
      "to": "prn",
      "via": [
        [
          462,
          215
        ],
        [
          462,
          300
        ]
      ]
    },
    {
      "from": "sw",
      "to": "ap",
      "via": [
        [
          462,
          215
        ],
        [
          462,
          360
        ]
      ]
    },
    [
      "jump",
      "db"
    ],
    {
      "from": "jump",
      "to": "dc",
      "via": [
        [
          90,
          336
        ]
      ]
    },
    {
      "from": "jump",
      "to": "fs",
      "via": [
        [
          225,
          336
        ]
      ]
    },
    [
      "dc",
      "fs"
    ],
    {
      "from": "web",
      "to": "db",
      "style": "data",
      "via": [
        [
          75,
          289
        ],
        [
          432,
          289
        ],
        [
          432,
          430
        ]
      ],
      "label": "SQL from web app",
      "label_pos": [
        438,
        424
      ]
    }
  ],
  "suspects": [
    {
      "id": "alice",
      "name": "Alice",
      "role": "Sysadmin",
      "description": "Manages Linux servers from an encrypted command-line shell.",
      "protocol": "ssh",
      "traits": {
        "mfa": true
      }
    },
    {
      "id": "bob",
      "name": "Bob",
      "role": "Helpdesk",
      "description": "Takes over Windows desktops graphically to fix users' problems.",
      "protocol": "rdp",
      "traits": {
        "mfa": false
      }
    },
    {
      "id": "chen",
      "name": "Chen",
      "role": "Contractor",
      "description": "Configures old kit with a terminal tool that sends passwords in cleartext.",
      "protocol": "telnet",
      "traits": {
        "mfa": false
      }
    },
    {
      "id": "dana",
      "name": "Dana",
      "role": "Web developer",
      "description": "Only ever works through a browser, over TLS-encrypted web traffic.",
      "protocol": "https",
      "traits": {
        "mfa": true
      }
    },
    {
      "id": "eve",
      "name": "Eve",
      "role": "Intern",
      "description": "Personal phone with no network cable. It joins the WPA2 network.",
      "protocol": "wifi",
      "traits": {
        "mfa": false
      }
    },
    {
      "id": "farid",
      "name": "Farid",
      "role": "Finance analyst",
      "description": "Opens spreadsheets on Windows network shares (\\\\server\\share).",
      "protocol": "smb",
      "traits": {
        "mfa": true
      }
    }
  ],
  "rules": {
    "protocol_match": true,
    "segment_coverage": true,
    "breach": {
      "target": "db",
      "mode": "only_adjacent"
    }
  },
  "clues": [
    {
      "text": "Exactly one person had a session on the VPN gateway tonight.",
      "knowledge": [
        "ipsec-vpn",
        "port-https"
      ],
      "constraint": {
        "type": "occupied",
        "where": {
          "node": "vpn"
        },
        "exactly": 1
      }
    },
    {
      "text": "Farid never works on a host that offers remote desktop.",
      "knowledge": [
        "port-rdp",
        "port-smb"
      ],
      "constraint": {
        "type": "not_on",
        "suspect": "farid",
        "where": {
          "service": "rdp"
        }
      }
    },
    {
      "text": "Bob was in the same segment as the server that issues Kerberos tickets.",
      "knowledge": [
        "domain-controller"
      ],
      "constraint": {
        "type": "on",
        "suspect": "bob",
        "where": {
          "segment": "srv"
        }
      }
    },
    {
      "text": "The bastion host refuses any login that isn't protected by MFA.",
      "knowledge": [
        "bastion-host",
        "mfa"
      ],
      "constraint": {
        "type": "requires_trait",
        "where": {
          "node": "jump"
        },
        "trait": "mfa",
        "value": true
      }
    },
    {
      "text": "Alice never logs in to anything in the DMZ.",
      "knowledge": [
        "dmz"
      ],
      "constraint": {
        "type": "not_on",
        "suspect": "alice",
        "where": {
          "segment": "dmz"
        }
      }
    }
  ],
  "knowledge": [
    "port-ssh",
    "port-rdp",
    "telnet-cleartext",
    "port-https",
    "port-smb",
    "wifi-wpa",
    "ipsec-vpn",
    "dmz",
    "domain-controller",
    "bastion-host",
    "mfa",
    "port-9100"
  ],
  "explanation": [
    {
      "title": "Map the hosts",
      "text": "Ports identify each host. Host D (443, 22) is a web server. Host G (443, UDP 500 and 4500) is the VPN gateway. Host I (88, 389, 445, 3389) is the domain controller. Host E (22, 3389), the only path from the switch into Segment 3, is the bastion host. Host A (23, 9100) is the printer. Host F is the Wi-Fi access point. Segment 1 sits right behind the firewall and holds the public services, so it's the DMZ.",
      "knowledge": [
        "port-https",
        "ipsec-vpn",
        "domain-controller",
        "bastion-host",
        "port-9100",
        "wifi-wpa",
        "dmz"
      ]
    },
    {
      "title": "Fixed placements",
      "text": "Only Host A has port 23 open, so Chen (Telnet) is on the printer. Eve's phone only has Wi-Fi, so she's on Host F.",
      "knowledge": [
        "telnet-cleartext",
        "wifi-wpa"
      ]
    },
    {
      "title": "Intelligence item 1",
      "text": "Someone must be on the VPN gateway. Of its ports, only 443 matches a suspect's protocol, and only Dana uses HTTPS, so Dana is on Host G.",
      "knowledge": [
        "ipsec-vpn",
        "port-https"
      ]
    },
    {
      "title": "What we know about Farid",
      "text": "Farid needs SMB (445): Hosts B, I or C. Hosts B and I also offer RDP (3389), so Farid is on Host C, the file server.",
      "knowledge": [
        "port-rdp",
        "port-smb"
      ]
    },
    {
      "title": "What we know about Bob",
      "text": "Kerberos tickets come from the domain controller (Host I), which is in Segment 3. Bob uses RDP, so his Segment 3 options are Host E or Host I.",
      "knowledge": [
        "domain-controller"
      ]
    },
    {
      "title": "Intelligence item 2",
      "text": "Host E is the bastion and Bob has no MFA, so Bob is on Host I.",
      "knowledge": [
        "bastion-host",
        "mfa"
      ]
    },
    {
      "title": "What we know about Alice",
      "text": "Alice uses SSH: Hosts D, H or E. Host D is in the DMZ, so she's on Host H or Host E.",
      "knowledge": [
        "dmz"
      ]
    },
    {
      "title": "Breach rule",
      "text": "Only Host D (web server) and Host E (bastion) link directly to the database. Host D is empty, so exactly one suspect must be on Host E, and that can only be Alice.",
      "knowledge": []
    }
  ],
  "verdict": "Alice, on the bastion host with a direct path to the database.",
  "teaching": {
    "objectives": [
      "Match common services to their well-known ports.",
      "Recognise a DMZ, a bastion host and a domain controller on a network diagram.",
      "Explain what MFA is and where it should be enforced.",
      "Spot insecure legacy protocols."
    ],
    "running": [
      "About 25 to 40 minutes, alone or in pairs.",
      "Beginners: give the knowledge cards up front.",
      "Intermediate: hide the facts and let students look up each card's topic.",
      "Debrief with the discussion questions."
    ],
    "questions": [
      "Why is a printer still accepting Telnet a risk, even if nobody \"important\" uses it?",
      "The web server talks straight to the customer DB. What would a safer design look like?",
      "Alice passed MFA on the bastion. What other controls, such as session logging or just-in-time access, could have caught or stopped her?",
      "Bob's account has no MFA but can reach the domain controller over RDP. How serious is that?"
    ]
  }
});
