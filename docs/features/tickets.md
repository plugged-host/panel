# Support tickets

Players get help from the panel instead of Discord: Account › Support lists their tickets, opens a
full thread and keeps the linked server’s context. Neo answers each message
from the server's facts when it is on; the team answers as staff on Admin › Tickets. In
`shared/src/tickets.rs`.

## A ticket

A ticket has a subject, a category (`general`, `billing`, `technical`, `abuse`, `other`), an optional
server, a status (`open`, `waiting`, `resolved`, `closed`) and a priority (`low`, `normal`, `high`).
The thread keeps every message with its author: the person (`user`), staff (`admin`), neo (`neo`) or
the panel (`system`). Closing is the person's or staff's decision; a reply to a resolved ticket opens
it again, a closed one must be reopened first.

The server is one the account owns or is a subuser of; the panel stores its UUID with the ticket, so
staff still see which server it is about after the person deletes it (`server_uuid` becomes `NULL`).

## Automated Neo support

Neo replies to each user turn. The owner can retry with read-only tools, preserving the earlier
answer. A completed answer changes an open ticket to waiting unless another message arrived.
User messages move it back to open. Admins see open tickets first, then priority, abuse and
technical requests, then oldest open requests. Ticket tools cannot escalate to a person.

Request a Neo review opens an abuse ticket for the linked server and runs the existing recovery
tool as the owner. Anti-alt decisions cite Terms §15 and cannot be reversed. An abuse hold runs
Neo's internal read-only file review (`abuse::review_suspension`): it scans the server through
Wings, inspects the flagged and suspicious files, startup command (with secrets redacted) and
console without exposing file contents to the user or escalating to staff. Confirmed known malware
SHA-256 digests stay suspended. If Neo confirms the flags are false positives, the panel checks
the owner, suspension kind and timestamp again, lifts the suspension, dismisses those findings with
`action = 'neo_dismissed'` (automatically reopened if the finding's evidence later changes), and
syncs Wings. User-facing follow-up chat never exposes suspended file contents directly (Terms §9).
Manual holds still need recorded approval. Payment and central account holds stay outside the tool.
A subuser cannot invoke owner tools.

## Account › Support

The page lists the account's tickets (subject, status, category, server, last update) newest update
first. **New ticket** is the only filled action: subject, category, optional server, first message.
A row opens the thread: every message with its author and time, a reply box, Close, and Reopen when
it is closed.

## Admin › Tickets

`tickets.read` shows every ticket; `tickets.manage` acts. The list is paginated and filters by status
and category, with a search over the subject, the account and the server. A row opens the thread:
staff reply, assign the ticket to themselves (or clear it), change status and priority.

## Notifications

- New ticket: admins with `tickets.manage` get `admin.ticketCreated` (`subject`, `category`, `user`).
- Staff reply: the account gets `ticketReply` (`subject`).

## Permissions

| Permission | For | Allows |
|---|---|---|
| `tickets.read` | user | The account's tickets and their messages |
| `tickets.create` | user | Opening a ticket, replying, closing and reopening |
| `tickets.read` | admin | Every ticket and its server context |
| `tickets.manage` | admin | Replying as staff, assigning, status and priority |

## Routes

| Route | Permission | Does |
|---|---|---|
| `GET /api/client/account/tickets` | `tickets.read` | `{tickets}`: the account's tickets |
| `POST /api/client/account/tickets` | `tickets.create` | `{subject, category, server_uuid?, body}` |
| `GET /api/client/account/tickets/{ticket}` | `tickets.read` | `{ticket, messages}` |
| `POST /api/client/account/tickets/{ticket}/reply` | `tickets.create` | `{body}` |
| `POST /api/client/account/tickets/{ticket}/status` | `tickets.create` | `{status}`: `open` or `closed` |
| `GET /api/admin/tickets` | `tickets.read` | Paginated; `status`, `category`, `search`, `assigned` (`me`) |
| `GET /api/admin/tickets/{ticket}` | `tickets.read` | `{ticket, messages}` |
| `POST /api/admin/tickets/{ticket}/reply` | `tickets.manage` | `{body}` as staff |
| `POST /api/admin/tickets/{ticket}/assign` | `tickets.manage` | Assigns the caller |
| `DELETE /api/admin/tickets/{ticket}/assign` | `tickets.manage` | Clears the assignment |
| `PATCH /api/admin/tickets/{ticket}` | `tickets.manage` | `{status?, priority?}` |

Activity: `account:ticket.create`, `.reply`, `.status`; `tickets:ticket.reply`, `.assign`,
`.unassign`, `.update`.

## Tables

- `tickets`: `uuid`, `user_uuid`, `server_uuid` (`NULL` when the server is gone), `subject`,
  `category`, `status`, `priority`, `assigned_to`, `created`, `updated`, `closed`.
- `ticket_messages`: `uuid`, `ticket_uuid`, `author_uuid` (`NULL` for neo and the panel),
  `author_type` (`user`, `admin`, `neo`, `system`), `body`, `created`.

Migration `tickets_suggestions_custom_domains`.

## Without noprofit.space

Nothing changes. neo is optional; without it every ticket gets the panel's acknowledgement and offers Retry.

## Checks

- Account › Support: New ticket with and without a server; it appears at the top. With neo on, its
  answer is labelled Assistant; with neo off, the panel's acknowledgement appears.
- Open the ticket: the whole thread, reply, Close, Reopen. A reply to a closed ticket is refused.
  There is no delete button on the account pages; deletion is admin-only from Admin › Tickets.
- Admin › Tickets: verify priority and oldest-first sorting; filter by category and status, search the
  subject and the account. Reply as staff: the person gets `ticketReply`; assign yourself and clear
  it; set Waiting, Resolved and Closed.
- A server ticket keeps its server name in both lists; delete the server: the ticket stays, without
  the server.

## Deeper tickets (v3.1)

- A ticket opens as a full page (`/account/support/{id}`, `/admin/tickets/{id}`), not a modal.
- Category `bug` adds steps to reproduce, expected result, actual result and environment.
- Owners can attach up to six images/PDF/text/JSON/zip files (10 MB each) when opening a ticket;
  they are stored through the panel's storage driver and shown inline in the thread.
- neo reads the whole thread (not just the first message) and the server facts. It has the normal
  account/server tools, may run read and write tools (not destructive/critical ones), and has
  `unsuspend_server` for a server the user owns. An abuse suspension is checked first: the server
  must pass a fresh abuse scan (critical findings or an unreachable node mean no). An admin's
  suspension is only lifted when a staff message in the ticket explicitly allows or asks for it;
  the owner's own request is not enough. A noprofit.space suspension is never lifted by neo.
- Admins can delete a ticket from Admin › Tickets (thread and attachments go with it). Owners
  cannot delete their tickets or ideas from the account pages.

## Live thread and notifications

- The open ticket polls every 2 seconds; lists every 10. neo's answer is written into a
  placeholder message while it is generated (deltas every ~400 ms), so it grows instead of
  appearing only after a refresh. An empty neo message shows "neo is writing…".
- Every neo reply and staff reply writes a notification; the bell polls every 10 seconds.

Suspension blocks new SFTP sessions and server-scoped Neo tools. Recovery uses an internal scan and never offers file exports (Terms §9).

Every five minutes the task worker checks for unanswered turns older than ten minutes. Recovery uses read-only tools and stops after three system failures per user message.

Customer and admin threads render stored message text with the Neo chat Markdown renderer. HTML stays text and remote images become links. Neo uses Markdown for both normal and final tool-limit replies.

Neo uses a fixed reply for confirmed anti-alt holds. For appeals without a linked resource,
the prompt supplies the same reply and allows translation. It explains the two-account
limit per IP, shared networks and why support cannot lift the hold under Terms §15.

Edit **Anti-alt appeal reply** in Admin › Settings › AI › neo. This panel stores its own Markdown
template (up to 2,000 characters). Clear the field and save to restore the default.
New replies use the saved wording after settings refresh. This does not change suspension
eligibility or rewrite existing messages.
