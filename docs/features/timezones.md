# Display timezone

The panel uses the browser's IANA timezone, including UTC. If the browser hides it,
the public settings response supplies an IP-based fallback from Cloudflare's
`CF-Timezone` header. With only `CF-IPCountry`, the panel uses the sole zone for
that country in IANA zone.tab. Unknown or ambiguous locations fall back to UTC.
No external lookup is made. Keep the settings response private to each visitor.

Refresh `backend/src/routes/api/country_zones.txt` from the tab-separated zone.tab
by keeping columns one and three for country codes appearing exactly once.
Server creation uses the same default. Explicit server timezones still take precedence
for schedules and existing servers.
