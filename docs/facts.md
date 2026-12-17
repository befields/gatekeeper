# Facts the game states, and where each was checked

Gatekeeper: Lumen Bay states these facts in its why cards, the case review and the in-game **Field guide**, where each one shows its source. Every source below was opened and read on 2026-12-17. The Red Hat pages are for OpenShift Container Platform 4.20 and Red Hat Enterprise Linux 10; the Ansible pages are the `latest` documentation. The IEEE pages are the standards' summary pages (the standards themselves are paid documents); the 100 m copper limit is the standard length of a twisted-pair link segment.

The text is the Red Hat edition's. The general edition says the same things with community names: Ansible for Red Hat Ansible Automation Platform, OKD for Red Hat OpenShift, and Linux for Red Hat Enterprise Linux.

## The Field guide

| In the game | Source |
| --- | --- |
| **Copper stops at 100 m** Twisted-pair copper Ethernet is specified for runs of up to 100 metres. Longer runs use fiber, or a switch in between so each copper segment stays within the limit. | [IEEE 802.3 Ethernet](https://standards.ieee.org/ieee/802.3/10422/) |
| **Wi-Fi is for things that move** An access point joins wireless devices to the wired network; the access point itself is cabled to a switch. In this game an access point reaches 45 m; in a real building, walls and radio power decide. | [IEEE 802.11 Wi-Fi](https://standards.ieee.org/ieee/802.11/7028/) |
| **A switch learns MAC addresses** A switch notes the source MAC address of each frame and the port it arrived on. A frame for an address it hasn’t learned yet is flooded out of every other port; later frames go only where that address lives. | [Linux bridge documentation](https://docs.kernel.org/networking/bridge.html) |
| **A switch is a bridge** Linux calls a software switch a bridge. It forwards frames by MAC address, learns as it goes, and floods what it can’t place. | [Linux bridge documentation](https://docs.kernel.org/networking/bridge.html) |
| **VLANs split one switch** A VLAN splits a switch into separate networks. Frames stay inside their VLAN; only a router can join two VLANs. Links between switches can carry several VLANs, tagged. | [Linux bridge documentation: VLAN filtering](https://docs.kernel.org/networking/bridge.html) |
| **Loops make storms** Ethernet frames have no time-to-live, so a broadcast caught in a loop of switches circles for ever: a broadcast storm. Spanning tree (STP) finds loops and blocks a port to break them. | [Linux bridge documentation: STP](https://docs.kernel.org/networking/bridge.html) |
| **Address and mask** An IPv4 address with a prefix such as /24 says which network a device is on: with /24 the first three numbers are the network. The first address (.0) names the network and the last (.255) is broadcast, so hosts use .1 to .254. | [RFC 791: Internet Protocol](https://www.rfc-editor.org/rfc/rfc791), [RFC 950: subnets](https://www.rfc-editor.org/rfc/rfc950) |
| **Private and example addresses** The city uses 10.x.x.x, a private range for inside networks. The outside world in this game uses 198.51.100.0/24 and 203.0.113.0/24, ranges kept for documentation, and names end in .example. | [RFC 1918: private addresses](https://www.rfc-editor.org/rfc/rfc1918), [RFC 5737: documentation addresses](https://www.rfc-editor.org/rfc/rfc5737), [RFC 2606: reserved names](https://www.rfc-editor.org/rfc/rfc2606) |
| **DHCP hands out addresses** A DHCP server leases addresses from a pool, with the mask, gateway and DNS server. Each address goes to one device at a time, so size the pool for every device, and keep fixed addresses outside it. | [RFC 2131: DHCP](https://www.rfc-editor.org/rfc/rfc2131) |
| **Setting an address on Linux** On Red Hat Enterprise Linux and Fedora, NetworkManager manages network connections; nmcli is its command line. The inspector shows the nmcli command for each change you make. | [nmcli manual](https://networkmanager.dev/docs/api/latest/nmcli.html) |
| **Gateways and routes** A host delivers on its own network directly and sends everything else to its default gateway. A router picks the most specific route that matches; 0.0.0.0/0 matches everything and is the default route. | [RFC 1812: requirements for IP routers](https://www.rfc-editor.org/rfc/rfc1812) |
| **TTL stops loops** Every router lowers a packet’s TTL by one. At zero the packet is discarded and an ICMP “time exceeded” goes back to the sender, so a routing loop ends instead of circling for ever. | [RFC 791: Internet Protocol](https://www.rfc-editor.org/rfc/rfc791), [RFC 1812 §5.3.1](https://www.rfc-editor.org/rfc/rfc1812) |
| **TCP and UDP** TCP opens a connection with a handshake (SYN, SYN-ACK, ACK) and resends until every byte arrives in order. UDP just sends: no handshake, no resend, which suits live video where a late frame is useless. | [RFC 9293: TCP](https://www.rfc-editor.org/rfc/rfc9293), [RFC 768: UDP](https://www.rfc-editor.org/rfc/rfc768) |
| **Ports name services** A port number says which service a packet is for: 22 ssh, 23 telnet, 25 smtp, 53 DNS, 80 http, 443 https, 631 printing (ipp), 3306 mysql, 5004 RTP media. A TCP connection to a closed port gets a reset: “connection refused”. | [IANA service names and port numbers](https://www.iana.org/assignments/service-names-port-numbers/service-names-port-numbers.xhtml) |
| **SYN floods and SYN cookies** A SYN flood sends handshake openings and never finishes them, filling the queue of half-open connections. Linux’s net.ipv4.tcp_syncookies (default 1) answers with SYN cookies when that queue overflows. | [Linux ip-sysctl: tcp_syncookies](https://docs.kernel.org/networking/ip-sysctl.html), [RFC 4987: SYN flooding](https://www.rfc-editor.org/rfc/rfc4987) |
| **DNS turns names into addresses** Before a browser can open a name, the client asks its DNS server for the name’s address (UDP port 53). An A record maps a name to an IPv4 address; a name with no record gets NXDOMAIN. | [RFC 1034: DNS concepts](https://www.rfc-editor.org/rfc/rfc1034), [RFC 1035: DNS](https://www.rfc-editor.org/rfc/rfc1035) |
| **http and https** http (port 80) sends pages in the clear; https (port 443) is http inside TLS. Sites often answer on 80 only to send visitors on to https. | [RFC 9110: HTTP semantics](https://www.rfc-editor.org/rfc/rfc9110) |
| **The certificate names the site** TLS encrypts the connection and proves the server’s identity: the certificate must name the site you asked for. A mismatch stops the browser with a warning, and can mean an impostor. | [RFC 9846: TLS 1.3](https://www.rfc-editor.org/rfc/rfc9846), [RFC 9110 §4.3.4: https identity](https://www.rfc-editor.org/rfc/rfc9110) |
| **Network automation with Ansible** An Ansible playbook lists the hosts to change and the tasks to run. Network resource modules manage one part of a device’s configuration, such as its VLANs, with a state: merged adds and updates, replaced and overridden replace, deleted removes, gathered only reads. | [Ansible network resource modules](https://docs.ansible.com/ansible/latest/network/user_guide/network_resource_modules.html), [Ansible playbooks](https://docs.ansible.com/ansible/latest/playbook_guide/playbooks_intro.html) |
| **Run it twice, change nothing** Ansible modules describe the state you want and change only what differs. Run a playbook again and the recap shows ok, not changed. A device that shows changed on a re-run was changed by hand since: that’s drift. | [Ansible playbooks: idempotency](https://docs.ansible.com/ansible/latest/playbook_guide/playbooks_intro.html) |
| **Routes expose services** In OpenShift, a Service gives a set of pods one address inside the cluster, and a Route exposes a Service to the outside world with a host name. | [OpenShift: expose a service with a route](https://docs.redhat.com/en/documentation/openshift_container_platform/4.20/get_started-getting_started_cli_creating_route) |
| **NetworkPolicy fences pods** By default every pod accepts traffic from anywhere. Once a NetworkPolicy selects a pod, that pod accepts only the traffic some policy allows: from which pods, on which port. | [Kubernetes: Network Policies](https://kubernetes.io/docs/concepts/services-networking/network-policies/), [OpenShift: about network policy](https://docs.redhat.com/en/documentation/openshift_container_platform/4.20/plan-nw_networkpolicy_about) |
| **firewalld zones** firewalld puts each network interface in a zone. A zone allows the services you add to it; with the default target, anything else is rejected (ICMP is accepted). | [firewalld.zone(5)](https://firewalld.org/documentation/man-pages/firewalld.zone.html), [firewalld.zones(5)](https://firewalld.org/documentation/man-pages/firewalld.zones.html) |
| **Rich rules** A rich rule matches a source address, a service or port, and an action: accept, reject or drop. At the same priority, firewalld checks deny rules (reject, drop) before allow rules, so a drop for one address wins over an accept for everyone. | [firewalld.richlanguage(5)](https://firewalld.org/documentation/man-pages/firewalld.richlanguage.html) |
| **Event-Driven Ansible** A rulebook names event sources and rules. Each rule has a condition and an action, such as run_job_template or run_playbook; when an event matches, the action runs at once, with no person in the loop. | [Ansible rulebooks](https://docs.ansible.com/projects/rulebook/en/latest/rulebooks.html) |

## Read more (end screen)

| Edition | Links |
| --- | --- |
| Red Hat | [Red Hat Enterprise Linux 10: configure an Ethernet connection](https://docs.redhat.com/en/documentation/red_hat_enterprise_linux/10/network-configuring_an_ethernet_connection), [Ansible network automation: getting started](https://docs.ansible.com/ansible/latest/network/getting_started/index.html), [Event-Driven Ansible rulebooks](https://docs.ansible.com/projects/rulebook/en/latest/rulebooks.html) |
| General | [nmcli manual](https://networkmanager.dev/docs/api/latest/nmcli.html), [Ansible network automation: getting started](https://docs.ansible.com/ansible/latest/network/getting_started/index.html), [Event-Driven Ansible rulebooks](https://docs.ansible.com/projects/rulebook/en/latest/rulebooks.html) |

## Commands the inspector shows

The inspector shows each change as the command that would make it on Linux. These follow the syntax in their manuals:

| Command | Source |
| --- | --- |
| `nmcli connection modify <name> ipv4.method manual ipv4.addresses … ipv4.gateway … ipv4.dns …`, `+ipv4.routes "<network> <next hop>"` | [nmcli manual](https://networkmanager.dev/docs/api/latest/nmcli.html) |
| `bridge vlan add dev <port> vid <n> pvid untagged` | [Linux bridge documentation](https://docs.kernel.org/networking/bridge.html) |
| `sysctl -w net.ipv4.tcp_syncookies=1` | [Linux ip-sysctl](https://docs.kernel.org/networking/ip-sysctl.html) |
| `firewall-cmd --zone=… --add-service=…`, `--add-port=5004/udp`, `--add-rich-rule='rule family="ipv4" source address="…" drop'` | [firewalld.zone(5)](https://firewalld.org/documentation/man-pages/firewalld.zone.html), [firewalld.richlanguage(5)](https://firewalld.org/documentation/man-pages/firewalld.richlanguage.html) |

## Addresses and names in the game

Every address and name is reserved for examples or private use, so nothing in the game points at a real network.

| In the game | Source |
| --- | --- |
| Inside the city: `10.x.x.x` private addresses | [RFC 1918](https://www.rfc-editor.org/rfc/rfc1918) |
| Outside the city (customers, the botnet): `198.51.100.0/24` and `203.0.113.0/24` | [RFC 5737](https://www.rfc-editor.org/rfc/rfc5737) |
| Host names: `*.lumenbay.example` | [RFC 2606](https://www.rfc-editor.org/rfc/rfc2606) |
| MAC addresses: `00:00:5E:00:53:xx`, the block set aside for documentation | [RFC 9542 §2.1.4](https://www.rfc-editor.org/rfc/rfc9542) |
| Lumen Bay, its districts, Marlo and Static are made up | — |

## Where the game simplifies

- **Distances:** an access point reaches 45 m in the game. In a real building, walls, interference and radio power decide.
- **The simulator** checks links, VLANs, loops, addresses and masks, DHCP pools, gateways, routes and TTL, ports and protocols, DNS records and certificate names. It doesn't model timing, bandwidth, ARP caches, spanning tree's port states or IPv6.
- **Ansible:** the playbook editor models one network resource module (VLANs) and its states, run against an inventory of 40 switches. Real playbooks use the resource module for the device's platform.
- **OpenShift:** the cluster has one Route, one Service and one NetworkPolicy; real policies select pods and namespaces by label.
- **firewalld:** the Gate has one zone, the services the city serves, and rich rules by source address. Rich rule priorities, logging and `masquerade` are left out.
- **Event-Driven Ansible:** the rulebook has one event source (the Gate's log, as a webhook), one condition (`event.type == "port_scan"`, sent when one source tries three closed ports) and one action (`run_job_template` for a job that adds a drop rule for that source, which the game applies half a second later). Real rulebooks can have many sources, rules and actions.
- **Static, the meter and the score** are game rules, not networking facts.
