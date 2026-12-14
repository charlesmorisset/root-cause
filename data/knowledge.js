RootCause.data('knowledge', {
  "port-ssh": {
    "title": "SSH uses TCP 22",
    "fact": "Secure Shell gives an encrypted remote command line. It is the standard way to administer Linux and network devices.",
    "why": "Replaces Telnet. Protect it with keys and MFA rather than passwords alone."
  },
  "port-rdp": {
    "title": "RDP uses TCP 3389",
    "fact": "Remote Desktop Protocol gives a graphical remote session on Windows machines.",
    "why": "Exposed RDP is one of the most common ransomware entry points."
  },
  "telnet-cleartext": {
    "title": "Telnet uses TCP 23 and is cleartext",
    "fact": "Telnet sends everything, including usernames and passwords, unencrypted. Anyone sniffing the network can read them.",
    "why": "Disable it and use SSH. Legacy devices like printers often still have it on."
  },
  "port-https": {
    "title": "HTTPS uses TCP 443",
    "fact": "HTTPS is HTTP carried inside TLS encryption. Web servers and browser-based portals listen on 443.",
    "why": "The padlock protects data in transit, not a vulnerable web app behind it."
  },
  "port-http": {
    "title": "Plain HTTP uses TCP 80",
    "fact": "Port 80 serves web pages without encryption. Anything sent over it, including logins and cookies, can be read or changed in transit.",
    "why": "Sites should redirect port 80 to HTTPS on 443 and never accept logins over plain HTTP."
  },
  "port-smb": {
    "title": "SMB uses TCP 445",
    "fact": "Server Message Block is Windows file and printer sharing, the protocol behind \\\\server\\share paths.",
    "why": "SMB should never be reachable from the internet (remember WannaCry)."
  },
  "wifi-wpa": {
    "title": "Wi-Fi is IEEE 802.11, secured with WPA2 or WPA3",
    "fact": "A device with no cable joins the network through a wireless access point. WPA2 and WPA3 encrypt that wireless link.",
    "why": "Personal (BYOD) devices belong on a separate guest or BYOD network."
  },
  "ipsec-vpn": {
    "title": "IPsec VPNs use UDP 500 and 4500",
    "fact": "IKE negotiates IPsec keys on UDP 500, and NAT traversal moves traffic to UDP 4500. A host with these open is a VPN gateway. Many gateways also serve a web (SSL VPN) portal on 443.",
    "why": "The VPN gateway is a high-value target and must be patched quickly."
  },
  "dmz": {
    "title": "A DMZ holds internet-facing services",
    "fact": "The DMZ (demilitarised zone) is a perimeter segment behind the firewall that hosts public services such as web servers and VPN gateways, kept apart from the internal network.",
    "why": "If a public server is compromised, the attacker shouldn't land directly inside the LAN."
  },
  "domain-controller": {
    "title": "Kerberos (88) and LDAP (389) mean a domain controller",
    "fact": "In Active Directory, the domain controller authenticates users, issues Kerberos tickets on port 88 and answers directory (LDAP) queries on 389.",
    "why": "Whoever controls the domain controller controls the whole Windows domain."
  },
  "bastion-host": {
    "title": "A bastion (jump) host is the gateway to protected servers",
    "fact": "Admins first connect to one hardened bastion host, then reach the servers from there. It sits between the general network and the server segment.",
    "why": "Concentrates control in one place, where MFA, logging and session recording are enforced."
  },
  "mfa": {
    "title": "MFA needs two or more different factors",
    "fact": "Multi-factor authentication combines something you know (password), have (token, phone) or are (biometric). A password-only account has no MFA.",
    "why": "MFA blocks most attacks that rely on stolen passwords."
  },
  "port-9100": {
    "title": "Port 9100 is raw network printing",
    "fact": "TCP 9100 (often called JetDirect or raw printing) sends print jobs straight to a network printer.",
    "why": "Printers are networked computers too, and are often forgotten in patching."
  }
});
