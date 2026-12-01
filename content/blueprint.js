/* Official CCNA 200-301 v1.1 exam topics (top level), used to prove syllabus coverage.
   Each lesson in curriculum.js lists the topics it covers in `bp`. */
(function () {
  const Z = (window.Z2H = window.Z2H || {});
  Z.blueprint = [
    { d: 1, name: 'Network Fundamentals', pct: 20, topics: [
      ['1.1', 'Role and function of network components (routers, switches, NGFW/IPS, APs, controllers, endpoints, servers, PoE)'],
      ['1.2', 'Network topology architectures (2-tier, 3-tier, spine-leaf, WAN, SOHO, on-prem and cloud)'],
      ['1.3', 'Physical interface and cabling types (fiber, copper, shared media, PoE)'],
      ['1.4', 'Interface and cable issues (collisions, errors, duplex and speed mismatch)'],
      ['1.5', 'TCP compared with UDP'],
      ['1.6', 'IPv4 addressing and subnetting'],
      ['1.7', 'Private IPv4 addressing'],
      ['1.8', 'IPv6 addressing and prefix'],
      ['1.9', 'IPv6 address types (global, unique local, link local, anycast, multicast, EUI-64)'],
      ['1.10', 'Verify IP parameters on client operating systems'],
      ['1.11', 'Wireless principles (channels, SSID, RF, encryption)'],
      ['1.12', 'Virtualization fundamentals (VMs, containers, VRFs)'],
      ['1.13', 'Switching concepts (MAC learning and aging, flooding, MAC table)'] ] },
    { d: 2, name: 'Network Access', pct: 20, topics: [
      ['2.1', 'VLANs spanning multiple switches (access ports, default VLAN, inter-VLAN)'],
      ['2.2', 'Interswitch connectivity (trunks, 802.1Q, native VLAN)'],
      ['2.3', 'Layer 2 discovery protocols (CDP and LLDP)'],
      ['2.4', 'EtherChannel (LACP)'],
      ['2.5', 'Rapid PVST+ operation (roles, states, PortFast, guards)'],
      ['2.6', 'Cisco wireless architectures and AP modes'],
      ['2.7', 'Physical connections of WLAN components'],
      ['2.8', 'Device management access (Telnet, SSH, HTTP/HTTPS, console, TACACS+/RADIUS, cloud)'],
      ['2.9', 'Wireless LAN GUI configuration'] ] },
    { d: 3, name: 'IP Connectivity', pct: 25, topics: [
      ['3.1', 'Components of the routing table'],
      ['3.2', 'How a router makes a forwarding decision'],
      ['3.3', 'IPv4 and IPv6 static routing (default, network, host, floating)'],
      ['3.4', 'Single-area OSPFv2'],
      ['3.5', 'First-hop redundancy protocols'] ] },
    { d: 4, name: 'IP Services', pct: 10, topics: [
      ['4.1', 'Inside source NAT (static and pool/PAT)'],
      ['4.2', 'NTP client and server'],
      ['4.3', 'DHCP and DNS roles'],
      ['4.4', 'SNMP'],
      ['4.5', 'Syslog facilities and levels'],
      ['4.6', 'DHCP client and relay'],
      ['4.7', 'QoS per-hop behavior'],
      ['4.8', 'SSH remote access'],
      ['4.9', 'TFTP and FTP'] ] },
    { d: 5, name: 'Security Fundamentals', pct: 15, topics: [
      ['5.1', 'Threats, vulnerabilities, exploits and mitigation'],
      ['5.2', 'Security program elements (awareness, training, physical access)'],
      ['5.3', 'Device access control with local passwords'],
      ['5.4', 'Password policies, MFA, certificates and biometrics'],
      ['5.5', 'IPsec remote-access and site-to-site VPNs'],
      ['5.6', 'Access control lists'],
      ['5.7', 'Layer 2 security (DHCP snooping, DAI, port security)'],
      ['5.8', 'AAA concepts'],
      ['5.9', 'Wireless security protocols (WPA, WPA2, WPA3)'],
      ['5.10', 'WLAN with WPA2-PSK in the GUI'] ] },
    { d: 6, name: 'Automation and Programmability', pct: 10, topics: [
      ['6.1', 'How automation impacts network management'],
      ['6.2', 'Traditional versus controller-based networking'],
      ['6.3', 'Controller-based and software-defined architecture (overlay, underlay, fabric, planes, APIs)'],
      ['6.4', 'AI (generative and predictive) and machine learning'],
      ['6.5', 'REST APIs (authentication, CRUD, verbs, encoding)'],
      ['6.6', 'Ansible and Terraform'],
      ['6.7', 'Interpreting JSON'] ] },
  ];
})();
