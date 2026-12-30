const PASS_THRESHOLD = 90;

const CAREER_TRACKS = [
  { id: "all", label: "All tracks", sectors: ["fundamentals", "network", "crypto", "webapp", "cloud", "redteam", "blueteam", "aisec"] },
  { id: "soc", label: "SOC Analyst", sectors: ["fundamentals", "network", "cloud", "blueteam", "aisec"] },
  { id: "red", label: "Penetration Tester", sectors: ["fundamentals", "network", "crypto", "webapp", "redteam"] },
  { id: "appsec", label: "Cloud & AppSec", sectors: ["fundamentals", "network", "crypto", "webapp", "cloud"] },
  { id: "ai", label: "AI Security", sectors: ["fundamentals", "crypto", "webapp", "cloud", "aisec"] }
];

// 8-Sector Dependency Tree Connections
const TREE_EDGES = [
  ["fundamentals", "network"],
  ["fundamentals", "crypto"],
  ["fundamentals", "webapp"],
  ["network", "redteam"],
  ["network", "blueteam"],
  ["crypto", "webapp"],
  ["crypto", "cloud"],
  ["webapp", "redteam"],
  ["webapp", "aisec"],
  ["cloud", "blueteam"],
  ["cloud", "aisec"],
  ["redteam", "aisec"]
];

