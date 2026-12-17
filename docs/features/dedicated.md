# Paid servers (dedicated)

A paid server is a server whose **CPU threads and memory are its own**. Disk is shared like on every
node. Players know them as Paid: the product name is Admin › Settings › Hosting › Games › Paid Plans
Name (`games::dedicated_name`); empty, its default, it is the panel's name and "Paid"
("plugged.host Paid", `dedicated::product_name`). Migration `paid_name` dropped the old default,
"Dedicated". A paid server is badged **Paid** in the server list.

Players **build their own size** on the create page with **Paid (dedicated)** picked: CPU threads, memory and storage, each from a
minimum to a maximum in steps, and the price follows from per-unit prices the admin sets
([Pricing](#pricing)). There are no plans for players to pick.

- **Admin › Settings › Hosting › Paid Servers** (`paid::*`): Sell Paid Servers on or off, and for
  each resource its price per unit, minimum, maximum, step, the extra percentage above the minimum
  and the units included free. The tab shows the price of the smallest size and of the size one
  step above it while the fields change.
- **Players** pick Free or Paid (dedicated) at the top of the create page
  ([below](#the-create-page-with-paid-picked)), and manage their paid servers on the Paid page
  (`/account/dedicated`, [below](#the-paid-page)), in the sidebar right after Servers (as on switched.cloud) while Paid is offered or the account owns a paid server
  (`paid_servers` on the account).
- With noprofit.space connected, players **order the size they built themselves** and pay it
  monthly with their noprofit.space Funds ([Paid by the player](#paid-by-the-player)). Without
  noprofit.space, they send the size as a support ticket and an admin creates the server.
- **Admin › Paid Plans** (`/admin/dedicated-plans`, `plans.*`) stays as an admin tool: named sizes
  in whole CPU threads with locations and nodes, for Admin › Servers › Create (a customer's own
  setup, a server made by hand). Players never see them; the plan form has no price and no Public
  switch for them. Admin › Plans lists only the free ones. Prices and Public set on dedicated plans
  before this change are kept in the table and not used.

## Pricing

Each resource (CPU threads; memory in GB; storage in GB, a GB being 1024 MiB of the panel's units)
has a price per unit `p`, a minimum `min`, a step, a maximum, an extra percentage `extra` and the
units included free `free` (at most the minimum). For `u` units:

    (min - free) × p  +  (u - min) × p × (1 + extra / 100)

A month (30 days) costs the sum of the three, rounded to whole cents (half up) once at the end.
`u` must be `min` plus whole steps, at most the maximum. The panel stores prices in ten-thousandths
of a euro (Admin › Settings shows euros with up to four decimals) and computes in integers
(`shared::dedicated::Pricing`, with its tests), so there is no rounding drift. The Paid page
computes the same price for display (`frontend/src/lib/paidPricing.ts`); an order is always priced
again by the panel from the settings, never from what the browser sends.

The defaults (Paid itself is off until an admin turns it on):

| Resource | Per unit | Min | Step | Max | Extra | Free | Examples |
|---|---|---|---|---|---|---|---|
| CPU threads | €1.00 | 1 | 1 | 16 | 25% | 0 | 1 thread €1.00, 2 €2.25, 3 €3.50 |
| Memory (GB) | €0.25 | 4 | 2 | 64 | 10% | 0 | 4 GB €1.00, 6 GB €1.55, 8 GB €2.10 |
| Storage (GB) | €0.01 | 100 | 100 | 1000 | 0% | 100 | 100 GB €0, 200 GB €1, 300 GB €2, 400 GB €3 |

The smallest size by default is 1 thread, 4 GB and 100 GB for €2.00 a month. Changing the prices
changes only new orders: a paid server keeps the size and the monthly price it was ordered at
(`server_subscriptions.price`).

## Where players meet Paid

Each spot shows while Paid is offered (`games.dedicated_offered` in `/api/settings`: Sell Paid
Servers is on and a node has the Dedicated role, asked once a minute, `dedicated::offer`) with the
price of the smallest size (`games.dedicated_from`):

- **Server list**: only **Create server** (it opens the create page with Paid picked when free
  creating is off); the type is chosen on the create page.
- **Create page**: **Server type** first, two cards: **Free** ("Uses your free allowance.") and
  **{name} (dedicated)** ("CPU threads and memory of your own. No start queue, no waiting room.",
  "From {price} / month"). Paid is the page's `?paid=1`, so a link can open it picked.
- **Start queue and waiting room**: "Paid servers never wait here. {name} from {price} / month."
  and **Build yours** (`/create?paid=1`; a new tab in the waiting room, which holds the page).

## The Paid page

Top to bottom: what Paid adds, checked (dedicated CPU threads, dedicated memory, no start queue and
no waiting room, never parked by Limbo and outside the free allowance); **Your Funds** with Add Funds
(noprofit.space's Funds page) and "Every month is taken from your Funds when the last one ends.
Cancel any time." (without noprofit.space: paid servers are ordered through support); **Your paid
servers** (`servers` of `GET /api/client/servers/create/dedicated`, those the account owns): name,
size ("2 threads · 6 GB · 200 GB") and price, the status ("Paid until …", "Ends on …", in red "Not
paid since …: deleted on … unless paid"), **Renewal: On/Off** (off asks first) and **Pay next month
now** (asks first with the price); then **Build your server** with "From {price} / month" and
**Build yours**, which opens the create page with Paid picked. With Paid off, the page says paid
servers are not on sale (and still lists the account's paid servers).

## The create page with Paid picked

`PaidBuilder.tsx`, under the Server type cards, in the free page's order and with its sections:

1. **Details**: the name (a random word, the dice for another).
2. **Game** and **Software**: the same games, eggs and software versions as a free server
   (`GET /api/client/servers/create`), so everything a free server can run, a paid one can.
3. **Location**: the locations with dedicated nodes. One is marked "Sold out at this size" and
   cannot be picked when no dedicated node there has the threads, memory and disk for the size now
   (the page knows the room of each node: `rooms` of each location). The first that fits is picked.
4. **Resources**: a list each for CPU threads, memory and storage over the sizes the settings offer,
   each option with what it adds to the monthly price ("2 threads · €2.25", "100 GB · included"),
   and the price per unit, the free units and the extra percentage under it.
5. **EULA** for Minecraft.
6. The deploy row: the size and its price a month, the account's Funds, what is left after paying
   (or the reason the button is off, with Add Funds when the Funds are short) and how renewal
   works; **Pay {price} and create** pays and opens the new server (a Minecraft server its setup).

Without noprofit.space the button is **Order through support**, which opens a billing ticket filled
in with the size, its price, the location and the game (`/account/support?subject=…&body=…`).

The Free side lists only locations with at least one node with the role `game`: a location whose
nodes are all Dedicated is not offered to free servers (nor on the transfer page).

## Nodes

A node with the role **Dedicated** (`nodes.role = 'dedicated'`, Admin › Nodes › a node) only takes
paid servers. Players' free servers, moves, limbo restores and failovers only ever
pick `game` nodes, so nothing else lands there.

On a dedicated node (`shared/src/dedicated.rs`):

- **Threads.** A new server is pinned (`servers.pinned_cpus`, Wings' cpuset) to threads no other
  server of the node is pinned to, whole cores first (a thread and its sibling `n / 2` later),
  single threads only when no whole core is left. Thread 0 stays with the system on a node with more
  than two threads. The thread count comes from node telemetry (`node_telemetry.cpu_threads`), so a
  node has to have been sampled once.
- **Memory.** A server only goes where the memory of all the node's servers (and those moving to
  it), plus its own, fits in the node's memory (`nodes.memory`, without overallocation).
- **Disk.** A player's order also needs the disk on the node when the node has a disk limit.
- The placement holds a lock per node (`dedicated::<node>`) until the server exists, so two creates
  never get the same threads.

Both a player's size and a dedicated plan go through the same placement
(`shared::dedicated::Spec`): a plan adds its locations and nodes, a player's size may go to any
dedicated node of the location that is open to new servers.

Pin every server of a dedicated node. A server an admin puts there by hand without pinned threads
may run on any thread.

## Servers

`servers.dedicated` and `servers.plan_uuid` (the plan an admin made it from, while it exists;
deleting the plan changes no server; empty for a size a player built). A dedicated server:

- is not counted in its owner's allowance and is never shrunk by an allowance cut
  ([allowance-cuts.md](allowance-cuts.md));
- is never stopped or parked by limbo ([limbo.md](limbo.md));
- skips the start queue and the ad waiting room ([start-queue.md](start-queue.md), [ads.md](ads.md));
- is not resized from its settings page (409 "a dedicated server keeps its plan's size", for staff
  too; the size it was ordered at is what it pays for) and not moved from its transfer page or by "Best node". An admin changes its size and node on
  Admin › Servers, picking the threads by hand;
- is left out of node failover (its threads would have to be picked on the other node).

## Paid by the player

`POST /api/client/servers/create/dedicated` (`shared::dedicated::order`):

1. Sell Paid Servers must be on (400 otherwise), the size one the settings offer (400 "pick a size
   the paid page offers") and its price above 0; the account must be linked to noprofit.space (402
   otherwise) and a dedicated node in the location must have room for it (409, nothing charged).
2. The month's price is computed from the settings and taken from the account's Funds
   (`calagopus/funds/spend` on noprofit.space, key `dedicated:order:<uuid>`, described as
   "{name}: 2 threads · 6 GB · 200 GB for 30 days"; 402 when short).
3. The server is made like a free one (game, software, EULA, Minecraft setup), but with the size
   on a dedicated node of the location, pinned to its own threads
   (`server_creation::create_dedicated`), not counted in the allowance and whatever the location's
   tier. If it cannot be made, the month is given back (`calagopus/funds/refund`, key
   `dedicated:refund:<uuid>`; a refund noprofit.space refuses is logged as an error to refund by
   hand).
4. `server_subscriptions` records it: `price` (the month's price at the order), `paid_until` (30
   days on), and `renews = false`. Paying an overdue server once preserves this choice.
   Enabling renewal requires confirmation of the recurring price and interval.

The Funds noprofit.space answers with after a spend are stored on the account's link, so the
sidebar shows them before the next sync.

The `settle_paid_servers` task (every 5 minutes, `shared::dedicated::settle`) takes every month
that ended:

- **Renewing:** the price is taken from the owner's Funds again (once per month: the key is the
  server and the end of the month). Paid on time, the next month follows on; paid late, it starts
  then.
- **Too few Funds, or not renewing:** the server is suspended (kind `unpaid`) with a deletion time
  [`GRACE_DAYS`](../../shared/src/dedicated.rs) (3) days on; the suspension purge deletes it then.
  A renewing one is tried again every run, so Funds added in time bring it back by themselves.

**Pay next month now** (`dedicated::pay_ahead`) pays the month after the paid one at once, with
the same key the task would use (server and `paid_until`), so that month is never taken twice; an
unpaid month is paid the same way and brings the server back. More than a month ahead is refused
(409). Renewal stays as it is.

The owner sees the month on the server's Settings › Billing ("{price} / month from your Funds.",
the status, the same two buttons as the Paid page and a link to it) and on the Paid page. Renewal
off runs to the end of the paid month; turned back on after the month ended, it pays at once and
lifts the `unpaid` suspension. The suspended page has **Pay now** for the same. Only the owner
changes it (it is their money): others read "Only the owner can change its billing." Admin-made
dedicated servers have no subscription and are never charged.

A Zaleris suspension (the anti-alt review, or an account standing of `suspended`) only takes away
free servers: paid servers keep running, and the account can still order, renew and pay for them
([anti-alt.md](anti-alt.md), [standing.md](standing.md)). Abuse protection does not check paid
servers ([abuse.md](abuse.md)).

### Notifications

From the same task (`shared/src/notifications.rs`):

- `paidServerEndsSoon`, [`REMIND_DAYS`](../../shared/src/dedicated.rs) (3) days before a month
  ends, once per month (`server_subscriptions.reminded_until`, migration `paid_reminders`): with
  renewal on and Funds short, "{name} renews soon: on {date} it renews for {price}, your Funds are
  {funds}. Add Funds before then."; with renewal off, "{name} ends on {date}." Nothing when the
  Funds cover it.
- `paidServerRenewed`: "{price} was taken from your Funds. Paid until {date}." (every paid month,
  ahead or late included).
- `paidServerUnpaid`: "{name} is stopped until it is paid, and deleted on {date}. Add Funds and it
  comes back by itself." (renewal off: it comes back when renewal is turned on).

## Routes

| Route | Permission | What |
|---|---|---|
| `GET/POST /api/admin/plans`, `GET/PATCH/DELETE /api/admin/plans/{plan}` | `plans.*` | Plans with `dedicated`, `location_uuids`, `node_uuids` (`price` is still accepted and unused) |
| `GET /api/admin/plans?dedicated=true\|false` | `plans.read` | Only the dedicated or only the free plans |
| `POST /api/admin/servers` | `servers.create` | `plan_uuid` of a dedicated plan: the plan's size, threads picked on `node_uuid` (404 for an unknown plan, 409 with the reason when the node is not the plan's, has no threads or memory left, or has no telemetry yet) |
| `GET/PUT /api/admin/settings` | `settings.*` | `paid`: `enabled`, and `{cpu,memory,disk}_{price,min,step,max,extra,free}`; prices in euros with up to four decimals. 400 when a maximum is under its minimum or more units are free than the minimum |
| `GET /api/client/servers/create/dedicated` | `servers.read` | `pricing`: `cpu`, `memory`, `disk`, each `price` (ten-thousandths of a euro), `min`, `step`, `max`, `extra`, `free` (`null` while Paid is off); `locations`: the public locations with dedicated nodes open to new servers, each with `rooms` (per node: free `threads`, `memory` and `disk` in MiB, `disk` `null` without a limit); `self_service`: noprofit.space is connected, so the size is ordered here; `servers`: the account's paid servers (`uuid`, `uuid_short`, `name`, `threads`, `memory`, `disk`, `price`, `paid_until`, `renews`, `unpaid_since`, `delete_at`) |
| `POST /api/client/servers/create/dedicated` | `servers.deploy` | Order a size: `cpu_threads`, `memory` and `disk` (MiB, whole GB), `location_uuid`, `name`, `egg_uuid`, `variant`, `eula`. 400 Paid off or a size not offered, 402 too few Funds or no noprofit.space account, 409 sold out |
| `GET /api/client/servers/{server}/billing` | the server | `subscription`: `price`, `paid_until`, `renews`, `unpaid_since`, `delete_at` (`null` when nobody pays for it here) |
| `POST /api/client/servers/{server}/billing` | the owner | `renews`, plus `accepted_price` in cents to enable (409 on mismatch). Cancel without a price. Enabling after expiry pays immediately (402 too few Funds). Reachable while suspended |
| `POST /api/client/servers/{server}/billing/pay` | the owner | Pay the next month now, or the unpaid one (402 too few Funds, 409 more than a month paid already). Reachable while suspended |
| `GET /api/client/servers/create` | `servers.deploy` | `dedicated_offered`: whether the page links to Paid |
| `GET /api/settings` | none | `games.dedicated_name` (the product name), `games.dedicated_offered`, `games.dedicated_from` (the smallest size's price, cents): the sidebar entry and the spots that lead to Paid |
| `GET /api/client/account` | signed in | `paid_servers`: the account owns a paid server (the sidebar entry stays) |

neo knows the per-unit prices and how the price is made (`neo/prompt.rs`, `paid_prices`).

## Without noprofit.space

Paid servers still work: players build the size on the create page and send it as a support ticket,
and an admin creates the server (Admin › Servers › Create, by hand or from a dedicated plan);
nothing is charged by the panel.

## Check

- Admin › Nodes: set a node's role to Dedicated. It takes no new free servers; a location with only
  Dedicated nodes leaves the Free side of the create page.
- Admin › Settings › Hosting › Paid Servers: turn on Sell Paid Servers and save with the defaults.
  The examples read 1 thread · 4 GB · 100 GB: €2.00 / month and 2 threads · 6 GB · 200 GB: €4.80 /
  month. Within a minute the sidebar gets the Paid page, the create page shows Server type with
  Free and Paid (dedicated) "From €2.00 / month", and the start queue and waiting room show it too.
- Create page, Paid (dedicated): pick 2 threads, 6 GB and 200 GB from the lists; it reads €4.80 / month; a location whose
  dedicated nodes lack the threads or memory reads "Sold out at this size". Without noprofit.space,
  Order through support opens the support form filled in with the size.
- With noprofit.space and Funds on the account: pay and create. The price leaves the Funds
  (noprofit.space › Funds history), the server is made on the dedicated node with pinned threads and
  the size picked, and Settings › Billing shows the month. Change a price in the settings: the
  server keeps its price.
- Send a size the settings do not offer to `POST /api/client/servers/create/dedicated` (5 GB of
  memory with a step of 2): 400, nothing charged.
- Admin › Paid Plans: a plan has no price and no Public switch. Admin › Servers › Create with the
  plan and the dedicated node gives the server two pinned threads (a whole core).
- Set `paid_until` in the past in `server_subscriptions` with too few Funds: within 5 minutes it is
  suspended as unpaid with a deletion date and a "not paid" notification; add Funds and press Pay
  now: it is back and paid 30 days on, with a "renewed" notification.
- Pay next month now on the Paid page: the Funds go down by the price and Paid until moves 30 days;
  a second press says the next month is paid already.
- The owner's allowance does not count the server; it has the Paid badge in the server list; its
  settings page offers no resize; its transfer page says moves are off.
- A running Minecraft paid server never gets the in-game ad line, while a free one of the same
  account does ([ads.md](ads.md#in-game-messages)).
