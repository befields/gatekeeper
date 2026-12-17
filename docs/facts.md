# Facts the game states, and where each was checked

Gatekeeper teaches networking fundamentals: the layers of a network, and what the device on each layer does with what it receives. Every line below was checked on 2026-12-16 against the official documentation or standard linked beside it.

## The layers

| In the game | Source |
| --- | --- |
| The OSI reference model has seven layers, from the top: Application, Presentation, Session, Transport, Network, Data Link and Physical. Each layer uses the service of the one below it | [ITU-T Recommendation X.200](https://www.itu.int/rec/T-REC-X.200-199407-I/en) |
| The internet's own model has four layers (Application, Transport, Internet, Link); its application layer does the work of the OSI model's top layers. That is why floors 5 to 7 share one floor in the game | [RFC 1122, Requirements for Internet Hosts](https://www.rfc-editor.org/rfc/rfc1122) |

## Floor 1, the Wire (Physical)

| In the game | Source |
| --- | --- |
| 1000BASE-T runs up to 100 m over twisted-pair copper; 1000BASE-LX runs up to 5 km over single-mode fibre (550 m over multimode); 1000BASE-SX runs 220 to 550 m over multimode fibre | [IEEE 802.3 Ethernet overview](https://www.ieee802.org/misc-docs/GlobeCom2009/IEEE_802d3_Law.pdf) |

## Floor 2, the Switch Room (Data link)

| In the game | Source |
| --- | --- |
| Every Ethernet frame ends with a 4-octet frame check sequence | [IEEE 802.3 Ethernet overview](https://www.ieee802.org/misc-docs/GlobeCom2009/IEEE_802d3_Law.pdf) |
| A frame with a bad FCS is an errored frame, which a network card drops unless told to receive all frames (`rx-all`) | [Netdev features (Linux kernel)](https://docs.kernel.org/networking/netdev-features.html) |
| MAC-48 addresses are 48 bits long | [RFC 9542](https://www.rfc-editor.org/rfc/rfc9542) |
| The broadcast address is all ones: FF-FF-FF-FF-FF-FF | [RFC 894](https://www.rfc-editor.org/rfc/rfc894) |
| A bridge (switch) learns the source MAC addresses of frames on each port; a frame for an address it has no entry for is flooded; broadcasts are flooded | [Linux Ethernet Bridging](https://docs.kernel.org/networking/bridge.html) |

## Floor 3, the Router (Network)

| In the game | Source |
| --- | --- |
| An IPv4 address is 32 bits, written as four numbers | [RFC 791, Internet Protocol](https://www.rfc-editor.org/rfc/rfc791) |
| Every module that processes a datagram decreases its TTL by at least one; when it reaches zero the datagram is destroyed | Same page |
| A router uses the longest matching prefix (the most specific route), and drops datagrams whose TTL has reached zero | [RFC 1812, Requirements for IP Version 4 Routers](https://www.rfc-editor.org/rfc/rfc1812) |

## Floor 4, the Port Gate (Transport)

| In the game | Source |
| --- | --- |
| TCP opens a connection with a three-way handshake (SYN, SYN-ACK, ACK) and retransmits segments that aren't acknowledged | [RFC 9293, TCP](https://www.rfc-editor.org/rfc/rfc9293) |
| UDP makes no delivery guarantee | [RFC 768, UDP](https://www.rfc-editor.org/rfc/rfc768) |
| Registered ports: 22 ssh, 25 smtp, 53 domain (DNS), 80 http | [IANA service name and port number registry](https://www.iana.org/assignments/service-names-port-numbers/service-names-port-numbers.xhtml) |
| Port 443 is HTTP over TLS (https) | [RFC 9110, HTTP Semantics](https://www.rfc-editor.org/rfc/rfc9110) |
| In firewalld, a zone with no target accepts ICMP and rejects every other packet that isn't allowed | [firewalld.zone(5)](https://firewalld.org/documentation/man-pages/firewalld.zone.html) |
| firewalld's predefined zones accept only selected incoming connections; the block zone allows only connections started from inside, so replies to them come back in | [firewalld.zones(5)](https://firewalld.org/documentation/man-pages/firewalld.zones.html) |

## Floors 5 to 7, the Top Floors (Session, Presentation, Application)

| In the game | Source |
| --- | --- |
| HTTP is the web's protocol; https:// is HTTP over TLS | [RFC 9110, HTTP Semantics](https://www.rfc-editor.org/rfc/rfc9110) |
| TLS lets client and server talk in a way designed to prevent eavesdropping, tampering and message forgery | [RFC 8446, TLS 1.3](https://www.rfc-editor.org/rfc/rfc8446) |
| A cookie's Expires attribute is its maximum lifetime, and the browser must evict expired cookies | [RFC 6265, HTTP State Management](https://www.rfc-editor.org/rfc/rfc6265) |
| DNS lets a user ask for the host address of a domain name; DNS over UDP uses port 53 | [RFC 1035, Domain Names](https://www.rfc-editor.org/rfc/rfc1035) |
| Sending email is SMTP, on port 25 | [IANA service name and port number registry](https://www.iana.org/assignments/service-names-port-numbers/service-names-port-numbers.xhtml) |

## Made-up names and addresses

Every address in the game is one set aside for documentation, so none of them is a real machine:

- IP addresses come from 192.0.2.0/24, 198.51.100.0/24 and 203.0.113.0/24 ([RFC 5737](https://www.rfc-editor.org/rfc/rfc5737)).
- MAC addresses come from 00-00-5E-00-53-00 to 00-00-5E-00-53-FF ([RFC 9542](https://www.rfc-editor.org/rfc/rfc9542)).
- Host names use example.com ([RFC 2606](https://www.rfc-editor.org/rfc/rfc2606)).

The tower, its floors, the case files and the help-desk tickets are fiction. No real people or companies.

## How the game simplifies

- **One switch, three ports.** A real switch floods an unknown frame out of every port except the one it came in on, and learns from the source address of every frame. The game shows the learning when the reply comes back, so you can see the new row appear.
- **Copper and 100 m.** The 100 m limit is the one the IEEE 802.3 overview lists for twisted-pair 1000BASE-T. The game calls it "copper Ethernet".
- **"192.0.2.anything".** The normal routing table writes a /24 network as "192.0.2.anything", and the /26 as ".64 to .127". Expert mode shows the prefixes.
- **The scanner row.** Putting a "sender tried 20+ doors" row first is the game's own firewall policy, to show that a firewall reads its rules in order. firewalld itself has no such row.
- **The front desk.** Refusing a password over plain http:// is the game's policy for the front desk, to teach why TLS matters; HTTP itself doesn't refuse it.
- **The help desk.** The symptoms and the floors they point to are common troubleshooting practice (start from the bottom), not a standard. Real faults can show up on more than one layer.
- **Wi-Fi and link lights** are described in plain words, without a standard cited: radio carries Wi-Fi, and a dark link light means no working connection.

When a standard or page moves, recheck these lines and update the links in `gatekeeper.html` (`const FACT`) and in this file.
