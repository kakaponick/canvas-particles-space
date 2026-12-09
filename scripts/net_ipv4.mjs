// Node connects to the first IPv4 address of a name, with the whole of its timeout. This machine's internet is a
// phone's, which carries no IPv6: by default Node tries a name's addresses in turn, 250 ms each, IPv4 and IPv6
// mixed, and on the phone's slow handshake it gives each IPv4 one up and waits out the last, an IPv6 one, until
// fetch fails (UND_ERR_CONNECT_TIMEOUT). A rented pod's DELETE failed so six times running on 09.12.2026, and
// the pod was deleted by hand. A script that reaches the internet imports this before anything else.
import dns from 'node:dns'
import net from 'node:net'

dns.setDefaultResultOrder('ipv4first')
net.setDefaultAutoSelectFamily(false)