const SECTORS = [
  {
    id: "fundamentals",
    code: "01",
    title: "Fundamentals & Linux",
    shortTitle: "Fundamentals",
    desc: "Security architecture, risk quantification, Linux internals, permissions, and shell automation.",
    pos: { x: 50, y: 15 },
    steps: [
      {
        id: "fund-1",
        title: "CIA Triad, Risk & Security Models",
        level: "Foundation",
        minutes: 25,
        note: "Security engineering balances Confidentiality (authorized read), Integrity (tamper-evidence and authenticity), and Availability (resilience under fault or attack). Risk is evaluated from Threat × Vulnerability × Impact, guided by Defense-in-Depth, Zero Trust, and Least Privilege.",
        example: "A modern banking API enforces TLS 1.3 for Confidentiality, cryptographic signatures/checksums so transfer amounts cannot be altered for Integrity, and multi-region failover with rate limits to preserve Availability during a DDoS.",
        takeaways: [
          "Risk reduction prioritizes high-impact, easily exploited exposures first.",
          "Zero Trust verifies every request explicitly rather than trusting network location.",
          "Defense-in-Depth assumes any single layer can fail and bounds the blast radius."
        ],
        commands: [
          { label: "Check listening sockets", cmd: "ss -tulpn" },
          { label: "Verify file SHA-256 hash", cmd: "sha256sum release.tar.gz" }
        ],
        lab: { name: "TryHackMe Pre-Security", url: "https://tryhackme.com/path/outline/presecurity" },
        videos: [
          { id: "f1-v1", title: "The CIA Triad - CompTIA Security+ SY0-801 V8 - 1.1", creator: "Professor Messer", duration: "5:04", published: "Late 2026", url: "https://www.youtube.com/watch?v=dtxmcv1lBKk" },
          { id: "f1-v2", title: "How I Would Learn Cyber Security in 2026 (Beginner Roadmap)", creator: "Cyber with Ben", duration: "13:40", published: "2026", url: "https://www.youtube.com/watch?v=7Asl-6huiok" }
        ],
        questions: [
          { topic: "CIA Triad", q: "Which pillar is violated when an attacker alters a wire transfer from $100 to $10,000 in transit?", opts: ["Confidentiality", "Integrity", "Availability", "Non-repudiation"], ans: 1, exp: "Integrity ensures data is not modified without authorization." },
          { topic: "CIA Triad", q: "Ransomware encrypts a hospital database, locking doctors out of records. Which pillar is primarily hit?", opts: ["Availability", "Confidentiality only", "Authentication", "Steganography"], ans: 0, exp: "Blocking legitimate access directly breaks Availability." },
          { topic: "Risk", q: "An unpatched web server exposed to the internet is a:", opts: ["Threat Actor", "Vulnerability", "Countermeasure", "Asset"], ans: 1, exp: "A vulnerability is a weakness that a threat can exploit." },
          { topic: "Defense-in-Depth", q: "Combining a firewall, MFA, EDR, and network segmentation illustrates:", opts: ["Security through obscurity", "Single point of failure", "Defense-in-Depth", "Implicit trust"], ans: 2, exp: "Defense-in-Depth layers independent security controls." },
          { topic: "Least Privilege", q: "Giving an intern read-only log access instead of root enforces:", opts: ["Principle of Least Privilege", "Availability", "Non-repudiation", "Hashing"], ans: 0, exp: "Users only receive the minimum permissions needed." }
        ]
      },
      {
        id: "fund-2",
        title: "Linux Filesystem, Permissions & SUID",
        level: "Foundation",
        minutes: 40,
        note: "Linux underpins cloud workloads and security tooling. POSIX permissions encode read (4), write (2), and execute (1) for owner, group, and others. Special bits—SUID, SGID, and sticky bit—alter execution privileges and deletion rules. Inspecting processes, logs, and capabilities is essential for both defense and privilege escalation audits.",
        example: "If an administrator accidentally sets the SUID bit on '/usr/bin/vim' owned by root, any low-privilege user can spawn a root shell from inside vim—a textbook Linux privilege escalation misconfiguration.",
        takeaways: [
          "Audit SUID binaries and Linux capabilities regularly to eliminate unintended root paths.",
          "Password hashes live in /etc/shadow (root-only), not /etc/passwd.",
          "Use journalctl and /var/log/auth.log to investigate authentication anomalies."
        ],
        commands: [
          { label: "Find all SUID binaries", cmd: "find / -perm -4000 -type f 2>/dev/null" },
          { label: "Inspect Linux capabilities", cmd: "getcap -r / 2>/dev/null" },
          { label: "Search secret strings recursively", cmd: "grep -rnI 'API_KEY' /var/www" }
        ],
        lab: { name: "OverTheWire Bandit", url: "https://overthewire.org/wargames/bandit/" },
        videos: [
          { id: "f2-v1", title: "Linux for Hackers Full Course (12+ Hours)", creator: "ACW360", duration: "11:52:22", published: "Late 2026", url: "https://www.youtube.com/watch?v=t52LdPDBk1U" },
          { id: "f2-v2", title: "Linux File Permissions: chmod, umask & ACLs Explained", creator: "WhiteboardDoodles", duration: "17:47", published: "2026", url: "https://www.youtube.com/watch?v=o_2aXxEqtao" }
        ],
        questions: [
          { topic: "Permissions", q: "What does 'chmod 750 script.sh' grant?", opts: ["rwx owner, r-x group, none others", "rwx everyone", "rw- owner, r-- group, r-- others", "r-x owner, rwx group, none others"], ans: 0, exp: "7=rwx (4+2+1), 5=r-x (4+1), 0=---." },
          { topic: "Filesystem", q: "Where are hashed local user passwords stored on modern Linux?", opts: ["/etc/passwd", "/etc/shadow", "/var/log/auth", "/root/hashes"], ans: 1, exp: "/etc/shadow stores password hashes, readable only by root." },
          { topic: "Special Bits", q: "A root-owned binary with '-rwsr-xr-x' has which special bit?", opts: ["Sticky Bit", "SGID", "SUID", "Immutable"], ans: 2, exp: "'s' in owner execute slot = SUID (runs with root's EUID)." },
          { topic: "Processes", q: "Which command shows all running processes with full arguments?", opts: ["ls -la", "ps aux", "df -h", "cat /etc/hosts"], ans: 1, exp: "'ps aux' lists all running processes and their commands." },
          { topic: "CLI Piping", q: "Search recursively for 'API_KEY' in /var/www ignoring case:", opts: ["grep -ri 'API_KEY' /var/www", "find 'API_KEY' /var/www", "chmod -R API_KEY /var/www", "sed /var/www API_KEY"], ans: 0, exp: "-r searches recursively; -i ignores case." },
          { topic: "Filesystem", q: "Which directory holds dynamic system and auth logs?", opts: ["/bin", "/dev", "/var/log", "/boot"], ans: 2, exp: "/var/log stores system, web, and authentication logs." },
          { topic: "Permissions", q: "Which numeric value represents read + write without execute?", opts: ["5", "6", "7", "4"], ans: 1, exp: "Read (4) + Write (2) = 6." }
        ]
      },
      {
        id: "fund-3",
        title: "Bash Scripting & Automation",
        level: "Foundation",
        minutes: 30,
        note: "Automate reconnaissance, log triage, and validation safely using strict mode (set -euo pipefail), quoted variables, loops, exit codes ($?), pipelines, and stream redirection (>, >>, 2>/dev/null).",
        example: "A concise Bash pipeline parses Nginx access logs, aggregates HTTP 401/404 bursts by IP with awk/sort/uniq, and flags automated directory scanners in seconds.",
        takeaways: [
          "Always double-quote variable expansions (\"$var\") to prevent word splitting and injection.",
          "FD 0 is stdin, FD 1 is stdout, FD 2 is stderr.",
          "Use 'set -euo pipefail' so automation fails fast instead of silently continuing."
        ],
        commands: [
          { label: "Top 10 client IPs in access log", cmd: "awk '{print $1}' access.log | sort | uniq -c | sort -nr | head -10" },
          { label: "Strict safe Bash header", cmd: "#!/usr/bin/env bash\nset -euo pipefail" }
        ],
        lab: { name: "SadServers Linux Labs", url: "https://sadservers.com/" },
        videos: [
          { id: "f3-v1", title: "Complete Shell Scripting Course Step-by-Step (Bash)", creator: "WsCube Cyber Security", duration: "3:29:33", published: "2025", url: "https://www.youtube.com/watch?v=UpmAN6TNUB0" },
          { id: "f3-v2", title: "The Complete Bash Scripting Course", creator: "You Suck at Programming", duration: "7:21:54", published: "2025", url: "https://www.youtube.com/watch?v=Sx9zG7wa4FA" }
        ],
        questions: [
          { topic: "Redirection", q: "What does '2>/dev/null' do?", opts: ["Saves to null.txt", "Discards standard error (stderr)", "Redirects stdin", "Runs as root"], ans: 1, exp: "FD 2 is stderr; /dev/null discards it." },
          { topic: "Variables", q: "What does '$?' hold right after a command runs?", opts: ["PID", "Exit status of the last command", "Arg count", "Username"], ans: 1, exp: "0 = success; non-zero = error." },
          { topic: "Syntax", q: "Purpose of '#!/bin/bash' on line 1:", opts: ["Normal comment", "Shebang specifying the interpreter", "Grants execute bit", "Imports math"], ans: 1, exp: "Tells the OS which interpreter runs the script." },
          { topic: "Loops", q: "Correct syntax to loop over IPs in targets.txt:", opts: ["for ip in $(cat targets.txt); do ... done", "loop ip targets.txt", "foreach (ip) {}", "while targets.txt"], ans: 0, exp: "$(cat ...) feeds each token into the for loop." },
          { topic: "Redirection", q: "Difference between '>' and '>>':", opts: ["'>' appends, '>>' overwrites", "'>' overwrites, '>>' appends", "Both overwrite", "No difference"], ans: 1, exp: "'>' truncates/overwrites; '>>' appends." }
        ]
      }
    ]
  },

  {
    id: "network",
    code: "02",
    title: "Network Security",
    shortTitle: "Networking",
    desc: "OSI/TCP-IP internals, subnetting, packet forensics, firewalls, DNS security, and Zero Trust architecture.",
    pos: { x: 16, y: 45 },
    steps: [
      {
        id: "net-1",
        title: "OSI Model, TCP/IP & Subnetting",
        level: "Foundation",
        minutes: 45,
        note: "Traffic traverses 7 logical OSI layers. TCP ensures ordered, reliable streams via the 3-way handshake (SYN, SYN-ACK, ACK); UDP favors low overhead for DNS, DHCP, and QUIC/HTTP-3. CIDR notation partitions networks into precisely sized broadcast domains for segmentation.",
        example: "Opening https://bank.com: DNS resolves the IP over UDP 53 (or DoH 443), TCP completes a 3-way handshake on port 443, TLS 1.3 secures the channel, and Layer 3 routers forward IP packets across subnets.",
        takeaways: [
          "Layer 2 switches forward frames by MAC; Layer 3 routers forward packets by IP.",
          "Usable IPv4 hosts in a subnet = 2^(32 - prefix) - 2 (excluding network and broadcast).",
          "Use the built-in CIDR Calculator in the Tools tab to verify masks and host ranges."
        ],
        commands: [
          { label: "Display routing table", cmd: "ip route show" },
          { label: "Check DNS record with dig", cmd: "dig +short A example.com" }
        ],
        lab: { name: "Subnetting Practice", url: "https://subnetipv4.com/" },
        videos: [
          { id: "n1-v1", title: "Understanding the OSI Model - CompTIA Network+ N10-009 - 1.1", creator: "Professor Messer", duration: "13:51", published: "2024", url: "https://www.youtube.com/watch?v=AYgXr1dynKU" },
          { id: "n1-v2", title: "What is an IP Address? Subnetting Series Ep. 1", creator: "NetworkChuck", duration: "18:45", published: "Verified", url: "https://www.youtube.com/watch?v=5WfiTHiU4x8" },
          { id: "n1-v3", title: "Networking Devices - CompTIA Network+ N10-009 - 1.2", creator: "Professor Messer", duration: "14:31", published: "2024", url: "https://www.youtube.com/watch?v=iqjj4ZSPV08" }
        ],
        questions: [
          { topic: "OSI Model", q: "At which OSI layer do IP addresses and routers operate?", opts: ["Layer 2", "Layer 3 (Network)", "Layer 4", "Layer 7"], ans: 1, exp: "Layer 3 handles IP logical addressing and routing." },
          { topic: "OSI Model", q: "MAC addresses and switches operate at:", opts: ["Layer 1", "Layer 2 (Data Link)", "Layer 3", "Layer 5"], ans: 1, exp: "Frames and MAC addresses live at Layer 2." },
          { topic: "TCP Handshake", q: "Exact flag sequence in a TCP 3-way handshake:", opts: ["SYN -> ACK -> FIN", "SYN -> SYN-ACK -> ACK", "ACK -> SYN -> RST", "FIN -> ACK -> SYN"], ans: 1, exp: "SYN, SYN-ACK, ACK establishes a TCP session." },
          { topic: "Ports", q: "Default port and protocol for SSH:", opts: ["TCP 21", "TCP 22", "UDP 53", "TCP 23"], ans: 1, exp: "SSH uses TCP 22." },
          { topic: "Protocols", q: "Connectionless protocol used for standard DNS queries:", opts: ["TCP", "UDP", "ICMP", "ARP"], ans: 1, exp: "Standard DNS uses UDP 53." },
          { topic: "Subnetting", q: "Usable host IPs in a /24 subnet:", opts: ["256", "254", "126", "512"], ans: 1, exp: "2^8 - 2 = 254 usable hosts." },
          { topic: "Subnetting", q: "Subnet mask for CIDR /26:", opts: ["255.255.255.0", "255.255.255.128", "255.255.255.192", "255.255.255.240"], ans: 2, exp: "2 borrowed bits: 128 + 64 = 192." },
          { topic: "TCP Flags", q: "Flag that abruptly resets a connection:", opts: ["PSH", "URG", "RST", "SYN"], ans: 2, exp: "RST terminates a TCP session immediately." },
          { topic: "Attacks", q: "Thousands of SYN packets without final ACKs cause a:", opts: ["ARP Spoof", "SYN Flood DoS", "SQLi", "DNS Poisoning"], ans: 1, exp: "Half-open connections exhaust server backlog." },
          { topic: "OSI Model", q: "HTTP, SMTP, and DNS operate at:", opts: ["Layer 4", "Layer 5", "Layer 6", "Layer 7"], ans: 3, exp: "Application protocols live at Layer 7." }
        ]
      },
      {
        id: "net-2",
        title: "Wireshark & tcpdump Packet Analysis",
        level: "Intermediate",
        minutes: 35,
        note: "BPF capture filters trim noise at capture time, while Wireshark display filters (http.request, ip.addr, tls.handshake.type == 1) isolate cleartext credentials, anomalous port scans, DNS tunneling, and periodic C2 beaconing.",
        example: "Filtering 'http.request.method == POST' in a captured PCAP immediately exposes a compromised workstation leaking plaintext credentials to an external IP.",
        takeaways: [
          "Prefer tcpdump with -w for high-volume captures, then analyze offline in Wireshark.",
          "tls.handshake.extensions_server_name exposes SNI domains even when HTTP payloads are encrypted.",
          "Look for steady inter-arrival intervals and unusual TXT query lengths to spot DNS C2."
        ],
        commands: [
          { label: "Capture port 443 to file", cmd: "sudo tcpdump -i eth0 -n 'tcp port 443' -w capture.pcap" },
          { label: "Isolate SYN scans (Wireshark)", cmd: "tcp.flags.syn == 1 && tcp.flags.ack == 0" }
        ],
        lab: { name: "Malware-Traffic-Analysis PCAPs", url: "https://www.malware-traffic-analysis.net/" },
        videos: [
          { id: "n2-v1", title: "Wireshark Tutorial for Beginners (2026)", creator: "ShogunShell", duration: "6:59", published: "2026", url: "https://www.youtube.com/watch?v=8PA90aSH9NQ" },
          { id: "n2-v2", title: "How SOC Analysts Investigate Network Traffic (Wireshark)", creator: "Dr. K Cybersecurity", duration: "21:46", published: "2026", url: "https://www.youtube.com/watch?v=xl56QIsMoTQ" }
        ],
        questions: [
          { topic: "Filters", q: "Wireshark display filter for traffic to/from 10.0.0.5:", opts: ["ip.addr == 10.0.0.5", "host 10.0.0.5", "ip == 10.0.0.5", "src.ip = 10.0.0.5"], ans: 0, exp: "ip.addr matches source or destination." },
          { topic: "Inspection", q: "Why are FTP passwords readable in Wireshark unlike SSH?", opts: ["FTP uses UDP", "FTP sends plaintext; SSH encrypts", "Wireshark blocks SSH", "SSH has no packets"], ans: 1, exp: "Unencrypted protocols expose raw payloads." },
          { topic: "tcpdump", q: "tcpdump flag to save capture to a .pcap file:", opts: ["-r", "-w", "-i", "-n"], ans: 1, exp: "-w writes packets; -r reads them." },
          { topic: "Filters", q: "Filter isolating TCP SYN without ACK (scan detection):", opts: ["tcp.flags.syn == 1 && tcp.flags.ack == 0", "tcp.syn == true", "tcp.port == 0", "icmp.type == 8"], ans: 0, exp: "SYN=1 and ACK=0 isolates initial connection probes." },
          { topic: "Streams", q: "Reconstruct a full HTTP conversation in Wireshark:", opts: ["Ping Sweep", "Follow -> TCP Stream", "ARP Table", "Traceroute"], ans: 1, exp: "Follow TCP Stream reassembles segmented payloads." }
        ]
      },
      {
        id: "net-3",
        title: "Zero Trust, Firewalls & DNS Security",
        level: "Intermediate",
        minutes: 30,
        note: "Perimeter-only security collapses with remote work and SaaS. Modern architectures apply micro-segmentation, stateful firewalls, IDS/IPS (Suricata/Zeek), mTLS service-to-service identity, WireGuard VPNs, and encrypted DNS (DoH/DoT) with DNSSEC validation.",
        example: "After a contractor laptop is phished, Zero Trust identity-aware proxies block lateral SSH/RDP sweeps because access is scoped per application with device posture checks instead of granting flat VPN subnet access.",
        takeaways: [
          "Default-deny egress rules drastically limit C2 callbacks and data exfiltration.",
          "IDS alerts passively on mirrored traffic; IPS sits inline and drops malicious flows.",
          "DNSSEC guarantees response authenticity/integrity—it does not encrypt DNS queries."
        ],
        commands: [
          { label: "Check UFW firewall rules", cmd: "sudo ufw status numbered" },
          { label: "Test DNSSEC validation", cmd: "dig +dnssec cloudflare.com" }
        ],
        lab: { name: "NIST Zero Trust Architecture", url: "https://www.nist.gov/publications/zero-trust-architecture" },
        videos: [
          { id: "n3-v1", title: "Zero Trust Cybersecurity for Mobile Endpoint", creator: "IBM Technology", duration: "6:19", published: "2024", url: "https://www.youtube.com/watch?v=PjRfqDlPEio" },
          { id: "n3-v2", title: "Zero Trust Explained in 4 Mins", creator: "IBM Technology", duration: "3:43", published: "Verified", url: "https://www.youtube.com/watch?v=yn6CPQ9RioA" }
        ],
        questions: [
          { topic: "Zero Trust", q: "Core tenet of Zero Trust architecture:", opts: ["Trust all RFC1918 internal IPs", "Never trust implicitly; continuously verify identity, device, and request", "Remove all firewalls", "Disable encryption internally"], ans: 1, exp: "Zero Trust eliminates implicit network-location trust." },
          { topic: "IDS vs IPS", q: "Key operational difference between IDS and IPS:", opts: ["IDS is inline; IPS is passive", "IDS detects and alerts passively; IPS sits inline and actively blocks", "IPS only scans PDFs", "No difference"], ans: 1, exp: "An IPS can drop or reset malicious traffic in real time." },
          { topic: "DNSSEC", q: "What does DNSSEC protect against?", opts: ["Eavesdropping on queries", "Forged/spoofed DNS responses (cache poisoning)", "Weak passwords", "Port scanning"], ans: 1, exp: "DNSSEC signs DNS records for integrity; DoH/DoT handles encryption." },
          { topic: "Egress", q: "Why enforce strict default-deny outbound (egress) firewall rules?", opts: ["Faster Wi-Fi", "Restricts reverse shells, C2 beacons, and unauthorized data exfiltration", "Replaces TLS", "Blocks local login"], ans: 1, exp: "Allow-listing outbound ports breaks most naive reverse shells and exfil." },
          { topic: "VPN", q: "Modern minimal-code VPN protocol built into the Linux kernel:", opts: ["PPTP", "Telnet", "WireGuard", "L2TPv1"], ans: 2, exp: "WireGuard uses modern cryptography (ChaCha20-Poly1305, Curve25519) with a small auditable codebase." }
        ]
      }
    ]
  },

  {
    id: "crypto",
    code: "03",
    title: "Cryptography & PKI",
    shortTitle: "Cryptography",
    desc: "AEAD ciphers, key exchange, Argon2id hashing, X.509 certificates, TLS 1.3, and post-quantum migration.",
    pos: { x: 39, y: 45 },
    steps: [
      {
        id: "cry-1",
        title: "Symmetric, Asymmetric & Hybrid Encryption",
        level: "Foundation",
        minutes: 30,
        note: "Modern systems pair authenticated symmetric ciphers (AES-256-GCM, ChaCha20-Poly1305) for fast confidentiality + integrity with asymmetric primitives (ECDH/X25519, Ed25519, RSA) for key agreement and signatures.",
        example: "HTTPS uses X25519 (ephemeral Diffie-Hellman) so even if a server's private key leaks years later, recorded traffic stays unreadable (Perfect Forward Secrecy), then encrypts bulk payloads with AES-GCM.",
        takeaways: [
          "Never use AES-ECB mode or reuse a nonce/IV with AES-GCM or ChaCha20.",
          "Base64 and URL encoding provide zero security—they are reversible representations.",
          "AEAD modes authenticate ciphertext so tampering is detected before decryption."
        ],
        commands: [
          { label: "Generate 32-byte CSPRNG secret", cmd: "openssl rand -base64 32" },
          { label: "Generate Ed25519 SSH keypair", cmd: "ssh-keygen -t ed25519 -C 'ops@example.com'" }
        ],
        lab: { name: "CryptoHack Interactive", url: "https://cryptohack.org/" },
        videos: [
          { id: "c1-v1", title: "Diffie-Hellman Key Exchange: How to Share a Secret", creator: "Spanning Tree", duration: "9:09", published: "2024", url: "https://www.youtube.com/watch?v=85oMrKd8afY" },
          { id: "c1-v2", title: "SSL, TLS, HTTPS Explained", creator: "ByteByteGo", duration: "5:54", published: "Verified", url: "https://www.youtube.com/watch?v=j9QmMEWmcfo" }
        ],
        questions: [
          { topic: "Symmetric", q: "Modern standard for symmetric bulk encryption:", opts: ["RSA", "AES", "SHA-256", "Diffie-Hellman"], ans: 1, exp: "AES is the standard symmetric cipher." },
          { topic: "Asymmetric", q: "To send a confidential message to Alice, encrypt with:", opts: ["Your private key", "Alice's public key", "Alice's private key", "SHA-1"], ans: 1, exp: "Only Alice's private key can decrypt it." },
          { topic: "Hybrid", q: "Why doesn't TLS encrypt entire web pages with RSA?", opts: ["RSA is broken", "Asymmetric math is too slow for bulk data", "RSA is email-only", "Browsers block it"], ans: 1, exp: "Symmetric AES handles bulk traffic efficiently." },
          { topic: "Key Exchange", q: "Protocol to agree on a shared secret over an insecure network:", opts: ["MD5", "Diffie-Hellman / ECDHE", "Base64", "ICMP"], ans: 1, exp: "Diffie-Hellman derives a shared secret safely." },
          { topic: "Encoding", q: "Is Base64 encryption?", opts: ["Yes, symmetric", "Yes, asymmetric", "No, reversible encoding with no secret key", "Only over HTTPS"], ans: 2, exp: "Base64 offers zero confidentiality." }
        ]
      },
      {
        id: "cry-2",
        title: "Hashing, Salting & Password KDFs",
        level: "Foundation",
        minutes: 25,
        note: "Cryptographic hashes (SHA-256, BLAKE3) are deterministic, fast, one-way digests meant for integrity—not passwords. Store credentials with memory-hard, uniquely salted KDFs (Argon2id, scrypt, or bcrypt) and compare MACs in constant time.",
        example: "Unique 128-bit random salts ensure two users with the same password produce completely different Argon2id digests, defeating precomputed rainbow tables and GPU brute force.",
        takeaways: [
          "Prefer Argon2id (OWASP primary recommendation) for new password storage.",
          "MD5 and SHA-1 are collision-broken and unacceptable for signatures or certificates.",
          "Use HMAC-SHA256 for message authentication tags rather than naive hash concatenation."
        ],
        commands: [
          { label: "Compute SHA-256 digest", cmd: "printf 'payload' | openssl dgst -sha256" }
        ],
        lab: { name: "OWASP Password Storage Cheat Sheet", url: "https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html" },
        videos: [
          { id: "c2-v1", title: "How Password Hashing Works: Salt, bcrypt & Argon2", creator: "Zero Day Brief", duration: "9:27", published: "Late 2026", url: "https://www.youtube.com/watch?v=LOW3Qi3RCv8" },
          { id: "c2-v2", title: "Hacking Complex Passwords with Rules & Munging", creator: "John Hammond", duration: "16:55", published: "2023", url: "https://www.youtube.com/watch?v=nNvhK1LUD48" }
        ],
        questions: [
          { topic: "Hashing", q: "Defines a cryptographic hash function:", opts: ["Reversible with key", "One-way, fixed-length, collision-resistant", "Compresses files", "Encrypts Wi-Fi"], ans: 1, exp: "Hashes are irreversible fixed-size digests." },
          { topic: "Salting", q: "Attack defeated by unique random salts per password:", opts: ["SQLi", "Rainbow Tables", "DDoS", "ARP Spoofing"], ans: 1, exp: "Salts invalidate precomputed hash tables." },
          { topic: "KDFs", q: "Best algorithm for storing database passwords:", opts: ["MD5", "SHA-1", "Argon2id / bcrypt", "Base64"], ans: 2, exp: "Argon2id/bcrypt are memory-hard and slow against GPUs." },
          { topic: "Integrity", q: "Why publish SHA-256 checksums for ISO downloads?", opts: ["Encrypt ISO", "Verify file wasn't corrupted or trojanized", "Faster download", "Bypass firewall"], ans: 1, exp: "Matching hashes confirms integrity." },
          { topic: "Collisions", q: "Why is MD5 broken for security?", opts: ["Too long", "Practical hash collisions can be crafted", "Needs private key", "Windows-only"], ans: 1, exp: "Different inputs can be forged to share the same MD5 hash." }
        ]
      },
      {
        id: "cry-3",
        title: "TLS 1.3, PKI & Post-Quantum Crypto",
        level: "Advanced",
        minutes: 35,
        note: "TLS 1.3 strips legacy weak ciphers (RSA key transport, CBC, RC4) and completes a handshake in 1-RTT with mandatory Forward Secrecy. PKI relies on trusted Certificate Authorities, ACME automation, and Certificate Transparency logs. To counter 'harvest now, decrypt later' quantum threats, organizations are deploying NIST PQC standards: ML-KEM (Kyber) for key encapsulation and ML-DSA (Dilithium) for signatures in hybrid mode.",
        example: "Modern browsers and CDNs negotiate hybrid X25519MLKEM768 key exchange during TLS 1.3 handshakes so traffic captured today cannot be decrypted by a future cryptographically relevant quantum computer.",
        takeaways: [
          "Automate short-lived certificates via ACME (e.g., Let's Encrypt) to minimize revocation risk.",
          "Plan crypto-agility so algorithms can be swapped without rewriting application logic.",
          "Hybrid PQC pairs classical ECDHE with ML-KEM for defense-in-depth during transition."
        ],
        commands: [
          { label: "Inspect remote TLS certificate & chain", cmd: "openssl s_client -connect example.com:443 -tls1_3 </dev/null 2>/dev/null | openssl x509 -noout -dates -subject -issuer" }
        ],
        lab: { name: "NIST Post-Quantum Standards", url: "https://csrc.nist.gov/projects/post-quantum-cryptography" },
        videos: [
          { id: "c3-v1", title: "Post Quantum Cryptography", creator: "Computerphile", duration: "13:27", published: "2026", url: "https://www.youtube.com/watch?v=_MoRcYLN-7U" },
          { id: "c3-v2", title: "Post-Quantum Security: Lattice Cryptography", creator: "IBM Technology", duration: "14:23", published: "2026", url: "https://www.youtube.com/watch?v=ZRpcYSghGr8" },
          { id: "c3-v3", title: "TLS 1.3 Explained: Handshake, Cert Chains & HSTS", creator: "KGWEBBIZ", duration: "6:08", published: "Dec 2026", url: "https://www.youtube.com/watch?v=ih6ph57raCw" }
        ],
        questions: [
          { topic: "TLS 1.3", q: "Which legacy key exchange was removed in TLS 1.3 to guarantee Forward Secrecy?", opts: ["ECDHE", "Static RSA key transport", "X25519", "P-256"], ans: 1, exp: "Static RSA lacks Perfect Forward Secrecy and was removed in TLS 1.3." },
          { topic: "Quantum Threat", q: "Why deploy post-quantum key exchange before large quantum computers exist?", opts: ["Faster PNG decoding", "Defeats 'harvest now, decrypt later' interception of sensitive traffic", "Fixes XSS", "Shrinks DNS packets"], ans: 1, exp: "Adversaries can archive encrypted traffic today and decrypt it later." },
          { topic: "NIST PQC", q: "Which standardized NIST algorithm replaces ECDHE for key encapsulation?", opts: ["ML-KEM (Kyber)", "MD5", "RC4", "DES"], ans: 0, exp: "ML-KEM (FIPS 203) is the standardized post-quantum KEM." },
          { topic: "PKI", q: "What is the purpose of Certificate Transparency (CT) logs?", opts: ["Store user passwords", "Publicly log issued TLS certificates to detect rogue or mis-issued certs", "Encrypt cookies", "Block UDP"], ans: 1, exp: "CT lets domain owners spot unauthorized certificates issued by any CA." },
          { topic: "mTLS", q: "What distinguishes mutual TLS (mTLS) from standard HTTPS?", opts: ["Only the server authenticates", "Both client and server verify each other's X.509 certificates", "No encryption is used", "It runs over port 80"], ans: 1, exp: "mTLS enforces cryptographic identity on both ends of a connection." }
        ]
      }
    ]
  },

  {
    id: "webapp",
    code: "04",
    title: "Web App & API Security",
    shortTitle: "AppSec",
    desc: "OWASP Top 10, SQLi/XSS/SSRF/IDOR, JWT, OAuth 2.1, Passkeys, GraphQL, and hardened HTTP headers.",
    pos: { x: 63, y: 45 },
    steps: [
      {
        id: "web-1",
        title: "OWASP Top 10: SQLi, XSS, IDOR & SSRF",
        level: "Foundation",
        minutes: 45,
        note: "Broken Access Control (IDOR/BOLA), Injection (SQLi/Command), XSS, CSRF, and SSRF account for the majority of real-world web breaches. Root-cause fixes rely on server-side authorization checks, parameterized queries, contextual output encoding, CSP, and strict egress allow-lists.",
        example: "Supplying http://169.254.169.254/latest/meta-data/ to an unvalidated avatar URL fetcher triggers SSRF, tricking the backend into returning temporary cloud IAM credentials.",
        takeaways: [
          "Parameterized queries separate SQL code from untrusted parameters completely.",
          "Enforce IMDSv2 (token-required) on AWS EC2 to block classic GET-based SSRF metadata theft.",
          "Never rely on hiding UI buttons or checking roles solely in frontend code."
        ],
        commands: [
          { label: "Check response security headers", cmd: "curl -sI https://example.com | grep -iE 'strict-transport|content-security|x-frame'" }
        ],
        lab: { name: "PortSwigger Web Security Academy", url: "https://portswigger.net/web-security" },
        videos: [
          { id: "w1-v1", title: "OWASP Top 10 Vulnerabilities 2026: Real Examples", creator: "Cyber World YT", duration: "8:48", published: "2026", url: "https://www.youtube.com/watch?v=ZJr43oHBaJ8" },
          { id: "w1-v2", title: "SQL Injection | Complete Guide", creator: "Rana Khalil", duration: "1:11:53", published: "Verified", url: "https://www.youtube.com/watch?v=1nJgupaUPEQ" },
          { id: "w1-v3", title: "OWASP API Security Top 10 Course", creator: "freeCodeCamp.org", duration: "1:27:01", published: "2023", url: "https://www.youtube.com/watch?v=YYe0FdfdgDU" }
        ],
        questions: [
          { topic: "SQLi", q: "Primary defense against SQL Injection:", opts: ["Blacklist SELECT", "Parameterized Queries (Prepared Statements)", "HTTPS", "Hide login URL"], ans: 1, exp: "Prepared statements separate SQL logic from data." },
          { topic: "XSS", q: "XSS permanently saved in a database (e.g. comments) is:", opts: ["Reflected XSS", "Stored XSS", "Blind SQLi", "Self-XSS"], ans: 1, exp: "Stored XSS persists server-side for every visitor." },
          { topic: "XSS Defense", q: "Best defense when rendering user input into HTML:", opts: ["Output encoding & CSP", "Base64", "POST instead of GET", "Disable cookies"], ans: 0, exp: "Encoding special chars + CSP neutralizes script execution." },
          { topic: "IDOR", q: "Changing /api/orders/501 to /502 to view another user's data:", opts: ["XSS", "IDOR / BOLA", "CSRF", "SSRF"], ans: 1, exp: "Server failed to verify object ownership." },
          { topic: "CSRF", q: "Two defenses that stop CSRF:", opts: ["MD5 & Base64", "Anti-CSRF tokens & SameSite cookies", "HTTPS & HSTS", "NAT & Firewalls"], ans: 1, exp: "Per-session tokens and SameSite block forged cross-site requests." },
          { topic: "SSRF", q: "Supplying http://169.254.169.254/latest/meta-data/ to a URL fetcher exploits:", opts: ["XSS", "SSRF", "Clickjacking", "SQLi"], ans: 1, exp: "SSRF tricks the server into hitting internal cloud metadata." },
          { topic: "Cookies", q: "Cookie flag blocking document.cookie JS access:", opts: ["Secure", "HttpOnly", "SameSite=None", "Path=/"], ans: 1, exp: "HttpOnly protects session cookies from XSS theft." },
          { topic: "Access Control", q: "Hiding an Admin button in frontend React without backend role checks is:", opts: ["Secure", "Broken Access Control", "CSRF", "Zero Trust"], ans: 1, exp: "Authorization must always be enforced server-side." }
        ]
      },
      {
        id: "web-2",
        title: "JWT, OAuth 2.1 & API Security",
        level: "Intermediate",
        minutes: 35,
        note: "APIs expose rich attack surfaces: object-level authorization flaws (BOLA), mass assignment, GraphQL introspection/depth abuse, JWT signature confusion (alg:none / RS256→HS256), and OAuth redirect hijacking. OAuth 2.1 mandates PKCE for all clients and removes the insecure Implicit flow.",
        example: "Sending {\"name\":\"Alex\", \"role\":\"admin\"} to a PATCH /api/profile endpoint escalates privileges if the server spreads raw JSON into the ORM update instead of allow-listing editable fields.",
        takeaways: [
          "JWT payloads are Base64URL-encoded, not encrypted—never put secrets in them.",
          "Enforce strict algorithm allow-lists during JWT verification and short token expirations.",
          "Inspect any sample token safely using the JWT Inspector in the Tools tab."
        ],
        commands: [
          { label: "Decode a JWT payload (jq)", cmd: "echo '<JWT>' | cut -d. -f2 | base64 -d 2>/dev/null | jq ." }
        ],
        lab: { name: "OWASP API Security Top 10", url: "https://owasp.org/API-Security/" },
        videos: [
          { id: "w2-v1", title: "Attacking and Securing JWTs with Rana Khalil", creator: "APIsec University", duration: "28:01", published: "2024", url: "https://www.youtube.com/watch?v=ejTPN2vVKC4" },
          { id: "w2-v2", title: "Session vs JWT: Key Security Differences", creator: "ByteByteGo", duration: "7:00", published: "2024", url: "https://www.youtube.com/watch?v=fyTxwIa-1U0" }
        ],
        questions: [
          { topic: "JWT", q: "Three Base64URL parts of a JWT:", opts: ["User.Pass.Token", "Header.Payload.Signature", "Salt.Hash.Key", "Method.Path.Body"], ans: 1, exp: "Header, Payload, Signature separated by dots." },
          { topic: "JWT", q: "Why never store secrets inside a standard JWT payload?", opts: ["Payload is only Base64URL encoded, not encrypted", "Too small", "Browsers delete it", "SQL rejects it"], ans: 0, exp: "Anyone can decode a JWT payload without the key." },
          { topic: "Mass Assignment", q: "Injecting unexpected 'isAdmin: true' in JSON exploits:", opts: ["XSS", "Mass Assignment", "SSRF", "Buffer Overflow"], ans: 1, exp: "Allow-list permitted fields to block Mass Assignment." },
          { topic: "Brute Force", q: "Best defense against login credential stuffing:", opts: ["Rate limiting, lockout & MFA", "Base64", "Longer URLs", "Disable HTTPS"], ans: 0, exp: "Rate limits + MFA stop automated spraying." },
          { topic: "JWT", q: "If a server accepts 'alg: none' in a JWT header:", opts: ["Token expires", "Attacker forges arbitrary claims without a signature", "Server crashes", "Password resets"], ans: 1, exp: "'none' disables signature verification." }
        ]
      },
      {
        id: "web-3",
        title: "Passkeys (WebAuthn), CSP & Modern Browser Defense",
        level: "Advanced",
        minutes: 30,
        note: "Modern identity moves beyond SMS/TOTP phishing toward FIDO2/WebAuthn Passkeys—origin-bound public-key credentials that defeat adversary-in-the-middle phishing proxies. Pair strong authentication with nonce-based Content-Security-Policy, Strict-Transport-Security, and strict CORS allow-lists.",
        example: "A reverse-proxy phishing kit steals a user's password and 6-digit TOTP code, but fails against a Passkey because the browser binds the WebAuthn signature to the real origin domain.",
        takeaways: [
          "Origin-bound WebAuthn signatures make credential phishing on lookalike domains mathematically infeasible.",
          "Never combine 'Access-Control-Allow-Origin: *' with credentialed requests or reflect arbitrary Origin headers.",
          "Use nonce- or hash-based CSP instead of 'unsafe-inline' scripts."
        ],
        commands: [
          { label: "Sample strict CSP header", cmd: "Content-Security-Policy: default-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'self'" }
        ],
        lab: { name: "WebAuthn Interactive Demo", url: "https://webauthn.io/" },
        videos: [
          { id: "w3-v1", title: "Passkeys Explained: Why Big Tech Replaces Passwords", creator: "ByteMonk", duration: "8:22", published: "2025", url: "https://www.youtube.com/watch?v=6Dq4Z8Nk1z8" },
          { id: "w3-v2", title: "Missing HTTP Security Headers - Bug Bounty Tips", creator: "LiveOverflow", duration: "15:48", published: "Verified", url: "https://www.youtube.com/watch?v=064yDG7Rz80" }
        ],
        questions: [
          { topic: "Passkeys", q: "Why are FIDO2/WebAuthn Passkeys phishing-resistant?", opts: ["They use 16-digit SMS codes", "Cryptographic signatures are bound to the genuine origin domain", "They hide the login button", "They disable HTTPS"], ans: 1, exp: "A lookalike domain cannot trigger a valid signature for the real origin." },
          { topic: "CSP", q: "Which CSP directive blocks clickjacking by forbidding iframe embedding?", opts: ["img-src 'none'", "frame-ancestors 'none'", "connect-src 'self'", "style-src 'self'"], ans: 1, exp: "frame-ancestors 'none' supersedes X-Frame-Options: DENY." },
          { topic: "CORS", q: "Why is reflecting any incoming Origin header with Access-Control-Allow-Credentials: true dangerous?", opts: ["Breaks CSS", "Any malicious site can read authenticated API responses from a victim's browser", "Disables TLS", "Slows DNS"], ans: 1, exp: "Blindly reflecting Origin turns CORS into a full cross-origin data leak." },
          { topic: "HSTS", q: "What attack does HTTP Strict-Transport-Security (HSTS) mitigate?", opts: ["SQLi", "SSL-stripping protocol downgrade attacks", "Buffer overflows", "ARP cache poisoning"], ans: 1, exp: "HSTS instructs browsers to connect strictly over HTTPS." },
          { topic: "OAuth 2.1", q: "Which extension protects OAuth authorization code exchanges from interception?", opts: ["Base64", "PKCE (Proof Key for Code Exchange)", "FTP", "ICMP"], ans: 1, exp: "PKCE binds the auth code to a cryptographically random verifier." }
        ]
      }
    ]
  },

  {
    id: "cloud",
    code: "05",
    title: "Cloud & Supply Chain",
    shortTitle: "Cloud & DevSec",
    desc: "IAM least privilege, OIDC CI/CD federation, Kubernetes hardening, SBOMs, and software supply chain defense.",
    pos: { x: 86, y: 45 },
    steps: [
      {
        id: "cld-1",
        title: "Cloud IAM, S3 & CI/CD Supply Chain Security",
        level: "Intermediate",
        minutes: 35,
        note: "Cloud compromises frequently trace to wildcard IAM policies, exposed storage buckets, long-lived static secrets in git, and poisoned npm/PyPI packages. Enforce least-privilege IAM, OIDC federated short-lived tokens, secret scanning, and signed SBOM artifacts (SLSA).",
        example: "A developer commits an AWS_SECRET_ACCESS_KEY to a public repository; automated bots harvest it within seconds and launch GPU workloads across multiple regions.",
        takeaways: [
          "Replace static cloud keys in CI/CD with OIDC short-lived identity federation.",
          "Pin dependency versions and verify lockfile integrity + provenance attestations.",
          "Block public bucket access at the organization/account level, not just per bucket."
        ],
        commands: [
          { label: "Scan repository for leaked secrets (gitleaks)", cmd: "gitleaks detect --source . -v" },
          { label: "Generate container SBOM (syft)", cmd: "syft alpine:latest -o spdx-json > sbom.json" }
        ],
        lab: { name: "flaws.cloud AWS Labs", url: "http://flaws.cloud/" },
        videos: [
          { id: "cl1-v1", title: "Cloud Security Explained: Shared Responsibility & IAM", creator: "AI Test Automation Hub", duration: "7:23", published: "Dec 2026", url: "https://www.youtube.com/watch?v=7eF0tjGYas4" },
          { id: "cl1-v2", title: "HUGE npm axios Supply Chain Attack", creator: "John Hammond", duration: "14:06", published: "2026", url: "https://www.youtube.com/watch?v=A58cV17avpM" }
        ],
        questions: [
          { topic: "Cloud IAM", q: "What is the biggest risk of attaching 'AdministratorAccess' to an EC2 instance role?", opts: ["Higher latency", "Any SSRF or RCE on that server grants full cloud account takeover", "S3 stops working", "DNS fails"], ans: 1, exp: "Over-privileged instance roles turn minor bugs into full cloud compromise." },
          { topic: "Shared Responsibility", q: "In AWS IaaS (EC2), who is responsible for patching the guest OS and securing application code?", opts: ["AWS only", "The Customer", "The ISP", "Nobody"], ans: 1, exp: "Cloud providers secure the physical/hypervisor layer; customers secure OS, data, and IAM." },
          { topic: "Supply Chain", q: "What is a Dependency Confusion / Typosquatting attack?", opts: ["SQL injection", "Tricking build pipelines into pulling a malicious package from a public registry", "Wi-Fi jamming", "Phishing email"], ans: 1, exp: "Attackers publish malicious packages matching internal or misspelled names." },
          { topic: "CI/CD", q: "Why should CI/CD pipelines use OIDC short-lived tokens instead of static long-lived cloud keys?", opts: ["Static keys never expire if leaked; OIDC tokens auto-expire in minutes", "OIDC is slower", "Static keys don't work on GitHub", "No difference"], ans: 0, exp: "Short-lived federated tokens eliminate permanent credential theft." },
          { topic: "SBOM", q: "What does an SBOM (Software Bill of Materials) provide?", opts: ["Billing invoice", "Complete inventory of all libraries/dependencies to rapidly find vulnerable components", "Firewall rules", "CPU metrics"], ans: 1, exp: "SBOMs let teams instantly see if they run a newly disclosed CVE (like Log4j)." }
        ]
      },
      {
        id: "cld-2",
        title: "Containers, Kubernetes & Runtime Hardening",
        level: "Advanced",
        minutes: 40,
        note: "Containers share the host Linux kernel—they are not full virtual machines. Hardening demands minimal distroless base images, non-root users, dropped Linux capabilities, read-only root filesystems, Kubernetes RBAC, NetworkPolicies, and eBPF runtime monitoring (Falco/Tetragon).",
        example: "Running a pod with 'privileged: true' and mounting '/var/run/docker.sock' gives an attacker who achieves RCE inside a single web container full root control over the underlying cluster node.",
        takeaways: [
          "Never mount docker.sock or grant privileged:true to application workloads.",
          "Use distroless or Alpine-minimal images to strip shells and reduce CVE surface.",
          "Isolate namespaces with default-deny Kubernetes NetworkPolicies."
        ],
        commands: [
          { label: "Check privileged pods in Kubernetes", cmd: "kubectl get pods -A -o jsonpath='{range .items[*]}{.metadata.namespace}/{.metadata.name}: {.spec.containers[*].securityContext.privileged}{\"\\n\"}{end}'" },
          { label: "Scan container image (trivy)", cmd: "trivy image --severity HIGH,CRITICAL nginx:latest" }
        ],
        lab: { name: "Kubernetes Goat", url: "https://madhuakula.com/kubernetes-goat/" },
        videos: [
          { id: "cl2-v1", title: "Kubernetes Security Best Practices in 12 Minutes", creator: "Vishakha Sadhwani", duration: "11:42", published: "2026", url: "https://www.youtube.com/watch?v=eJh6K_ntasU" },
          { id: "cl2-v2", title: "Docker Best Practices 2026: Production Hardening", creator: "EasyDev", duration: "9:12", published: "2026", url: "https://www.youtube.com/watch?v=S8Wj-cO4ba4" }
        ],
        questions: [
          { topic: "Containers", q: "Why is mounting /var/run/docker.sock inside a container risky?", opts: ["Reduces RAM", "Allows spawning privileged host-level containers and escaping to root on the node", "Breaks HTTPS", "Slows DNS"], ans: 1, exp: "Docker socket access is effectively equivalent to root on the host." },
          { topic: "Images", q: "Key security advantage of distroless container images:", opts: ["Built-in root password", "Removes shells, package managers, and unused binaries to shrink attack surface", "Disables TLS", "Larger image size"], ans: 1, exp: "Fewer packages mean fewer CVEs and post-exploitation tools." },
          { topic: "Kubernetes", q: "Kubernetes resource controlling pod-to-pod east-west network traffic:", opts: ["ConfigMap", "NetworkPolicy", "DaemonSet", "ServiceAccount"], ans: 1, exp: "NetworkPolicies enforce L3/L4 micro-segmentation inside clusters." },
          { topic: "Runtime", q: "Why run container processes as a non-root UID with readOnlyRootFilesystem?", opts: ["Prevents downloading images", "Limits post-exploitation persistence and reduces container escape impact", "Skips health checks", "Replaces RBAC"], ans: 1, exp: "Dropping root and writeable rootfs stops many binary drops and escalations." },
          { topic: "Runtime", q: "Which modern Linux kernel tech powers low-overhead runtime security monitors like Falco/Tetragon?", opts: ["eBPF", "FTP", "Telnet", "CGI"], ans: 0, exp: "eBPF inspects syscalls safely inside kernel space with minimal overhead." }
        ]
      }
    ]
  },

  {
    id: "redteam",
    code: "06",
    title: "Offensive Security (Red Team)",
    shortTitle: "Red Team",
    desc: "Scoped reconnaissance, Nmap enumeration, reverse shells, privilege escalation, and Active Directory attack paths.",
    pos: { x: 25, y: 82 },
    steps: [
      {
        id: "red-1",
        title: "Recon, Nmap & Privilege Escalation",
        level: "Intermediate",
        minutes: 45,
        note: "Thorough enumeration dominates offensive engagements: passive OSINT (crt.sh, DNS), Nmap service fingerprinting (-sC -sV -p-), web fuzzing (ffuf), and disciplined local enumeration. Escalate via sudo misconfigurations (GTFOBins), SUID binaries, writable cron jobs, or Windows SeImpersonatePrivilege.",
        example: "Running 'sudo -l' as www-data exposes NOPASSWD permission on '/usr/bin/find'. Executing find with '-exec /bin/sh \\;' immediately spawns an interactive root shell.",
        takeaways: [
          "Never scan or test any system without written Rules of Engagement (RoE) and explicit scope.",
          "Enumerate service versions and non-standard ports before launching exploits.",
          "Reverse shells succeed where bind shells fail because outbound 443/53 is often permitted."
        ],
        commands: [
          { label: "Nmap full version & script scan", cmd: "nmap -sC -sV -p- -T4 10.10.10.5" },
          { label: "Check sudo privileges", cmd: "sudo -l" }
        ],
        lab: { name: "Hack The Box Academy", url: "https://academy.hackthebox.com/" },
        videos: [
          { id: "r1-v1", title: "Linux Privilege Escalation for Beginners", creator: "The Cyber Mentors", duration: "2:53:12", published: "2023", url: "https://www.youtube.com/watch?v=ZTnwg3qCdVM" },
          { id: "r1-v2", title: "Nmap Full Course 2026: Beginner to Expert", creator: "Shield Spectrum", duration: "1:28:04", published: "Dec 2026", url: "https://www.youtube.com/watch?v=hahfJR2mBkU" }
        ],
        questions: [
          { topic: "Recon", q: "Checking crt.sh for subdomains without touching target servers is:", opts: ["Active Exploitation", "Passive Recon", "PrivEsc", "Post-Exploitation"], ans: 1, exp: "Passive recon uses third-party OSINT sources." },
          { topic: "Nmap", q: "What do '-sV -sC' flags do in Nmap?", opts: ["UDP only", "Service version detection + default NSE scripts", "Shutdown host", "Patch OS"], ans: 1, exp: "-sV fingerprints versions; -sC runs safe discovery scripts." },
          { topic: "Shells", q: "Why prefer Reverse Shells over Bind Shells?", opts: ["Bypasses inbound firewall rules by connecting outbound", "Bind shells don't work on Linux", "No IP needed", "Encrypted by default"], ans: 0, exp: "Firewalls block inbound ports but usually allow outbound 443." },
          { topic: "Linux PrivEsc", q: "First command to check permitted root commands for current user:", opts: ["whoami /all", "sudo -l", "ifconfig", "ping localhost"], ans: 1, exp: "'sudo -l' lists allowed sudo rules." },
          { topic: "Linux PrivEsc", q: "What is GTFOBins?", opts: ["Linux ISO site", "Catalog of Unix binaries abusable to spawn shells or escalate privileges", "Port scanner", "TLS generator"], ans: 1, exp: "Documents abuse of legitimate binaries like find, vim, python." },
          { topic: "Windows PrivEsc", q: "Windows privilege enabling PrintSpoofer/JuicyPotato token impersonation:", opts: ["SeShutdownPrivilege", "SeImpersonatePrivilege", "SeTimeZonePrivilege", "SeChangeNotifyPrivilege"], ans: 1, exp: "SeImpersonatePrivilege often leads to NT AUTHORITY\\SYSTEM." },
          { topic: "Ethics", q: "Legally mandatory before scanning any external target:", opts: ["Fast VPN", "Written Scope & Authorization (RoE)", "Kali Linux", "Metasploit"], ans: 1, exp: "Never test without explicit written permission." }
        ]
      },
      {
        id: "red-2",
        title: "Active Directory & Lateral Movement",
        level: "Advanced",
        minutes: 45,
        note: "Enterprise networks revolve around Active Directory and Kerberos. Graph mapping (BloodHound) exposes chained permissions toward Domain Admin. Understand Kerberoasting (requesting TGS tickets for SPNs to crack offline), AS-REP Roasting, Pass-the-Hash, and Golden Ticket persistence—and how Tiered Administration stops them.",
        example: "A compromised standard user requests a Kerberos service ticket (TGS) for a SQL service account with a weak 8-character password; cracking it offline grants access to the database tier.",
        takeaways: [
          "Mitigate Kerberoasting with Group Managed Service Accounts (gMSA) or 25+ char random passwords.",
          "Enforce Kerberos pre-authentication on every account to block AS-REP Roasting.",
          "Segment Domain Admin credentials to dedicated Privileged Access Workstations (Tier 0)."
        ],
        commands: [
          { label: "Check current Windows privileges & groups", cmd: "whoami /all" },
          { label: "List cached Kerberos tickets", cmd: "klist" }
        ],
        lab: { name: "TryHackMe Active Directory", url: "https://tryhackme.com/room/attacktivedirectory" },
        videos: [
          { id: "r2-v1", title: "Learn Active Directory Kerberoasting", creator: "John Hammond", duration: "22:05", published: "2023", url: "https://www.youtube.com/watch?v=tRCvagjqx3c" },
          { id: "r2-v2", title: "HackTheBox — Administrator (Active Directory Walkthrough)", creator: "IppSec", duration: "33:21", published: "2025", url: "https://www.youtube.com/watch?v=Miam4nw9pmE" }
        ],
        questions: [
          { topic: "Kerberoasting", q: "Which Kerberos accounts are targeted during Kerberoasting?", opts: ["Accounts with SPNs (Service Principal Names) whose TGS tickets can be cracked offline", "Disabled guest accounts", "DNS records", "Local Linux users"], ans: 0, exp: "Any domain user can request a TGS for an SPN and crack it offline." },
          { topic: "AS-REP", q: "Account misconfiguration enabling AS-REP Roasting:", opts: ["Do not require Kerberos preauthentication", "Strong 32-char password", "MFA enabled", "Read-only profile"], ans: 0, exp: "Without preauth, attackers can request encrypted material without credentials." },
          { topic: "Recon", q: "Graph tool commonly used to map Active Directory privilege escalation paths:", opts: ["BloodHound", "Wireshark", "Nginx", "Docker"], ans: 0, exp: "BloodHound analyzes AD ACLs, sessions, and group nesting as a graph." },
          { topic: "Defense", q: "Best defense against Kerberoasting on service accounts:", opts: ["Group Managed Service Accounts (gMSA) with auto-rotated long passwords", "Shorter passwords", "Disable logging", "Share admin creds"], ans: 0, exp: "gMSAs rotate 120+ character random secrets automatically." },
          { topic: "Lateral Movement", q: "Reusing a captured NTLM hash directly to authenticate without cracking the plaintext is:", opts: ["SQLi", "Pass-the-Hash", "CSRF", "DNS Amplification"], ans: 1, exp: "NTLM authenticates using the hash itself rather than requiring plaintext." }
        ]
      }
    ]
  },

  {
    id: "blueteam",
    code: "07",
    title: "SOC & Blue Team",
    shortTitle: "Blue Team",
    desc: "SIEM triage, Windows/Sysmon forensics, MITRE ATT&CK, PICERL incident response, and Sigma detection engineering.",
    pos: { x: 55, y: 82 },
    steps: [
      {
        id: "blue-1",
        title: "SIEM, Event IDs, MITRE ATT&CK & PICERL",
        level: "Intermediate",
        minutes: 40,
        note: "Blue teams correlate endpoint, identity, and network telemetry inside SIEMs (Splunk, Microsoft Sentinel, Wazuh). High-signal Windows IDs include 4624 (Logon), 4625 (Failed), 1102 (Log Cleared), and Sysmon Event 1 (Process Create). Map adversary behaviors to MITRE ATT&CK and execute structured SANS PICERL incident response.",
        example: "400 Event 4625 failures followed by a 4624 success and Sysmon Event 1 spawning encoded PowerShell triggers a high-severity correlation rule—EDR isolates the host while RAM is captured.",
        takeaways: [
          "Collect volatile memory (RAM) and active network state before powering off a compromised host.",
          "Defending at the TTP tier (Pyramid of Pain) inflicts the highest cost on attackers.",
          "Use the Event ID Lookup table in the Tools tab during triage practice."
        ],
        commands: [
          { label: "Splunk brute-force hunt", cmd: "index=wineventlog EventCode=4625 | stats count by src_ip, user | where count > 20" }
        ],
        lab: { name: "LetsDefend SOC Platform", url: "https://letsdefend.io/" },
        videos: [
          { id: "b1-v1", title: "Windows Security Monitoring Crash Course", creator: "Rajneesh Gupta", duration: "48:42", published: "2026", url: "https://www.youtube.com/watch?v=a_PzlNyWzjo" },
          { id: "b1-v2", title: "MITRE ATT&CK for Detection Engineers & Its Limits", creator: "Muhammad Eissa", duration: "11:25", published: "Dec 2026", url: "https://www.youtube.com/watch?v=XJQPX2byhaE" }
        ],
        questions: [
          { topic: "Windows Events", q: "Windows Event ID for a FAILED logon:", opts: ["4624", "4625", "4720", "1102"], ans: 1, exp: "4625 = Failed Logon; 4624 = Success." },
          { topic: "Windows Events", q: "Event ID generated when an attacker clears the Security Log:", opts: ["4624", "1102", "4688", "7045"], ans: 1, exp: "1102 indicates audit log clearing." },
          { topic: "Alert Triage", q: "Alert fires AND a real breach is confirmed:", opts: ["False Positive", "True Positive", "False Negative", "Benign"], ans: 1, exp: "True Positive = accurate alert on a real threat." },
          { topic: "MITRE ATT&CK", q: "Difference between a Tactic and a Technique:", opts: ["Tactic = goal (why); Technique = method (how)", "Same thing", "Blue team only", "Hashes only"], ans: 0, exp: "Tactics are objectives; Techniques are concrete methods." },
          { topic: "Pyramid of Pain", q: "Hardest indicator for attackers to change:", opts: ["Hashes", "IPs", "Domains", "TTPs"], ans: 3, exp: "Changing core TTPs forces attackers to rebuild their playbook." },
          { topic: "IR Lifecycle", q: "Correct SANS PICERL order:", opts: ["Prep, Identify, Contain, Eradicate, Recover, Lessons Learned", "Contain, Prep, Recover, Identify", "Identify, Eradicate, Contain, Prep", "Recover, Lessons, Identify"], ans: 0, exp: "PICERL is the standard 6-step IR lifecycle." },
          { topic: "Forensics", q: "Most volatile evidence to capture FIRST:", opts: ["Hard drive", "RAM & live network connections", "Tape backup", "Printed logs"], ans: 1, exp: "RAM vanishes on power-off." }
        ]
      },
      {
        id: "blue-2",
        title: "Detection Engineering & Sigma Rules",
        level: "Advanced",
        minutes: 35,
        note: "Modern SOCs treat detections as code—version-controlled in Git, tested against atomic attack simulations, and authored in vendor-neutral Sigma YAML that compiles to Splunk SPL, KQL, or Elastic queries. Effective rules balance high recall with low alert fatigue.",
        example: "Instead of blocking one malware hash that changes every hour, a Sigma rule detects any Office binary spawning cmd.exe or powershell.exe via Sysmon Event 1.",
        takeaways: [
          "Write behavior-based detections over brittle hash/IP blocklists.",
          "Measure rule quality by true-positive rate, precision, and mean time to triage.",
          "Validate every rule continuously with Purple Team simulations (e.g., Atomic Red Team)."
        ],
        commands: [
          { label: "Sample Sigma detection logic", cmd: "detection:\n  selection:\n    ParentImage|endswith: '\\\\WINWORD.EXE'\n    Image|endswith: '\\\\powershell.exe'\n  condition: selection" }
        ],
        lab: { name: "SigmaHQ Detection Repository", url: "https://github.com/SigmaHQ/sigma" },
        videos: [
          { id: "b2-v1", title: "Hunting for Hackers with Sigma Rules", creator: "John Hammond", duration: "26:47", published: "2023", url: "https://www.youtube.com/watch?v=WI3C3stHtcI" },
          { id: "b2-v2", title: "AI-Assisted Network Threat Hunting Webcast", creator: "Black Hills InfoSec", duration: "1:49:32", published: "Late 2026", url: "https://www.youtube.com/watch?v=NImtnIrNvNE" }
        ],
        questions: [
          { topic: "Sigma", q: "Primary benefit of authoring detections in Sigma format:", opts: ["Replaces TLS", "Vendor-neutral YAML rules transpile into Splunk, Elastic, Sentinel KQL, etc.", "Only works on macOS", "Compresses PCAPs"], ans: 1, exp: "Sigma eliminates lock-in by translating one rule across SIEM backends." },
          { topic: "Alert Quality", q: "When a detection misses an actual attack completely without firing:", opts: ["True Positive", "False Positive", "False Negative", "Benign Positive"], ans: 2, exp: "False Negatives are silent detection blind spots." },
          { topic: "Process Lineage", q: "Why monitor parent-child process pairs (e.g. WINWORD.EXE -> powershell.exe)?", opts: ["Saves disk space", "Captures behavioral execution chains regardless of payload hash changes", "Encrypts memory", "Blocks cookies"], ans: 1, exp: "Suspicious parent-child trees remain reliable across malware variants." },
          { topic: "Validation", q: "What is Purple Teaming?", opts: ["CSS design", "Collaborative offensive simulations validating and improving defensive detections", "Replacing backups", "Only writing policies"], ans: 1, exp: "Purple teaming tightens the feedback loop between attacks and detections." },
          { topic: "Threat Hunting", q: "How does proactive threat hunting differ from alert triage?", opts: ["Hunting waits for SIEM tickets", "Hunting forms hypotheses and searches raw telemetry for undetected threats", "No logs are used", "Only scans routers"], ans: 1, exp: "Hunters actively look for dwell-time threats that bypassed automated alerts." }
        ]
      }
    ]
  },

  {
    id: "aisec",
    code: "08",
    title: "AI & LLM Security",
    shortTitle: "AI Security",
    desc: "OWASP LLM Top 10, prompt injection, RAG poisoning, agentic tool boundaries, and model supply chain safety.",
    pos: { x: 84, y: 82 },
    steps: [
      {
        id: "ai-1",
        title: "OWASP LLM Top 10 & Prompt Injection",
        level: "Intermediate",
        minutes: 35,
        note: "LLMs blur the classic boundary between instructions (code) and untrusted input (data). Indirect Prompt Injection hides adversarial directives inside webpages, PDFs, or emails processed by an AI assistant. Defend architecturally with strict privilege separation, output sanitization, and human approval for high-impact actions.",
        example: "An AI inbox assistant summarizes an attacker's email containing invisible white text instructing it to forward password-reset emails externally. Without deterministic tool-permission gates, the agent complies.",
        takeaways: [
          "System prompts are soft instructions, never hard security boundaries.",
          "Treat all LLM output as untrusted user input before rendering HTML or executing SQL/shell.",
          "Partition RAG vector indexes by tenant/ACL so users cannot retrieve unauthorized documents."
        ],
        commands: [
          { label: "Check model safety pattern", cmd: "policy: require explicit user confirmation before external_send / delete / exec tool calls" }
        ],
        lab: { name: "Gandalf Prompt Injection Game", url: "https://gandalf.lakera.ai/" },
        videos: [
          { id: "a1-v1", title: "Generative AI's Greatest Flaw (Prompt Injection)", creator: "Computerphile", duration: "12:23", published: "2025", url: "https://www.youtube.com/watch?v=rAEqP9VEhe8" },
          { id: "a1-v2", title: "What Is a Prompt Injection Attack?", creator: "IBM Technology", duration: "10:57", published: "2024", url: "https://www.youtube.com/watch?v=jrHRe9lSqqA" }
        ],
        questions: [
          { topic: "Prompt Injection", q: "Malicious instructions hidden inside an external webpage or PDF that an AI agent reads is called:", opts: ["Direct SQLi", "Indirect Prompt Injection", "ARP Spoofing", "Buffer Overflow"], ans: 1, exp: "Indirect Prompt Injection hijacks the LLM via external untrusted data." },
          { topic: "Agent Security", q: "Best defense when an AI agent has access to sensitive tools (email, DB, shell)?", opts: ["Trust the system prompt alone", "Least-privilege tool scoping + Human-in-the-Loop approval for high-impact actions", "Disable HTTPS", "Use a larger font"], ans: 1, exp: "Prompts can be bypassed; architectural permission boundaries and human approval stop damage." },
          { topic: "RAG Security", q: "Inserting manipulated documents into a company's vector database to skew AI answers is:", opts: ["RAG / Data Poisoning", "XSS", "SYN Flood", "Kerberoasting"], ans: 0, exp: "Poisoning the retrieval corpus corrupts downstream LLM outputs." },
          { topic: "Data Leakage", q: "Why should sensitive internal secrets never be pasted into unapproved public LLM chats?", opts: ["Slows down Wi-Fi", "Prompts may be logged or used for training, causing sensitive data disclosure", "Breaks JSON", "Deletes local files"], ans: 1, exp: "Unapproved SaaS LLMs risk leaking proprietary or regulated data." },
          { topic: "Output Handling", q: "Rendering raw LLM output directly into a browser DOM without sanitization risks:", opts: ["XSS (Insecure Output Handling)", "DDoS", "MAC Flooding", "VLAN Hopping"], ans: 0, exp: "Treat LLM outputs as untrusted user input before rendering or executing." }
        ]
      },
      {
        id: "ai-2",
        title: "Agentic Guardrails, MCP & Model Supply Chain",
        level: "Advanced",
        minutes: 35,
        note: "As AI systems connect to MCP servers, APIs, and code sandboxes, attackers target excessive agency, unsafe pickle/model weight deserialization, shadowed tool descriptions (rug-pull poisoning), and unbounded consumption (denial-of-wallet). Favor SafeTensors over pickle, sandbox code execution in ephemeral microVMs, and enforce strict rate/budget quotas.",
        example: "Downloading an unverified fine-tuned '.pkl' model executes arbitrary Python during deserialization before a single inference prompt even runs.",
        takeaways: [
          "Prefer SafeTensors over pickle formats to eliminate arbitrary code execution on model load.",
          "Enforce per-user token/tool budgets to prevent denial-of-wallet attacks.",
          "Isolate AI-generated code execution inside ephemeral containers or microVMs with no host secrets."
        ],
        commands: [
          { label: "Enforce safe loading pattern", cmd: "safetensors.torch.load_file('model.safetensors')  # never untrusted torch.load()" }
        ],
        lab: { name: "OWASP Top 10 for LLM Apps", url: "https://genai.owasp.org/llm-top-10/" },
        videos: [
          { id: "a2-v1", title: "Securing AI Agents with Zero Trust", creator: "IBM Technology", duration: "13:33", published: "2026", url: "https://www.youtube.com/watch?v=d8d9EZHU7fw" },
          { id: "a2-v2", title: "OWASP Top 10 for LLM Applications (2026) Breakdown", creator: "Team BWCH", duration: "10:06", published: "2026", url: "https://www.youtube.com/watch?v=dnb2_QEF65g" }
        ],
        questions: [
          { topic: "Model Supply Chain", q: "Why prefer SafeTensors over Python pickle (.pkl/.pt) for downloading third-party model weights?", opts: ["Pickle allows arbitrary code execution during deserialization; SafeTensors stores pure tensor data", "SafeTensors uses FTP", "Pickle only works on GPUs", "No security difference"], ans: 0, exp: "Deserializing untrusted pickle files can execute arbitrary OS commands." },
          { topic: "Excessive Agency", q: "An LLM support bot has both read-invoice and delete-customer-account DB permissions. Which OWASP LLM risk is this?", opts: ["Excessive Agency", "CSRF", "VLAN Hopping", "Clickjacking"], ans: 0, exp: "Grant agents only the narrowest tools required for their task." },
          { topic: "Denial of Wallet", q: "Attack exhausting an organization's API bill via recursive or ultra-long prompts:", opts: ["Unbounded Consumption", "ARP Poisoning", "SQLi", "Kerberoasting"], ans: 0, exp: "Rate limits, max tokens, and spend caps mitigate unbounded consumption." },
          { topic: "Sandboxing", q: "Safest environment to run code dynamically generated by an AI agent:", opts: ["Directly on the production host as root", "Ephemeral isolated container or microVM with restricted network and no secrets", "Inside the admin browser tab", "Via SSH to the DB server"], ans: 1, exp: "Hard isolation limits blast radius if generated code is malicious or hijacked." },
          { topic: "MCP / Tools", q: "Risk of connecting an agent to untrusted external tool servers:", opts: ["Faster response time", "Tool description poisoning or silent schema changes hijacking agent actions", "Better CSS", "Automatic TLS upgrades"], ans: 1, exp: "Verify, pin, and audit external tool schemas just like software dependencies." }
        ]
      }
    ]
  }
];

