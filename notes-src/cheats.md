## Well-known ports and protocols
> Memorise these: the exam asks for them directly.

| Port | Protocol | Transport | Notes |
|---|---|---|---|
| 20 / 21 | FTP data / control | TCP | Clear text |
| 22 | SSH | TCP | Encrypted remote access, also SFTP/SCP |
| 23 | Telnet | TCP | Clear text, avoid |
| 25 | SMTP | TCP | Send mail |
| 49 | TACACS+ | TCP | Cisco AAA, encrypts whole payload |
| 53 | DNS | UDP (TCP for large) | Name resolution |
| 67 / 68 | DHCP server / client | UDP | DORA |
| 69 | TFTP | UDP | No authentication |
| 80 | HTTP | TCP | Clear text web |
| 110 | POP3 | TCP | Retrieve mail |
| 123 | NTP | UDP | Time |
| 143 | IMAP | TCP | Retrieve mail |
| 161 / 162 | SNMP / traps | UDP | Polling / notifications |
| 179 | BGP | TCP | |
| 389 | LDAP | TCP | Directory |
| 443 | HTTPS | TCP | TLS-protected web |
| 514 | Syslog | UDP | Logging |
| 520 | RIP | UDP | |
| 830 | NETCONF | TCP | Over SSH |
| 1812 / 1813 | RADIUS auth / accounting | UDP | |
| 1985 | HSRP | UDP | |
| 5246 / 5247 | CAPWAP control / data | UDP | AP to WLC |

IP protocol numbers: **ICMP 1**, **TCP 6**, **UDP 17**, **EIGRP 88**, **OSPF 89**.

## Administrative distance
> Lower is more trusted. The router prefers the lowest AD, then the lowest metric.

| Source | AD |
|---|---|
| Connected interface | 0 |
| Static route | 1 |
| eBGP | 20 |
| EIGRP (internal) | 90 |
| **OSPF** | **110** |
| IS-IS | 115 |
| **RIP** | **120** |
| EIGRP (external) | 170 |
| iBGP | 200 |
| Unusable | 255 |

A **floating static route** has an AD higher than the dynamic protocol so it is used only as a backup, for example `ip route 0.0.0.0 0.0.0.0 10.0.0.2 130`.

## Subnet mask quick table
> Block size = 256 minus the interesting octet. Usable hosts = 2^h - 2.

| Prefix | Mask | Block size | Usable hosts |
|---|---|---|---|
| /16 | 255.255.0.0 | 256 (2nd octet) | 65,534 |
| /20 | 255.255.240.0 | 16 (3rd octet) | 4,094 |
| /22 | 255.255.252.0 | 4 (3rd octet) | 1,022 |
| /23 | 255.255.254.0 | 2 (3rd octet) | 510 |
| /24 | 255.255.255.0 | 256 | 254 |
| /25 | 255.255.255.128 | 128 | 126 |
| /26 | 255.255.255.192 | 64 | 62 |
| /27 | 255.255.255.224 | 32 | 30 |
| /28 | 255.255.255.240 | 16 | 14 |
| /29 | 255.255.255.248 | 8 | 6 |
| /30 | 255.255.255.252 | 4 | 2 |
| /31 | 255.255.255.254 | 2 | point-to-point (RFC 3021) |
| /32 | 255.255.255.255 | 1 | single host route |

## Binary and mask values
| Bit position | 128 | 64 | 32 | 16 | 8 | 4 | 2 | 1 |
|---|---|---|---|---|---|---|---|---|
| Mask octet after n bits | 128 | 192 | 224 | 240 | 248 | 252 | 254 | 255 |

Steps: 1) find the interesting octet, 2) block size = 256 - mask value, 3) the network is the multiple of the block size at or below the address, 4) broadcast = next network - 1, 5) hosts sit in between.

## Private and special IPv4 ranges
| Range | Meaning |
|---|---|
| 10.0.0.0/8 | Private (Class A) |
| 172.16.0.0 - 172.31.255.255 (/12) | Private (Class B) |
| 192.168.0.0/16 | Private (Class C) |
| 127.0.0.0/8 | Loopback |
| 169.254.0.0/16 | APIPA (link-local, no DHCP answer) |
| 224.0.0.0/4 | Multicast (Class D) |
| 240.0.0.0/4 | Experimental (Class E) |
| 0.0.0.0/0 | Default route |
| 255.255.255.255 | Limited broadcast |

Classes by first octet: **A 1-126**, **B 128-191**, **C 192-223**, **D 224-239**, **E 240-255**.

## Multicast and reserved addresses
| Address | Used by |
|---|---|
| 224.0.0.1 | All hosts |
| 224.0.0.2 | All routers (HSRPv1 hellos) |
| 224.0.0.5 | OSPF routers |
| 224.0.0.6 | OSPF DR/BDR |
| 224.0.0.9 | RIPv2 |
| 224.0.0.10 | EIGRP |
| 224.0.0.18 | VRRP |
| 224.0.0.102 | HSRPv2 |
| FF02::1 / FF02::2 | IPv6 all nodes / all routers |
| FF02::5 / FF02::6 | OSPFv3 routers / DR-BDR |
| 01:00:5E | IPv4 multicast MAC prefix |
| 33:33 | IPv6 multicast MAC prefix |

## STP and RSTP facts
| Item | Value |
|---|---|
| Default priority | 32768 (+ VLAN ID), steps of 4096 |
| Cost 10M / 100M / 1G / 10G | 100 / 19 / 4 / 2 |
| Hello / forward delay / max age | 2 s / 15 s / 20 s |
| STP states | Blocking, Listening, Learning, Forwarding |
| RSTP states | Discarding, Learning, Forwarding |
| RSTP roles | Root, Designated, Alternate, Backup |
| Election order | Lowest root path cost, lowest sender bridge ID, lowest sender port ID |

