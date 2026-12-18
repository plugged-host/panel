<!-- plugged.host: server access and manual reviews -->
# Staff access

The server owner uses **Access → Staff access**. Staff use **Admin → Servers → Overview**.
A request needs a reason and sends the owner an inbox notification. Only the current owner
in a direct session can approve, deny, extend or revoke it. An unanswered request expires
after 24 hours. Approval starts a fresh 24 hours. Each extension adds 24 hours to the
current expiry. A transfer revokes outstanding requests. Request history stays on the server.

The server gate applies to administrators and roles with `servers.read`, including scoped
credentials. The owner retains normal owner access. A suspension independently opens
staff access. Revoking a grant during suspension prevents it from working after release.
Staff still need their normal operation permissions. Give delegated reviewers
`servers.request-access` for customer requests and `servers.request-suspension` together
with `servers.update` for manual reviews. Neither permission alone grants file access.

The writer checks expiry on access. Revocation triggers Wings permission refresh after commit.
The minute task refreshes expired grants. Wings refresh is asynchronous and depends on node
availability. Already downloaded data and previously issued standalone download URLs cannot
be recalled by this change. Server-side settings, credentials for infrastructure and direct
database or node access remain separate trust boundaries.

## Manual review

Enable Neo and select a working provider in Admin → Settings → Security → Abuse.
A zero slot, unavailable provider, missing node or uncertain answer leaves the server active.
The request runs inline. Retry it after fixing the provider or node. The server file scanner
reads selected files through Wings and passes only critical rule identifiers and the staff
report to the configured provider. A violation outside the scanner's rules cannot qualify.
The provider has no tools. Only an exact affirmative result with independent critical file
evidence can suspend. System enforcement and billing retain their existing rules.

## Navigation

The in-server sidebar groups Network with Subdomains, Files with Devbox, Console with Chat,
Settings with Startup and Transfer, and each game's tools together. Only accessible pages
become tabs. The first accessible tab supplies the group destination. Direct URLs still work.
ServerContentContainer places the active section switcher below the page header, inside the same responsive column as the body. The Access switcher uses the existing Subusers URL with `?tab=staff`. Both switchers reuse
the sidebar indicator and honor reduced motion.

## Release verification

Apply the generated migration before starting the updated panel and tasks. With a disposable
server and independent owner and administrator sessions, check restricted detail and network
reads, denied file, console, backup, database and variable access, approval, expiry, revocation
and transfer. Verify that Wings ends an open console on a permission refresh. Test an
unavailable provider and an uncorroborated report before exercising a positive review with
a controlled test fixture. Avoid customer data for these tests.
