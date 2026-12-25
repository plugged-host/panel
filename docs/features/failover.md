# Node failover

New failovers use the [current Wings mirror](recovery.md). The panel requires a successful report from the assigned node in the last two hours. An actual move requires fresh telemetry with at least three failures. Limbo, suspended, transferring and installing servers are excluded.

The panel reserves a destination for staging, then waits for that node to verify the complete file tree over SFTP. A drill downloads and checks the tree in temporary storage and discards it without stopping or moving the source. A real destination refuses existing volumes. Only a verified copy permits reassignment. The destination must still be eligible at that point. Wings creates the server without starting it or running installation scripts. The source copy is retained. If the panel loses contact after publication, check the destination for a staged volume before retrying. Never overwrite an existing volume.

A checksum verifies the mirror as read, not the state of a running application. A network partition can leave the old instance running. Fence an old node before starting a replacement. Recovery depends on the SFTP host being reachable. Historical jobs with a backup identifier retain their legacy restore code.

## Settings

Admin › Settings › Hosting › Recovery:

| Field | Key | Default |
|---|---|---|
| Node Failover: off, by hand, by hand and report a down node (`notify`), automatically and by hand | `recovery::failover_mode` | by hand |
| Automatic Failover After (Minutes) (also when a down node is reported) | `recovery::failover_after` | 10 (3 to 1440) |
| Servers Restored at Once | `recovery::failover_parallel` | 3 (1 to 20) |

## Without noprofit.space

Nothing differs.

## Check

- Set up an S3 or remote restic backup configuration for a location with two nodes, and a system
  backup policy; wait for a backup of a test server.
- Node › Failover › Drill on that server: it is stopped, then shows Moving, Restoring, Restored;
  the server is on the other node, its files are those of the backup, it starts.
- The old node's Wings no longer lists the server; Old Copy Removed has a time.
- Drill a server without an off-node backup: Failed, "no finished backup on storage other nodes
  reach"; the server is still on its node.
- Admin › Settings › Hosting › Recovery › Node Failover off: the buttons are disabled and the tab
  says so.
- Automatic: stop Wings' machine (not just Wings) on a test node with the setting on and the
  minutes at 3: after about 3 minutes a failover starts; when the node is back, the old copies go.
- Preview on a node with servers: each server with its new node and backup date, or the reason it
  would fail; nothing changes on the tab or the nodes.
- Notify: set Node Failover to "By hand, and report a down node", minutes 3, and stop a test
  node's machine: after about 3 minutes the tab shows a "Down, Reported" entry with every server
  "Would Move" and its planned node, Admin › Activity has `node:failover.notify`, and nothing
  moved. A second entry does not appear for the same outage.
- Try Again: make a drill fail (for example delete the backup it restores while it restores, or
  stop the new node's Wings), then press Try Again under the failed server: it goes back to
  Moving or Queued and finishes.
