-- plugged.host: optional per-domain Cloudflare API token and player-subdomain opt-in
ALTER TABLE "domains"
    ADD COLUMN IF NOT EXISTS "cloudflare_token" text,
    ADD COLUMN IF NOT EXISTS "allow_subdomains" boolean NOT NULL DEFAULT TRUE;
