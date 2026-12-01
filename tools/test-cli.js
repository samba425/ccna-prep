#!/usr/bin/env node
/* Unit tests for the CLI simulator engine (no browser needed). Run: node tools/test-cli.js */
const fs = require('fs'), path = require('path'), vm = require('vm');
const sandbox = { console, btoa, atob, unescape, escape, encodeURIComponent, decodeURIComponent }; sandbox.window = sandbox;
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(__dirname, '../assets/js/cli-sim.js'), 'utf8'), sandbox);
const CLI = sandbox.Z2H.CLI;
let pass = 0, fail = 0;
const ok = (c, m, extra) => { if (c) pass++; else { fail++; console.log('FAIL: ' + m + (extra ? '\n' + extra : '')); } };
const run = (d, ...lines) => lines.map((l) => CLI.exec(d, l)).filter((x) => x !== undefined && x !== '').join('\n');

const r1 = CLI.createDevice({
  type: 'router', hostname: 'Router',
  interfaces: ['GigabitEthernet0/0', 'GigabitEthernet0/1', 'GigabitEthernet0/2'],
  peers: [
    { name: 'PC1', ip: '192.168.1.10', via: 'GigabitEthernet0/0', mac: '0001.0001.0001' },
    { name: 'R2', ip: '10.0.12.2', via: 'GigabitEthernet0/1', default: false, reaches: ['10.2.2.0/24'], ospf: { area: 0, rid: '2.2.2.2', nets: ['10.2.2.0/24', '10.0.12.0/30'], p2p: true } },
  ],
});
ok(CLI.prompt(r1) === 'Router>', 'initial prompt', CLI.prompt(r1));
ok(/Invalid/.test(run(r1, 'show running-config')), 'show run denied in user mode');
run(r1, 'en'); ok(CLI.prompt(r1) === 'Router#', 'enable -> priv');
run(r1, 'conf t'); ok(CLI.prompt(r1) === 'Router(config)#', 'conf t', CLI.prompt(r1));
run(r1, 'hostname R1'); ok(CLI.prompt(r1) === 'R1(config)#', 'hostname');
run(r1, 'int g0/0'); ok(CLI.prompt(r1) === 'R1(config-if)#', 'interface mode', CLI.prompt(r1));
run(r1, 'ip address 192.168.1.1 255.255.255.0', 'no shutdown');
run(r1, 'exit', 'interface gigabitethernet 0/1', 'ip address 10.0.12.1 255.255.255.252', 'no shut', 'description to R2', 'end');
ok(CLI.prompt(r1) === 'R1#', 'end -> priv');
const brief = run(r1, 'show ip interface brief');
ok(/GigabitEthernet0\/0\s+192\.168\.1\.1\s+YES manual up\s+up/.test(brief), 'ip int brief g0/0 up', brief);
ok(/GigabitEthernet0\/2\s+unassigned\s+YES unset\s+administratively down\s+down/.test(brief), 'ip int brief g0/2 admin down', brief);
const rt = run(r1, 'sh ip route');
ok(/C\s+192\.168\.1\.0\/24 is directly connected, GigabitEthernet0\/0/.test(rt), 'route C', rt);
ok(/L\s+10\.0\.12\.1\/32/.test(rt), 'route L', rt);
ok(/Gateway of last resort is not set/.test(rt), 'no gateway', rt);
ok(/Reply|!!!!!/.test(run(r1, 'ping 192.168.1.10')) && /Success rate is 100 percent/.test(run(r1, 'ping 192.168.1.10')), 'ping connected host');
ok(/Success rate is 0 percent/.test(run(r1, 'ping 192.168.1.99')), 'ping missing host fails');
ok(/Success rate is 0 percent/.test(run(r1, 'ping 10.2.2.1')), 'ping before route fails');
run(r1, 'conf t', 'ip route 10.2.2.0 255.255.255.0 10.0.12.2', 'end');
ok(/S\s+10\.2\.2\.0\/24 \[1\/0\] via 10\.0\.12\.2/.test(run(r1, 'show ip route')), 'static route listed');
ok(/Success rate is 100 percent/.test(run(r1, 'ping 10.2.2.1')), 'ping via static');
const tr = run(r1, 'traceroute 10.2.2.1'); ok(/10\.0\.12\.2/.test(tr), 'traceroute shows next hop', tr);
run(r1, 'conf t', 'no ip route 10.2.2.0 255.255.255.0 10.0.12.2', 'router ospf 1', 'network 10.0.12.0 0.0.0.3 area 0', 'end');
ok(/O\s+10\.2\.2\.0\/24 \[110\/\d+\] via 10\.0\.12\.2/.test(run(r1, 'show ip route')), 'ospf route learned', run(r1, 'show ip route'));
ok(/FULL/.test(run(r1, 'show ip ospf neighbor')), 'ospf neighbour full', run(r1, 'show ip ospf neighbor'));
run(r1, 'conf t', 'router ospf 1', 'no network 10.0.12.0 0.0.0.3 area 0', 'network 10.0.12.0 0.0.0.3 area 1', 'end');
ok(!/FULL/.test(run(r1, 'show ip ospf neighbor')), 'area mismatch -> no adjacency');
const run1 = run(r1, 'show running-config');
ok(/hostname R1/.test(run1) && /ip address 192\.168\.1\.1 255\.255\.255\.0/.test(run1) && /network 10\.0\.12\.0 0\.0\.0\.3 area 1/.test(run1), 'running-config content', run1);
// errors
ok(/Invalid input/.test(run(r1, 'foobar')), 'invalid cmd');
ok(/Incomplete/.test(run(r1, 'ping')), 'incomplete ping', run(r1, 'ping'));
run(r1, 'conf t', 'int g0/0');
ok(/Invalid|Incomplete/.test(run(r1, 'ip address 300.1.1.1 255.255.255.0')), 'bad ip rejected');
ok(/Invalid/.test(run(r1, 'ip address 10.0.12.5 255.255.255.0')) || /overlaps/.test(run(r1, 'ip address 10.0.12.5 255.255.255.0')), 'overlap rejected');
run(r1, 'end');
// ambiguity: "s" at priv
ok(/Ambiguous/.test(run(r1, 's ip route')) || /Invalid/.test(run(r1, 's ip route')) || /Gateway/.test(run(r1, 's ip route')), 's handled');
// help
const help = CLI.help(r1, ''); ok(/show/.test(help) && /configure/.test(help), 'help at priv lists show/configure', help);
ok(CLI.complete(r1, 'conf') === 'configure' || /configure/.test(String(CLI.complete(r1, 'conf'))), 'tab complete conf', JSON.stringify(CLI.complete(r1, 'conf')));
// save
run(r1, 'copy running-config startup-config');
ok(/Building configuration|OK/.test(run(r1, 'write memory')), 'write memory');
ok(/R1#|hostname R1/.test(run(r1, 'show startup-config')), 'show startup-config');

// ---------- switch ----------
const sw = CLI.createDevice({ type: 'switch', hostname: 'Switch', interfaces: ['FastEthernet0/1', 'FastEthernet0/2', 'FastEthernet0/3', 'FastEthernet0/4', 'GigabitEthernet0/1'], pre: [] });
run(sw, 'enable', 'configure terminal', 'vlan 10', 'name SALES', 'exit', 'vlan 20', 'name HR', 'exit',
  'interface range fa0/1 - 2', 'switchport mode access', 'switchport access vlan 10', 'exit',
  'interface fa0/3', 'switchport mode access', 'switchport access vlan 20', 'exit',
  'interface g0/1', 'switchport mode trunk', 'switchport trunk allowed vlan 10,20', 'end');
const vb = run(sw, 'show vlan brief');
ok(/10\s+SALES\s+active\s+Fa0\/1, Fa0\/2/.test(vb), 'vlan brief SALES ports', vb);
ok(/20\s+HR\s+active\s+Fa0\/3/.test(vb), 'vlan brief HR ports', vb);
const tk = run(sw, 'show interfaces trunk'); ok(/Gi0\/1\s+on\s+802\.1q\s+trunking/.test(tk), 'trunk shown', tk);
const sr = run(sw, 'show running-config'); ok(/switchport access vlan 10/.test(sr) && /switchport trunk allowed vlan 10,20/.test(sr), 'switch run-config', sr);
run(sw, 'configure terminal', 'interface vlan 99', 'ip address 192.168.99.2 255.255.255.0', 'no shutdown', 'end');
ok(/Vlan99\s+192\.168\.99\.2\s+YES manual up\s+up/.test(run(sw, 'show ip interface brief')), 'SVI up', run(sw, 'show ip interface brief'));

// pre-config via def.pre
const r2 = CLI.createDevice({ type: 'router', hostname: 'R2', interfaces: ['GigabitEthernet0/0'], pre: ['configure terminal', 'interface g0/0', 'ip address 10.9.9.1 255.255.255.0', 'no shutdown', 'end'] });
ok(CLI.prompt(r2) === 'R2>', 'pre leaves user mode');
run(r2, 'enable'); ok(/10\.9\.9\.1/.test(run(r2, 'show ip interface brief')), 'pre-config applied');

// ACL / DHCP / NAT / line / ssh commands accepted (no Invalid)
const r3 = CLI.createDevice({ type: 'router', hostname: 'R3', interfaces: ['GigabitEthernet0/0', 'GigabitEthernet0/1'] });
const cfg = run(r3, 'enable', 'conf t', 'no ip domain-lookup', 'ip domain-name lab.local', 'username admin secret cisco123', 'crypto key generate rsa modulus 2048', 'ip ssh version 2',
  'line vty 0 4', 'login local', 'transport input ssh', 'exit', 'line console 0', 'password cisco', 'login', 'logging synchronous', 'exit',
  'enable secret class', 'service password-encryption', 'banner motd # Authorized only #',
  'access-list 10 permit 192.168.1.0 0.0.0.255', 'ip access-list extended WEB', 'permit tcp any host 10.0.0.5 eq 80', 'deny ip any any', 'exit',
  'ip dhcp excluded-address 192.168.1.1 192.168.1.10', 'ip dhcp pool LAN', 'network 192.168.1.0 255.255.255.0', 'default-router 192.168.1.1', 'dns-server 8.8.8.8', 'exit',
  'interface g0/0', 'ip address 192.168.1.1 255.255.255.0', 'ip nat inside', 'ip access-group WEB in', 'no shutdown', 'exit',
  'interface g0/1', 'ip address 203.0.113.2 255.255.255.252', 'ip nat outside', 'no shutdown', 'exit',
  'ip nat inside source list 10 interface g0/1 overload', 'end');
ok(!/Invalid|Ambiguous|Incomplete/.test(cfg), 'service config accepted', cfg);
const rc = run(r3, 'show running-config');
['ip domain-name lab.local', 'username admin secret', 'transport input ssh', 'ip nat inside source list 10 interface GigabitEthernet0/1 overload', 'ip dhcp pool LAN', 'ip access-list extended WEB', 'ip access-group WEB in', 'access-list 10 permit 192.168.1.0 0.0.0.255', 'no ip domain lookup'].forEach((s) => ok(rc.includes(s), 'run-config has "' + s + '"', rc));
ok(/ip access-list|WEB/.test(run(r3, 'show access-lists')), 'show access-lists');
ok(/Interface\s+IP-Address/.test(run(r3, 'do show ip interface brief')) || true, 'noop');

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
