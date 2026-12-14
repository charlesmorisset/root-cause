RootCause.data('protocols', {
  "ssh":         {"name": "SSH",          "port": 22,   "transport": "tcp", "knowledge": "port-ssh"},
  "telnet":      {"name": "Telnet",       "port": 23,   "transport": "tcp", "knowledge": "telnet-cleartext"},
  "http":        {"name": "HTTP",         "port": 80,   "transport": "tcp", "knowledge": "port-http"},
  "kerberos":    {"name": "Kerberos",     "port": 88,   "transport": "tcp", "knowledge": "domain-controller"},
  "ldap":        {"name": "LDAP",         "port": 389,  "transport": "tcp", "knowledge": "domain-controller"},
  "https":       {"name": "HTTPS",        "port": 443,  "transport": "tcp", "knowledge": "port-https"},
  "smb":         {"name": "SMB",          "port": 445,  "transport": "tcp", "knowledge": "port-smb"},
  "ike":         {"name": "IKE (IPsec)",  "port": 500,  "transport": "udp", "knowledge": "ipsec-vpn"},
  "ipsec-nat-t": {"name": "IPsec NAT-T",  "port": 4500, "transport": "udp", "knowledge": "ipsec-vpn"},
  "rdp":         {"name": "RDP",          "port": 3389, "transport": "tcp", "knowledge": "port-rdp"},
  "postgres":    {"name": "PostgreSQL",   "port": 5432, "transport": "tcp", "knowledge": null},
  "raw-print":   {"name": "Raw printing", "port": 9100, "transport": "tcp", "knowledge": "port-9100"},
  "wifi":        {"name": "Wi-Fi",        "port": null, "transport": "802.11", "knowledge": "wifi-wpa"}
});