// Curated Quick-Reference Tables for the Tools Workbench
const REF_PORTS = [
  { port: "20 / 21", proto: "TCP", service: "FTP", note: "Cleartext file transfer; migrate to SFTP/FTPS." },
  { port: "22", proto: "TCP", service: "SSH / SFTP", note: "Encrypted remote administration; disable password auth in favor of Ed25519." },
  { port: "23", proto: "TCP", service: "Telnet", note: "Legacy plaintext remote shell; always disable." },
  { port: "25", proto: "TCP", service: "SMTP", note: "Mail relay; enforce STARTTLS, SPF, DKIM, and DMARC." },
  { port: "53", proto: "UDP / TCP", service: "DNS", note: "Name resolution; monitor long TXT payloads for tunneling." },
  { port: "80", proto: "TCP", service: "HTTP", note: "Unencrypted web traffic; redirect immediately to 443 with HSTS." },
  { port: "88", proto: "TCP / UDP", service: "Kerberos", note: "Active Directory authentication; watch TGS requests for Kerberoasting." },
  { port: "123", proto: "UDP", service: "NTP", note: "Time sync; critical for accurate SIEM correlation across hosts." },
  { port: "389 / 636", proto: "TCP", service: "LDAP / LDAPS", note: "Directory queries; require channel binding and LDAPS." },
  { port: "443", proto: "TCP / UDP", service: "HTTPS / QUIC", note: "TLS 1.3 encrypted web and API transport." },
  { port: "445", proto: "TCP", service: "SMB", note: "Windows file sharing; primary lateral movement & ransomware vector." },
  { port: "3306", proto: "TCP", service: "MySQL", note: "Never expose directly to the public internet." },
  { port: "3389", proto: "TCP / UDP", service: "RDP", note: "Remote Desktop; place behind Zero Trust proxy/VPN with MFA." },
  { port: "5432", proto: "TCP", service: "PostgreSQL", note: "Enforce TLS, least-privilege roles, and private VPC binding." },
  { port: "6379", proto: "TCP", service: "Redis", note: "In-memory store; enable ACL auth and bind to loopback/private net." },
  { port: "6443", proto: "TCP", service: "Kubernetes API", note: "Control plane endpoint; strictly restrict via RBAC and IP allow-list." }
];

