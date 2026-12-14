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
  },
  "unix-permissions": {
    "title": "Reading Unix permissions",
    "fact": "ls -l shows permissions such as -rw-r-----. The first character is the type (- for a file). Then come three sets of three: for the file's owner, for its group, and for everyone else (others). In each set, r means read, w means write and x means execute; - means not allowed.",
    "why": "Reading these ten characters tells you exactly who can see or change a file."
  },
  "unix-permission-classes": {
    "title": "Only one set of Unix permissions applies",
    "fact": "Unix checks whether you own the file first, then whether you are in its group, and uses only the first set that matches. An owner with r-- can't write the file, even if its group has rw-. (The root account bypasses these checks.)",
    "why": "This rule surprises people, and leads to access that is both too much and too little."
  },
  "world-writable": {
    "title": "World-writable files",
    "fact": "A file whose last set of permissions includes w, such as -rw-rw-rw- (octal 666), can be changed by every account on the system.",
    "why": "Sensitive data should never be world-writable: anyone, including a new joiner or a compromised account, can tamper with it."
  },
  "least-privilege": {
    "title": "Least privilege",
    "fact": "Each account should get only the access its job needs, and no more.",
    "why": "It limits the damage from mistakes, insiders and stolen passwords."
  },
  "mls-levels": {
    "title": "Classification levels",
    "fact": "Multi-level security schemes order their labels. A classic order, lowest first, is Unclassified, Confidential, Secret, Top Secret. People get a clearance and data gets a classification on the same scale.",
    "why": "Mandatory access control compares the two labels to decide each request."
  },
  "mls-categories": {
    "title": "Categories enforce need-to-know",
    "fact": "A label can also carry categories (compartments), such as {CRYPTO}. Label A dominates label B when A's level is at least B's and A has every category in B. Top Secret {OPS} does not dominate Secret {CRYPTO}.",
    "why": "A high clearance alone isn't enough: you also need to be in the right compartment."
  },
  "blp-no-read-up": {
    "title": "Bell-LaPadula: no read up",
    "fact": "Under the Bell-LaPadula model's simple security property, a subject may read an object only if the subject's clearance dominates the object's classification.",
    "why": "This stops people reading data above their clearance or outside their compartments."
  },
  "blp-no-write-down": {
    "title": "Bell-LaPadula: no write down",
    "fact": "Under Bell-LaPadula's *-property (star property), a subject may write to an object only if the object's classification dominates the subject's clearance. You may write at your level or above, never below. To both read and write an object, the two labels must be equal.",
    "why": "It stops secrets leaking downwards, for example by pasting Secret data into an Unclassified file."
  },
  "blp-integrity": {
    "title": "Bell-LaPadula protects confidentiality, not integrity",
    "fact": "Bell-LaPadula allows writing up, so someone with low or no clearance may write to highly classified data, even if they can't read it. The Biba model protects integrity instead, with the opposite rules: no read down, no write up.",
    "why": "A system that only prevents leaks can still be corrupted from below."
  }
});
