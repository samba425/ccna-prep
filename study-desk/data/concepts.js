/* Concept library: fundamentals each question links to. Text uses the app's mini-markup:
   blank line = paragraph, "- " bullets, `code`, **bold**, ```cli blocks```, | tables |. */
(function () {
  const C = (window.CCNA.concepts = {});
  const add = (id, o) => (C[id] = o);

  /* ===================== 1. NETWORK FUNDAMENTALS ===================== */
  add('components', { title: 'Network devices and what each one does', domain: 'fund', subs: ['components'],
    summary: 'Each device works at a particular layer and makes a particular kind of decision.',
    body: `| Device | Layer | Decides using | Key job |
|---|---|---|---|
| Router | 3 | Destination IP + routing table | Connects different networks/subnets, separates broadcast domains, chooses paths |
| Layer 2 switch | 2 | Destination MAC + MAC table | Forwards frames inside a LAN/VLAN; every port is its own collision domain |
| Layer 3 (multilayer) switch | 2 + 3 | MAC and IP | Switches at wire speed and routes between VLANs with SVIs |
| Firewall / NGFW | 3–7 | Stateful session table, policies, applications | Permits or blocks traffic between security zones; NGFW adds application awareness, IPS, URL filtering, malware protection |
| IPS / IDS | 3–7 | Signatures, anomalies | IPS sits **inline** and can drop attacks; IDS gets a **copy** and only alerts |
| Access point | 1–2 | — | Bridges 802.11 wireless clients to the wired LAN |
| Wireless LAN controller | — | — | Centrally manages lightweight APs: configuration, RF, security, roaming |
| Endpoints / servers | — | — | Hosts that originate and consume traffic; servers provide services |
| PoE switch | 1 | — | Supplies power over the Ethernet cable to phones, APs, cameras |

**Stateful** firewalls remember outbound sessions and automatically allow the matching return traffic; a stateless ACL has no such memory.`,
    keyPoints: ['Routers break up broadcast domains; switches break up collision domains.', 'IPS = inline, can block. IDS = out of band, alerts only.', 'A next-generation firewall adds application visibility (AVC), IPS, URL filtering and AMP to stateful filtering.', 'A Layer 3 switch routes between VLANs using SVIs (`interface vlan X`).'],
    checks: [
      { q: 'Which device inspects traffic inline and can drop malicious packets?', o: ['IDS', 'IPS', 'Layer 2 switch', 'Hub'], a: 1, e: 'An IPS sits in the traffic path; an IDS only receives copies and raises alerts.' },
      { q: 'What does a router do with a broadcast frame received on one interface?', o: ['Floods it out every interface', 'Does not forward it to other networks', 'Converts it to unicast', 'Sends it to the default gateway'], a: 1, e: 'Routers terminate broadcast domains: each router interface is a separate broadcast domain.' },
      { q: 'A firewall lets reply traffic back in only for sessions started from inside. What makes this possible?', o: ['Stateful inspection', 'Port security', 'NAT overload', 'Spanning tree'], a: 0, e: 'Stateful firewalls track sessions in a state table and permit matching return traffic automatically.' },
      { q: 'Which device lets VLAN 10 and VLAN 20 hosts talk without an external router?', o: ['Layer 2 switch', 'Access point', 'Layer 3 switch with SVIs', 'Hub'], a: 2, e: 'A multilayer switch routes between VLANs using switched virtual interfaces.' },
    ] });

  add('architecture', { title: 'Topology architectures: campus, data centre, WAN and cloud', domain: 'fund', subs: ['architecture'],
    summary: 'Architecture choices trade cost, scale and fault tolerance.',
    body: `**Three-tier campus**: access (end devices, PoE, port security), distribution (aggregation, routing between VLANs, policy), core (fast transport between distribution blocks, no packet manipulation).

**Two-tier / collapsed core**: distribution and core merged for small and medium sites.

**Spine-leaf** (data centre): every leaf connects to every spine; leaves never connect to leaves, spines never to spines. Any server is always the same number of hops (leaf–spine–leaf) from another, so latency is predictable and you scale by adding leaves or spines.

**SOHO**: one device often combines router, switch, firewall and AP.

**WAN**: point-to-point leased lines (simple, dedicated, expensive), hub-and-spoke (cheaper, hub is a single point of failure), full mesh (most redundant, most links: n(n−1)/2), MPLS (provider routes your traffic, any-to-any), Metro Ethernet, Internet VPN.

**Cloud**: IaaS (you manage OS and up), PaaS (you manage apps and data), SaaS (you just use the application). On-premises means you own and operate everything.`,
    keyPoints: ['Spine-leaf: every leaf connects to every spine; consistent hop count.', 'Core layer: speed and redundancy, avoid ACLs and heavy processing there.', 'Full mesh links = n(n−1)/2.', 'SaaS: provider runs everything; IaaS: you run the OS.'],
    checks: [
      { q: 'In a spine-leaf design, what is connected to each leaf switch?', o: ['Only one spine', 'Every spine switch', 'Every other leaf', 'Only the core router'], a: 1, e: 'Each leaf has an uplink to every spine; leaves do not interconnect.' },
      { q: 'Which campus layer typically enforces policy and routes between VLANs?', o: ['Access', 'Distribution', 'Core', 'Physical'], a: 1, e: 'Distribution aggregates access switches and applies routing and policy.' },
      { q: 'How many links does a full mesh of 5 sites need?', o: ['5', '8', '10', '20'], a: 2, e: '5 × 4 / 2 = 10.' },
      { q: 'With SaaS, who manages the operating system and the application?', o: ['The customer', 'The cloud provider', 'Both share the OS', 'The ISP'], a: 1, e: 'In SaaS the provider manages everything; the customer only uses the application.' },
    ] });

  add('cabling', { title: 'Cabling, interfaces, duplex and interface errors', domain: 'fund', subs: ['cabling'],
    summary: 'Match the medium to distance and environment, and read interface counters to find physical problems.',
    body: `**Copper (UTP)**: up to 100 m, cheap, susceptible to EMI. Cat5e/6 for 1 Gbps, Cat6a for 10 Gbps. Auto-MDIX removes the need for crossover cables.

**Fibre**: immune to EMI, longer distances. **Multimode** (larger core, LED/VCSEL, shorter runs within buildings, OM3/OM4 aqua). **Single-mode** (9 µm core, laser, kilometres, between buildings). Transceivers: SFP (1G), SFP+ (10G), QSFP (40/100G).

**Duplex**: half duplex uses CSMA/CD and suffers collisions; full duplex sends and receives at the same time with no collisions. Both ends must agree. A **duplex mismatch** (one side full, one half) causes **late collisions** on the half-duplex side and CRC/runts on the full side. If autonegotiation fails, a 10/100 port defaults to half duplex.

**Reading \`show interfaces\`**:
- **CRC / input errors**: frames corrupted on the wire — bad cable, EMI, duplex mismatch.
- **Runts**: frames < 64 bytes; **giants**: > 1518 bytes.
- **Collisions / late collisions**: half duplex or duplex mismatch.
- **Output drops / queue drops**: congestion — more traffic than the interface can send.
- **Input queue drops / overruns**: the device cannot process incoming traffic fast enough.`,
    cli: '```\nSW1#show interfaces gi0/1\nGigabitEthernet0/1 is up, line protocol is up\n  Full-duplex, 1000Mb/s, media type is 10/100/1000BaseTX\n     0 runts, 0 giants, 0 throttles\n     1837 input errors, 1801 CRC, 0 frame, 0 overrun, 0 ignored\n     0 output errors, 0 collisions, 0 late collision\n```',
    keyPoints: ['Late collisions → duplex mismatch.', 'Rising CRC with a good duplex → physical layer (cable, EMI).', 'Single-mode = long distance, laser; multimode = shorter, cheaper optics.', 'UTP maximum segment 100 m.'],
    checks: [
      { q: 'An interface shows a growing number of late collisions. Most likely cause?', o: ['Wrong VLAN', 'Duplex mismatch', 'Missing default route', 'STP blocking'], a: 1, e: 'Late collisions happen on the half-duplex side of a duplex mismatch.' },
      { q: 'Which cable suits a 2 km link between buildings?', o: ['Cat6 UTP', 'Multimode fibre', 'Single-mode fibre', 'Coaxial'], a: 2, e: 'Single-mode fibre with laser optics reaches many kilometres.' },
      { q: 'What do runts indicate?', o: ['Frames over 1518 bytes', 'Frames under 64 bytes', 'Output congestion', 'Routing loops'], a: 1, e: 'Runts are undersized frames, often from collisions.' },
    ] });

  add('osi', { title: 'OSI and TCP/IP models', domain: 'fund', subs: ['osi-tcpip'],
    summary: 'Layers describe who adds which header and which device reads it.',
    body: `The OSI model has seven layers; TCP/IP collapses them into four or five. Each layer adds its header on the way down (**encapsulation**) and removes it on the way up (**de-encapsulation**).

| OSI | PDU | Addresses / examples | TCP/IP |
|---|---|---|---|
| 7–5 Application, Presentation, Session | Data | HTTP, DNS, SSH, TLS | Application |
| 4 Transport | Segment (TCP) / datagram (UDP) | Port numbers | Transport |
| 3 Network | Packet | IP addresses, routers | Internet |
| 2 Data link | Frame | MAC addresses, switches | Link / network access |
| 1 Physical | Bits | Cables, signals | Link / network access |`,
    viz: [{ type: 'osi' }],
    keyPoints: ['Segment = L4, packet = L3, frame = L2.', 'Routers read L3; switches read L2.', 'TCP/IP application layer covers OSI 5–7.'],
    checks: [
      { q: 'At which layer are source and destination port numbers added?', o: ['Layer 2', 'Layer 3', 'Layer 4', 'Layer 7'], a: 2, e: 'Ports belong to the transport layer (TCP/UDP).' },
      { q: 'What is the PDU at the data link layer?', o: ['Packet', 'Frame', 'Segment', 'Bit'], a: 1, e: 'Layer 2 encapsulates packets into frames with MAC addresses and an FCS.' },
      { q: 'A router forwards based on information found at which layer?', o: ['1', '2', '3', '4'], a: 2, e: 'Routers use the destination IP address — Layer 3.' },
    ] });

  add('tcp-udp', { title: 'TCP, UDP and well-known ports', domain: 'fund', subs: ['tcp-udp'],
    summary: 'TCP trades speed for reliability; UDP trades reliability for speed.',
    body: `| | TCP | UDP |
|---|---|---|
| Connection | Three-way handshake (SYN, SYN-ACK, ACK) | None |
| Reliability | Sequence numbers, ACKs, retransmission | None — application must cope |
| Ordering | Reordered by sequence number | Not guaranteed |
| Flow control | Sliding window | None |
| Header | 20 bytes minimum | 8 bytes |
| IP protocol number | 6 | 17 |

**Common ports**: FTP 20/21 (TCP), SSH 22, Telnet 23, SMTP 25, DNS 53 (UDP for queries, TCP for zone transfers and large replies), DHCP 67 server / 68 client (UDP), TFTP 69 (UDP), HTTP 80, POP3 110, NTP 123 (UDP), IMAP 143, SNMP 161 agent / 162 traps (UDP), HTTPS 443, Syslog 514 (UDP), RDP 3389.

Voice and video use UDP because a late packet is useless — retransmitting it would only add delay.`,
    viz: [{ type: 'tcp' }],
    keyPoints: ['TCP = connection-oriented, reliable, windowing. UDP = connectionless, best-effort, low overhead.', 'DHCP 67/68, TFTP 69, SNMP 161/162, Syslog 514, NTP 123 are UDP.', 'SSH 22, Telnet 23, HTTPS 443, FTP 21 are TCP.', 'TRAP: DNS uses both UDP and TCP 53.'],
    checks: [
      { q: 'Which feature belongs to UDP rather than TCP?', o: ['Windowing', 'Sequencing', 'Lower overhead with no acknowledgments', 'Three-way handshake'], a: 2, e: 'UDP has an 8-byte header and no ACKs or handshake.' },
      { q: 'Which port does an SNMP manager listen on for traps?', o: ['UDP 161', 'UDP 162', 'TCP 22', 'UDP 514'], a: 1, e: 'Agents listen on 161; managers receive traps on 162.' },
      { q: 'Why does VoIP use UDP?', o: ['It needs guaranteed delivery', 'Retransmitted voice would arrive too late to be useful', 'UDP encrypts traffic', 'TCP cannot carry audio'], a: 1, e: 'Real-time traffic prefers low delay over retransmission.' },
      { q: 'What is the TCP flag sequence for connection setup?', o: ['SYN, ACK, FIN', 'SYN, SYN-ACK, ACK', 'ACK, SYN, RST', 'FIN, ACK, SYN'], a: 1, e: 'Client SYN, server SYN-ACK, client ACK.' },
    ] });

  add('subnetting', { title: 'IPv4 addressing and subnetting from first principles', domain: 'fund', subs: ['ipv4'],
    summary: 'An IPv4 address is 32 bits; the prefix length says how many of them name the network.',
    body: `An IPv4 address is 32 bits written as four decimal **octets** (e.g. 10.10.13.214). The **subnet mask** (or prefix length, CIDR notation /n) marks the first n bits as the **network portion**; the remaining 32−n bits are the **host portion**.

**Network address**: all host bits 0. **Broadcast address**: all host bits 1. **Usable hosts**: 2^(host bits) − 2. A /31 has 2 usable addresses on point-to-point links (RFC 3021); a /32 is a single host route.

**The block-size method** (fast and reliable):
1. Find the "interesting" octet — the one where the mask is not 255 or 0.
2. Block size = 256 − mask value in that octet (e.g. /29 → mask 248 → block 8).
3. Subnets start at multiples of the block size: 0, 8, 16 … 208, 216 …
4. Find the multiple at or below the address's octet → network. Next multiple − 1 → broadcast.

Example: 10.10.13.214/29 → block 8 → 208 ≤ 214 < 216 → network 10.10.13.208, broadcast .215, hosts .209–.214.

**Sizing a subnet for N hosts**: find the smallest h where 2^h − 2 ≥ N; prefix = 32 − h. 30–40 users → 2^6−2 = 62 → /26. 320 users → 2^9−2 = 510 → /23.

| Prefix | Mask | Block | Hosts |
|---|---|---|---|
| /24 | 255.255.255.0 | 256 | 254 |
| /25 | .128 | 128 | 126 |
| /26 | .192 | 64 | 62 |
| /27 | .224 | 32 | 30 |
| /28 | .240 | 16 | 14 |
| /29 | .248 | 8 | 6 |
| /30 | .252 | 4 | 2 |
| /23 | 255.255.254.0 | 2 in 3rd octet | 510 |
| /22 | 255.255.252.0 | 4 in 3rd octet | 1022 |
| /20 | 255.255.240.0 | 16 in 3rd octet | 4094 |

**Private ranges (RFC 1918)**: 10.0.0.0/8, 172.16.0.0/12 (172.16–172.31), 192.168.0.0/16. 169.254.0.0/16 is APIPA (link-local, DHCP failed). 127.0.0.0/8 is loopback.`,
    viz: [{ type: 'subnet', ip: '10.10.13.214', prefix: 29 }],
    keyPoints: ['Hosts = 2^h − 2; subnets created = 2^(borrowed bits).', 'Block size = 256 − interesting mask octet.', 'Network = host bits all 0; broadcast = host bits all 1.', 'TRAP: 172.32.x.x is NOT private; 172.16.0.0/12 ends at 172.31.255.255.', 'TRAP: a "subnet for 60 hosts" needs /26 (62), not /27 (30).'],
    checks: [
      { q: 'What is the broadcast address of 192.168.5.77/27?', o: ['192.168.5.63', '192.168.5.95', '192.168.5.79', '192.168.5.127'], a: 1, e: '/27 → block 32: subnets 64–95, so broadcast is .95.' },
      { q: 'Smallest prefix that fits 500 hosts?', o: ['/24', '/23', '/22', '/25'], a: 1, e: '2^9 − 2 = 510 ≥ 500 → 9 host bits → /23.' },
      { q: 'Which address is a usable host in 10.1.4.0/22?', o: ['10.1.4.0', '10.1.7.255', '10.1.6.255', '10.1.8.1'], a: 2, e: '/22 spans 10.1.4.0–10.1.7.255; 10.1.6.255 is inside and is neither network nor broadcast.' },
      { q: 'How many usable hosts does a /28 provide?', o: ['16', '14', '30', '12'], a: 1, e: '4 host bits → 16 − 2 = 14.' },
      { q: 'Which address is private?', o: ['172.33.1.1', '192.169.1.1', '172.20.10.5', '11.0.0.1'], a: 2, e: '172.16.0.0–172.31.255.255 is the RFC 1918 Class B private block.' },
    ] });

  add('ipv6', { title: 'IPv6 addressing: format, types, EUI-64 and SLAAC', domain: 'fund', subs: ['ipv6'],
    summary: '128 bits in eight hex groups; the type is recognisable from the first few hex digits.',
    body: `An IPv6 address is **128 bits**, written as eight 16-bit groups of hex. Shorten it by (1) removing **leading** zeros in a group and (2) replacing **one** run of consecutive all-zero groups with \`::\`. LANs normally use a **/64**: 64-bit prefix + 64-bit interface ID.

| Type | Prefix | Notes |
|---|---|---|
| Global unicast | 2000::/3 (2xxx, 3xxx) | Publicly routable, like public IPv4 |
| Unique local | FC00::/7 (FD00::/8 used) | Private, like RFC 1918; not routed on the Internet |
| Link-local | FE80::/10 | Automatic on every IPv6 interface; never routed; used as next hop and by routing protocols |
| Multicast | FF00::/8 | FF02::1 all nodes, FF02::2 all routers, FF02::5/6 OSPFv3, FF02::1:FFxx:xxxx solicited-node |
| Anycast | from unicast space | Same address on several devices; nearest one answers |
| Loopback / unspecified | ::1 / :: | |

IPv6 has **no broadcast**. ARP is replaced by **NDP** (ICMPv6): Router Solicitation/Advertisement (RS/RA) and Neighbor Solicitation/Advertisement (NS/NA). **SLAAC**: a host learns the /64 prefix from an RA and builds its own interface ID (EUI-64 or random). **Stateless DHCPv6** adds DNS info; **stateful DHCPv6** assigns addresses.

**EUI-64**: split the 48-bit MAC, insert FFFE in the middle, flip the 7th bit of the first byte.`,
    viz: [{ type: 'eui64', mac: '0050.3e12.ab34', prefix: '2001:db8:1:1::/64' }, { type: 'ipv6', addr: '2001:0db8:0000:0000:0000:ff00:0042:8329' }],
    cli: '```\nR1(config)#ipv6 unicast-routing\nR1(config)#interface gi0/0\nR1(config-if)#ipv6 address 2001:db8:1:1::1/64\nR1(config-if)#interface gi0/1\nR1(config-if)#ipv6 address 2001:db8:1:2::/64 eui-64\nR1(config-if)#ipv6 address autoconfig      ! SLAAC on a router interface\nR1#show ipv6 interface brief\n```',
    keyPoints: ['`::` only once per address.', 'FE80::/10 link-local, FC00::/7 unique local, 2000::/3 global, FF00::/8 multicast.', 'EUI-64 inserts FFFE and flips bit 7 (U/L).', '`ipv6 unicast-routing` is needed for a router to forward IPv6.', 'TRAP: IPv6 has no broadcast address.'],
    checks: [
      { q: 'Which prefix identifies a unique local address?', o: ['FE80::/10', 'FC00::/7', '2000::/3', 'FF00::/8'], a: 1, e: 'Unique local addresses come from FC00::/7 (FD00::/8 in practice).' },
      { q: 'Which is a valid compression of 2001:0db8:0000:0000:0001:0000:0000:0001?', o: ['2001:db8::1::1', '2001:db8::1:0:0:1', '2001:db8:0:0:1::1:0', '2001:db8::1:1'], a: 1, e: 'Only one :: allowed; replacing the first zero run gives 2001:db8::1:0:0:1.' },
      { q: 'What replaces ARP in IPv6?', o: ['DHCPv6', 'Neighbor Discovery (NS/NA)', 'IGMP', 'CDP'], a: 1, e: 'NDP uses ICMPv6 Neighbor Solicitation and Advertisement.' },
      { q: 'What does the eui-64 keyword do?', o: ['Assigns a random host ID', 'Builds the interface ID from the MAC address', 'Uses DHCPv6', 'Creates a link-local only'], a: 1, e: 'It derives the 64-bit interface ID from the 48-bit MAC.' },
    ] });

  add('host-ip', { title: 'Checking IP settings on Windows, macOS and Linux', domain: 'fund', subs: ['host-ip'],
    summary: 'Know which command shows address, mask, gateway and DNS on each OS.',
    body: `| Task | Windows | macOS | Linux |
|---|---|---|---|
| Address, mask, gateway | \`ipconfig\` (\`/all\` adds MAC, DHCP, DNS) | \`ifconfig\`, \`networksetup -getinfo Wi-Fi\` | \`ip addr\` (\`ip a\`), \`ifconfig\` |
| Routing table / gateway | \`route print\`, \`netstat -r\` | \`netstat -rn\` | \`ip route\` |
| DNS servers | \`ipconfig /all\` | \`scutil --dns\` | \`cat /etc/resolv.conf\` |
| ARP cache | \`arp -a\` | \`arp -a\` | \`ip neigh\` |
| Renew DHCP | \`ipconfig /release\`, \`/renew\` | — | \`dhclient\` |
| Path / reachability | \`tracert\`, \`ping\` | \`traceroute\`, \`ping\` | \`traceroute\`, \`ping\` |

An address in **169.254.0.0/16** (APIPA) means the host asked for DHCP and got no answer.`,
    keyPoints: ['`ipconfig /all` shows MAC, DHCP server, lease and DNS.', 'Linux: `ip addr`, `ip route`; macOS: `ifconfig`, `netstat -rn`.', '169.254.x.x = DHCP failed.'],
    checks: [
      { q: 'Which Windows command shows the DNS servers and the MAC address?', o: ['ipconfig', 'ipconfig /all', 'route print', 'arp -d'], a: 1, e: '`/all` adds physical address, DHCP and DNS details.' },
      { q: 'A PC has 169.254.20.7. What happened?', o: ['Static IP misconfigured', 'It could not reach a DHCP server', 'It is a router', 'NAT failed'], a: 1, e: 'APIPA is self-assigned when DHCP gets no reply.' },
    ] });

  add('wireless-rf', { title: 'Wireless principles: RF, channels and SSIDs', domain: 'fund', subs: ['wireless-rf'],
    summary: 'Wi-Fi shares the air: pick non-overlapping channels and understand the service set terms.',
    body: `**Bands**: 2.4 GHz (longer range, crowded, 3 non-overlapping channels 1/6/11), 5 GHz (more channels, less interference, shorter range), 6 GHz (Wi-Fi 6E/7, many wide channels).

**Service sets**: **SSID** is the network name. A **BSS** is one AP and its clients, identified by the AP radio's MAC (**BSSID**). An **ESS** is several APs sharing an SSID so clients can roam. **IBSS** is ad hoc (no AP). A **distribution system** is the wired network behind the APs.

**RF terms**: RSSI (received signal strength, dBm, closer to 0 = stronger), noise floor, **SNR** = signal − noise (higher is better), interference, absorption, reflection, multipath. Wi-Fi is half duplex and uses **CSMA/CA** (collision avoidance).

| Standard | Name | Band |
|---|---|---|
| 802.11n | Wi-Fi 4 | 2.4 / 5 GHz |
| 802.11ac | Wi-Fi 5 | 5 GHz |
| 802.11ax | Wi-Fi 6 / 6E | 2.4 / 5 / 6 GHz |`,
    viz: [{ type: 'channels' }],
    keyPoints: ['Non-overlapping 2.4 GHz: 1, 6, 11.', 'BSSID = AP radio MAC; ESS = multiple BSSs, same SSID.', 'Wi-Fi uses CSMA/CA, half duplex.', 'SNR = signal minus noise; higher is better.'],
    checks: [
      { q: 'Which set of 2.4 GHz channels do not overlap?', o: ['1, 5, 9', '1, 6, 11', '2, 7, 12', '1, 4, 8'], a: 1, e: 'Channel centres are 5 MHz apart, ~22 MHz wide; 1/6/11 avoid overlap.' },
      { q: 'What uniquely identifies a BSS?', o: ['SSID', 'BSSID (AP radio MAC)', 'VLAN ID', 'Channel number'], a: 1, e: 'Many BSSs can share an SSID; the BSSID is unique.' },
      { q: 'Several APs share one SSID so users can roam. What is this called?', o: ['IBSS', 'BSS', 'ESS', 'Mesh BSS only'], a: 2, e: 'An extended service set joins multiple BSSs.' },
    ] });

  add('virtualization', { title: 'Virtualization: VMs, containers and VRFs', domain: 'fund', subs: ['virtualization'],
    summary: 'Share one physical resource among many isolated logical ones.',
    body: `**Virtual machines**: a **hypervisor** emulates hardware so several guest operating systems run on one server. **Type 1** (bare-metal: ESXi, Hyper-V, KVM) runs directly on hardware; **Type 2** (hosted: VirtualBox, VMware Workstation) runs on top of a host OS. Each VM has its own full OS, virtual NICs and connects through a **virtual switch**.

**Containers** (Docker, orchestrated by Kubernetes): share the host's OS kernel and package only the application and its libraries — lighter, faster to start, less isolation than VMs.

**VRF** (virtual routing and forwarding): several independent routing tables on one router. Interfaces belong to one VRF; overlapping IP ranges in different VRFs do not conflict. Used for multi-tenant and MPLS VPN networks.`,
    keyPoints: ['Type 1 hypervisor = bare metal; Type 2 = runs on a host OS.', 'Containers share the host kernel; VMs each have a guest OS.', 'VRFs give separate routing tables and allow overlapping addresses.'],
    checks: [
      { q: 'What do containers share that VMs do not?', o: ['Applications', 'The host OS kernel', 'Virtual switches', 'Storage'], a: 1, e: 'Containers run on the host kernel; each VM boots its own OS.' },
      { q: 'Which technology lets one router keep separate routing tables so two customers can both use 10.0.0.0/8?', o: ['VLAN', 'VRF', 'HSRP', 'NAT64'], a: 1, e: 'VRFs isolate routing tables per tenant.' },
    ] });

  add('switching', { title: 'Ethernet switching: MAC learning, flooding and forwarding', domain: 'fund', subs: ['switching'],
    summary: 'Switches learn from the source MAC and forward on the destination MAC.',
    body: `An Ethernet frame carries destination MAC, source MAC, EtherType, payload and an FCS (CRC) trailer. A switch:

1. **Learns**: records the **source** MAC and the incoming port in its MAC (CAM) table (default aging 300 s).
2. **Forwards**: if the **destination** MAC is in the table, sends the frame out that port only (and **filters** it if that port is the one it arrived on).
3. **Floods**: if the destination is unknown (unknown unicast), broadcast (FFFF.FFFF.FFFF) or multicast without snooping — sends it out every port in the VLAN except the incoming one.

Each switch port is its own **collision domain**; all ports in one VLAN form one **broadcast domain**. Switching methods: **store-and-forward** (checks FCS first, Cisco default), **cut-through** (forwards after reading the destination MAC — lower latency, forwards errors).`,
    viz: [{ type: 'switching' }, { type: 'arp' }],
    cli: '```\nSW1#show mac address-table dynamic\n          Mac Address Table\n-------------------------------------------\nVlan    Mac Address       Type        Ports\n----    -----------       --------    -----\n  10    0050.7966.6800    DYNAMIC     Gi0/1\n  10    0050.7966.6801    DYNAMIC     Gi0/2\n```',
    keyPoints: ['Learn from source MAC; forward on destination MAC.', 'Unknown unicast and broadcast are flooded within the VLAN.', 'MAC aging default 300 seconds.', 'TRAP: switches never learn from the destination address.'],
    checks: [
      { q: 'A switch receives a frame for a MAC not in its table. What does it do?', o: ['Drops it', 'Floods it out all ports in the VLAN except the source port', 'Sends it to the default gateway', 'Returns it to the sender'], a: 1, e: 'Unknown unicast frames are flooded.' },
      { q: 'Which field does a switch use to populate its MAC table?', o: ['Destination MAC', 'Source MAC', 'Source IP', 'EtherType'], a: 1, e: 'Learning uses the source address and the ingress port.' },
      { q: 'Which switching method checks the FCS before forwarding?', o: ['Cut-through', 'Fragment-free', 'Store-and-forward', 'Fast-forward'], a: 2, e: 'Store-and-forward receives the whole frame and verifies the CRC.' },
    ] });

  /* ===================== 2. NETWORK ACCESS ===================== */
  add('vlans', { title: 'VLANs, access ports and inter-VLAN routing', domain: 'access', subs: ['vlans'],
    summary: 'A VLAN is a separate broadcast domain on shared switches.',
    body: `A **VLAN** groups ports into one logical LAN, independent of physical location. Benefits: smaller broadcast domains, security separation, flexible design. Hosts in different VLANs need a **Layer 3 device** to communicate.

**Access port**: belongs to one data VLAN (plus optionally one **voice VLAN** for an IP phone, which tags voice traffic with 802.1Q while the PC's data stays untagged). Frames on access ports are untagged.

**Inter-VLAN routing** options: router-on-a-stick (one router link as a trunk with subinterfaces, \`encapsulation dot1Q <vlan>\`), or a Layer 3 switch with **SVIs** (\`interface vlan 10\`, \`ip routing\`).

VLAN 1 is the default for all ports; normal range 1–1005, extended 1006–4094. VLANs 1002–1005 are reserved.`,
    viz: [{ type: 'vlan' }],
    cli: '```\nSW1(config)#vlan 10\nSW1(config-vlan)#name SALES\nSW1(config)#interface gi0/5\nSW1(config-if)#switchport mode access\nSW1(config-if)#switchport access vlan 10\nSW1(config-if)#switchport voice vlan 20\n!\nR1(config)#interface gi0/0.10\nR1(config-subif)#encapsulation dot1Q 10\nR1(config-subif)#ip address 192.168.10.1 255.255.255.0\nSW1#show vlan brief\n```',
    keyPoints: ['One VLAN = one broadcast domain = one IP subnet (usually).', 'Voice VLAN: phone traffic tagged, PC traffic untagged on the same port.', 'Router-on-a-stick uses `encapsulation dot1Q <vlan-id>` on subinterfaces.', 'TRAP: an access port carries only one data VLAN.'],
    checks: [
      { q: 'Two PCs in VLAN 10 and VLAN 20 on the same switch cannot ping. Why?', o: ['Duplex mismatch', 'They are in different broadcast domains with no Layer 3 routing', 'STP blocks one port', 'The MAC table is full'], a: 1, e: 'Traffic between VLANs needs a router or Layer 3 switch.' },
      { q: 'Which command assigns a port to VLAN 30?', o: ['switchport trunk native vlan 30', 'switchport access vlan 30', 'vlan 30 access', 'encapsulation dot1q 30'], a: 1, e: '`switchport access vlan 30` on an access port.' },
      { q: 'What is configured on a router subinterface for router-on-a-stick?', o: ['switchport mode trunk', 'encapsulation dot1Q <vlan>', 'channel-group 1', 'ip helper-address'], a: 1, e: 'The subinterface must know which VLAN tag it handles.' },
    ] });

  add('trunking', { title: 'Trunks: 802.1Q tagging, native VLAN and DTP', domain: 'access', subs: ['trunking'],
    summary: 'A trunk carries many VLANs over one link by tagging frames.',
    body: `**802.1Q** inserts a 4-byte tag (including a 12-bit VLAN ID) into each frame on a trunk. The **native VLAN** (default VLAN 1) is sent **untagged**; both ends must agree or traffic leaks between VLANs and CDP reports a native VLAN mismatch. Best practice: change the native VLAN to an unused VLAN and prune the allowed list.

**DTP** (Dynamic Trunking Protocol, Cisco) negotiates trunking:

| | dynamic auto | dynamic desirable | trunk | access |
|---|---|---|---|---|
| dynamic auto | access | trunk | trunk | access |
| dynamic desirable | trunk | trunk | trunk | access |
| trunk | trunk | trunk | trunk | (misconfig) |

Two **auto** ports never form a trunk. \`switchport nonegotiate\` disables DTP. Older switches need \`switchport trunk encapsulation dot1q\` before \`switchport mode trunk\` (ISL is obsolete).`,
    viz: [{ type: 'vlan', native: 1 }],
    cli: '```\nSW1(config)#interface gi0/1\nSW1(config-if)#switchport trunk encapsulation dot1q\nSW1(config-if)#switchport mode trunk\nSW1(config-if)#switchport trunk native vlan 99\nSW1(config-if)#switchport trunk allowed vlan 10,20,99\nSW1(config-if)#switchport nonegotiate\nSW1#show interfaces trunk\n```',
    keyPoints: ['Native VLAN frames are untagged; must match on both ends.', 'auto + auto = no trunk; desirable initiates.', '`switchport trunk allowed vlan add X` adds without replacing the list.', 'TRAP: `allowed vlan X` (without add) replaces the whole allowed list.'],
    checks: [
      { q: 'Both ends of a link are dynamic auto. What forms?', o: ['Trunk', 'Access link', 'EtherChannel', 'Err-disabled port'], a: 1, e: 'Auto only responds; neither side initiates, so the link stays access.' },
      { q: 'How is native VLAN traffic sent on an 802.1Q trunk?', o: ['Tagged with VLAN 1', 'Untagged', 'Encrypted', 'Double-tagged'], a: 1, e: 'Native VLAN frames carry no 802.1Q tag.' },
      { q: 'Which command adds VLAN 30 to an existing allowed list without removing others?', o: ['switchport trunk allowed vlan 30', 'switchport trunk allowed vlan add 30', 'switchport access vlan 30', 'vlan 30 add'], a: 1, e: 'The `add` keyword appends; without it the list is replaced.' },
    ] });

  add('discovery', { title: 'Layer 2 discovery: CDP and LLDP', domain: 'access', subs: ['discovery'],
    summary: 'Neighbors advertise who they are; you read it to map the network.',
    body: `**CDP** is Cisco proprietary, enabled by default, sent every 60 s with a 180 s holdtime. **LLDP** (IEEE 802.1AB) is vendor-neutral, disabled by default on Cisco IOS, sent every 30 s with a 120 s holdtime. Both run at Layer 2, so neighbors do not need IP addresses, and they only see **directly connected** devices.

They reveal device ID, local and remote port, platform, capabilities, IP address and software version — useful for troubleshooting and dangerous to leave on untrusted ports.`,
    cli: '```\nSW1#show cdp neighbors detail\nSW1(config)#no cdp run              ! disable globally\nSW1(config-if)#no cdp enable          ! disable on one port\nSW1(config)#lldp run\nSW1(config-if)#lldp transmit\nSW1(config-if)#lldp receive\nSW1(config)#lldp timer 30\nSW1(config)#lldp holdtime 120\nSW1(config)#lldp reinit 2\nSW1#show lldp neighbors\n```',
    keyPoints: ['CDP: Cisco, on by default, 60 s / 180 s.', 'LLDP: open standard, off by default, 30 s / 120 s.', '`show cdp neighbors detail` shows the neighbor IP and IOS version.', 'Only directly connected neighbors are discovered.'],
    checks: [
      { q: 'Which command enables LLDP globally on a Cisco switch?', o: ['lldp enable', 'lldp run', 'cdp run lldp', 'feature lldp'], a: 1, e: '`lldp run` in global configuration.' },
      { q: 'Which shows a neighbor\'s IP address?', o: ['show cdp neighbors', 'show cdp neighbors detail', 'show ip interface brief', 'show cdp'], a: 1, e: 'The detail form includes entry addresses and software version.' },
    ] });

  add('etherchannel', { title: 'EtherChannel: bundling links with LACP, PAgP or static', domain: 'access', subs: ['etherchannel'],
    summary: 'Several physical links act as one logical link, so STP does not block them.',
    body: `EtherChannel bundles 2–8 active ports (LACP allows up to 16 with 8 standby) into one **port-channel**. Benefits: more bandwidth, redundancy (a member failing does not change the STP topology), and STP sees one link.

| Protocol | Modes | Forms when |
|---|---|---|
| LACP (IEEE 802.3ad / 802.1AX) | active, passive | at least one side **active** |
| PAgP (Cisco) | desirable, auto | at least one side **desirable** |
| Static | on | both sides **on** |

All members must match: speed, duplex, access VLAN or trunk mode, allowed and native VLANs. Load balancing is per flow, by a hash of MAC/IP/port (\`port-channel load-balance src-dst-ip\`), so one flow never exceeds one link's speed.`,
    viz: [{ type: 'etherchannel', a: 'active', b: 'passive' }],
    cli: '```\nSW1(config)#interface range gi0/1 - 2\nSW1(config-if-range)#channel-group 1 mode active\nSW1(config)#interface port-channel 1\nSW1(config-if)#switchport mode trunk\nSW1#show etherchannel summary\nFlags:  D - down  P - bundled in port-channel  I - stand-alone  s - suspended\n        S - Layer2  U - in use  SU = layer 2 port-channel in use\nGroup  Port-channel  Protocol    Ports\n1      Po1(SU)         LACP      Gi0/1(P)    Gi0/2(P)\n```',
    keyPoints: ['LACP active/passive; PAgP desirable/auto; on = no protocol.', 'passive+passive and auto+auto do not form.', 'Member ports must have identical settings.', '`show etherchannel summary`: (P) bundled, (SU) L2 in use, (s) suspended.'],
    checks: [
      { q: 'Which pair forms an LACP EtherChannel?', o: ['passive / passive', 'active / passive', 'auto / passive', 'on / active'], a: 1, e: 'LACP needs at least one active side.' },
      { q: 'Which mode is Cisco proprietary and actively negotiates?', o: ['active', 'desirable', 'on', 'passive'], a: 1, e: 'PAgP desirable initiates negotiation.' },
      { q: 'One member port has a different native VLAN. What happens?', o: ['It load-balances anyway', 'It is suspended or the bundle fails', 'STP blocks the port-channel', 'Nothing'], a: 1, e: 'Mismatched member settings keep the port out of the bundle.' },
    ] });

  add('stp', { title: 'Spanning Tree: loop prevention, Rapid PVST+ and PortFast', domain: 'access', subs: ['stp'],
    summary: 'STP turns a looped Layer 2 topology into a tree by blocking redundant ports.',
    body: `Without STP, a broadcast in a looped topology circulates forever (**broadcast storm**), MAC tables flap and frames duplicate — Ethernet has no TTL.

**Election**:
1. **Root bridge** = lowest **bridge ID** (priority, default 32768 + VLAN ID with the extended system ID, then lowest MAC). Priority is set in multiples of 4096.
2. Every non-root switch picks one **root port**: lowest root path cost; ties → lowest sender bridge ID → lowest sender port ID.
3. Each segment gets one **designated port**: from the switch with the lowest cost to root. All root bridge ports are designated.
4. All other ports are **alternate/blocking**.

**Port costs** (short method): 10 Mbps 100, 100 Mbps 19, 1 Gbps 4, 10 Gbps 2.

**802.1D states**: blocking → listening (15 s) → learning (15 s) → forwarding; max age 20 s. **RSTP (802.1w)** converges in seconds with roles root, designated, alternate, backup and states discarding, learning, forwarding. **Rapid PVST+** runs one RSTP instance per VLAN.

**Protection**: **PortFast** puts edge ports straight into forwarding (hosts only). **BPDU Guard** err-disables a PortFast port that receives a BPDU. **Root Guard** stops a port from becoming a root port. **Loop Guard** prevents a port from forwarding when BPDUs stop.`,
    viz: [{ type: 'stp' }],
    cli: '```\nSW1(config)#spanning-tree mode rapid-pvst\nSW1(config)#spanning-tree vlan 10 root primary        ! priority 24576 or lower\nSW1(config)#spanning-tree vlan 10 priority 4096\nSW1(config)#interface gi0/5\nSW1(config-if)#spanning-tree portfast\nSW1(config-if)#spanning-tree bpduguard enable\nSW1#show spanning-tree vlan 10\n```',
    keyPoints: ['Lowest bridge ID (priority then MAC) = root.', 'Root port = best path to root on each non-root switch; designated port = best port on each segment.', 'Priority in steps of 4096; default 32768 (+VLAN ID).', 'PortFast + BPDU Guard on access ports to hosts.', 'TRAP: highest priority value does NOT win — lowest does.'],
    checks: [
      { q: 'Three switches have priority 32768. Which becomes root?', o: ['The one with the highest MAC', 'The one with the lowest MAC', 'The one with most ports', 'The newest one'], a: 1, e: 'With equal priority, the lowest MAC gives the lowest bridge ID.' },
      { q: 'What does BPDU Guard do when a PortFast port receives a BPDU?', o: ['Ignores it', 'Moves the port to err-disabled', 'Makes the port root', 'Changes it to a trunk'], a: 1, e: 'It shuts the port down to protect the topology.' },
      { q: 'Which is a valid spanning-tree priority?', o: ['32000', '8192', '100', '50000'], a: 1, e: 'Priorities are multiples of 4096 from 0 to 61440.' },
      { q: 'In RSTP, what is a port that offers an alternative path to root but is discarding?', o: ['Backup', 'Alternate', 'Designated', 'Edge'], a: 1, e: 'Alternate ports back up the root port; backup ports back up a designated port on a shared segment.' },
    ] });

  add('wireless-arch', { title: 'Wireless architectures and AP modes', domain: 'access', subs: ['wireless-arch'],
    summary: 'Autonomous APs work alone; lightweight APs depend on a WLC over CAPWAP.',
    body: `**Autonomous AP**: configured individually, bridges SSIDs to VLANs itself. With several SSIDs it needs a **trunk** to the switch.

**Lightweight AP + WLC (split MAC)**: the AP handles real-time functions; the WLC handles management, security and RF. They communicate over **CAPWAP** (control UDP 5246, encrypted with DTLS; data UDP 5247). In local mode the AP connects to an **access port** and tunnels client traffic to the WLC.

**Deployment models**: centralised (WLC in the campus core), **FlexConnect** (APs at branches switch traffic locally and keep working if the WAN to the WLC fails), cloud-managed (Meraki), embedded/Mobility Express (WLC function inside a switch or AP).

**AP modes**: **local** (default: serves clients, scans other channels in idle time), **monitor** (no clients, dedicated to IDS/rogue detection/location), **FlexConnect**, **sniffer** (captures frames and sends them to an analyser such as Wireshark), **rogue detector** (listens on the wired side for rogue clients' MACs), **bridge/mesh** (links two networks wirelessly), **SE-Connect** (spectrum analysis of RF interference).`,
    viz: [{ type: 'capwap' }],
    keyPoints: ['CAPWAP: UDP 5246 control (DTLS), 5247 data.', 'Lightweight AP in local mode → access port; autonomous AP with multiple SSIDs → trunk.', 'FlexConnect = branch, local switching, survives WAN loss.', 'Sniffer mode feeds a packet analyser; monitor mode does IDS/location.'],
    checks: [
      { q: 'Which AP mode lets branch APs keep switching client traffic if the link to the WLC fails?', o: ['Local', 'Monitor', 'FlexConnect', 'Sniffer'], a: 2, e: 'FlexConnect supports local switching at remote sites.' },
      { q: 'Which ports does CAPWAP use?', o: ['TCP 5246/5247', 'UDP 5246/5247', 'UDP 12222/12223', 'TCP 443'], a: 1, e: 'UDP 5246 for control and 5247 for data (12222/12223 were LWAPP).' },
      { q: 'Which AP mode captures 802.11 frames and forwards them to Wireshark?', o: ['Sniffer', 'Bridge', 'Local', 'Rogue detector'], a: 0, e: 'Sniffer mode streams captures to a remote analyser.' },
    ] });

  add('wlc', { title: 'WLC ports, interfaces and WLAN settings', domain: 'access', subs: ['wlc'],
    summary: 'Physical ports carry logical interfaces; WLANs map SSIDs to interfaces.',
    body: `**Physical ports** on an AireOS WLC: **service port** (out-of-band management, used when the network is down; not for AP traffic), **distribution system ports** (connect to the switch, usually as 802.1Q trunks, can be bundled with **LAG**), console, redundancy port.

**Logical interfaces**: **management** (in-band management, CAPWAP endpoint for APs, RADIUS/TACACS+ source, WLC-to-WLC mobility), **virtual** (a non-routable address such as 192.0.2.1 used for DHCP relay, web-auth redirect and mobility), **dynamic interfaces** (like SVIs: map WLANs to client VLANs), **service-port interface**, **redundancy-management**.

**LAG**: all distribution ports in one EtherChannel (mode **on** — the WLC does not run LACP or PAgP); if one link fails traffic continues.

**WLAN configuration (GUI)**: General (SSID, profile name, interface), Security (Layer 2: WPA2/WPA3, PSK or 802.1X; Layer 3: web policy), QoS (Platinum = voice, Gold = video, Silver = best effort, Bronze = background), Advanced (session timeout, client exclusion, peer-to-peer blocking, FlexConnect, DHCP required).`,
    keyPoints: ['Service port = out-of-band only.', 'Management interface = APs join it, RADIUS/TACACS+ traffic, mobility.', 'Virtual interface = DHCP relay and web authentication.', 'LAG on a WLC uses mode on (no LACP).', 'QoS profiles: Platinum voice, Gold video, Silver best effort, Bronze background.'],
    checks: [
      { q: 'Which WLC port is for out-of-band management only?', o: ['Distribution system port', 'Service port', 'Redundancy port', 'LAG'], a: 1, e: 'The service port connects to an OOB management network.' },
      { q: 'Which interface sources RADIUS authentication traffic and WLC-to-WLC communication?', o: ['Virtual', 'Dynamic', 'Management', 'Service-port'], a: 2, e: 'The management interface handles in-band management, AP join and AAA traffic.' },
      { q: 'Which QoS profile suits VoIP clients?', o: ['Bronze', 'Silver', 'Gold', 'Platinum'], a: 3, e: 'Platinum is for voice.' },
    ] });

  add('mgmt-access', { title: 'Device management access: console, SSH, Telnet, HTTP/S, AAA', domain: 'access', subs: ['mgmt-access'],
    summary: 'Out-of-band access always works; in-band access must be secured.',
    body: `**Out-of-band**: console port (and AUX/modem), or a separate management network — works even when the data network is down. **In-band**: Telnet (TCP 23, cleartext — avoid), **SSH** (TCP 22, encrypted), HTTP (80) / **HTTPS** (443) GUI, SNMP.

VTY lines (\`line vty 0 15\`) control remote access: \`transport input ssh\` allows only SSH; \`login local\` uses the local user database; \`access-class\` applies an ACL to restrict which sources may connect; \`exec-timeout\` logs out idle sessions.

For many devices, use central **AAA**: **TACACS+** (TCP 49, Cisco, encrypts the whole payload, separates authentication/authorization/accounting — ideal for device administration and per-command authorization) or **RADIUS** (UDP 1812/1813, open standard, encrypts only the password — ideal for network access such as 802.1X and VPN).`,
    keyPoints: ['Console = out-of-band; SSH/Telnet/HTTPS = in-band.', 'TACACS+ TCP 49, full encryption, device admin. RADIUS UDP 1812/1813, password only, network access.', '`access-class` on VTY lines filters management sources.', 'TRAP: `access-group` is for interfaces; `access-class` is for VTY lines.'],
    checks: [
      { q: 'Which protocol encrypts the entire AAA payload and uses TCP?', o: ['RADIUS', 'TACACS+', 'SNMPv2c', 'Kerberos'], a: 1, e: 'TACACS+ uses TCP 49 and encrypts the whole body.' },
      { q: 'Which command restricts VTY lines to SSH?', o: ['transport input ssh', 'ip ssh version 2', 'login local', 'crypto key generate rsa'], a: 0, e: '`transport input ssh` blocks Telnet on those lines.' },
    ] });

  /* ===================== 3. IP CONNECTIVITY ===================== */
  add('routing-table', { title: 'Reading the routing table', domain: 'conn', subs: ['routing-table', 'forwarding'],
    summary: 'Every route line tells you its source, prefix, trust, cost and exit.',
    body: `\`show ip route\` lists one line per route:

\`O    10.10.13.0/25 [110/6576] via 10.10.10.1, 06:58:21, FastEthernet0/1\`

| Part | Meaning |
|---|---|
| O | **Route source code**: C connected, L local (/32 of the router's own interface IP), S static, O OSPF (O IA inter-area, O E2 external), D EIGRP, R RIP, B BGP, * candidate default |
| 10.10.13.0/25 | **Prefix and prefix length** (network address + mask) |
| [110/6576] | **[Administrative distance / metric]** |
| via 10.10.10.1 | **Next hop** IP |
| 06:58:21 | Time since the route was learned |
| FastEthernet0/1 | **Outgoing interface** |

**Gateway of last resort** is the default route (0.0.0.0/0) used when nothing more specific matches.

Route types by prefix: **default** route 0.0.0.0/0, **network** route (a subnet such as /24 or /25), **host** route /32, **summary** route (covers several subnets).`,
    viz: [{ type: 'lpm', dest: '10.10.13.214', routes: [{ c: 'C', p: '10.10.10.0/30', i: 'Fa0/1' }, { c: 'O', p: '10.10.13.0/25', ad: 110, m: 6576, via: '10.10.10.1', i: 'Fa0/1' }, { c: 'O', p: '10.10.13.144/28', ad: 110, m: 110, via: '10.10.10.1', i: 'Fa0/1' }, { c: 'O', p: '10.10.13.208/29', ad: 110, m: 11, via: '10.10.10.5', i: 'Fa0/2' }, { c: 'B*', p: '0.0.0.0/0', ad: 20, m: 0, via: '10.10.10.18' }] }],
    keyPoints: ['[AD/metric] — first number is trust, second is cost.', 'L routes are /32 entries for the router\'s own interface IPs.', '0.0.0.0/0 = default route = gateway of last resort.', 'O IA = OSPF inter-area; O E2 = external redistributed into OSPF.'],
    checks: [
      { q: 'In "[110/20]", what is 110?', o: ['Metric', 'Administrative distance', 'Hop count', 'Bandwidth'], a: 1, e: 'The first value is AD; the second is metric.' },
      { q: 'Which code marks the /32 of the router\'s own interface address?', o: ['C', 'L', 'S', 'H'], a: 1, e: 'Local routes are installed for every interface IP.' },
      { q: 'A route to 172.16.5.9/32 is what type?', o: ['Network route', 'Host route', 'Default route', 'Summary route'], a: 1, e: 'A /32 identifies exactly one host.' },
    ] });

  add('forwarding', { title: 'How a router chooses: longest match, then AD, then metric', domain: 'conn', subs: ['forwarding', 'routing-table'],
    summary: 'Three separate tie-breakers, applied in a strict order.',
    body: `1. **Longest prefix match** happens at forwarding time: of all routes that contain the destination, the router uses the one with the **longest prefix length** (most specific). A /29 beats a /25 beats a /8 beats 0.0.0.0/0 — regardless of AD or metric.
2. **Administrative distance** decides which **source** gets to install a route when several protocols offer the **same prefix and length**. Lower is more trusted.
3. **Metric** decides between routes to the same prefix from the **same** protocol (OSPF cost, EIGRP composite, RIP hops). Equal metrics → equal-cost load sharing (ECMP).

| Source | AD |
|---|---|
| Connected | 0 |
| Static | 1 |
| eBGP | 20 |
| EIGRP (internal) | 90 |
| OSPF | 110 |
| IS-IS | 115 |
| RIP | 120 |
| EIGRP external | 170 |
| iBGP | 200 |
| Unusable | 255 |`,
    viz: [{ type: 'lpm', dest: '10.10.13.10', routes: [{ c: 'C', p: '10.10.10.0/30', i: 'Fa0/1' }, { c: 'O', p: '10.10.13.0/25', ad: 110, m: 6576, via: '10.10.10.1', i: 'Fa0/1' }, { c: 'O', p: '10.10.13.144/28', ad: 110, m: 110, via: '10.10.10.1', i: 'Fa0/1' }, { c: 'B*', p: '0.0.0.0/0', ad: 20, m: 0, via: '10.10.10.18' }] }, { type: 'ad' }],
    keyPoints: ['Longest prefix first — always.', 'AD only compares the same prefix and length from different sources.', 'Metric only compares routes from the same protocol.', 'TRAP: a /24 static route (AD 1) loses to a /26 OSPF route for an address inside the /26.'],
    checks: [
      { q: 'Routes: S 10.0.0.0/8, O 10.1.0.0/16, D 10.1.1.0/24. Which is used for 10.1.1.5?', o: ['S 10.0.0.0/8', 'O 10.1.0.0/16', 'D 10.1.1.0/24', 'The default route'], a: 2, e: 'The /24 is the longest matching prefix.' },
      { q: 'OSPF and EIGRP both advertise 192.168.1.0/24. Which is installed?', o: ['OSPF (110)', 'EIGRP (90)', 'Both, load balanced', 'Neither'], a: 1, e: 'Same prefix → lower AD wins: EIGRP 90.' },
      { q: 'What is the AD of a static route by default?', o: ['0', '1', '5', '110'], a: 1, e: 'Static = 1, connected = 0.' },
    ] });

  add('static', { title: 'Static routing: network, host, default and floating routes', domain: 'conn', subs: ['static'],
    summary: 'You tell the router exactly where to send traffic for a prefix.',
    body: `Syntax: \`ip route <network> <mask> {next-hop-ip | exit-interface [next-hop]} [AD]\`

- **Network route**: \`ip route 172.16.2.0 255.255.255.0 192.168.1.5\`
- **Host route**: mask 255.255.255.255 (\`/32\`)
- **Default route**: \`ip route 0.0.0.0 0.0.0.0 203.0.113.1\` — becomes the gateway of last resort
- **Floating static route**: same prefix with a **higher AD** than the primary route (e.g. \`... 10.0.1.2 5\` or higher than the dynamic protocol's AD). It stays out of the routing table until the primary disappears.
- IPv6: \`ipv6 route 2001:db8:2::/64 2001:db8:12::2\`; default \`ipv6 route ::/0 ...\`. A link-local next hop needs the exit interface: \`ipv6 route ::/0 gi0/0 fe80::1\`.

Next hop vs exit interface: a **next-hop** route is recursive (the router looks up how to reach the next hop). An **exit-interface-only** route on Ethernet makes the router ARP for every destination (proxy ARP) — fine on point-to-point serial links, poor on multi-access Ethernet. A **fully specified** route gives both.

A static route is installed only if its next hop is reachable / exit interface is up.`,
    viz: [{ type: 'floating' }],
    cli: '```\nR1(config)#ip route 0.0.0.0 0.0.0.0 209.165.200.225\nR1(config)#ip route 0.0.0.0 0.0.0.0 209.165.201.5 10     ! floating backup\nR1(config)#ipv6 route ::/0 2001:db8:acad:1::1\nR1#show ip route static\nS*    0.0.0.0/0 [1/0] via 209.165.200.225\n```',
    keyPoints: ['Floating static = same prefix, higher AD than the primary.', 'Default route 0.0.0.0 0.0.0.0 / ::/0.', 'To back up OSPF (AD 110), the floating static needs AD > 110.', 'TRAP: a backup static with AD 1 would compete equally with the primary static, not float.'],
    checks: [
      { q: 'Primary route is learned by OSPF. Which AD makes a static route a backup?', o: ['1', '90', '100', '115'], a: 3, e: 'It must be higher than OSPF\'s 110 to stay out of the table.' },
      { q: 'Which command creates a host route?', o: ['ip route 10.1.1.10 255.255.255.0 gi0/1', 'ip route 10.1.1.10 255.255.255.255 192.168.1.2', 'ip route 0.0.0.0 0.0.0.0 10.1.1.10', 'ip host 10.1.1.10'], a: 1, e: 'A host route uses a /32 mask.' },
      { q: 'What does the trailing number in "ip route 0.0.0.0 0.0.0.0 10.0.0.2 200" set?', o: ['Metric', 'Tag', 'Administrative distance', 'Hop count'], a: 2, e: 'The optional final value is the AD.' },
    ] });

  add('ospf', { title: 'OSPFv2 single area', domain: 'conn', subs: ['ospf'],
    summary: 'A link-state protocol: neighbors share a map and each router computes shortest paths.',
    body: `OSPF routers form **neighbor adjacencies** using Hellos (224.0.0.5), exchange **LSAs** into an identical **link-state database** per area, and run **SPF (Dijkstra)** to compute best paths. AD **110**; metric is **cost** = reference bandwidth (default 100 Mbps) / interface bandwidth, so FastEthernet and anything faster all cost **1** unless you raise \`auto-cost reference-bandwidth\`.

**Router ID** selection: (1) \`router-id\` command, (2) highest IP on a **loopback**, (3) highest IP on an active physical interface. Changes apply after \`clear ip ospf process\`.

**Network types**: **broadcast** (Ethernet default — DR/BDR elected, Hello 10 / Dead 40), **point-to-point** (no DR/BDR, Hello 10/40; serial default, or \`ip ospf network point-to-point\` on Ethernet), non-broadcast (Hello 30/120).

**DR/BDR**: highest interface **priority** (default 1; 0 = never), then highest **router ID**; non-preemptive. DROTHERs reach Full only with DR/BDR and stay 2-Way with each other. DRs listen on 224.0.0.6.

**Neighbors must match**: area, hello/dead timers, subnet/mask, authentication, stub flag, MTU (for Full). The **process ID is local** and need not match.

Wildcard in \`network\` statements: inverse of the mask (0 = must match). \`network 10.1.1.0 0.0.0.255 area 0\` enables OSPF on interfaces in 10.1.1.0/24. Or enable per interface with \`ip ospf 1 area 0\`.

\`default-information originate\` advertises a default route into OSPF. \`passive-interface\` stops Hellos on an interface but still advertises its subnet.`,
    viz: [{ type: 'ospf-states' }, { type: 'ospf-dr' }, { type: 'ospf-match' }],
    cli: '```\nR1(config)#router ospf 1\nR1(config-router)#router-id 1.1.1.1\nR1(config-router)#network 10.1.1.0 0.0.0.255 area 0\nR1(config-router)#passive-interface gi0/2\nR1(config-router)#auto-cost reference-bandwidth 10000\nR1(config)#interface gi0/0\nR1(config-if)#ip ospf priority 255\nR1(config-if)#ip ospf network point-to-point\nR1#show ip ospf neighbor\nNeighbor ID  Pri  State        Dead Time  Address    Interface\n2.2.2.2        1  FULL/DR      00:00:35   10.1.1.2   Gi0/0\n3.3.3.3        1  2WAY/DROTHER 00:00:33   10.1.1.3   Gi0/0\n```',
    keyPoints: ['AD 110; cost = 100 Mbps / bandwidth by default.', 'RID: router-id > highest loopback > highest active interface IP.', 'DR: highest priority then highest RID; priority 0 never; not preemptive.', 'Must match: area, timers, subnet, auth, MTU. Process ID need not match.', 'TRAP: 2WAY/DROTHER between two DROTHERs is normal, not a fault.'],
    checks: [
      { q: 'R1 has loopback 10.0.0.1, interfaces 192.168.1.1 and 172.16.1.1, no router-id command. What is its RID?', o: ['192.168.1.1', '10.0.0.1', '172.16.1.1', '0.0.0.0'], a: 1, e: 'A loopback IP is preferred over physical interfaces.' },
      { q: 'Two routers have different OSPF process IDs. Can they become neighbors?', o: ['No, process IDs must match', 'Yes, process ID is locally significant', 'Only on point-to-point links', 'Only with authentication'], a: 1, e: 'Process IDs are local to each router.' },
      { q: 'What is the default OSPF cost of a 1 Gbps interface?', o: ['1', '4', '10', '100'], a: 0, e: '100 Mbps / 1000 Mbps < 1 → rounded up to 1.' },
      { q: 'Which interface priority prevents a router from becoming DR?', o: ['1', '255', '0', '100'], a: 2, e: 'Priority 0 makes the router ineligible.' },
    ] });

  add('fhrp', { title: 'First hop redundancy: HSRP, VRRP and GLBP', domain: 'conn', subs: ['fhrp'],
    summary: 'Several routers share one virtual default gateway so hosts survive a router failure.',
    body: `Hosts have one default gateway. If that router fails, they lose off-subnet connectivity. An FHRP gives the routers a shared **virtual IP and virtual MAC**; one router actively forwards and another takes over automatically.

| | HSRP | VRRP | GLBP |
|---|---|---|---|
| Standard | Cisco | IEEE / RFC 5798 | Cisco |
| Roles | Active / standby | Master / backup | AVG + up to 4 AVFs |
| Load balancing | Per group (different VLANs) | Per group | Yes, within one group |
| Virtual MAC | 0000.0c07.acXX (v1), 0000.0c9f.fXXX (v2) | 0000.5e00.01XX | 0007.b400.XXYY |
| Preemption | Off by default | On by default | Off by default |

HSRP: highest **priority** (default 100) becomes active; tie → highest IP. Hellos every 3 s, hold 10 s. HSRPv2 supports more groups and IPv6.`,
    viz: [{ type: 'fhrp' }],
    cli: '```\nR1(config)#interface gi0/0\nR1(config-if)#standby version 2\nR1(config-if)#standby 1 ip 192.168.1.254\nR1(config-if)#standby 1 priority 110\nR1(config-if)#standby 1 preempt\nR1#show standby brief\nInterface   Grp  Pri P State   Active          Standby         Virtual IP\nGi0/0       1    110 P Active  local           192.168.1.2     192.168.1.254\n```',
    keyPoints: ['Hosts point at the virtual IP, never a real router IP.', 'HSRP default priority 100; higher wins; preempt is off by default.', 'GLBP is the FHRP that load-balances within one group.', 'TRAP: FHRP does not provide routing or loop prevention; it provides gateway redundancy.'],
    checks: [
      { q: 'Which FHRP is an open standard?', o: ['HSRP', 'GLBP', 'VRRP', 'CARP only'], a: 2, e: 'VRRP is defined by the IETF.' },
      { q: 'R1 priority 110, R2 priority 100, no preempt. R1 reboots and returns. Who is active?', o: ['R1', 'R2', 'Both', 'Neither'], a: 1, e: 'Without preempt R2 stays active after taking over.' },
      { q: 'What do hosts configure as their default gateway with HSRP?', o: ['The active router\'s real IP', 'The virtual IP', 'The standby IP', 'The multicast address'], a: 1, e: 'The virtual IP moves between routers transparently.' },
    ] });

  /* ===================== 4. IP SERVICES ===================== */
  add('nat', { title: 'NAT and PAT', domain: 'services', subs: ['nat'],
    summary: 'Translate private inside addresses to public ones at the network edge.',
    body: `**Terms**: **inside local** (private address of the inside host), **inside global** (public address representing it), **outside global** (real address of the outside host), **outside local** (how the outside host appears inside — usually the same as outside global).

**Static NAT**: fixed one-to-one mapping, used for inside servers reachable from outside. **Dynamic NAT**: maps to addresses from a pool, first come first served; when the pool is exhausted new hosts fail. **PAT / NAT overload**: many inside hosts share one public address (or a pool) using unique source **port numbers**.

Steps: mark interfaces \`ip nat inside\` / \`ip nat outside\`; define which traffic with an ACL; then the translation rule.`,
    viz: [{ type: 'nat' }],
    cli: '```\nR1(config)#interface gi0/0\nR1(config-if)#ip nat inside\nR1(config)#interface gi0/1\nR1(config-if)#ip nat outside\nR1(config)#access-list 1 permit 10.1.1.0 0.0.0.255\nR1(config)#ip nat inside source list 1 interface gi0/1 overload      ! PAT\nR1(config)#ip nat pool PUB 203.0.113.10 203.0.113.20 netmask 255.255.255.0\nR1(config)#ip nat inside source list 1 pool PUB                      ! dynamic NAT\nR1(config)#ip nat inside source static 10.1.1.5 203.0.113.5           ! static NAT\nR1#show ip nat translations\nPro Inside global      Inside local       Outside local      Outside global\ntcp 203.0.113.2:1024   10.1.1.10:50000    198.51.100.7:443   198.51.100.7:443\n```',
    keyPoints: ['Inside local = private; inside global = public face of the inside host.', '`overload` keyword = PAT.', 'Static NAT for servers that must be reached from outside.', 'TRAP: forgetting `ip nat inside`/`outside` on the interfaces means nothing is translated.'],
    checks: [
      { q: 'Which NAT term is the public address that represents an inside host?', o: ['Inside local', 'Inside global', 'Outside local', 'Outside global'], a: 1, e: 'Inside global is the translated, outside-facing address.' },
      { q: 'Which keyword turns dynamic NAT into PAT?', o: ['extendable', 'overload', 'static', 'pool'], a: 1, e: '`overload` multiplexes by port number.' },
      { q: 'A web server must always be reachable at one public IP. Which NAT type?', o: ['Dynamic NAT', 'PAT', 'Static NAT', 'NAT64'], a: 2, e: 'Static NAT gives a permanent one-to-one mapping.' },
    ] });

  add('ntp', { title: 'NTP: keeping clocks in sync', domain: 'services', subs: ['ntp'],
    summary: 'Accurate, consistent time makes logs, certificates and AAA trustworthy.',
    body: `NTP uses **UDP 123**. **Stratum** is the distance from an authoritative clock: stratum 0 is the reference (atomic/GPS), stratum 1 servers are directly attached, each hop adds 1; 16 means unsynchronised. Lower stratum is preferred.

A Cisco device can be an NTP **client** (\`ntp server x\`), a **server** (\`ntp master [stratum]\` makes it an authoritative source using its own clock), or a **peer** (\`ntp peer\` — symmetric, both can sync each other). Authentication: \`ntp authenticate\`, \`ntp authentication-key\`, \`ntp trusted-key\`.`,
    cli: '```\nR1(config)#ntp server 192.168.1.10 prefer\nR1(config)#clock timezone EST -5\nR1#show ntp associations\nR1#show ntp status\nClock is synchronized, stratum 3, reference is 192.168.1.10\n```',
    keyPoints: ['NTP = UDP 123.', 'Lower stratum = closer to the reference clock.', '`ntp server` = client mode; `ntp master` = act as a source.', 'Correct time matters for syslog timestamps and certificates.'],
    checks: [
      { q: 'Which stratum is preferred?', o: ['15', '8', '2', '16'], a: 2, e: 'Lower stratum is closer to the reference clock; 16 is unsynchronised.' },
      { q: 'Which command makes a router an authoritative NTP source from its own clock?', o: ['ntp server', 'ntp master', 'ntp peer', 'ntp update-calendar'], a: 1, e: '`ntp master` lets it serve time without an upstream source.' },
    ] });

  add('dhcp', { title: 'DHCP: server, client and relay', domain: 'services', subs: ['dhcp'],
    summary: 'Hosts get address, mask, gateway and DNS automatically through four messages.',
    body: `**DORA**: Discover (broadcast), Offer, Request (broadcast), Acknowledge. Client UDP 68, server UDP 67. The lease renews at **50%** (T1) with the same server, and at 87.5% (T2) with any server.

DHCP broadcasts do not cross routers. On the router interface facing the **clients**, configure \`ip helper-address <server-ip>\` so the router **relays** them as unicast; the router fills in **giaddr** so the server chooses the pool for that subnet.

A router can be a DHCP **client** on an interface (\`ip address dhcp\`), common toward an ISP.`,
    viz: [{ type: 'dhcp' }, { type: 'dhcp', relay: true }],
    cli: '```\nR1(config)#ip dhcp excluded-address 192.168.10.1 192.168.10.10\nR1(config)#ip dhcp pool LAN10\nR1(dhcp-config)#network 192.168.10.0 255.255.255.0\nR1(dhcp-config)#default-router 192.168.10.1\nR1(dhcp-config)#dns-server 8.8.8.8\nR1(dhcp-config)#lease 7\n!\nR2(config)#interface gi0/1          ! client-facing interface on the relay\nR2(config-if)#ip helper-address 10.0.0.5\nR1#show ip dhcp binding\n```',
    keyPoints: ['DORA; client 68, server 67 (UDP).', '`ip helper-address` goes on the interface where clients live.', '`ip dhcp excluded-address` keeps static addresses out of the pool.', 'TRAP: the helper-address points to the DHCP server, not to the clients\' gateway.'],
    checks: [
      { q: 'On which interface is ip helper-address configured?', o: ['The interface facing the DHCP server', 'The interface facing the DHCP clients', 'A loopback', 'All interfaces'], a: 1, e: 'It must receive the clients\' broadcasts to relay them.' },
      { q: 'Which DHCP message is sent by the server first?', o: ['Discover', 'Request', 'Offer', 'Ack'], a: 2, e: 'The server answers a Discover with an Offer.' },
      { q: 'When does a client first try to renew its lease?', o: ['At 25%', 'At 50%', 'At 87.5%', 'At expiry'], a: 1, e: 'T1 is 50% of the lease time.' },
    ] });

  add('dns', { title: 'DNS: name resolution', domain: 'services', subs: ['dns'],
    summary: 'DNS turns names into addresses through a hierarchy of servers.',
    body: `Clients send queries to a configured DNS server (UDP **53**; TCP 53 for zone transfers and large answers). The server answers from cache or resolves recursively via root → TLD → authoritative servers.

**Records**: **A** (name → IPv4), **AAAA** (name → IPv6), **CNAME** (alias), **MX** (mail server), **PTR** (IP → name, reverse lookup), **NS** (name server for a zone), **SOA**.

On IOS: \`ip name-server <ip>\` points the router to a DNS server, \`ip domain-lookup\` (on by default) enables resolution, \`no ip domain-lookup\` stops a mistyped command from being resolved as a hostname. \`ip host NAME IP\` adds a static local entry. \`ip domain-name\` sets the domain (needed for SSH RSA keys).`,
    viz: [{ type: 'dns' }],
    keyPoints: ['DNS: UDP 53 queries, TCP 53 zone transfers.', 'A = IPv4, AAAA = IPv6, PTR = reverse, MX = mail, CNAME = alias.', '`ip name-server` sets the router\'s resolver.', '`no ip domain-lookup` stops typos from triggering lookups.'],
    checks: [
      { q: 'Which record maps a name to an IPv6 address?', o: ['A', 'AAAA', 'PTR', 'MX'], a: 1, e: 'AAAA ("quad A") holds IPv6 addresses.' },
      { q: 'Which command tells an IOS router which DNS server to use?', o: ['ip domain-name', 'ip name-server', 'ip dns server', 'ip host'], a: 1, e: '`ip name-server` sets the resolver address.' },
    ] });

  add('snmp', { title: 'SNMP: monitoring and managing devices', domain: 'services', subs: ['snmp'],
    summary: 'Managers poll agents; agents send traps; everything is described in the MIB.',
    body: `**Manager** (NMS) polls **agents** on devices with Get/GetNext/GetBulk and changes settings with **Set**. Agents send unsolicited **Traps** (unacknowledged) or **Informs** (acknowledged) to the manager. Variables are identified by **OIDs** in the **MIB**.

UDP **161** (agent, polls) and **162** (manager, traps/informs).

| Version | Security |
|---|---|
| v1 / v2c | Community strings in cleartext (read-only / read-write). v2c adds GetBulk and Informs |
| v3 | Users with authentication (HMAC-SHA) and encryption (AES): levels noAuthNoPriv, authNoPriv, **authPriv** |`,
    cli: '```\nR1(config)#snmp-server community N3tR0 RO 10\nR1(config)#snmp-server host 10.0.0.50 version 2c N3tR0\nR1(config)#snmp-server enable traps\n! SNMPv3\nR1(config)#snmp-server group ADMINS v3 priv\nR1(config)#snmp-server user ops ADMINS v3 auth sha AuthPass1 priv aes 128 PrivPass1\n```',
    keyPoints: ['161 = agent, 162 = traps to manager.', 'Inform = acknowledged trap.', 'SNMPv3 authPriv = authentication + encryption.', 'MIB = database of OIDs on the agent.'],
    checks: [
      { q: 'Which SNMP message is acknowledged by the manager?', o: ['Trap', 'Inform', 'Get', 'Set'], a: 1, e: 'Informs require an acknowledgment; traps do not.' },
      { q: 'Which version provides encryption?', o: ['v1', 'v2c', 'v3 with priv', 'All'], a: 2, e: 'Only SNMPv3 with the priv level encrypts.' },
    ] });

  add('syslog', { title: 'Syslog: severity levels and logging', domain: 'services', subs: ['syslog'],
    summary: 'Lower numbers are more severe; a level includes everything more severe than it.',
    body: `Syslog uses **UDP 514**. Message format: \`*Mar 1 00:12:34.567: %LINK-3-UPDOWN: Interface Gi0/1, changed state to down\` — facility LINK, **severity 3**, mnemonic UPDOWN.

| Level | Keyword | Mnemonic aid |
|---|---|---|
| 0 | emergencies | Every |
| 1 | alerts | Awesome |
| 2 | critical | Cisco |
| 3 | errors | Engineer |
| 4 | warnings | Will |
| 5 | notifications | Need |
| 6 | informational | Ice cream |
| 7 | debugging | Daily |

Configuring a level logs that level **and all lower numbers** (more severe). \`logging trap 4\` sends levels 0–4 to the syslog server. Destinations: console (\`logging console\`), VTY (\`terminal monitor\` per session), buffer (\`logging buffered\`, view with \`show logging\`), server (\`logging host\`). \`service timestamps log datetime msec\` adds timestamps.`,
    cli: '```\nR1(config)#logging host 10.0.0.60\nR1(config)#logging trap warnings\nR1(config)#logging buffered 16384 informational\nR1(config)#service timestamps log datetime msec\nR1#terminal monitor\n```',
    keyPoints: ['0 emergency … 7 debugging; lower = worse.', 'A level includes all more-severe levels.', '`terminal monitor` shows logs in an SSH/Telnet session.', 'Syslog UDP 514.'],
    checks: [
      { q: 'Which severity is "warnings"?', o: ['2', '3', '4', '5'], a: 2, e: '4 = warnings.' },
      { q: '`logging trap 5` sends which levels?', o: ['Only 5', '5–7', '0–5', '0–4'], a: 2, e: 'The configured level plus all more severe (lower) levels.' },
      { q: 'What must you type to see log messages in an SSH session?', o: ['logging console', 'terminal monitor', 'show logging', 'logging synchronous'], a: 1, e: 'VTY sessions need `terminal monitor`.' },
    ] });

  add('qos', { title: 'QoS: classification, marking, queuing, policing and shaping', domain: 'services', subs: ['qos'],
    summary: 'Decide which traffic suffers least when links are congested.',
    body: `QoS manages four characteristics: **bandwidth**, **delay** (latency), **jitter** (variation in delay) and **loss**. Voice needs < 150 ms one-way delay, < 30 ms jitter, < 1% loss.

**Classification** identifies traffic (ACLs, NBAR, existing markings). **Marking** writes a value: **CoS** (3 bits in the 802.1Q tag, Layer 2), **DSCP** (6 bits in the IP header, Layer 3). Key DSCP values: **EF (46)** for voice, **AF41** for video, **CS** classes, default 0 (best effort). AFxy: x = class (higher better), y = drop precedence (higher drops first). The **trust boundary** is where markings start being believed — ideally the IP phone or access switch.

**Queuing**: **LLQ** gives voice a strict-priority queue (with a policer so it cannot starve others); **CBWFQ** guarantees bandwidth per class. **Congestion avoidance**: **WRED** drops some packets early, lower-priority first, so TCP slows down before the queue fills (avoids tail drop and TCP global synchronisation).

**Policing** drops/re-marks excess traffic (no buffering, no delay). **Shaping** buffers excess and sends it later (adds delay, smooths output, outbound only).`,
    viz: [{ type: 'qos' }],
    keyPoints: ['EF = DSCP 46 = voice.', 'CoS = L2 (802.1Q), DSCP = L3 (IP header).', 'LLQ = strict priority for voice.', 'Policing drops; shaping delays.', 'WRED avoids tail drop by dropping early.'],
    checks: [
      { q: 'Which DSCP marking is standard for voice payload?', o: ['AF41', 'CS3', 'EF (46)', 'Default (0)'], a: 2, e: 'Expedited Forwarding is used for voice bearer traffic.' },
      { q: 'Which mechanism buffers excess traffic instead of dropping it?', o: ['Policing', 'Shaping', 'WRED', 'Classification'], a: 1, e: 'Shaping queues and delays excess traffic.' },
      { q: 'Where is the trust boundary ideally placed?', o: ['At the core', 'As close to the source as possible (IP phone/access switch)', 'At the Internet router', 'Nowhere'], a: 1, e: 'Trust markings only from devices you control, close to the edge.' },
    ] });

  add('ssh', { title: 'Configuring SSH on Cisco devices', domain: 'services', subs: ['ssh'],
    summary: 'Hostname, domain name, RSA keys, a local user and VTY settings.',
    body: `SSH (TCP 22) replaces Telnet with encrypted sessions. Required steps:

1. A **hostname** other than the default (\`hostname R1\`).
2. A **domain name** (\`ip domain-name example.com\`) — the RSA key is named hostname.domain.
3. **RSA keys**: \`crypto key generate rsa modulus 2048\` (at least 768 bits for SSHv2).
4. A **user**: \`username admin secret ...\`.
5. VTY lines: \`login local\`, \`transport input ssh\`.
6. Optional: \`ip ssh version 2\`, \`ip ssh time-out\`, \`ip ssh authentication-retries\`.`,
    cli: '```\nR1(config)#hostname R1\nR1(config)#ip domain-name corp.local\nR1(config)#crypto key generate rsa modulus 2048\nR1(config)#username admin privilege 15 secret Str0ngPass!\nR1(config)#ip ssh version 2\nR1(config)#line vty 0 15\nR1(config-line)#login local\nR1(config-line)#transport input ssh\nR1#show ip ssh\n```',
    keyPoints: ['Hostname + domain name are needed before generating RSA keys.', 'SSHv2 needs a modulus of at least 768 bits; use 2048.', '`transport input ssh` + `login local` on the VTY lines.'],
    checks: [
      { q: 'Which must be configured before `crypto key generate rsa` works?', o: ['A banner', 'A domain name (and non-default hostname)', 'An enable password', 'A loopback'], a: 1, e: 'The key label uses hostname.domain-name.' },
      { q: 'Which VTY command uses the local username database?', o: ['login', 'login local', 'password cisco', 'transport input all'], a: 1, e: '`login local` authenticates against `username` entries.' },
    ] });

  add('ftp-tftp', { title: 'TFTP and FTP for files and IOS images', domain: 'services', subs: ['ftp-tftp'],
    summary: 'TFTP is simple and unauthenticated; FTP is reliable and has logins.',
    body: `| | TFTP | FTP | SCP/SFTP |
|---|---|---|---|
| Transport | UDP 69 | TCP 21 control, 20 data (active) | TCP 22 (SSH) |
| Authentication | None | Username/password (cleartext) | SSH credentials |
| Features | Get/put only, no directory listing | Listing, rename, delete, resume | Encrypted |

FTP **active mode**: the server opens the data connection from port 20 to the client. **Passive mode**: the client opens both connections — friendlier to client-side firewalls and NAT.

Typical IOS use: \`copy tftp: flash:\` to load an image, \`copy running-config tftp:\` to back up, then verify with \`verify /md5\` and set \`boot system flash:image.bin\`.`,
    keyPoints: ['TFTP: UDP 69, no authentication, no listing.', 'FTP: TCP 20/21, authentication, reliable.', '`copy tftp flash` loads images; verify with MD5.'],
    checks: [
      { q: 'Which protocol transfers files without authentication over UDP?', o: ['FTP', 'TFTP', 'SFTP', 'HTTP'], a: 1, e: 'TFTP uses UDP 69 and has no login.' },
      { q: 'Which FTP mode has the client initiate the data connection?', o: ['Active', 'Passive', 'Binary', 'Stream'], a: 1, e: 'In passive mode the client opens the data channel.' },
    ] });

  /* ===================== 5. SECURITY ===================== */
  add('sec-concepts', { title: 'Threats, vulnerabilities, exploits and mitigations', domain: 'security', subs: ['sec-concepts', 'sec-program'],
    summary: 'A vulnerability is a weakness, an exploit uses it, a threat is the danger it is used.',
    body: `**Vulnerability**: a weakness (unpatched software, weak password). **Exploit**: the method or code that takes advantage of it. **Threat**: the potential for someone to exploit it. **Mitigation**: a control that reduces the risk.

**Common attacks**
- **Phishing** (email lures), **spear phishing** (targeted), **whaling** (executives), **vishing** (voice), **smishing** (SMS), **pharming** (redirecting to fake sites).
- **Malware**: virus (needs a host file and user action), worm (self-propagating), Trojan (disguised as legitimate), ransomware (encrypts and demands payment).
- **DoS / DDoS**: exhaust resources; DDoS uses many sources (botnets). TCP SYN flood exhausts half-open connections.
- **Spoofing**: forged IP/MAC/ARP. **On-path (man-in-the-middle)**: intercept and relay traffic, often via ARP spoofing.
- **Reconnaissance**: ping sweeps, port scans. **Password attacks**: brute force, dictionary. **Buffer overflow**.
- **Social engineering** and **tailgating** (following someone through a secure door).

**Security program elements**: **user awareness** (recognise phishing), **user training** (formal, role-based), **physical access control** (badges, locks, cameras).`,
    keyPoints: ['Vulnerability = weakness; exploit = the attack method; threat = the danger.', 'Worms self-replicate; viruses need a host and user action.', 'DDoS = distributed sources.', 'Phishing via email; vishing via voice; smishing via SMS.'],
    checks: [
      { q: 'Which malware spreads by itself across the network without user action?', o: ['Virus', 'Worm', 'Trojan', 'Adware'], a: 1, e: 'Worms self-propagate by exploiting vulnerabilities.' },
      { q: 'An attacker phones employees pretending to be IT. What is this?', o: ['Phishing', 'Vishing', 'Whaling', 'Pharming'], a: 1, e: 'Voice-based social engineering is vishing.' },
      { q: 'What is the term for unpatched software that could be attacked?', o: ['Exploit', 'Vulnerability', 'Threat', 'Mitigation'], a: 1, e: 'A vulnerability is the weakness itself.' },
    ] });

  add('device-passwords', { title: 'Securing device access with passwords', domain: 'security', subs: ['device-passwords'],
    summary: 'Protect each way in: console, VTY and privileged EXEC.',
    body: `- \`enable secret\` — privileged EXEC password stored as a hash (type 5 MD5, type 8/9 on newer IOS). **Overrides** \`enable password\` if both exist.
- \`enable password\` — legacy, cleartext or type 7 (weak, reversible).
- \`service password-encryption\` — applies weak **type 7** obfuscation to cleartext passwords in the config (line passwords, \`enable password\`). It does not affect \`secret\`.
- \`username NAME secret PASS\` — local user with a hashed password; \`privilege 15\` gives full access.
- \`line console 0\` / \`line vty 0 15\`: \`password\` + \`login\`, or \`login local\`; \`exec-timeout 5 0\`.
- \`security passwords min-length 10\`, \`login block-for 120 attempts 3 within 60\` (lockout after failures).`,
    cli: '```\nR1(config)#enable secret Cl@ss2024\nR1(config)#service password-encryption\nR1(config)#username admin privilege 15 secret Adm1n!Pass\nR1(config)#line console 0\nR1(config-line)#login local\nR1(config-line)#exec-timeout 5 0\nR1(config)#line vty 0 15\nR1(config-line)#login local\nR1(config-line)#transport input ssh\n```',
    keyPoints: ['`enable secret` beats `enable password`.', '`service password-encryption` = type 7, easily reversed.', '`secret` keyword = hashed; `password` keyword = cleartext/type 7.'],
    checks: [
      { q: 'Both enable password and enable secret are set. Which is used?', o: ['enable password', 'enable secret', 'Whichever was set last', 'Neither'], a: 1, e: 'The secret always takes precedence.' },
      { q: 'What does service password-encryption use?', o: ['SHA-256', 'Type 7 reversible encoding', 'AES-256', 'MD5 salted hash'], a: 1, e: 'It applies weak Vigenère-based type 7.' },
    ] });

  add('auth-mfa', { title: 'Password policy, MFA, certificates and biometrics', domain: 'security', subs: ['auth-mfa'],
    summary: 'Combine factors from different categories for strong authentication.',
    body: `**Factors**: something you **know** (password, PIN), something you **have** (token, smartphone app, smart card, certificate), something you **are** (**biometrics**: fingerprint, face, iris — a physical attribute).

**Multifactor authentication** requires two or more **different categories**. A password plus a security question is still single-factor (both are "know").

**Password policy**: length (long passphrases beat short complex ones), complexity, no reuse, lockout after failed attempts, expiry where required, don't share.

**Certificates / PKI**: a **certificate authority (CA)** signs digital certificates binding a public key to an identity. Components: CA, (registration authority), certificates, public/private key pairs, certificate revocation lists. Used for HTTPS, 802.1X EAP-TLS and VPNs.`,
    keyPoints: ['Biometric = something you are (physical attribute).', 'MFA needs factors from different categories.', 'PKI: CA issues certificates binding public keys to identities.'],
    checks: [
      { q: 'Which combination is true multifactor authentication?', o: ['Password + PIN', 'Password + one-time code from a phone app', 'Two passwords', 'PIN + security question'], a: 1, e: 'Know (password) + have (phone) = two categories.' },
      { q: 'A fingerprint scan is which factor?', o: ['Know', 'Have', 'Are', 'Where'], a: 2, e: 'Biometrics are something you are.' },
    ] });

  add('vpn', { title: 'IPsec VPNs: site-to-site and remote access', domain: 'security', subs: ['vpn'],
    summary: 'Encrypt traffic across untrusted networks.',
    body: `A **site-to-site VPN** connects whole networks through gateways (routers/firewalls); users notice nothing. A **remote-access VPN** connects individual users with a client (Cisco Secure Client/AnyConnect) using IPsec or **TLS/SSL**; clientless SSL VPN works in a browser.

**IPsec** provides confidentiality (encryption: AES), integrity (hashing: SHA), authentication (pre-shared keys or certificates) and anti-replay. Components: **IKE** (UDP 500, NAT-T UDP 4500) to negotiate keys, **ESP** (IP protocol 50, encryption + integrity) and **AH** (protocol 51, integrity only — no encryption, breaks with NAT).

**Tunnel mode** encrypts the entire original packet and adds a new IP header — used gateway to gateway. **Transport mode** keeps the original header and protects only the payload — host to host or GRE over IPsec.

**GRE** tunnels carry multicast and routing protocols but provide no encryption; GRE over IPsec adds it. **DMVPN** builds dynamic spoke-to-spoke tunnels.`,
    viz: [{ type: 'ipsec' }],
    keyPoints: ['ESP = protocol 50, encrypts; AH = 51, no encryption.', 'IKE uses UDP 500 (4500 with NAT-T).', 'Tunnel mode: whole packet encrypted + new header. Transport: payload only.', 'GRE alone has no encryption.'],
    checks: [
      { q: 'Which IPsec protocol provides encryption?', o: ['AH', 'ESP', 'IKE', 'GRE'], a: 1, e: 'ESP encrypts; AH only authenticates.' },
      { q: 'Which mode is used between two VPN gateways protecting LANs behind them?', o: ['Transport', 'Tunnel', 'Aggressive', 'Passive'], a: 1, e: 'Tunnel mode wraps the original packet so inside addresses are hidden.' },
      { q: 'Which VPN type gives a single traveller access through a browser or client?', o: ['Site-to-site', 'Remote access', 'MPLS L3VPN', 'GRE'], a: 1, e: 'Remote-access VPNs serve individual users.' },
    ] });

  add('acl', { title: 'Access control lists', domain: 'security', subs: ['acl'],
    summary: 'Ordered permit/deny rules, checked top-down, first match wins, implicit deny at the end.',
    body: `**Standard ACLs** (1–99, 1300–1999) match **source IP only** — place them **close to the destination**. **Extended ACLs** (100–199, 2000–2699) match protocol, source, destination and ports — place them **close to the source**. **Named ACLs** can be either and allow editing by sequence number.

**Rules**: processed top-down; the **first matching line** decides; an **implicit deny any** ends every ACL (so at least one permit is needed); one ACL per interface, per direction, per protocol. Apply with \`ip access-group NAME in|out\` on an interface, or \`access-class\` on VTY lines.

**Wildcard masks**: 0 bits must match, 1 bits are ignored. Wildcard = 255.255.255.255 − subnet mask (for /24 → 0.0.0.255, /26 → 0.0.0.63). \`host 10.1.1.1\` = 10.1.1.1 0.0.0.0; \`any\` = 0.0.0.0 255.255.255.255.

Extended syntax: \`permit tcp <src> <wc> <dst> <wc> eq 443\`. Operators: eq, neq, gt, lt, range. \`established\` matches TCP return traffic (ACK/RST set).`,
    viz: [{ type: 'acl', entries: ['deny host 10.1.1.25', 'permit 10.1.1.0 0.0.0.255'], packet: { src: '10.1.1.25', dst: '192.168.10.5', proto: 'ip', port: 0 } }, { type: 'acl', title: 'Extended ACL: protocol, source, destination and port', entries: ['permit tcp 10.1.1.0 0.0.0.255 host 192.168.10.5 eq 443', 'deny tcp 10.1.1.0 0.0.0.255 host 192.168.10.5 eq 23', 'permit icmp any any'], packet: { src: '10.1.1.40', dst: '192.168.10.5', proto: 'tcp', port: 23 } }],
    cli: '```\nR1(config)#ip access-list extended WEB-ONLY\nR1(config-ext-nacl)#10 permit tcp 10.1.1.0 0.0.0.255 host 192.168.10.5 eq 443\nR1(config-ext-nacl)#20 deny ip any any log\nR1(config)#interface gi0/0\nR1(config-if)#ip access-group WEB-ONLY in\nR1#show access-lists\nExtended IP access list WEB-ONLY\n    10 permit tcp 10.1.1.0 0.0.0.255 host 192.168.10.5 eq 443 (152 matches)\n    20 deny ip any any log (3 matches)\n```',
    keyPoints: ['Top-down, first match, implicit deny any.', 'Standard = source only, near destination. Extended = near source.', 'Wildcard = inverse of mask; 0 = match.', 'One ACL per interface per direction per protocol.', 'TRAP: a specific deny placed after a broader permit never matches.'],
    checks: [
      { q: 'What wildcard matches the subnet 172.16.8.0/21?', o: ['0.0.7.255', '0.0.8.255', '255.255.248.0', '0.0.3.255'], a: 0, e: '/21 mask 255.255.248.0 → 255.255.255.255 − mask = 0.0.7.255.' },
      { q: 'An ACL has only "deny 10.1.1.0 0.0.0.255". What happens to traffic from 10.2.2.2?', o: ['Permitted', 'Denied by the implicit deny', 'Logged and permitted', 'Ignored'], a: 1, e: 'Nothing permits it, so the implicit deny drops it.' },
      { q: 'Where should a standard ACL usually be placed?', o: ['Close to the source', 'Close to the destination', 'On every router', 'On the VTY lines only'], a: 1, e: 'It filters only on source, so placing it near the source could block too much.' },
      { q: 'Which command applies ACL 10 to remote management sessions?', o: ['ip access-group 10 in (on vty)', 'access-class 10 in (on vty)', 'ip access-list 10 vty', 'line access 10'], a: 1, e: 'VTY lines use access-class.' },
    ] });

  add('l2-security', { title: 'Layer 2 security: port security, DHCP snooping, DAI', domain: 'security', subs: ['l2-security'],
    summary: 'Stop rogue devices, rogue DHCP servers and ARP spoofing at the access edge.',
    body: `**Port security** limits which/how many MAC addresses a port accepts. Defaults when enabled: maximum **1** MAC, violation **shutdown**. MACs can be static, dynamic, or **sticky** (learned and saved to the running config).

| Violation mode | Drops traffic | Syslog/SNMP | Counter increments | Port |
|---|---|---|---|---|
| protect | yes | no | no | stays up |
| restrict | yes | yes | yes | stays up |
| shutdown (default) | yes | yes | yes | err-disabled |

**DHCP snooping**: ports are **untrusted** by default; only **trusted** ports (uplinks toward the real DHCP server) may send DHCP server messages (Offer, Ack). Builds a **binding table** (MAC, IP, VLAN, port). Can rate-limit DHCP on untrusted ports.

**Dynamic ARP Inspection (DAI)**: checks ARP packets on untrusted ports against the DHCP snooping binding table and drops forged ones (stops ARP spoofing / on-path attacks).`,
    viz: [{ type: 'portsec' }],
    cli: '```\nSW1(config)#interface gi0/5\nSW1(config-if)#switchport mode access\nSW1(config-if)#switchport port-security\nSW1(config-if)#switchport port-security maximum 2\nSW1(config-if)#switchport port-security mac-address sticky\nSW1(config-if)#switchport port-security violation restrict\nSW1(config)#ip dhcp snooping\nSW1(config)#ip dhcp snooping vlan 10\nSW1(config)#interface gi0/24\nSW1(config-if)#ip dhcp snooping trust\nSW1(config)#ip arp inspection vlan 10\nSW1#show port-security interface gi0/5\n```',
    keyPoints: ['Port security default: max 1, violation shutdown.', 'restrict logs and counts; protect is silent.', 'DHCP snooping: trust uplinks toward legitimate servers only.', 'DAI uses the DHCP snooping binding table.', 'TRAP: port security requires the port to be access or trunk explicitly (not dynamic).'],
    checks: [
      { q: 'Which violation mode drops frames silently without logging?', o: ['shutdown', 'restrict', 'protect', 'errdisable'], a: 2, e: 'Protect drops but neither logs nor counts.' },
      { q: 'On which ports should DHCP snooping trust be enabled?', o: ['All access ports', 'Ports toward the legitimate DHCP server', 'Ports with IP phones', 'None'], a: 1, e: 'Only ports that should carry server responses are trusted.' },
      { q: 'What does DAI validate ARP packets against?', o: ['The MAC address table', 'The DHCP snooping binding table', 'The routing table', 'The CAM aging timer'], a: 1, e: 'DAI relies on snooping bindings (or ARP ACLs).' },
    ] });

  add('aaa', { title: 'AAA: authentication, authorization and accounting', domain: 'security', subs: ['aaa'],
    summary: 'Who are you, what may you do, and what did you do.',
    body: `- **Authentication**: verifies identity (username/password, certificate).
- **Authorization**: decides what an authenticated user may do (privilege level, allowed commands, VLAN).
- **Accounting**: records what they did and when (commands, session time, bytes) for audit and billing.

Servers: **Cisco ISE** (and formerly ACS) speak **RADIUS** and **TACACS+**. 802.1X port-based access control has three roles: **supplicant** (client), **authenticator** (switch/WLC), **authentication server** (RADIUS); EAP runs between supplicant and server.

| | TACACS+ | RADIUS |
|---|---|---|
| Transport | TCP 49 | UDP 1812/1813 (1645/1646 legacy) |
| Encryption | Entire payload | Password only |
| AAA separation | Separate A, A and A | Authentication and authorization combined |
| Typical use | Device administration, per-command authorization | Network access: 802.1X, VPN, wireless |`,
    cli: '```\nR1(config)#aaa new-model\nR1(config)#tacacs server ISE1\nR1(config-server-tacacs)#address ipv4 10.0.0.20\nR1(config-server-tacacs)#key T@cKey\nR1(config)#aaa authentication login default group tacacs+ local\nR1(config)#aaa authorization exec default group tacacs+ local\nR1(config)#aaa accounting commands 15 default start-stop group tacacs+\n```',
    keyPoints: ['Authentication = identity; authorization = permissions; accounting = records.', '802.1X: supplicant, authenticator, authentication server.', '`local` at the end of a method list is the fallback if the server is unreachable.'],
    checks: [
      { q: 'Which AAA function logs the commands an administrator entered?', o: ['Authentication', 'Authorization', 'Accounting', 'Auditing'], a: 2, e: 'Accounting records activity.' },
      { q: 'In 802.1X, what is the switch?', o: ['Supplicant', 'Authenticator', 'Authentication server', 'Proxy'], a: 1, e: 'The switch relays EAP between client and RADIUS server.' },
    ] });

  add('wireless-sec', { title: 'Wireless security: WPA, WPA2 and WPA3', domain: 'security', subs: ['wireless-sec'],
    summary: 'Personal mode uses a shared key; Enterprise uses 802.1X with a RADIUS server.',
    body: `| | WPA | WPA2 | WPA3 |
|---|---|---|---|
| Encryption | TKIP (RC4) | **AES-CCMP** | AES-GCMP / CCMP |
| Personal auth | PSK | PSK | **SAE** (resists offline dictionary attacks, forward secrecy) |
| Enterprise auth | 802.1X | 802.1X | 802.1X with 192-bit mode option |
| Management frame protection | — | optional | **PMF required** |

**Personal (PSK)**: everyone shares a passphrase — simple, for homes/small offices. **Enterprise**: each user authenticates via **802.1X/EAP** to a RADIUS server (ISE) — individual credentials, revocable, auditable.

WEP is broken and must never be used. **Fast Transition (802.11r)** speeds roaming by caching keys; choose FT PSK or FT 802.1X to match the authentication method. **Web authentication / web passthrough** are Layer 3 policies (captive portal) used for guest networks.`,
    keyPoints: ['WPA2 = AES-CCMP. WPA3 Personal = SAE. WPA3 requires PMF.', 'Enterprise = 802.1X + RADIUS; Personal = PSK.', 'WEP and TKIP are deprecated.'],
    checks: [
      { q: 'What replaces PSK authentication in WPA3-Personal?', o: ['TKIP', 'SAE', 'LEAP', 'WEP'], a: 1, e: 'Simultaneous Authentication of Equals protects against offline password guessing.' },
      { q: 'Which encryption does WPA2 use?', o: ['RC4', 'TKIP only', 'AES-CCMP', 'DES'], a: 2, e: 'WPA2 mandates AES-based CCMP.' },
      { q: 'A company wants per-user wireless credentials checked by ISE. Which mode?', o: ['WPA2-Personal', 'WPA2/WPA3-Enterprise', 'Open with MAC filtering', 'WEP'], a: 1, e: 'Enterprise mode uses 802.1X with a RADIUS server.' },
    ] });

  /* ===================== 6. AUTOMATION ===================== */
  add('automation', { title: 'Why automate, and where AI fits', domain: 'auto', subs: ['automation'],
    summary: 'Automation replaces repetitive manual CLI work with consistent, repeatable changes.',
    body: `**Benefits**: fewer human errors, consistent configurations, faster deployment and changes at scale, easier compliance checking, frees engineers for design work. **Costs**: up-front effort, new skills, a mistake can now propagate everywhere quickly.

**Traditional** management: device by device over CLI/SNMP. **Automated**: scripts (Python), configuration management tools and controllers push intent from a single source of truth.

**AI in network operations** (CCNA v1.1): **predictive AI** analyses telemetry to forecast failures, capacity problems or anomalies before they cause outages; **generative AI** produces content such as configuration snippets, documentation or natural-language summaries; machine learning baselines normal behaviour for anomaly detection (e.g. Catalyst Center AI Network Analytics).`,
    keyPoints: ['Main benefit: reduced human error and consistency at scale.', 'Predictive AI forecasts; generative AI creates content.', 'Automation works from a single source of truth.'],
    checks: [
      { q: 'What is the most commonly cited benefit of network automation?', o: ['Removes the need for routing protocols', 'Reduces errors caused by manual configuration', 'Lowers CPU load on devices', 'Eliminates the data plane'], a: 1, e: 'Consistency and fewer human mistakes are the primary gains.' },
      { q: 'Which AI type uses historical telemetry to warn of a likely link failure?', o: ['Generative AI', 'Predictive AI', 'Rule-based scripting', 'SNMP traps'], a: 1, e: 'Predictive models forecast future events from data.' },
    ] });

  add('controller', { title: 'Controller-based versus traditional networking', domain: 'auto', subs: ['controller', 'sdn'],
    summary: 'A controller gives one place to define policy and see the whole network.',
    body: `**Traditional**: each device has its own control and management plane; you configure box by box; policy consistency depends on people.

**Controller-based / SDN**: a **controller** (Cisco Catalyst Center — formerly DNA Center, ACI's APIC, Meraki dashboard) centralises management and much of the control logic, exposes **northbound APIs** to applications and talks to devices over **southbound APIs**. Benefits: centralised policy, network-wide visibility, faster provisioning, automation, assurance/analytics.

**Planes**: **data plane** forwards traffic (switching, routing lookups, encapsulation); **control plane** builds the tables (OSPF, STP, ARP); **management plane** is how administrators access and manage the device (SSH, SNMP, APIs).

**Overlay / underlay / fabric**: the **underlay** is the physical IP network providing reachability; the **overlay** is virtual tunnels on top (VXLAN, LISP in SD-Access) creating logical topologies; the **fabric** is the combination. **SD-Access** (campus) uses Catalyst Center, LISP control plane and VXLAN data plane. **SD-WAN** centralises WAN policy with vManage/vSmart.

**Intent-based networking**: you state *what* you want (business intent) and the controller translates it into device configuration and verifies it.`,
    viz: [{ type: 'sdn' }],
    keyPoints: ['Data plane forwards; control plane decides; management plane administers.', 'Northbound = controller to apps (REST); southbound = controller to devices (NETCONF, OpenFlow, CLI).', 'Underlay = physical; overlay = virtual tunnels; fabric = both.', 'Catalyst Center (DNA Center) is Cisco\'s campus controller.'],
    checks: [
      { q: 'Which plane forwards user traffic?', o: ['Management', 'Control', 'Data', 'Application'], a: 2, e: 'The data (forwarding) plane moves packets.' },
      { q: 'Which API connects the controller to network devices?', o: ['Northbound', 'Southbound', 'Eastbound', 'REST only'], a: 1, e: 'Southbound APIs push configuration and collect state from devices.' },
      { q: 'In SD-Access, what is the physical routed network called?', o: ['Overlay', 'Underlay', 'Fabric edge', 'Control plane'], a: 1, e: 'The underlay provides IP reachability for the overlay tunnels.' },
    ] });

  add('rest', { title: 'REST APIs', domain: 'auto', subs: ['rest'],
    summary: 'Stateless HTTP requests that create, read, update and delete resources.',
    body: `REST (Representational State Transfer) APIs use HTTP(S). Characteristics: **client-server**, **stateless** (each request carries everything needed, including authentication), cacheable, uniform interface (URIs identify resources).

A request has a **method** (verb), **URI**, **headers** (Content-Type, Accept, Authorization/X-Auth-Token) and optional **body** (JSON or XML). The response has a **status code**, headers and a body.

| CRUD | HTTP verb |
|---|---|
| Create | POST |
| Read | GET |
| Update | PUT (replace) / PATCH (modify) |
| Delete | DELETE |

**Status codes**: 2xx success (200 OK, 201 Created, 204 No Content), 3xx redirect, 4xx client error (400 Bad Request, **401 Unauthorized** — not authenticated, **403 Forbidden** — authenticated but not allowed, 404 Not Found), 5xx server error.

**Authentication**: basic (Base64 username:password), token (bearer/X-Auth-Token), API key, OAuth.`,
    viz: [{ type: 'rest' }],
    keyPoints: ['POST create, GET read, PUT/PATCH update, DELETE delete.', 'REST is stateless.', '401 = not authenticated; 403 = authenticated but forbidden; 404 = not found.'],
    checks: [
      { q: 'Which HTTP verb creates a new resource?', o: ['GET', 'POST', 'DELETE', 'HEAD'], a: 1, e: 'POST maps to Create.' },
      { q: 'An API call returns 401. What is wrong?', o: ['The resource does not exist', 'Authentication is missing or invalid', 'The server crashed', 'The request succeeded'], a: 1, e: '401 Unauthorized means credentials were missing or rejected.' },
      { q: 'What does "stateless" mean for REST?', o: ['No data is stored on the server', 'Each request contains all information needed; the server keeps no session context', 'Only GET is allowed', 'TCP is not used'], a: 1, e: 'The server does not rely on previous requests.' },
    ] });

  add('config-mgmt', { title: 'Configuration management: Ansible, Puppet, Chef, Terraform', domain: 'auto', subs: ['config-mgmt'],
    summary: 'Describe the desired state once; the tool makes devices match it.',
    body: `| Tool | Architecture | Language / files | Model |
|---|---|---|---|
| **Ansible** | **Agentless**, push, over SSH (or NETCONF/API) | **YAML** playbooks, inventory, modules (Python-based) | Procedural tasks in order |
| **Puppet** | Agent-based (agentless proxy possible), **pull**, TCP 8140 | Manifests (Puppet DSL, Ruby-like) | Declarative |
| **Chef** | Agent-based, pull, TCP 10002 | Cookbooks and recipes (Ruby) | Procedural |
| **Terraform** | Agentless, uses provider APIs | HCL configuration | Declarative infrastructure as code |

Benefits: consistent configuration, version control (Git), easy rollback, configuration drift detection, repeatable deployments.`,
    keyPoints: ['Ansible = agentless, push, YAML playbooks over SSH.', 'Puppet = agent, pull, manifests.', 'Chef = agent, cookbooks/recipes in Ruby.', 'Terraform = declarative IaC, HCL.'],
    checks: [
      { q: 'Which tool is agentless and uses YAML playbooks?', o: ['Puppet', 'Chef', 'Ansible', 'SaltStack minion'], a: 2, e: 'Ansible pushes over SSH with no agent.' },
      { q: 'What is a Chef configuration unit called?', o: ['Playbook', 'Manifest', 'Recipe (in a cookbook)', 'Module'], a: 2, e: 'Chef uses recipes grouped into cookbooks.' },
    ] });

  add('json', { title: 'JSON: reading and writing data', domain: 'auto', subs: ['json'],
    summary: 'Objects in braces, arrays in brackets, keys as quoted strings.',
    body: `JSON (JavaScript Object Notation) is the usual encoding for REST APIs.

- **Object**: \`{ }\` — an unordered set of **key: value** pairs separated by commas.
- **Array**: \`[ ]\` — an ordered list of values separated by commas.
- **Key**: always a string in **double quotes**.
- **Value**: string ("text"), number (10, no quotes), boolean (\`true\`/\`false\`, lowercase, no quotes), \`null\`, object or array.
- No trailing commas; no comments; whitespace is ignored.

Example: \`{"hostname": "SW1", "vlans": [10, 20], "stp": {"mode": "rapid-pvst"}}\` — an object with three keys; "vlans" holds an array of two numbers; "stp" holds a nested object.

YAML (used by Ansible) expresses the same data with indentation; XML uses tags.`,
    viz: [{ type: 'json' }],
    keyPoints: ['{ } object, [ ] array.', 'Keys are double-quoted strings.', 'true/false/null are lowercase and unquoted.', 'TRAP: single quotes and trailing commas make JSON invalid.'],
    checks: [
      { q: 'What is ["Gi0/1", "Gi0/2"]?', o: ['An object', 'An array of strings', 'A key', 'Invalid JSON'], a: 1, e: 'Square brackets hold an ordered list.' },
      { q: 'Which is valid JSON?', o: ["{'name': 'R1'}", '{"name": "R1",}', '{"name": "R1", "up": true}', '{name: "R1"}'], a: 2, e: 'Double-quoted keys, lowercase true, no trailing comma.' },
      { q: 'In {"vlan": 10}, what is 10?', o: ['A key', 'A string value', 'A number value', 'An array'], a: 2, e: 'Unquoted digits are a number.' },
    ] });

  /* ---------- subtopic → concept mapping ---------- */
  const MAP = {};
  Object.entries(C).forEach(([id, c]) => (c.subs || []).forEach((s) => (MAP[s] = MAP[s] || []).push(id)));
  MAP['sec-program'] = ['sec-concepts'];
  window.CCNA.conceptsForSub = (s) => (MAP[s] || []).slice(0, 2);

  /* ---------- quick revision sheet ---------- */
  window.CCNA.revisionSheet = `**Subnetting**: hosts = 2^h − 2 · block size = 256 − mask octet · /24 254 · /25 126 · /26 62 · /27 30 · /28 14 · /29 6 · /30 2 · /23 510 · /22 1022

**Private IPv4**: 10.0.0.0/8 · 172.16.0.0/12 (172.16–31) · 192.168.0.0/16 · APIPA 169.254.0.0/16

**IPv6**: 2000::/3 global · FC00::/7 unique local · FE80::/10 link-local · FF00::/8 multicast · ::1 loopback · EUI-64 = insert FFFE, flip bit 7

| Administrative distance | |
|---|---|
| Connected 0 · Static 1 · eBGP 20 · EIGRP 90 · OSPF 110 · IS-IS 115 · RIP 120 · EIGRP ext 170 · iBGP 200 | Longest prefix first, then AD, then metric |

| Ports | |
|---|---|
| FTP 20/21 · SSH 22 · Telnet 23 · SMTP 25 · DNS 53 · DHCP 67/68 · TFTP 69 · HTTP 80 · NTP 123 · SNMP 161/162 · HTTPS 443 · Syslog 514 · TACACS+ 49 · RADIUS 1812/1813 · CAPWAP 5246/5247 | TCP: SSH, Telnet, HTTP(S), FTP, TACACS+. UDP: DHCP, TFTP, SNMP, Syslog, NTP, RADIUS, CAPWAP |

**STP**: lowest bridge ID = root · priority steps of 4096 (default 32768+VLAN) · costs 10M 100 / 100M 19 / 1G 4 / 10G 2 · PortFast + BPDU Guard on edge ports

**EtherChannel**: LACP active/passive · PAgP desirable/auto · on/on only · members must match

**OSPF**: AD 110 · cost = 100 Mbps / BW · RID: router-id > loopback > interface · DR = highest priority then RID · priority 0 never DR · Hello/Dead 10/40 · process ID local

**HSRP**: default priority 100 · preempt off · virtual MAC 0000.0c07.acXX · VRRP open standard · GLBP load-balances

**Syslog**: 0 emergencies · 1 alerts · 2 critical · 3 errors · 4 warnings · 5 notifications · 6 informational · 7 debugging

**ACLs**: standard 1–99 (source, near destination) · extended 100–199 (near source) · first match · implicit deny · wildcard = 255.255.255.255 − mask

**Port security**: default max 1, shutdown · restrict = drop + log + count · protect = drop only

**Wireless**: 2.4 GHz channels 1/6/11 · WPA2 AES-CCMP · WPA3 SAE + PMF · CAPWAP UDP 5246/5247 · FlexConnect for branches

**REST**: POST create · GET read · PUT/PATCH update · DELETE · 200 OK · 201 Created · 401 unauthenticated · 403 forbidden · 404 not found

**Tools**: Ansible agentless push YAML · Puppet agent pull manifests · Chef agent recipes/cookbooks

**Key commands**

\`\`\`
show ip route                 show ip interface brief       show interfaces trunk
show vlan brief               show spanning-tree vlan 10    show etherchannel summary
show ip ospf neighbor         show standby brief            show ip nat translations
show access-lists             show port-security interface  show cdp neighbors detail
show mac address-table        show ip dhcp binding          show logging
\`\`\``;
})();
