# Anti-alt (noprofit.space)

noprofit.space (shown as Zaleris) allows one account per person and runs the anti-alt review
centrally, across its services. The panel does three things for it, all only while noprofit.space
is connected: it asks before a free server is created (the Discord gate), it reports the SSH keys
people add (a signal for the review), and it shows the owner of a server suspended by the review why
their account was suspended. The suggestion vote and referral checks are in
[noprofit.md](../noprofit.md#ultra-and-anti-alt).

Code: `shared/src/anti_alt.rs`, the client call in `shared/src/noprofit.rs` (`Config::alt_status`).

## The status call

`POST /api/v1/internal/calagopus/alt/status` with `{user_id}` (the noprofit.space account id),
signed like the other internal calls, gives up after 3 seconds:

```json
{
  "user_id": 1,
  "held": false,
  "suspended": true,
  "suspension": { "at": "2026-12-01T08:30:00Z", "automatic": true, "grounds": ["network", "ssh_key"] },
  "gate": {
    "allowed": false,
    "reason": "discord_too_new",
    "ready_at": "2026-12-20T10:00:00Z",
    "min_age_days": 30,
    "link_url": "https://accounts.example.com/discord"
  }
}
```

`AltStatus::from_answer` reads it leniently: an unreadable date counts as none, a link that is not
http(s) is dropped, a gate without `"allowed": false` allows, and only the known kinds of signal
pass (`network`, `browser`, `discord`, `payment`, `ssh_key`, `handover`, each once, in that order).

**It fails open.** No link to noprofit.space, noprofit.space not connected, an error, a timeout or a
404 (a service that does not have the call yet) all mean: allowed, no details.

## Discord gate for free servers

Before a player creates a **free** server (`server_creation::create`, after the standing check), the
panel asks the status call. When `gate.allowed` is `false` the create is refused with 403 and a
message per reason:

| `reason` | The player reads |
|---|---|
| `discord_missing` | Free servers need a Discord account linked to their Zaleris account |
| `discord_too_new` | Free servers need a Discord account at least `min_age_days` old; theirs is old enough on `ready_at` |
| `discord_shared` | Their Discord account is already linked to another Zaleris account |
| anything else | Their account can't create free servers right now |

Each links `link_url` (Discord on Zaleris). The create page asks once when it opens
(`discord_gate` in `GET /api/client/servers/create`, not with a size) and shows the notice in place
of the form, with the Free or Paid choice above it, since paid servers are not limited by it. neo's
create tool gets the same refusal.

Not limited: paid servers (`create_dedicated`), servers an admin creates for someone (Admin ›
Servers), admins creating their own, and existing servers.

## SSH key signal

When a user adds an SSH key (Account › SSH Keys, or imported from GitHub or GitLab), an after-create
handler of `UserSshKey` reports it in the background with the existing signal call:
`POST /api/v1/internal/calagopus/alt/signal` with `{user_id, kind: "ssh_key", value}`, where
`value` is the OpenSSH fingerprint `SHA256:<base64 without padding>`. The panel stores fingerprints
in that form already (`russh` SHA256); `anti_alt::openssh_sha256` normalises a stored one (prefix
case, padding) and skips anything else, such as an MD5 fingerprint. A failure is only logged.

Keys added before this are reported once with the backfill command, which waits between calls,
stops after 20 failures in a row and prints how many it sent:

```sh
panel-rs users report-ssh-keys              # 250 ms between keys
panel-rs users report-ssh-keys --delay-ms 500
```

It reports only keys of users linked to a noprofit.space account that still exists, and exits 1
when noprofit.space is not connected or a report failed. It is meant to run once: a second run
reports every key again.

## Anti-alt suspensions

When the account sync finds `alt_suspended` in an account's snapshot, every free server the user
owns is suspended with kind `alt` and the reason "Suspended by the anti-alt review; appeal through support."
(`noprofit::apply_snapshot`). Paid servers (`dedicated`) are left running, and the account can
still order and renew them: a suspended account loses its free servers only. Before kind `alt` existed these were written as kind `abuse` with that
same reason; `SuspensionKind::read` reads those as `alt` too, so they show the same page, are no
strike in the standing ([standing.md](standing.md)) and neo does not lift them.

The owner's server page shows why ([suspension.md](suspension.md#anti-alt-suspensions)), through
`GET /api/client/servers/{server}/suspension` (the owner only, reachable while suspended).

**Privacy:** the page only ever shows the kinds of signal, as sentences. Never another account's
name or id, an IP address or network, a browser string or a score: the panel does not pass them on
even when the answer carries more.

## Without noprofit.space

None of this runs: no gate, no reports, no anti-alt suspensions.

## Check

- With noprofit.space connected and an account without Discord: the create page shows the "Free
  servers need a Discord account" notice with the link and the Free or Paid choice; a create through
  the API answers 403. Paid stays possible.
- With the status call answering 404 (an older noprofit.space): the create page shows the form.
- Add an SSH key: the panel log shows no "alt signal skipped" line; noprofit.space has an `ssh_key`
  signal for the account.
- `panel-rs users report-ssh-keys` on a copy prints the stored and sent counts.
- A server of an account the review suspended shows "Server Suspended", when, automatic or decided
  by a person, the kinds of signal, what it means and how to appeal; a subuser sees only the line
  that its owner's account was suspended.