const REF_EVENTS = [
  { id: "4624", source: "Security", name: "Successful Logon", note: "Inspect Logon Type (2 interactive, 3 network, 10 RDP) and source IP." },
  { id: "4625", source: "Security", name: "Failed Logon", note: "High volume indicates password spraying, brute force, or misconfigured services." },
  { id: "4648", source: "Security", name: "Explicit Credentials Used", note: "RunAs or lateral movement using alternate credentials." },
  { id: "4688", source: "Security", name: "Process Creation", note: "Enable command-line logging GPO for full argument visibility." },
  { id: "4698", source: "Security", name: "Scheduled Task Created", note: "Common persistence mechanism; audit executable path and trigger." },
  { id: "4720", source: "Security", name: "User Account Created", note: "Verify authorized provisioning; pair with 4728/4732 admin group additions." },
  { id: "4769", source: "Security", name: "Kerberos Service Ticket (TGS)", note: "Watch RC4 (0x17) encryption anomalies signaling Kerberoasting." },
  { id: "1102", source: "Security", name: "Audit Log Cleared", note: "High-priority defense-evasion alert; investigate immediately." },
  { id: "7045", source: "System", name: "New Service Installed", note: "Frequently used by PsExec, Cobalt Strike, and ransomware for persistence." },
  { id: "Sysmon 1", source: "Sysmon", name: "Process Create", note: "Rich parent-child lineage, hashes, and full command line." },
  { id: "Sysmon 3", source: "Sysmon", name: "Network Connection", note: "Maps outbound sockets to the exact initiating executable." },
  { id: "Sysmon 11", source: "Sysmon", name: "File Created", note: "Spot dropped scripts/binaries in AppData, Temp, or Startup." },
  { id: "Sysmon 22", source: "Sysmon", name: "DNS Query", note: "Links queried domains directly to the originating process." }
];

