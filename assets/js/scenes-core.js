/* Shared animated scenes (real protocol walk-throughs). Lessons reference them by id via `anim`.
   Same format as inline lesson scenes, see docs/CONTENT_SPEC.md. */
(function () {
  const Z = (window.Z2H = window.Z2H || {}); const S = (Z.scenes = Z.scenes || {});

  S['host-comm'] = {
    title: 'Two computers talk: same network and different network',
    nodes: [
      { id: 'pcA', type: 'pc', x: 100, y: 105, label: 'PC-A', sub: '192.168.1.10', info: 'A computer on the home network. It can talk directly to PC-B because they share the same network.' },
      { id: 'pcB', type: 'pc', x: 100, y: 295, label: 'PC-B', sub: '192.168.1.20', info: 'Another computer in the same network as PC-A.' },
      { id: 'sw1', type: 'switch', x: 290, y: 200, label: 'Switch', info: 'Connects devices inside one network. It delivers each frame only to the device it is meant for.' },
      { id: 'r1', type: 'router', x: 470, y: 200, label: 'Router', sub: 'gateway 192.168.1.1', info: 'The door out of this network. Traffic for other networks goes to the router first (the default gateway).' },
      { id: 'net', type: 'cloud', x: 630, y: 105, label: 'Internet', info: 'Thousands of networks joined together by routers.' },
      { id: 'web', type: 'server', x: 650, y: 295, label: 'Web server', sub: '93.184.216.34', info: 'A server on a different network, far away.' },
    ],
    links: [['pcA', 'sw1'], ['pcB', 'sw1'], ['sw1', 'r1'], ['r1', 'net'], ['net', 'web']],
    steps: [
      { title: 'A network is devices plus links', text: 'These computers, the switch and the router are connected by cables. Two PCs in the same network, like PC-A and PC-B, can talk directly through the switch.', focus: ['pcA', 'pcB', 'sw1'] },
      { title: 'PC-A sends data to PC-B', text: 'PC-A wraps its data in a frame addressed to PC-B and sends it to the switch.', focus: ['pcA'], pkts: [{ path: ['pcA', 'sw1'], label: 'Data for PC-B', color: 'blue' }], hdr: { title: 'What PC-A sends', fields: [['Dest IP', '192.168.1.20'], ['Source IP', '192.168.1.10'], ['Same network?', 'Yes, send direct']] } },
      { title: 'The switch delivers it', text: 'The switch knows which port leads to PC-B and sends the frame only there. PC-B receives it. No router is needed inside one network.', focus: ['sw1', 'pcB'], pkts: [{ path: ['sw1', 'pcB'], label: 'Data for PC-B', color: 'blue' }], say: { sw1: 'Forward to PC-B only' } },
      { title: 'A website is in another network', text: 'PC-A wants a web page from 93.184.216.34. That address is not in its own network, so PC-A hands the packet to its default gateway, the router.', focus: ['pcA', 'r1'], pkts: [{ path: ['pcA', 'sw1', 'r1'], label: 'Web request', color: 'amber' }], hdr: { title: 'What PC-A sends', fields: [['Dest IP', '93.184.216.34'], ['Source IP', '192.168.1.10'], ['Same network?', 'No, use gateway']] } },
      { title: 'The router forwards it onward', text: 'The router looks at the destination IP address, chooses the best path and forwards the packet toward the internet and the web server.', focus: ['r1', 'net'], pkts: [{ path: ['r1', 'net', 'web'], label: 'Web request', color: 'amber' }], say: { r1: 'Choose next hop' } },
      { title: 'The reply travels back', text: 'The web server answers. The reply crosses the internet, passes the router and the switch and arrives at PC-A. A switch joins devices in one network, a router joins different networks.', focus: ['web', 'pcA'], pkts: [{ path: ['web', 'net', 'r1', 'sw1', 'pcA'], label: 'Web page', color: 'green' }] },
    ],
  };

  S['switch-forwarding'] = {
    title: 'How a switch learns MAC addresses and forwards frames',
    nodes: [
      { id: 'pcA', type: 'pc', x: 100, y: 95, label: 'PC-A', sub: 'MAC AAAA', info: 'Sender in this example. Its MAC address is shortened to AAAA to keep the diagram readable.' },
      { id: 'pcB', type: 'pc', x: 100, y: 305, label: 'PC-B', sub: 'MAC BBBB' },
      { id: 'sw1', type: 'switch', x: 400, y: 200, label: 'SW1', info: 'A switch builds a MAC address table by watching the source address of every frame it receives.' },
      { id: 'pcC', type: 'pc', x: 700, y: 95, label: 'PC-C', sub: 'MAC CCCC' },
      { id: 'pcD', type: 'pc', x: 700, y: 305, label: 'PC-D', sub: 'MAC DDDD' },
    ],
    links: [['pcA', 'sw1', 'Fa0/1'], ['pcB', 'sw1', 'Fa0/2'], ['pcC', 'sw1', 'Fa0/3'], ['pcD', 'sw1', 'Fa0/4']],
    steps: [
      { title: 'The MAC table starts empty', text: 'A new switch knows nothing. Its MAC address table, the list of "which device is on which port", is empty.', focus: ['sw1'], tables: { sw1: { title: 'MAC address table', head: ['MAC', 'Port'], rows: [] } } },
      { title: 'Learn the source', text: 'PC-A sends a frame to PC-D. The switch reads the SOURCE MAC (AAAA) and records that AAAA lives on Fa0/1. This is called MAC learning.', focus: ['pcA', 'sw1'], pkts: [{ path: ['pcA', 'sw1'], label: 'To DDDD from AAAA', color: 'blue' }], say: { sw1: 'Learn: AAAA is on Fa0/1' }, tables: { sw1: { title: 'MAC address table', head: ['MAC', 'Port'], rows: [['AAAA', 'Fa0/1']] } }, hdr: { title: 'Ethernet frame', fields: [['Dest MAC', 'DDDD'], ['Source MAC', 'AAAA'], ['Type', '0x0800 (IPv4)']] } },
      { title: 'Unknown destination: flood', text: 'The switch does not know where DDDD is yet, so it floods the frame out of every port except the one it arrived on. PC-B and PC-C ignore it because it is not for them.', focus: ['sw1'], pkts: [{ path: ['sw1', 'pcB'], label: 'Flooded', color: 'amber' }, { path: ['sw1', 'pcC'], label: 'Flooded', color: 'amber' }, { path: ['sw1', 'pcD'], label: 'Flooded', color: 'amber' }], say: { sw1: 'Unknown: flood it' } },
      { title: 'The reply teaches the switch', text: 'PC-D answers PC-A. The switch learns that DDDD is on Fa0/4, and because AAAA is already known it sends the reply only to Fa0/1.', focus: ['pcD', 'sw1'], pkts: [{ path: ['pcD', 'sw1', 'pcA'], label: 'To AAAA from DDDD', color: 'green' }], say: { sw1: 'Learn: DDDD is on Fa0/4' }, tables: { sw1: { title: 'MAC address table', head: ['MAC', 'Port'], rows: [['AAAA', 'Fa0/1'], ['DDDD', 'Fa0/4']] } } },
      { title: 'Now it forwards precisely', text: 'Both addresses are known. A frame from PC-A to PC-D leaves only through Fa0/4. PC-B and PC-C see nothing. This is called frame switching (a known unicast).', focus: ['sw1'], pkts: [{ path: ['pcA', 'sw1', 'pcD'], label: 'To DDDD', color: 'blue' }], say: { sw1: 'Known: forward to Fa0/4' } },
      { title: 'Broadcasts go everywhere', text: 'A frame sent to the broadcast address FFFF.FFFF.FFFF is meant for everyone, so the switch always floods it. Entries that stay quiet are removed from the table after about 5 minutes (the aging time).', focus: ['pcB', 'sw1'], pkts: [{ path: ['pcB', 'sw1', 'pcA'], label: 'Broadcast', color: 'pink' }, { path: ['sw1', 'pcC'], label: 'Broadcast', color: 'pink', delay: 0.4 }, { path: ['sw1', 'pcD'], label: 'Broadcast', color: 'pink', delay: 0.4 }], tables: { sw1: { title: 'MAC address table', head: ['MAC', 'Port'], rows: [['AAAA', 'Fa0/1'], ['BBBB', 'Fa0/2'], ['DDDD', 'Fa0/4']] } }, hdr: { title: 'Broadcast frame', fields: [['Dest MAC', 'FFFF.FFFF.FFFF'], ['Source MAC', 'BBBB']] } },
    ],
  };

  S['tcp-handshake'] = {
    title: 'TCP: connect, send, and close (with a UDP comparison)',
    nodes: [
      { id: 'pc', type: 'pc', x: 120, y: 200, label: 'Client', sub: '10.0.0.5:51514', info: 'The client picks a random source port (51514) for this conversation.' },
      { id: 'r1', type: 'router', x: 400, y: 200, label: 'Router', info: 'Routers just forward TCP segments. They do not take part in the handshake.' },
      { id: 'srv', type: 'server', x: 680, y: 200, label: 'Web server', sub: '203.0.113.9:80', info: 'The server listens on the well-known port 80 for web traffic.' },
    ],
    links: [['pc', 'r1'], ['r1', 'srv']],
    steps: [
      { title: 'Step 1: SYN', text: 'The client says "I want to talk, my starting sequence number is 100". This is a segment with the SYN flag set.', focus: ['pc'], pkts: [{ path: ['pc', 'r1', 'srv'], label: 'SYN seq=100', color: 'blue' }], hdr: { title: 'TCP header', fields: [['Source port', '51514'], ['Dest port', '80'], ['Flags', 'SYN'], ['Seq', '100'], ['Ack', '0']] } },
      { title: 'Step 2: SYN-ACK', text: 'The server agrees and sends its own starting number, 300. It also acknowledges the client: "I got 100, send 101 next".', focus: ['srv'], pkts: [{ path: ['srv', 'r1', 'pc'], label: 'SYN+ACK s=300 a=101', color: 'green' }], hdr: { title: 'TCP header', fields: [['Source port', '80'], ['Dest port', '51514'], ['Flags', 'SYN, ACK'], ['Seq', '300'], ['Ack', '101']] } },
      { title: 'Step 3: ACK', text: 'The client confirms: "I got 300, send 301 next". The three-way handshake is complete and the connection is established.', focus: ['pc'], pkts: [{ path: ['pc', 'r1', 'srv'], label: 'ACK a=301', color: 'blue' }], say: { pc: 'Connected!', srv: 'Connected!' }, hdr: { title: 'TCP header', fields: [['Flags', 'ACK'], ['Seq', '101'], ['Ack', '301']] } },
      { title: 'Data is sent and acknowledged', text: 'The client sends the web request (80 bytes). The server acknowledges it by asking for byte 181 next. Sequence numbers let TCP re-send anything that gets lost.', focus: ['pc', 'srv'], pkts: [{ path: ['pc', 'r1', 'srv'], label: 'GET / 80 bytes', color: 'amber' }, { path: ['srv', 'r1', 'pc'], label: 'ACK a=181', color: 'green', delay: 1.2 }] },
      { title: 'Closing the connection', text: 'When both sides are done they exchange FIN and ACK segments, so each side knows the other has finished.', focus: ['pc', 'srv'], pkts: [{ path: ['pc', 'r1', 'srv'], label: 'FIN', color: 'violet' }, { path: ['srv', 'r1', 'pc'], label: 'FIN+ACK', color: 'violet', delay: 1.2 }] },
      { title: 'UDP skips all of this', text: 'UDP has no handshake and no acknowledgements. A DNS query is just sent. It is faster and lighter, but if it is lost, nobody retransmits it for you.', focus: ['pc'], pkts: [{ path: ['pc', 'r1', 'srv'], label: 'UDP datagram', color: 'cyan' }], hdr: { title: 'UDP header (only 4 fields)', fields: [['Source port', '53012'], ['Dest port', '53'], ['Length', '40'], ['Checksum', '0x1a2b']] } },
    ],
  };

  S['arp'] = {
    title: 'ARP: finding a MAC address for an IP address',
    nodes: [
      { id: 'A', type: 'pc', x: 100, y: 200, label: 'PC-A', sub: '192.168.1.10', info: 'Wants to send data to 192.168.1.20 but only knows the IP address, not the MAC address.' },
      { id: 'sw', type: 'switch', x: 390, y: 200, label: 'Switch' },
      { id: 'B', type: 'pc', x: 690, y: 95, label: 'PC-B', sub: '192.168.1.20', info: 'The device that owns the IP address 192.168.1.20.' },
      { id: 'C', type: 'pc', x: 690, y: 305, label: 'PC-C', sub: '192.168.1.30', info: 'A bystander. It receives the broadcast but the request is not about its address.' },
    ],
    links: [['A', 'sw'], ['sw', 'B'], ['sw', 'C']],
    steps: [
      { title: 'PC-A needs a MAC address', text: 'Ethernet frames need a destination MAC address. PC-A has the IP address of PC-B but its ARP cache (the list of known IP-to-MAC pairs) is empty.', focus: ['A'], tables: { A: { title: 'ARP cache', head: ['IP', 'MAC'], rows: [] } } },
      { title: 'ARP request (broadcast)', text: 'PC-A shouts to everyone on the network: "Who has 192.168.1.20? Tell 192.168.1.10". It is sent to the broadcast MAC FFFF.FFFF.FFFF so every device hears it.', focus: ['A'], pkts: [{ path: ['A', 'sw', 'B'], label: 'Who has .20?', color: 'amber' }, { path: ['sw', 'C'], label: 'Who has .20?', color: 'amber', delay: 0.5 }], hdr: { title: 'ARP request', fields: [['Dest MAC', 'FFFF.FFFF.FFFF'], ['Sender IP', '192.168.1.10'], ['Target IP', '192.168.1.20'], ['Target MAC', '0000.0000.0000']] } },
      { title: 'Only the owner answers', text: 'PC-C sees the request is not for it and ignores it. PC-B recognises its own address and answers directly (unicast) with its MAC address.', focus: ['B'], pkts: [{ path: ['B', 'sw', 'A'], label: '.20 is at BBBB', color: 'green' }], say: { C: 'Not me, ignore', B: 'That is me!' }, hdr: { title: 'ARP reply', fields: [['Dest MAC', 'AAAA (PC-A)'], ['Sender IP', '192.168.1.20'], ['Sender MAC', 'BBBB']] } },
      { title: 'PC-A saves the answer', text: 'PC-A stores the pair in its ARP cache so it does not need to ask again for a few minutes.', focus: ['A'], tables: { A: { title: 'ARP cache', head: ['IP', 'MAC'], rows: [['192.168.1.20', 'BBBB']] } } },
      { title: 'Now the data can be sent', text: 'With the MAC address known, PC-A builds the Ethernet frame and sends its real data to PC-B. Remember: ARP works only inside one network. For other networks, a host ARPs for its default gateway.', focus: ['A', 'B'], pkts: [{ path: ['A', 'sw', 'B'], label: 'Data to BBBB', color: 'blue' }] },
    ],
  };

  S['dns'] = {
    title: 'DNS: turning www.example.com into an IP address',
    nodes: [
      { id: 'pc', type: 'laptop', x: 90, y: 200, label: 'Laptop', info: 'Asks its configured DNS server (the resolver) for the address of www.example.com.' },
      { id: 'res', type: 'server', x: 310, y: 200, label: 'DNS resolver', sub: '8.8.8.8', info: 'Does the hard work of searching for the answer on behalf of the laptop, and remembers (caches) it.' },
      { id: 'root', type: 'server', x: 560, y: 70, label: 'Root server', info: 'Knows which servers handle each top-level domain such as .com or .org.' },
      { id: 'tld', type: 'server', x: 690, y: 200, label: '.com server', info: 'Knows which name server is responsible for each .com domain.' },
      { id: 'auth', type: 'server', x: 560, y: 330, label: 'example.com NS', info: 'The authoritative server. It holds the real records for example.com.' },
    ],
    links: [['pc', 'res'], ['res', 'root'], ['res', 'tld'], ['res', 'auth']],
    steps: [
      { title: 'The laptop asks the resolver', text: 'You type www.example.com. The laptop does not know its IP address, so it asks its DNS resolver. DNS uses UDP port 53.', focus: ['pc'], pkts: [{ path: ['pc', 'res'], label: 'www.example.com?', color: 'blue' }], tables: { res: { title: 'Cache', head: ['Name', 'IP'], rows: [] } } },
      { title: 'Ask a root server', text: 'The resolver has no answer cached, so it asks a root server. The root does not know the address but knows who handles ".com".', focus: ['res'], pkts: [{ path: ['res', 'root'], label: 'www.example.com?', color: 'amber' }, { path: ['root', 'res'], label: 'Ask .com servers', color: 'violet', delay: 1.0 }] },
      { title: 'Ask the .com server', text: 'Next the resolver asks the .com server. It points the resolver to the servers responsible for example.com.', focus: ['res', 'tld'], pkts: [{ path: ['res', 'tld'], label: 'www.example.com?', color: 'amber' }, { path: ['tld', 'res'], label: 'Ask example.com NS', color: 'violet', delay: 1.0 }] },
      { title: 'Ask the authoritative server', text: 'The example.com name server owns the records and returns the real answer: an A record with the IPv4 address.', focus: ['res', 'auth'], pkts: [{ path: ['res', 'auth'], label: 'www.example.com?', color: 'amber' }, { path: ['auth', 'res'], label: 'A 93.184.216.34', color: 'green', delay: 1.0 }], hdr: { title: 'DNS answer', fields: [['Name', 'www.example.com'], ['Type', 'A (IPv4)'], ['Address', '93.184.216.34'], ['TTL', '3600 seconds']] } },
      { title: 'The resolver caches and answers', text: 'The resolver saves the answer for the TTL (time to live) so the next lookup is instant, then returns it to the laptop.', focus: ['res', 'pc'], pkts: [{ path: ['res', 'pc'], label: 'A 93.184.216.34', color: 'green' }], tables: { res: { title: 'Cache', head: ['Name', 'IP'], rows: [['www.example.com', '93.184.216.34']] } } },
      { title: 'Now the browser can connect', text: 'With the IP address known, the browser can open a TCP connection to the web server. DNS is the phone book of the internet.', focus: ['pc'], say: { pc: 'Got the IP, connect now' } },
    ],
  };

  S['life-of-packet'] = {
    title: 'The life of a packet: opening a web page from your laptop',
    nodes: [
      { id: 'lap', type: 'laptop', x: 85, y: 205, label: 'Laptop', sub: '192.168.1.10', info: 'You typed www.example.com in the browser.' },
      { id: 'r1', type: 'router', x: 285, y: 205, label: 'Home router', sub: '192.168.1.1', info: 'Your default gateway. Every packet that leaves the network goes through it.' },
      { id: 'net', type: 'cloud', x: 480, y: 205, label: 'Internet', info: 'Many routers forward the packet hop by hop.' },
      { id: 'dns', type: 'server', x: 660, y: 95, label: 'DNS server', sub: '8.8.8.8' },
      { id: 'web', type: 'server', x: 660, y: 315, label: 'Web server', sub: '93.184.216.34' },
    ],
    links: [['lap', 'r1'], ['r1', 'net'], ['net', 'dns'], ['net', 'web']],
    steps: [
      { title: 'ARP: find the gateway MAC', text: 'The DNS server is on another network, so the laptop must send to its gateway. It does not know the router\'s MAC address, so it sends an ARP request.', focus: ['lap'], pkts: [{ path: ['lap', 'r1'], label: 'ARP: who has .1?', color: 'amber' }], tables: { lap: { title: 'ARP cache', head: ['IP', 'MAC'], rows: [] } } },
      { title: 'ARP reply', text: 'The router answers with its MAC address and the laptop remembers it.', focus: ['r1'], pkts: [{ path: ['r1', 'lap'], label: '.1 is at R1MAC', color: 'green' }], tables: { lap: { title: 'ARP cache', head: ['IP', 'MAC'], rows: [['192.168.1.1', 'R1MAC']] } } },
      { title: 'DNS query', text: 'Now the laptop asks "what is the IP address of www.example.com?". The packet carries the DNS server\'s IP but the router\'s MAC address.', focus: ['lap'], pkts: [{ path: ['lap', 'r1', 'net', 'dns'], label: 'DNS query', color: 'blue' }], hdr: { title: 'Frame leaving the laptop', fields: [['Dest MAC', 'R1MAC (gateway)'], ['Dest IP', '8.8.8.8'], ['Protocol', 'UDP port 53']] } },
      { title: 'DNS answer', text: 'The DNS server replies with 93.184.216.34. The laptop now knows where to send the web request.', focus: ['dns'], pkts: [{ path: ['dns', 'net', 'r1', 'lap'], label: 'A 93.184.216.34', color: 'green' }] },
      { title: 'TCP handshake begins', text: 'The browser opens a TCP connection to port 80 (or 443 for HTTPS) on the web server, starting with a SYN.', focus: ['lap'], pkts: [{ path: ['lap', 'r1', 'net', 'web'], label: 'SYN', color: 'violet' }] },
      { title: 'Handshake completes', text: 'The web server answers with SYN-ACK and the laptop finishes with an ACK. The reliable connection is ready.', focus: ['web'], pkts: [{ path: ['web', 'net', 'r1', 'lap'], label: 'SYN-ACK', color: 'violet' }, { path: ['lap', 'r1', 'net', 'web'], label: 'ACK', color: 'violet', delay: 1.6 }] },
      { title: 'HTTP request', text: 'The laptop sends an HTTP GET request asking for the page. At every router the Layer 2 header is replaced, but the IP addresses stay the same.', focus: ['lap'], pkts: [{ path: ['lap', 'r1', 'net', 'web'], label: 'GET /', color: 'amber' }] },
      { title: 'The page comes back', text: 'The server sends the web page in several packets, each one acknowledged. The browser draws the page. Every step you just watched happens in a fraction of a second.', focus: ['web', 'lap'], pkts: [{ path: ['web', 'net', 'r1', 'lap'], label: 'HTML page', color: 'green' }] },
    ],
  };

  S['vlan-trunk'] = {
    title: 'VLANs and an 802.1Q trunk between two switches',
    nodes: [
      { id: 'a10', type: 'pc', x: 90, y: 90, label: 'PC-A', sub: 'VLAN 10', info: 'Belongs to VLAN 10 (Sales). Plugged into an access port.' },
      { id: 'a20', type: 'pc', x: 90, y: 310, label: 'PC-B', sub: 'VLAN 20', info: 'Belongs to VLAN 20 (Engineering). It cannot talk directly to VLAN 10 without a router.' },
      { id: 'sw1', type: 'switch', x: 300, y: 200, label: 'SW1' },
      { id: 'sw2', type: 'switch', x: 510, y: 200, label: 'SW2' },
      { id: 'b10', type: 'pc', x: 700, y: 90, label: 'PC-C', sub: 'VLAN 10' },
      { id: 'b20', type: 'pc', x: 700, y: 310, label: 'PC-D', sub: 'VLAN 20' },
    ],
    links: [['a10', 'sw1', 'Fa0/1'], ['a20', 'sw1', 'Fa0/2'], ['sw1', 'sw2', 'Trunk'], ['sw2', 'b10', 'Fa0/1'], ['sw2', 'b20', 'Fa0/2']],
    steps: [
      { title: 'Two VLANs, one pair of switches', text: 'Each VLAN is a separate virtual network. PC-A and PC-C are in VLAN 10, PC-B and PC-D are in VLAN 20. The link between the switches is a trunk that can carry both.', focus: ['a10', 'b10'], mark: [['sw1', 'sw2', 'hot']] },
      { title: 'PC-A sends a broadcast', text: 'The frame arrives on an access port assigned to VLAN 10. Frames on access ports are untagged: the PC knows nothing about VLANs.', focus: ['a10'], pkts: [{ path: ['a10', 'sw1'], label: 'Broadcast', color: 'amber' }], hdr: { title: 'Frame from the PC (untagged)', fields: [['Dest MAC', 'FFFF.FFFF.FFFF'], ['Source MAC', 'AAAA'], ['Type', '0x0800']] } },
      { title: 'SW1 tags it for the trunk', text: 'SW1 adds an 802.1Q tag with VLAN ID 10 before sending the frame over the trunk. The tag is how SW2 will know which VLAN the frame belongs to.', focus: ['sw1'], pkts: [{ path: ['sw1', 'sw2'], label: 'Tagged VLAN 10', color: 'violet' }], say: { sw1: 'Add tag: VLAN 10' }, hdr: { title: 'Frame on the trunk (802.1Q)', fields: [['Dest MAC', 'FFFF.FFFF.FFFF'], ['Source MAC', 'AAAA'], ['802.1Q tag', 'VLAN ID = 10'], ['Type', '0x0800']] } },
      { title: 'SW2 delivers it to VLAN 10 only', text: 'SW2 reads the tag, removes it, and floods the broadcast only to ports in VLAN 10. PC-C receives it. PC-D, in VLAN 20, never sees it.', focus: ['sw2', 'b10'], pkts: [{ path: ['sw2', 'b10'], label: 'Broadcast', color: 'amber' }], say: { sw2: 'VLAN 10 ports only' } },
      { title: 'VLAN 20 uses the same trunk', text: 'PC-B sends a frame to PC-D. The trunk carries it tagged with VLAN ID 20, so the two VLANs share one cable but stay completely separate.', focus: ['a20', 'b20'], pkts: [{ path: ['a20', 'sw1', 'sw2', 'b20'], label: 'VLAN 20 data', color: 'cyan' }], hdr: { title: 'Frame on the trunk (802.1Q)', fields: [['802.1Q tag', 'VLAN ID = 20']] } },
      { title: 'Different VLANs need a router', text: 'If PC-A tries to reach PC-B (a different VLAN), the switches will not forward it. Traffic between VLANs must go through a router or Layer 3 switch (inter-VLAN routing).', focus: ['a10', 'a20'], pkts: [{ path: ['a10', 'sw1'], label: 'To PC-B (VLAN 20)', color: 'red', drop: true }], say: { sw1: 'Different VLAN: no' } },
    ],
  };

  S['stp'] = {
    title: 'Spanning Tree Protocol: electing a root and blocking a loop',
    nodes: [
      { id: 'sw1', type: 'switch', x: 400, y: 85, label: 'SW1', sub: 'MAC ...0001', info: 'Has the lowest MAC address, so it will win the root bridge election when all priorities are equal.' },
      { id: 'sw2', type: 'switch', x: 150, y: 300, label: 'SW2', sub: 'MAC ...0002' },
      { id: 'sw3', type: 'switch', x: 650, y: 300, label: 'SW3', sub: 'MAC ...0003' },
    ],
    links: [['sw1', 'sw2', 'Gi0/1'], ['sw1', 'sw3', 'Gi0/2'], ['sw2', 'sw3', 'Gi0/3']],
    steps: [
      { title: 'A triangle of switches is a loop', text: 'Redundant links protect us from failures, but a loop makes broadcasts circle forever and crash the network (a broadcast storm). STP keeps the redundancy and removes the loop.', focus: ['sw1', 'sw2', 'sw3'], pkts: [{ path: ['sw1', 'sw2', 'sw3', 'sw1'], label: 'Broadcast forever', color: 'red' }] },
      { title: 'Every switch sends BPDUs', text: 'Switches exchange small messages called BPDUs. Each one carries a Bridge ID: a priority (default 32768) plus the switch\'s MAC address.', focus: ['sw1', 'sw2', 'sw3'], pkts: [{ path: ['sw1', 'sw2'], label: 'BPDU BID 32769.0001', color: 'violet' }, { path: ['sw2', 'sw3'], label: 'BPDU BID 32769.0002', color: 'cyan', delay: 0.3 }, { path: ['sw3', 'sw1'], label: 'BPDU BID 32769.0003', color: 'pink', delay: 0.6 }], tables: { sw1: { title: 'Bridge ID', head: ['Priority', 'MAC'], rows: [['32769', '0001']] }, sw2: { title: 'Bridge ID', head: ['Priority', 'MAC'], rows: [['32769', '0002']] }, sw3: { title: 'Bridge ID', head: ['Priority', 'MAC'], rows: [['32769', '0003']] } } },
      { title: 'Elect the root bridge', text: 'The switch with the LOWEST Bridge ID becomes the root bridge. Priorities tie, so the lowest MAC wins: SW1 is the root. All its ports will be designated (forwarding).', focus: ['sw1'], say: { sw1: 'I am the root bridge' } },
      { title: 'Choose root ports', text: 'Every other switch picks the one port with the lowest cost to reach the root. SW2 chooses Gi0/1 and SW3 chooses Gi0/2 (cost 4 each for a 1 Gbps link). These are root ports.', focus: ['sw2', 'sw3'], mark: [['sw1', 'sw2', 'ok'], ['sw1', 'sw3', 'ok']], say: { sw2: 'Root port: Gi0/1', sw3: 'Root port: Gi0/2' } },
      { title: 'Block one port on the loop', text: 'On the SW2-SW3 link, one port must block. Both have equal cost to the root, so the lower Bridge ID wins: SW2 keeps a designated port and SW3 puts Gi0/3 into blocking (an alternate port).', focus: ['sw3'], mark: [['sw2', 'sw3', 'blocked']], say: { sw3: 'Gi0/3 blocked' }, tables: { sw3: { title: 'Port roles', head: ['Port', 'Role', 'State'], rows: [['Gi0/2', 'Root', 'Forwarding'], ['Gi0/3', 'Alternate', 'Blocking']] } } },
      { title: 'Loop-free and working', text: 'Traffic from SW2 to SW3 now goes through the root. There is no loop, but the blocked link stays ready as a backup.', focus: ['sw2', 'sw1', 'sw3'], pkts: [{ path: ['sw2', 'sw1', 'sw3'], label: 'Data SW2 to SW3', color: 'green' }] },
      { title: 'A link fails: STP reacts', text: 'If the SW1-SW3 link fails, SW3 stops hearing BPDUs on its root port. The blocked port Gi0/3 moves to forwarding and traffic flows again. Rapid PVST+ does this in about one second instead of 30 to 50.', focus: ['sw3'], mark: [['sw1', 'sw3', 'blocked'], ['sw2', 'sw3', 'ok']], say: { sw3: 'Gi0/3 now forwarding' }, pkts: [{ path: ['sw3', 'sw2', 'sw1'], label: 'New path', color: 'green' }] },
    ],
  };

  S['router-forwarding'] = {
    title: 'How a router forwards a packet (longest prefix match)',
    nodes: [
      { id: 'pc', type: 'pc', x: 80, y: 200, label: 'PC', sub: '192.168.1.10', info: 'Wants to reach the server 10.1.2.50 in another network.' },
      { id: 'r1', type: 'router', x: 270, y: 200, label: 'R1', info: 'Compares the destination with every route and picks the most specific match.' },
      { id: 'r2', type: 'router', x: 490, y: 200, label: 'R2', info: 'Has 10.1.2.0/24 directly connected.' },
      { id: 'srv', type: 'server', x: 690, y: 200, label: 'Server', sub: '10.1.2.50' },
      { id: 'r3', type: 'router', x: 380, y: 335, label: 'R3', info: 'Another router reachable from R1 and R2. It is the less specific path in this example.' },
    ],
    links: [['pc', 'r1'], ['r1', 'r2', 'Gi0/1'], ['r2', 'srv'], ['r1', 'r3', 'Gi0/2'], ['r3', 'r2']],
    steps: [
      { title: 'The PC sends to its gateway', text: 'The server 10.1.2.50 is not in the PC\'s network, so the PC sends the packet to its default gateway R1. The frame is addressed to R1\'s MAC; the packet to 10.1.2.50.', focus: ['pc'], pkts: [{ path: ['pc', 'r1'], label: 'To 10.1.2.50', color: 'blue' }], hdr: { title: 'Frame to R1', fields: [['Dest MAC', 'R1 Gi0/0'], ['Source MAC', 'PC'], ['Dest IP', '10.1.2.50'], ['Source IP', '192.168.1.10'], ['TTL', '64']] } },
      { title: 'R1 reads its routing table', text: 'The destination matches two routes: 10.0.0.0/8 and 10.1.2.0/24. A router always picks the LONGEST prefix, the most specific route. 10.1.2.0/24 wins, so the next hop is R2.', focus: ['r1'], say: { r1: 'Longest match: /24' }, tables: { r1: { title: 'Routing table', head: ['Prefix', 'Next hop', 'Port'], rows: [['10.0.0.0/8', 'R3', 'Gi0/2'], ['10.1.2.0/24', 'R2', 'Gi0/1'], ['0.0.0.0/0', 'R3', 'Gi0/2']] } } },
      { title: 'R1 builds a new frame', text: 'R1 removes the old frame and builds a new Layer 2 header for the next link. The MAC addresses change, the IP addresses do not, and the TTL goes down by one.', focus: ['r1', 'r2'], pkts: [{ path: ['r1', 'r2'], label: 'To 10.1.2.50', color: 'green' }], hdr: { title: 'Frame to R2', fields: [['Dest MAC', 'R2 Gi0/0'], ['Source MAC', 'R1 Gi0/1'], ['Dest IP', '10.1.2.50 (same)'], ['Source IP', '192.168.1.10 (same)'], ['TTL', '63']] } },
      { title: 'R2 delivers it', text: 'R2 sees that 10.1.2.0/24 is directly connected. It finds the server\'s MAC address with ARP and sends the final frame.', focus: ['r2', 'srv'], pkts: [{ path: ['r2', 'srv'], label: 'To 10.1.2.50', color: 'green' }], tables: { r2: { title: 'Routing table', head: ['Prefix', 'Next hop', 'Port'], rows: [['10.1.2.0/24', 'connected', 'Gi0/2'], ['192.168.1.0/24', 'R1', 'Gi0/0']] } }, hdr: { title: 'Frame to the server', fields: [['Dest MAC', 'Server'], ['Source MAC', 'R2 Gi0/2'], ['TTL', '62']] } },
      { title: 'If there is no match', text: 'A router with no matching route and no default route drops the packet and may send back an ICMP "destination unreachable". A default route 0.0.0.0/0 is the last resort that matches everything.', focus: ['r1'], pkts: [{ path: ['pc', 'r1'], label: 'To 172.16.9.9', color: 'red', drop: true }], say: { r1: 'Only default route fits' } },
    ],
  };

  S['ospf'] = {
    title: 'OSPF: neighbours, link-state database and shortest path',
    nodes: [
      { id: 'r1', type: 'router', x: 130, y: 200, label: 'R1', sub: 'ID 1.1.1.1', info: 'Our router. It wants the best path to the LAN behind R4.' },
      { id: 'r2', type: 'router', x: 400, y: 90, label: 'R2', sub: 'ID 2.2.2.2' },
      { id: 'r3', type: 'router', x: 400, y: 310, label: 'R3', sub: 'ID 3.3.3.3' },
      { id: 'r4', type: 'router', x: 670, y: 200, label: 'R4', sub: 'LAN 10.4.0.0/24', info: 'Has a LAN 10.4.0.0/24 behind it.' },
    ],
    links: [['r1', 'r2', 'Cost 1'], ['r1', 'r3', 'Cost 10'], ['r2', 'r4', 'Cost 1'], ['r3', 'r4', 'Cost 1']],
    steps: [
      { title: 'Hello packets find neighbours', text: 'Each router sends Hello packets out of its OSPF interfaces to the multicast address 224.0.0.5 every 10 seconds. Routers that hear a matching Hello become neighbours.', focus: ['r1', 'r2', 'r3', 'r4'], pkts: [{ path: ['r1', 'r2'], label: 'Hello', color: 'cyan' }, { path: ['r1', 'r3'], label: 'Hello', color: 'cyan' }, { path: ['r4', 'r2'], label: 'Hello', color: 'cyan', delay: 0.3 }, { path: ['r4', 'r3'], label: 'Hello', color: 'cyan', delay: 0.3 }], hdr: { title: 'OSPF Hello', fields: [['Dest IP', '224.0.0.5'], ['Router ID', '1.1.1.1'], ['Hello / Dead', '10 s / 40 s'], ['Area', '0']] } },
      { title: 'Neighbours become adjacent', text: 'Neighbours with the same area, subnet and timers move through states and reach Full. They are now adjacent and ready to share routing information.', focus: ['r1', 'r2', 'r3'], tables: { r1: { title: 'OSPF neighbours', head: ['Neighbour ID', 'State'], rows: [['2.2.2.2', 'FULL'], ['3.3.3.3', 'FULL']] } }, mark: [['r1', 'r2', 'ok'], ['r1', 'r3', 'ok'], ['r2', 'r4', 'ok'], ['r3', 'r4', 'ok']] },
      { title: 'Routers flood LSAs', text: 'Every router describes its own links in a Link State Advertisement (LSA) and floods it to all routers in the area. This is why OSPF is called a link-state protocol.', focus: ['r1', 'r2', 'r3', 'r4'], pkts: [{ path: ['r4', 'r2', 'r1'], label: 'LSA from R4', color: 'amber' }, { path: ['r4', 'r3', 'r1'], label: 'LSA from R4', color: 'amber', delay: 0.2 }] },
      { title: 'Everyone has the same map', text: 'After flooding, every router holds an identical link-state database (LSDB): a complete map of the area with the cost of every link.', focus: ['r1'], tables: { r1: { title: 'Link-state database', head: ['Link', 'Cost'], rows: [['R1-R2', '1'], ['R1-R3', '10'], ['R2-R4', '1'], ['R3-R4', '1']] } } },
      { title: 'Each router runs SPF', text: 'R1 runs the Shortest Path First (Dijkstra) algorithm on its own copy of the map. Path via R2 costs 1 + 1 = 2. Path via R3 costs 10 + 1 = 11. The lowest total cost wins.', focus: ['r1'], say: { r1: 'Via R2 = 2, via R3 = 11' }, mark: [['r1', 'r2', 'hot'], ['r2', 'r4', 'hot']], tables: { r1: { title: 'Routing table', head: ['Network', 'Next hop', 'Cost'], rows: [['O 10.4.0.0/24', 'R2', '2']] } } },
      { title: 'Traffic follows the best path', text: 'Packets for 10.4.0.0/24 leave R1 toward R2 and then R4.', focus: ['r1', 'r4'], pkts: [{ path: ['r1', 'r2', 'r4'], label: 'To 10.4.0.5', color: 'green' }] },
      { title: 'A link fails: OSPF reconverges', text: 'The R2-R4 link goes down. R2 and R4 flood new LSAs, every router runs SPF again, and R1 switches to the path via R3 (cost 11) automatically.', focus: ['r1', 'r3'], mark: [['r2', 'r4', 'blocked'], ['r1', 'r2', 'ok'], ['r1', 'r3', 'hot'], ['r3', 'r4', 'hot']], pkts: [{ path: ['r1', 'r3', 'r4'], label: 'New path', color: 'green' }], tables: { r1: { title: 'Routing table', head: ['Network', 'Next hop', 'Cost'], rows: [['O 10.4.0.0/24', 'R3', '11']] } } },
    ],
  };

  S['dhcp'] = {
    title: 'DHCP: Discover, Offer, Request, Acknowledge (with a relay)',
    nodes: [
      { id: 'pc', type: 'pc', x: 90, y: 200, label: 'New PC', sub: 'no IP yet', info: 'Just booted. It has no IP address, so it must ask the network for one.' },
      { id: 'sw', type: 'switch', x: 270, y: 200, label: 'Switch' },
      { id: 'r1', type: 'router', x: 470, y: 200, label: 'Router', sub: 'DHCP relay', info: 'Configured with ip helper-address 10.0.0.5. It forwards DHCP broadcasts to the server as unicast.' },
      { id: 'srv', type: 'server', x: 680, y: 200, label: 'DHCP server', sub: '10.0.0.5', info: 'Owns the pool 192.168.1.0/24 and hands out addresses.' },
    ],
    links: [['pc', 'sw'], ['sw', 'r1'], ['r1', 'srv']],
    steps: [
      { title: 'D: Discover', text: 'The PC has no address, so it broadcasts "Is there a DHCP server?" from 0.0.0.0 to 255.255.255.255 using UDP port 68 to port 67.', focus: ['pc'], pkts: [{ path: ['pc', 'sw', 'r1'], label: 'DHCP Discover', color: 'amber' }], hdr: { title: 'DHCP Discover', fields: [['Source IP', '0.0.0.0'], ['Dest IP', '255.255.255.255'], ['UDP ports', '68 to 67'], ['Client MAC', 'AAAA']] } },
      { title: 'The router relays the request', text: 'A broadcast cannot cross a router. Because ip helper-address is set, the router turns it into a unicast to the DHCP server and adds its own address, so the server knows which subnet to use.', focus: ['r1'], pkts: [{ path: ['r1', 'srv'], label: 'Discover (relayed)', color: 'amber' }], say: { r1: 'Relay to 10.0.0.5' } },
      { title: 'O: Offer', text: 'The server picks a free address from the right pool and offers it, with the mask, default gateway, DNS server and lease time.', focus: ['srv'], pkts: [{ path: ['srv', 'r1', 'sw', 'pc'], label: 'Offer 192.168.1.50', color: 'green' }], hdr: { title: 'DHCP Offer', fields: [['Offered IP', '192.168.1.50'], ['Mask', '255.255.255.0'], ['Gateway', '192.168.1.1'], ['DNS', '8.8.8.8'], ['Lease', '24 hours']] } },
      { title: 'R: Request', text: 'The PC accepts the offer. The request is still a broadcast so that other DHCP servers know their offers were not chosen.', focus: ['pc'], pkts: [{ path: ['pc', 'sw', 'r1', 'srv'], label: 'Request .50', color: 'blue' }] },
      { title: 'A: Acknowledge', text: 'The server confirms the lease and records it. The PC can now use its new address.', focus: ['srv'], pkts: [{ path: ['srv', 'r1', 'sw', 'pc'], label: 'Ack: lease granted', color: 'green' }], say: { pc: 'I am 192.168.1.50' }, tables: { pc: { title: 'IP settings', head: ['Setting', 'Value'], rows: [['Address', '192.168.1.50/24'], ['Gateway', '192.168.1.1'], ['DNS', '8.8.8.8'], ['Lease', '24 h']] }, srv: { title: 'Lease table', head: ['IP', 'Client MAC'], rows: [['192.168.1.50', 'AAAA']] } } },
      { title: 'Renewing the lease', text: 'Halfway through the lease (after 12 hours) the PC asks the same server directly, by unicast, to renew. If the server is silent, it tries any server at 87.5% of the lease.', focus: ['pc', 'srv'], pkts: [{ path: ['pc', 'sw', 'r1', 'srv'], label: 'Renew request', color: 'violet' }, { path: ['srv', 'r1', 'sw', 'pc'], label: 'Ack', color: 'green', delay: 1.8 }] },
    ],
  };

  S['nat'] = {
    title: 'NAT with PAT (overload): many private hosts, one public address',
    nodes: [
      { id: 'pc1', type: 'pc', x: 85, y: 95, label: 'PC1', sub: '192.168.1.10', info: 'A private address (RFC 1918). It cannot be used on the internet.' },
      { id: 'pc2', type: 'pc', x: 85, y: 305, label: 'PC2', sub: '192.168.1.11' },
      { id: 'sw', type: 'switch', x: 235, y: 200, label: 'Switch' },
      { id: 'r1', type: 'router', x: 405, y: 200, label: 'NAT router', sub: 'out 203.0.113.2', info: 'Translates private addresses to its one public address and keeps a translation table.' },
      { id: 'net', type: 'cloud', x: 555, y: 200, label: 'Internet' },
      { id: 'srv', type: 'server', x: 705, y: 200, label: 'Web server', sub: '198.51.100.10' },
    ],
    links: [['pc1', 'sw'], ['pc2', 'sw'], ['sw', 'r1'], ['r1', 'net'], ['net', 'srv']],
    steps: [
      { title: 'PC1 sends a web request', text: 'The packet leaves PC1 with its private source address and a random source port.', focus: ['pc1'], pkts: [{ path: ['pc1', 'sw', 'r1'], label: '.10:51000 to web', color: 'blue' }], hdr: { title: 'Before NAT', fields: [['Source', '192.168.1.10:51000'], ['Destination', '198.51.100.10:80']] } },
      { title: 'The router translates', text: 'The router replaces the private source address with its public address and a unique port, and writes the pair in its NAT table. Inside local becomes inside global.', focus: ['r1'], say: { r1: 'Translate source' }, tables: { r1: { title: 'NAT table', head: ['Inside local', 'Inside global'], rows: [['192.168.1.10:51000', '203.0.113.2:1024']] } }, hdr: { title: 'After NAT', fields: [['Source', '203.0.113.2:1024'], ['Destination', '198.51.100.10:80']] } },
      { title: 'The server sees only the public address', text: 'The packet crosses the internet with the public source address. The server has no idea about the private network behind the router.', focus: ['srv'], pkts: [{ path: ['r1', 'net', 'srv'], label: '203.0.113.2:1024', color: 'green' }] },
      { title: 'PC2 uses the same source port', text: 'PC2 also happens to use source port 51000. With PAT the router picks a different public port, 1025, so it can still tell the two conversations apart.', focus: ['pc2', 'r1'], pkts: [{ path: ['pc2', 'sw', 'r1', 'net', 'srv'], label: '.11:51000 to web', color: 'amber' }], tables: { r1: { title: 'NAT table', head: ['Inside local', 'Inside global'], rows: [['192.168.1.10:51000', '203.0.113.2:1024'], ['192.168.1.11:51000', '203.0.113.2:1025']] } } },
      { title: 'The reply returns', text: 'The server answers to 203.0.113.2:1024. The router looks in the table, finds that port 1024 belongs to PC1, and translates the destination back.', focus: ['srv', 'r1'], pkts: [{ path: ['srv', 'net', 'r1'], label: 'to 203.0.113.2:1024', color: 'green' }], say: { r1: '1024 means PC1' } },
      { title: 'Delivered to the right PC', text: 'The reply is forwarded to 192.168.1.10:51000. Thanks to PAT, thousands of private hosts can share one public IPv4 address. The classic command is ip nat inside source list 1 interface g0/1 overload.', focus: ['pc1'], pkts: [{ path: ['r1', 'sw', 'pc1'], label: 'to .10:51000', color: 'green' }] },
    ],
  };

  S['acl'] = {
    title: 'An extended ACL permitting and denying traffic',
    nodes: [
      { id: 'g', type: 'pc', x: 100, y: 105, label: 'Guest PC', sub: '10.1.1.10', info: 'On the guest LAN. An ACL is applied inbound on the router port it connects to.' },
      { id: 'a', type: 'pc', x: 100, y: 305, label: 'Admin PC', sub: '10.1.2.10', info: 'On the admin LAN. No ACL is applied on its router port.' },
      { id: 'r1', type: 'router', x: 400, y: 200, label: 'R1', sub: 'ACL 101 on Gi0/0 in', info: 'Checks every packet entering Gi0/0 against ACL 101 from the top line down.' },
      { id: 'srv', type: 'server', x: 690, y: 200, label: 'Server', sub: '10.3.3.3', info: 'Offers a web service on port 80.' },
    ],
    links: [['g', 'r1', 'Gi0/0'], ['a', 'r1', 'Gi0/2'], ['r1', 'srv', 'Gi0/1']],
    steps: [
      { title: 'The ACL is a list of rules', text: 'ACL 101 is read from top to bottom. The first line that matches decides the packet\'s fate. If nothing matches, an invisible last line, the implicit deny, drops it.', focus: ['r1'], tables: { r1: { title: 'access-list 101', head: ['Line', 'Rule'], rows: [['10', 'deny tcp 10.1.1.0/24 host 10.3.3.3 eq 80'], ['20', 'permit ip any any']] } } },
      { title: 'Guest web request is checked', text: 'The guest PC sends a request to the web server on TCP port 80. It matches line 10, which says deny.', focus: ['g', 'r1'], pkts: [{ path: ['g', 'r1'], label: 'TCP 80 to server', color: 'red', drop: true }], say: { r1: 'Line 10: DENY' }, hdr: { title: 'Packet checked', fields: [['Source', '10.1.1.10'], ['Destination', '10.3.3.3'], ['Protocol / port', 'TCP / 80'], ['Match', 'Line 10 (deny)']] } },
      { title: 'Guest ping is allowed', text: 'A ping is ICMP, not TCP port 80, so line 10 does not match. It continues to line 20, which permits everything else.', focus: ['g', 'r1'], pkts: [{ path: ['g', 'r1', 'srv'], label: 'ICMP ping', color: 'green' }], say: { r1: 'Line 20: PERMIT' }, hdr: { title: 'Packet checked', fields: [['Protocol', 'ICMP'], ['Line 10', 'no match'], ['Line 20', 'match: permit']] } },
      { title: 'The admin PC is unaffected', text: 'The ACL is applied only to inbound traffic on Gi0/0. The admin PC enters on Gi0/2, where there is no ACL, so its web request goes straight through.', focus: ['a'], pkts: [{ path: ['a', 'r1', 'srv'], label: 'TCP 80 to server', color: 'green' }], say: { r1: 'No ACL on Gi0/2' } },
      { title: 'The implicit deny', text: 'If line 20 was missing, every packet that did not match line 10 would be dropped by the implicit deny at the end. Always include a permit for the traffic you want to allow.', focus: ['r1'], pkts: [{ path: ['g', 'r1'], label: 'ICMP ping', color: 'red', drop: true }], tables: { r1: { title: 'access-list 101 (no line 20)', head: ['Line', 'Rule'], rows: [['10', 'deny tcp 10.1.1.0/24 host 10.3.3.3 eq 80'], ['--', 'implicit deny any']] } }, say: { r1: 'Nothing matched: DENY' } },
    ],
  };
})();
