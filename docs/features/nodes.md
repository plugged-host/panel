# Nodes: force nuke

Admin › Nodes › the node's General tab has **Force Nuke** for a node that is offline or not
responding. It is the last resort for a node that cannot come back: it force-deletes every server
on the node and then deletes the node from the panel.

## The guard

The API probes the node (`GET /api/system/overview`, three-second timeout) before doing anything.
If the node answers, the request is refused with `400` and nothing is deleted. A timeout, a refused
connection or any other API error counts as offline. The button is shown only when the panel has
not seen the node recently, but the probe is the authority.

## What it deletes

1. Every server whose `node_uuid` is the node, eight at a time, with
   `DeleteServerOptions { force: true, node_gone: true }`: databases, database instances,
   subdomains, icons, tunnel membership and the row all go. Wings is not asked to delete its copy
   (the node is down; on 2026-11-27 asking it once per server made a nuke of nl3's 50 servers run
   past the browser's patience, since nl3 drops packets and every call waited out a connect
   timeout), and each database drop gets five seconds before it is skipped.
2. The node row itself.

The action is logged as `node:force-nuke` with the node's uuid, name and the number of servers
deleted. It needs the `nodes.force-nuke` permission; the normal Delete still refuses a node with
servers.

## Route

`POST /api/admin/nodes/{node}/force-nuke` → `{ servers_deleted }`; `400` when the node answers.

## Check

- Stop Wings on a test node. After the offline threshold, its General tab shows Force Nuke.
- Press it: the confirmation says what happens; after confirming, the node and its servers are
  gone from the panel, and the activity log has `node:force-nuke`.
- Start Wings first and press it: the API refuses with "node is responding".
- A node with servers cannot be removed with the normal Delete; Force Nuke can.

## Quick setup

Admin › Nodes › Add node › Quick setup asks for a name and a DNS-only hostname like
`fr1.example.com`. It suggests a public location from a two-letter prefix on the name or
hostname, falling back to the first public location. Check the selection before adding the node.
Requires nodes.create, nodes.read, nodes.update, nodes.allocations, nodes.reset-token and
locations.read. The manual and pairing options remain available.

On a **fresh** Debian or Ubuntu systemd host (x86_64 or aarch64), point DNS directly at the
host and allow TCP 80 for certificate validation and renewal, TCP 8080 for Wings, TCP 2022
for SFTP and TCP/UDP 25500–25599 for games. Check any AAAA record too. Run the copied
command as root with Bash and curl. Keep it private and out of shared shell histories.
The command expires after 30 minutes. The browser can close after copying.

The panel creates a disabled game node with 100 wildcard allocations aliased to the domain.
GET /api/remote/setup.sh installs Docker if absent (including the separate Debian 13 CLI), requests a Let's Encrypt certificate
using standalone Certbot, sets up renewal and verifies the pinned Wings download against its
SHA-256 before installation. Update both architecture hashes when changing the pinned release.
POST /api/remote/enroll trades the single-use code for the node identity. Only quick enrollment
grants the new token a 30-minute window for authenticated POST /api/remote/setup. For Core quick setup the installer generates a local Ed25519 key. An authenticated setup request
with the public key records a `node:mirror-key` event during the pending window. The enrollment
worker restricts that key to the node UUID directory. An empty rsync transfer must succeed before
the installer starts Wings and requests placement. Allow outbound SSH to the storage service.
The worker uses direct transfers with no central data relay. A failed probe leaves placement
disabled and the same command can retry. Serve the pinned binaries, SSH client configuration,
host key and rsync adapter from the panel origin under `/node-bootstrap/`.
Manual installs and Edge enrollment use their own flows.

The panel queries Wings stats and the server filesystem before enabling deployment with 90% of RAM and
90% of unused disk in MiB. No account integration or permanent admin credential is needed.

Check that an unreachable host stays disabled, then verify the node becomes ready after Wings
starts. On connectivity failure fix routing and retry the same command within the window.
The installer refuses to overwrite an existing installation. For an expired enrollment after
installation, use manual configuration and verify capacity before enabling deployment.
