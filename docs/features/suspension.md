# Suspension details

Upstream suspends a server with one flag (`servers.suspended`): Wings stops it and its owner is
locked out. The fork records why, since when, by whom and until when, shows that to the owner, and
deletes servers whose deletion time has passed.

## Columns

Next to the native `suspended` on `servers` (`shared/src/models/server/suspension.rs`):

| Column | Holds |
|---|---|
| `suspension_kind` | `manual` (an admin), `abuse` (the abuse checks), `noprofit` (the owner's noprofit.space account was deleted), `unpaid` (a paid server's month, [dedicated.md](dedicated.md)) or `alt` (the anti-alt review suspended the owner's noprofit.space account). Empty reads as `manual`; `abuse` with the anti-alt reason reads as `alt` (below) |
| `suspension_reason` | Free text, up to 1000 characters, shown to the owner and subusers |
| `suspended_at` | When it was suspended |
| `suspended_by` | The admin who suspended it (null when the panel did) |
| `suspension_delete_at` | When the purge deletes it, unless it is unsuspended first; empty: never |

Unsuspending clears all of them. Servers suspended before the columns existed have none of them and
show the plain upstream text.

## Who suspends

- **Admins**: the server's Management tab (or the quick action) opens a dialog asking for a reason
  and "Delete the server": never, or after 1, 3, 7 or 30 days. It sends the native
  `PATCH /api/admin/servers/{server}` with `suspended`, `suspension_reason` and
  `suspension_delete_at`; the handler requires [Neo review](staff-access.md) and records the admin.
  Bulk manual suspension is disabled. Local account bans must wait until all active servers
  have been reviewed and suspended.
- **The abuse checks** (Phase 1, [abuse.md](abuse.md)): `Server::suspend` with kind `abuse` and a
  deletion time from the abuse settings.
- **noprofit.space**: when the account sync finds an account deleted there, it suspends the panel
  user (upstream's user suspension) and every server the user owns, kind `noprofit`, deleted after
  Admin › Settings › noprofit.space's *Delete gone accounts after* (7 days by default; 0: no
  deletion time). The sync deletes the user itself once that time has passed
  ([noprofit.md](../noprofit.md#what-changes-while-it-is-connected)); if the account comes back
  first, it lifts the `noprofit` suspensions (and the user's, when the sync made it). Without
  noprofit.space this never happens.

- **The anti-alt review** (noprofit.space): when the account sync finds the account suspended by
  the review (`alt_suspended`), every server of the user that is not suspended yet gets kind `alt`,
  the reason "Suspended by the anti-alt review; appeal through support." and no deletion time
  ([anti-alt.md](anti-alt.md#anti-alt-suspensions)). Lifting it is a person's job.

`Server::suspend` leaves a server that is already suspended as it is, so a manual suspension is not
overwritten by an automatic one.

## What the owner sees

The server's pages (all but the console, which keeps its red "suspended" banner) show a **Server
Suspended** section in place of upstream's "Conflicting Server State" block, which stays for real
conflicts (node maintenance, a move, an install or restore that runs or failed). Admins who may
update servers are not blocked by a suspension; when something else blocks them they see that
conflict instead. The section (`frontend/src/routers/guards/SuspensionNotice.tsx`, a Theme v2
section card) says, from top to bottom:

- under the title, who suspended it and when (one line per kind);
- **Reason**, when there is one (not for `alt`: its stored reason is the panel's own English line);
- **Deletion**, when it has a deletion time (below);
- for `unpaid`, the month's price and **Pay now** ([dedicated.md](dedicated.md));
- **Getting help** (for `alt`: **If this is wrong**), and in its footer **Open a ticket** (Account ›
  Support, [tickets.md](tickets.md)) and **Get help** when a help link is set.

### Anti-alt suspensions

For kind `alt` the owner (only the owner: it is about their own account) sees, from
`GET /api/client/servers/{server}/suspension` (owner only, else 403; reachable while suspended),
which asks noprofit.space's `alt/status`:

- that their Zaleris account was suspended by the anti-alt review on that date, and that Zaleris
  allows one account per person;
- whether the review did it automatically or a person on the team decided;
- **What the review found**: the kinds of signal as sentences, "This account was used from the same
  network as another account" (`network`), the same browser (`browser`), the same Discord account
  (`discord`), the same payment details (`payment`), the same SSH key (`ssh_key`), and "looks like it
  was handed over or sold to someone else after it was made" (`handover`);
- **What this means**: all its servers are suspended and it cannot create new ones until lifted;
- **If this is wrong**: the Terms let them ask for a review by a person; open a ticket with the
  server's name and why the account is theirs alone.

Never another account's name or id, an IP address or network, a browser string or a score. When
the call fails, or for a subuser, the section says only that the server was suspended because its
owner's Zaleris account was suspended by the anti-alt review.

Servers suspended for this before kind `alt` existed were written as kind `abuse` with the reason
above; `SuspensionKind::read` reads them as `alt`, so they show the same section, are no strike and
neo does not lift them.

neo may lift a suspension from a support ticket: an abuse suspension only after a fresh abuse
scan finds nothing critical (an unreachable node keeps it suspended), an admin's suspension only
when a staff message in the ticket explicitly allows or asks for it (the owner's request is not
enough; a later refusal wins), and a noprofit.space or anti-alt suspension never. See
[tickets.md](tickets.md) and [neo.md](neo.md).

The deletion line is `suspension_delete_at` (the API's `suspension.delete_at`, the time the purge
uses): "This server will be deleted in 3 days (October 30, 2026 at 6:00 PM GMT+1), unless the
suspension is lifted before then." The time left is rounded down (minutes under an hour, hours
under two days, then days; "now" once it is due) and counts down while the page is open; the date
is the viewer's language and time zone (the browser's). Under it: "We don't suspend servers by
mistake, and your server won't be deleted before this date." A suspension without a deletion time
says nothing about deletion.

Where to get help: **Open a ticket** to the panel's support tickets, and a **Get help** button to the first link that is set of Admin › Settings › neo's
support link and Admin › Settings › Discord's invite link (`suspension::help_url`, sent as the
suspension's `help_url`), as the Pelican panel's suspended page links its support page or Discord.
With neither set, only **Open a ticket** shows.

Admins see a **Suspension** card on the server's Overview: by whom, the admin, since when, the
reason and the deletion date. The activity log's `server:update` carries `suspended`,
`suspension_reason` and `suspension_delete_at`.

## Purge

`purge_suspended_servers` runs every 5 minutes on the primary instance and deletes up to 20
suspended servers whose `suspension_delete_at` has passed, oldest first, through the native server
delete (not forced: a node that cannot delete it is tried again next run). Backups stay, except for
kind `noprofit`: its owner's account is gone, so its backups go with it.

This is the only clock a suspended server runs on, so it is never deleted before the time its owner
is shown: limbo's *Delete After (Days)* skips suspended servers ([limbo.md](limbo.md#deleted-after-a-while)),
and a server suspended without a deletion time stays until it is unsuspended. The sync of a deleted
noprofit.space account deletes the user with all its servers once its days have passed, which is
the deletion time it gave the servers it suspended; a server an admin had suspended before keeps
its own time and goes with the user then.

## Without noprofit.space

Everything but the `noprofit` and `alt` kinds works the same.

## Check

- Suspend a test server with a reason and "after 1 day": the Overview card shows both; as the owner,
  the server page shows the reason, "This server will be deleted in 23 hours (…)" with the same
  date and time as the card, and "We don't suspend servers by mistake…" under it. In German and in
  Arabic the time left and the date are in that language.
- Unsuspend: the card disappears, the owner gets the server back.
- Suspend with no reason and "never": the owner sees who and when, without a reason line and
  without any line about deletion.
- Suspend a parked server (limbo) with "never": limbo's *Delete After (Days)* does not delete it.
- With a Discord invite link (or neo's support link) set, the block shows **Get help**, opening that
  link in a new tab, beside **Open a ticket**; with both empty, only **Open a ticket**.
- The title reads "Server Suspended"; a server on a node in maintenance (not suspended) still reads
  "Conflicting Server State".
- An `alt` server (or an old `abuse` one with the anti-alt reason), as its owner: the anti-alt lines,
  the kinds of signal and **If this is wrong**; as a subuser, only the line about the owner's
  account; with noprofit.space not answering, the same line for the owner.