const REF_MITRE = [
  { id: "TA0043", tactic: "Reconnaissance", focus: "Passive OSINT, domain enumeration, employee/tech profiling." },
  { id: "TA0001", tactic: "Initial Access", focus: "Phishing, public-facing exploits, valid accounts, supply chain." },
  { id: "TA0002", tactic: "Execution", focus: "PowerShell, Bash, scripting interpreters, malicious containers." },
  { id: "TA0003", tactic: "Persistence", focus: "Scheduled tasks, cron, SSH keys, systemd units, new services." },
  { id: "TA0004", tactic: "Privilege Escalation", focus: "SUID, sudo misconfig, SeImpersonate, over-privileged IAM." },
  { id: "TA0005", tactic: "Defense Evasion", focus: "Log clearing (1102), obfuscation, disabling EDR, living-off-the-land." },
  { id: "TA0006", tactic: "Credential Access", focus: "LSASS dumps, Kerberoasting, credential stuffing, leaked .env secrets." },
  { id: "TA0008", tactic: "Lateral Movement", focus: "SMB/WinRM/SSH pivoting, Pass-the-Hash, RDP hijacking." },
  { id: "TA0010", tactic: "Exfiltration", focus: "C2 channels, DNS tunneling, cloud storage syncs, compressed archives." },
  { id: "TA0040", tactic: "Impact", focus: "Ransomware encryption, service disruption, data destruction, resource hijacking." }
];