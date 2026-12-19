-- plugged.host: platform tiers (Core, Edge, Atlas)
-- Core = existing self-hosted Wings nodes
-- Edge = dynamic stock auto-provisioned nodes (128 GB / 16 cores, dedicated IPv4, 90% pause)
-- Atlas = per-server sandboxes backed by persistent volumes (TCP-only, 3 ports, non-24/7)

ALTER TABLE "locations"
    ADD COLUMN IF NOT EXISTS "platform" text NOT NULL DEFAULT 'core'
        CHECK ("platform" IN ('core', 'edge', 'atlas')),
    ADD COLUMN IF NOT EXISTS "provider_region" text,
    ADD COLUMN IF NOT EXISTS "provider_meta" jsonb NOT NULL DEFAULT '{}'::jsonb,
    ADD COLUMN IF NOT EXISTS "auto_synced" boolean NOT NULL DEFAULT FALSE,
    ADD COLUMN IF NOT EXISTS "enabled" boolean NOT NULL DEFAULT TRUE;

CREATE UNIQUE INDEX IF NOT EXISTS "locations_platform_provider_region_idx"
    ON "locations" ("platform", "provider_region")
    WHERE "provider_region" IS NOT NULL;

ALTER TABLE "nodes"
    ADD COLUMN IF NOT EXISTS "platform" text NOT NULL DEFAULT 'core'
        CHECK ("platform" IN ('core', 'edge', 'atlas')),
    ADD COLUMN IF NOT EXISTS "provider_ref" jsonb,
    ADD COLUMN IF NOT EXISTS "provision_state" text,
    ADD COLUMN IF NOT EXISTS "provision_error" text,
    ADD COLUMN IF NOT EXISTS "pause_percent_override" integer,
    ADD COLUMN IF NOT EXISTS "empty_since" timestamp;

CREATE INDEX IF NOT EXISTS "nodes_platform_idx"
    ON "nodes" ("platform");

ALTER TABLE "servers"
    ADD COLUMN IF NOT EXISTS "platform" text NOT NULL DEFAULT 'core'
        CHECK ("platform" IN ('core', 'edge', 'atlas'));

CREATE TABLE IF NOT EXISTS "edge_provision_jobs" (
    "uuid" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    "location_uuid" uuid NOT NULL REFERENCES "locations"("uuid") ON DELETE CASCADE,
    "node_uuid" uuid REFERENCES "nodes"("uuid") ON DELETE SET NULL,
    "state" text NOT NULL DEFAULT 'queued',
    "step" text NOT NULL DEFAULT 'queued',
    "error" text,
    "attempts" integer NOT NULL DEFAULT 0,
    "requested_by" uuid REFERENCES "users"("uuid") ON DELETE SET NULL,
    "created" timestamp NOT NULL DEFAULT NOW(),
    "updated" timestamp NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS "edge_provision_jobs_location_state_idx"
    ON "edge_provision_jobs" ("location_uuid", "state");

CREATE TABLE IF NOT EXISTS "pending_edge_creates" (
    "uuid" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    "user_uuid" uuid NOT NULL REFERENCES "users"("uuid") ON DELETE CASCADE,
    "location_uuid" uuid NOT NULL REFERENCES "locations"("uuid") ON DELETE CASCADE,
    "job_uuid" uuid NOT NULL REFERENCES "edge_provision_jobs"("uuid") ON DELETE CASCADE,
    "payload" jsonb NOT NULL,
    "server_uuid" uuid REFERENCES "servers"("uuid") ON DELETE SET NULL,
    "state" text NOT NULL DEFAULT 'waiting',
    "error" text,
    "created" timestamp NOT NULL DEFAULT NOW(),
    "updated" timestamp NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS "pending_edge_creates_job_state_idx"
    ON "pending_edge_creates" ("job_uuid", "state");

CREATE INDEX IF NOT EXISTS "pending_edge_creates_user_idx"
    ON "pending_edge_creates" ("user_uuid", "created" DESC);

CREATE TABLE IF NOT EXISTS "atlas_sandboxes" (
    "server_uuid" uuid PRIMARY KEY REFERENCES "servers"("uuid") ON DELETE CASCADE,
    "region" text NOT NULL,
    "sandbox_id" text,
    "volume_id" text NOT NULL,
    "volume_name" text NOT NULL,
    "state" text NOT NULL DEFAULT 'stopped',
    "started_at" timestamp,
    "expires_at" timestamp,
    "tunnel_endpoints" jsonb NOT NULL DEFAULT '[]'::jsonb,
    "max_ports" integer NOT NULL DEFAULT 3,
    "last_error" text,
    "updated" timestamp NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS "atlas_sandboxes_state_expires_idx"
    ON "atlas_sandboxes" ("state", "expires_at");