BPDU multicast MAC is `0180.C200.0000` (PVST+ uses `0100.0CCC.CCCD`).

## OSPF facts
| Item | Value |
|---|---|
| AD / metric | 110 / cost = reference bandwidth (100 Mbps) / link bandwidth |
| Transport | IP protocol 89, multicast 224.0.0.5 and 224.0.0.6 |
| Hello / dead (broadcast, point-to-point) | 10 s / 40 s |
| Hello / dead (non-broadcast) | 30 s / 120 s |
| DR election | Highest priority (default 1), then highest router ID; priority 0 = never |
| Router ID order | Manual `router-id`, highest loopback, highest active physical IP |
| Neighbor states | Down, Init, 2-Way, ExStart, Exchange, Loading, Full |
| Must match to form neighbor | Area, subnet, hello/dead timers, authentication, MTU (for adjacency) and unique router IDs |

DR/BDR exist only on **broadcast and non-broadcast multi-access** networks; point-to-point links have none.

## Default timers
| Protocol | Timers |
|---|---|
| ARP cache (Cisco) | 4 hours |
| MAC address table aging | 300 s |
| CDP | 60 s advertise, 180 s hold |
| LLDP | 30 s advertise, 120 s hold |
| HSRP | hello 3 s, hold 10 s |
| DHCP lease | 1 day (Cisco server default) |
| RIP | update 30 s |
| Console / VTY idle | exec-timeout 10 min |

## Syslog severity levels
| Level | Name | Keyword |
|---|---|---|
| 0 | Emergency | emergencies |
| 1 | Alert | alerts |
| 2 | Critical | critical |
| 3 | Error | errors |
| 4 | Warning | warnings |
| 5 | Notice | notifications |
| 6 | Informational | informational |
| 7 | Debugging | debugging |

## Interface status codes
| Status / protocol | Meaning | Typical cause |
|---|---|---|
| up / up | Working | |
| up / down | Layer 2 problem | Encapsulation, clocking, keepalives, duplex or speed mismatch |
| down / down | Layer 1 problem | Bad cable, no link, other end shut |
| administratively down | Shut down by command | Needs `no shutdown` |
| err-disabled | Switch disabled the port | Port security, BPDU Guard, loops |

## IPv6 prefixes
| Prefix | Type |
|---|---|
| 2000::/3 | Global unicast |
| FC00::/7 (FD00::/8) | Unique local |
| FE80::/10 | Link-local |
| FF00::/8 | Multicast |
| ::1/128 | Loopback |
| ::/128 | Unspecified |
| ::/0 | Default route |
| 2001:db8::/32 | Documentation |

## Wi-Fi standards and channels
| Standard | Name | Band | Notes |
|---|---|---|---|
| 802.11b | | 2.4 GHz | 11 Mbps |
| 802.11a | | 5 GHz | 54 Mbps |
| 802.11g | | 2.4 GHz | 54 Mbps |
| 802.11n | Wi-Fi 4 | 2.4 and 5 GHz | MIMO |
| 802.11ac | Wi-Fi 5 | 5 GHz | MU-MIMO (downlink) |
| 802.11ax | Wi-Fi 6 / 6E | 2.4, 5, 6 GHz | OFDMA |

Non-overlapping 2.4 GHz channels (US): **1, 6, 11**. Security: **WPA2 = AES-CCMP**, **WPA3 = SAE**. Switch ports: **access** for local-mode APs, **trunk** for FlexConnect.

## Key show commands by topic
| Topic | Commands |
|---|---|
| Interfaces | `show ip interface brief`, `show interfaces status`, `show interfaces g0/1` |
| Routing | `show ip route`, `show ip route ospf`, `show ip protocols` |
| OSPF | `show ip ospf neighbor`, `show ip ospf interface brief`, `show ip ospf database` |
| VLANs / trunks | `show vlan brief`, `show interfaces trunk`, `show interfaces g0/1 switchport` |
| Switching | `show mac address-table`, `show spanning-tree`, `show etherchannel summary` |
| Layer 2 security | `show port-security`, `show ip dhcp snooping binding`, `show ip arp inspection` |
| Services | `show ip dhcp binding`, `show ip nat translations`, `show ntp status`, `show standby brief` |
| Device | `show version`, `show running-config`, `show startup-config`, `show flash:` |
| Neighbors | `show cdp neighbors detail`, `show lldp neighbors` |
| Security | `show access-lists`, `show ip ssh`, `show logging` |
| IPv6 | `show ipv6 interface brief`, `show ipv6 route`, `show ipv6 neighbors` |
| Wireless | `show wlan summary`, `show ap summary` (WLC) |

## Default behaviour to remember
| Feature | Default |
|---|---|
| Switch ports | Dynamic auto (DTP) in many models: set `switchport mode` explicitly |
| Native VLAN | VLAN 1 |
| Switch port VLAN | VLAN 1 |
| Port security violation | shutdown, maximum 1 MAC |
| HSRP priority / preempt | 100 / off |
| OSPF priority | 1 |
| STP mode | PVST+ (classic) on many Catalyst switches |
| Router interfaces | shutdown until `no shutdown` |
| Switch (SVI) interfaces | shutdown for new VLAN SVIs until `no shutdown` |
| DHCP snooping / DAI ports | Untrusted |
