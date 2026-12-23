# Creating servers (players)

Players create their own servers from the dashboard: they name the server, pick a game, a location
and its size (a plan, or their own CPU, memory and disk) and accept the game's EULA when it has one.
The panel finds a node, takes free allocations, creates the server and starts it after its install.
What an account may create is its **allowance**.

It is off until an admin turns it on (Admin › Settings › Hosting › Games); until then only admins
create servers, the native way.

## Plans

A plan is a server size players pick from: CPU (percent of one thread), memory and disk (MiB), a
name, a description, a sort order and whether players see it. Picking one fills in the size; players
may also type their own CPU, memory and disk instead, within their allowance. Admin › Plans lists, creates, edits and
deletes them (`plans` table, `shared/src/models/plan.rs`). Deleting a plan changes no server: a
server keeps its limits, the plan is only what it was created with. A **dedicated** plan is a paid
one players order instead of picking it here ([dedicated.md](dedicated.md)).

## Games

Admin › Settings › Hosting › Games (`shared/src/settings/games.rs`):

| Setting | Means |
|---|---|
| Players Create Servers | Turns the create page on |
| Most Played Games First | The page lists the games that run the most servers first (`servers` per egg, counted on each page load); games with as many keep the catalog order. Off: the catalog order. On by default |
| Players Resize Servers | Owners may change their servers' CPU, memory and disk within their allowance ([server-settings.md](server-settings.md)) |
| Players Delete Servers | Owners may delete their own servers ([server-settings.md](server-settings.md)) |
| Players Move Servers, Hours Between Moves, Nodes Tried per Move, Moves at Once per Node, Minutes Without Progress, Minutes to Finish | Owners may move their servers to another location; when a move's copy stalls ([transfers.md](transfers.md)) |
| Games | The catalog, in order: an egg, the name and description players see (empty uses the egg's), the icon on its card (a link, `https://…` or `/…`; none shows a gamepad), the egg variable the software choice is written to, and the software choices |
| Allocations, databases, backups, schedules | What every new server may have; allocations is at least 1 plus the ports its deployment needs |
| Servers per Account | 0 is no limit |
| CPU, memory, disk per account | The allowance without noprofit.space; 0 is no limit |

A software choice (a **variant**) has a value (written to the game's variable, `purpur`), a label
(`Purpur`), and optionally a startup command and an image. Both may name one of the egg's own
startup commands or images (`Java 21`), else they are used as written; without them the egg's first
is used. The first variant is the default. A game without a variable or variants runs what its egg
sets up. The save refuses an egg listed twice, two variants with the same value, variants without
a variable and an icon that is not a link.

A Minecraft game (a Java Edition server egg, [minecraft.md](minecraft.md#which-servers)) is created with its first variant: its server's
setup asks for the software ([minecraft.md](minecraft.md#setup)), so the create page does not. Other
games with several variants are asked on the create page.

## Allowance

`shared/src/allowance.rs`. The limit is:

- with noprofit.space connected, the account's plan from noprofit.space (`cpu`, `memory`, `disk`:
  this panel's share of the pool the account shares with its other services); an account without a
  plan creates nothing. The pool is shown whole: what the other services use (`elsewhere_*`) is added
  to both the limit and what is used (`Allowance::elsewhere`), so the sidebar reads like the Pelican
  panel's and what is left stays the share less this panel's servers;
- without it, the games settings' CPU, memory and disk per account (the same for every account).

What is used is the sum of the servers the account owns, read from the primary database, so a server
created a moment before is counted. A new server must fit what is left; a resize ([server-settings.md](server-settings.md))
counts the old size, and shrinking always fits, so an account over its limit after its plan got
smaller (or without a plan any more) can still make room. When the limit goes down, the servers give
back what is over by themselves ([allowance-cuts.md](allowance-cuts.md)). Create and resize hold a lock per account (`allowance::{user}` in the cache) for
the check and the write, so two requests at once cannot both spend the same room.

## What happens on create

`shared/src/server_creation.rs`, in this order:

1. The page is on, the account is neither suspended nor frozen, the name is 1 to 191 characters
   (trimmed), the account's standing allows creating ([standing.md](standing.md); admins are not
   limited, a standing nobody can tell limits nobody), with noprofit.space connected its Discord
   gate allows a free server ([anti-alt.md](anti-alt.md#discord-gate-for-free-servers); admins are
   not limited, a failed or missing answer limits nobody), the account's lock is free.
2. The game is in the catalog, the EULA is accepted when the egg has the `eula` feature, the variant
   exists, the location is public and its tier is unlocked for the account (every account has the
   empty tier; `plus` comes with Plus, `premium` with Premium, which opens `plus` too), and the size fits the allowance:
   a public plan's, or without a plan the player's own CPU, memory and disk, each at least 1.
3. A node: the location's nodes ranked like an admin deploy ([placement.md](placement.md)), only
   nodes with the role `game`. On the first node with enough free allocations: the egg
   configuration's deployment (port ranges, a second port written to a variable), else a port
   inside the deployment port ranges, made when the node has no free one, and two in a row for a
   FiveM or Multi Theft Auto egg, the second written to its variable
   ([allocations.md](allocations.md)). When none fits, the error says why (every node paused, full,
   in maintenance, no free allocations). The allocations are claimed with the server; a create that
   loses one to another create at the same moment picks again (3 tries). They are locked: the
   player cannot remove them.
4. The server is created through the native `Server::create` (Wings creates it and installs it),
   with the variant's variable and the deployment's variables set, the plan's limits, the games
   settings' feature limits, and "start after install" on, except for a Minecraft egg: that server
   is created without its install (`skip_installer`), not started, and the create page opens its
   setup, which installs it with what is picked there and starts it
   ([minecraft.md](minecraft.md#setup)).
5. With the EULA accepted, the install callback writes `eula.txt` (`eula=true`) into the server
   before Wings starts it (`after_install`, in `remote/servers/{server}/install.rs`). Wings waits
   for that callback before the start, so the file is there for the first boot. A Minecraft
   server's skipped install is reported too, which writes it at once (else the setup's install
   does).

The account's activity log gets `server:create`.

## Routes and permissions

| Route | Permission | Gives |
|---|---|---|
| `GET /api/client/servers/create` | `servers.deploy` | `{options}`: enabled, the account's allowance, the games (icon, EULA, whether the setup asks the software, variants), the public locations (flag, tier, unlocked, `available`, `full`, best response time) and the public plans (fits the allowance). With `?cpu&memory&disk`, `available` means a node there has the memory and disk left for that size (counted like a deploy); `full` is a location without any open node |
| `POST /api/client/servers` | `servers.deploy` | Body `{name, egg_uuid, location_uuid, plan_uuid?, cpu?, memory?, disk?, variant, eula}`: a plan, or `cpu`, `memory` and `disk`; `{server}` on success; 400 for a bad name or size, 403 when off, the account is blocked or the Discord gate refuses, 409 when no node or allowance fits, 429 when another create of the account is running |
| `GET/POST /api/admin/plans`, `GET/PATCH/DELETE /api/admin/plans/{plan}` | `plans.read`, `plans.create`, `plans.update`, `plans.delete` | The plans |

`servers.deploy` is a user permission (an API key or a role can lack it). The settings for players
(`games.create_enabled`, `games.allow_resizing`, `games.allow_deleting`) are in the public settings.

## The page

`/create` (`frontend/src/pages/dashboard/create/`), opened by "Create server" above the server list
when it is on. When the standing keeps the account from creating, its notice replaces the form;
when noprofit.space's Discord gate refuses a free server, its notice (no Discord linked, Discord
account too new with the date it is old enough, or already linked to another account, each with a
link to Discord on Zaleris) replaces the form under the Free or Paid choice
([anti-alt.md](anti-alt.md#discord-gate-for-free-servers)). It is laid out like the Pelican panel's
create page, one section card each:

- **Details**: the Server Name, filled with a random word (the dice draws another).
- **Game**: a card per game with its icon (or a gamepad), name and description.
- **Server software**, only for a game with several variants whose server has no setup to ask.
- **Location**: a card per location with its flag, a latency meter (four bars under 40 ms, three
  under 80, two under 150, then one), "Full" or "No capacity for the selected resources" when it
  cannot take the server, and its tier pill (Free, Plus, Premium, the uptime behind the (i)). A free
  one that cannot take it is dimmed; a locked paid one shows "Get Plus" / "Get Premium" (the
  membership names) to the membership page. The locations are asked again for the chosen size
  half a second after it changes. The meter is the visitor's own ping (see *Ping* below), and until
  they pick a location themselves the closest one that can take the server is selected.
- **Resources**: the plans ("Exceeds your remaining allowance" when one does not fit), then CPU (%),
  Memory and Disk Space (MB) inputs. A plan fills them in; editing them keeps the plan selected
  only while all three are its own.
- **The EULA** (Minecraft), ticked by default.
- The footer row, as switched.cloud's: at its start what the server takes from the plan ("Uses 100%
  CPU, 2 GiB memory and 10 GiB disk of your plan"), what is left of a plan with limits ("Left in
  your plan: …"), and why it cannot be created yet (the allowance or server limit, the game, the
  location, the name, the EULA); at its end the page's only "Create server" button, with the
  reason as its tooltip. When the allowance is what stops it (a resource used up, or the size over
  what is left, not the server count) and credits are on, a link "Get more in the Resource Store"
  sits under the reason, while Offers Where a Limit Is Felt is on ([promos.md](promos.md#offers)).
  Ctrl/Cmd+S creates too. A refused create shows
  "Could not create server" with the reason. It opens the new server's console.

## Ping

A location's `latency` in the API is the panel's: the fastest answer of its nodes' Wings to the
panel, measured from wherever the panel runs. That is no user's ping (from a panel in Europe, a
location in Asia reads several hundred ms to everyone), so the pages do not show it. Each location
also carries `probes`: up to four of its nodes' Wings addresses (https, at the root; a node in
maintenance is left out). The browser times them (`frontend/src/lib/locationPing.ts`): the first
request to a node opens the connection (DNS, TCP, TLS) and is left out, the fastest of the next
three counts, and a location's ping is its fastest node's. The answer is opaque (`no-cors`), any
status will do. Each node is timed once per page load. The create page, the Transfer page and the
limbo page show this ping; a node that does not answer shows none. The create page also selects
the closest location that can take the server (unlocked, with room for the chosen size) until the
user picks one. The create page, the Transfer page and the limbo page list the locations closest
first (`sortByPing`): the ones that cannot be picked last, the ones without a ping yet after the
timed ones in the panel's order. `latency` stays for neo's tools and for moves off a lapsed membership.

## Without noprofit.space

The allowance comes from the games settings, the same for every account. There is no Discord gate.
Nothing else changes.

## Check

- With noprofit.space connected and an account without a linked Discord account: the page shows
  the Discord notice instead of the form, Paid still opens; with Discord linked the form is back.
- The location cards show a ping a few seconds after the page opens, line up closest first, and
  the closest location that can take the server is selected; picking another one keeps it.
- With Most Played Games First on, the game with the most servers is the first card; turned off,
  the catalog order is back.
- Admin › Plans: create two plans, edit one, change the order; hide one and it is gone from the
  create page.
- Admin › Settings › Hosting › Games: add a game with two variants and a variable, set a per-account
  memory limit, turn "Players Create Servers" on and save. Saving an egg twice is refused.
- As a player: "Create server" shows above the server list; create a server, it opens the console,
  installs and starts; with a Minecraft egg it opens the setup at once without installing,
  `eula.txt` says `eula=true` and the server is installed by the setup and starts after it without
  the EULA prompt.
- Create servers until the memory limit: the next plan says "Exceeds your remaining allowance", typing
  more memory than is left greys the deploy button with "This would exceed your resource or server
  limit.", and a create through the API is refused with "not enough memory left in your account".
- Type a size no node of a location has room for: after half a second that location says "No
  capacity for the selected resources".
- With the memory allowance used up: "Get more in the Resource Store" beside the reason, leading
  to Account › Resource Store; at the server limit, or with credits or the offers off, no link.
- Pause every node of a location (Admin › Nodes): the location shows "Full".
- Admin › Settings › Hosting › Games: give a game an icon link; its card shows the picture, without
  one a gamepad.

## Pending Edge servers and recovery

When an Edge location needs a node, the create endpoint returns HTTP 202. The saved request
appears in both dashboard server views, including after a refresh. The card shows the requested
name, location and progress. It has no power or file controls until the panel allocates a server.
The player can leave the create page while the request runs. Failures stay on the list for five
minutes. Both pending endpoints require `servers.deploy` and filter by the signed-in user.

- `GET /api/client/servers/pending` lists active requests and recent failures.
- `GET /api/client/servers/pending/{pending}` returns progress and the resulting server UUID.

An unclaimed request expires after ten minutes. A worker claims it with a conditional update.
Player creation has a two-minute deadline up to the point where the server transaction starts
committing. The transaction links the pending request to its server. Once commit starts,
installation can continue even if the player leaves or the deadline passes. A recovery pass
resolves abandoned creation attempts from this link without repeating the deployment.

The minute task checks for a missed setup callback after three minutes. It requires fresh
authenticated telemetry, a machine ID, ports, measurable capacity and an empty, unpaused
game node outside maintenance. It recovers completed enrollments after seven minutes without
progress and fails remaining stale jobs after eight. Incomplete machines are marked failed
and retained for inspection. Check provider resources before removing an orphan. The next
capacity check can provision a replacement. A request can take up to one more scheduler
interval to show an expired status.

For a ready Edge node outside maintenance, recovery requires three failed samples, at least
three minutes without contact, a recently reachable Edge peer and another failed live probe.
The panel checks the provider machine state, starts stopped or suspended machines and restarts
running ones. Transitional states are left alone. It attempts one machine per pass with a
30-minute per-node cooldown. Put a node in maintenance before deliberately stopping it.
Recovery uses the existing machine and volume.
