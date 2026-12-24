# Central plans

The central account service ([../noprofit.md](../noprofit.md)) may sell its own plans (Free, Pro,
Max, Ultra) that cover this panel and its other services together, paid with its own tokens. While
it does, its account snapshot carries `tier` for every account, and that plan replaces the panel's
own memberships, token balance and panel access fee for that account. Code: `shared/src/central_plan.rs`.

**A panel without the central service, or one whose central service has plans off, works exactly as
before.** Every check below falls back to the panel's own economy when `tier` is null.

## Where the plan comes from

`tier` arrives with each sign-in and each minute's account sync and is stored in
`user_noprofit_accounts.tier` (JSONB, null when there is no plan). Its shape:

```json
{
  "key": "max", "name": "Max", "until": "2027-02-01T10:00:00Z", "auto_renew": true,
  "pending": null, "tokens": 1250,
  "features": {
    "burst_cores": 1, "queue_priority": 2, "level": 2, "neo": true, "plugin_installs": true,
    "backups_per_server": 5, "limbo_idle_days": 3, "limbo_restore_tokens": 5,
    "store_discount": 10, "ticket_priority": false
  }
}
```

`tokens` is in hundredths. Missing feature numbers read as the lowest plan's. A snapshot whose plan
drops in level settles the account like an ended membership (servers on locked locations move).

## What it changes

| Panel feature | With a central plan |
|---|---|
| Memberships (`has_plus`, `has_plusplus`, priority, unlocks) | Pro or higher counts as the first membership, Max or higher as the second; `level` opens the locations (the picker suggests Pro or Ultra for locked locations); `queue_priority` sets the start queue |
| Burst cores | `burst_cores` |
| Start queue | `queue_priority` places the account's servers; a waiting server's page says how many places the next plan would skip, else that the plan puts it ahead |
| Token balance and spending | Spent and refunded through the central service (`/v1/internal/calagopus/tokens/{spend,refund}`), inside the panel's transaction; a ledger row is still written here |
| Balance checks (subdomain deposits, server upgrades, neo, rux) | `economy::token_balance`: the central service's tokens with a central plan, else the panel's own |
| Earning, mining, buying, gifting and renewing memberships | Refused (409) for that account; the Membership page sends the account to the central service's plans page, the Tokens page to its tokens page |
| Panel access fee | Not charged |
| neo chat | Only with `neo` (neo still answers tickets); `level` picks neo's Plus or Premium models and limits, and the central service gives Ultra half again Max's limits |
| One-click installs (Minecraft content, modpacks, updates) | Only with `plugin_installs`; the owner sees a Pro mark in the browser instead of the install buttons |
| Backups per server | `backups_per_server` plus the extra backup slots bought for the server; a server above it keeps its backups and makes no new ones |
| Limbo | Stopped after `limbo_idle_days` without use, parked a day later; a restore costs `limbo_restore_tokens` (0 is free, null keeps the panel's early and late prices). Spare Members does not apply |
| Tickets | `ticket_priority` opens tickets at high priority, listed first in Admin › Tickets |

Paid servers are not touched: they have no queue and no plan perks.

## The token ledger and the central service

Token changes run inside database transactions without the app state, so the central service's
connection is kept in a process-wide handle, refreshed at start and every minute on every instance
(`keep_service_current`) and by each sync and sign-in. A spend is sent with a unique key, so a
retry takes nothing twice. If the panel's transaction fails after the central service took the
tokens, they are not given back by themselves: the ledger row is missing here and the central
service's history shows the spend.

## Moving balances to the central service

`panel-rs users export-plans > plans.tsv` prints one line per linked account that has no central plan
yet: `account_id<TAB>tokens in hundredths<TAB>plan<TAB>until (RFC 3339 or empty)<TAB>auto_renew (0|1)`.
A running second membership becomes `max`, a running first membership `pro` (the central bundle's
Plus is left to the central service), anything else `free`. The central service imports the file
once per panel.

## Earning guidance

Server creation shows the CPU, memory and disk shortfall for a preset or custom size.
The estimate sums the smallest current store bundle covering each deficit and is omitted
when a single bundle per resource cannot cover it. The store confirms the purchase price.
Global accounts can follow Discord invite rewards. China accounts use the token exchange.
The neo chat plan error links to tokens and plans. Permission and service errors keep their own messages.

## Upgrade suggestions

Accounts sends optional Pro and Ultra purchase or upgrade quotes in `tier.offers`
in hundredths of a token. The balance endpoint omits these offers on the China
site for known non-mainland requests. Missing quotes suppress prompts. Checkout
always uses Accounts pricing and confirmation. A link identifies its source
through `via` so Accounts can count distinct visitors and conversions.

The navigation, queue, backups, idle stop, Limbo, CPU, Minecraft installs,
location picker, Neo and store share `UpgradePrompt`. Pro is recommended to
Free users for entry benefits. Ultra is offered for higher limits, store credit
discounts and free restores. Max remains selectable in Accounts. Review the
translated benefit labels when changing tier entitlements.
