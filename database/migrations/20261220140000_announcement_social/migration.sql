-- plugged.host: server-side announcement dismissals, reactions, replies, and image attachments
CREATE TABLE IF NOT EXISTS "announcement_dismissals" (
    "announcement_uuid" uuid NOT NULL REFERENCES "announcements"("uuid") ON DELETE CASCADE,
    "user_uuid" uuid NOT NULL REFERENCES "users"("uuid") ON DELETE CASCADE,
    "dismissed_at" timestamp without time zone NOT NULL DEFAULT NOW(),
    PRIMARY KEY ("announcement_uuid", "user_uuid")
);

CREATE INDEX IF NOT EXISTS "announcement_dismissals_user_idx"
    ON "announcement_dismissals" ("user_uuid");

CREATE TABLE IF NOT EXISTS "announcement_reactions" (
    "announcement_uuid" uuid NOT NULL REFERENCES "announcements"("uuid") ON DELETE CASCADE,
    "user_uuid" uuid NOT NULL REFERENCES "users"("uuid") ON DELETE CASCADE,
    "emoji" varchar(16) NOT NULL,
    "created" timestamp without time zone NOT NULL DEFAULT NOW(),
    PRIMARY KEY ("announcement_uuid", "user_uuid", "emoji")
);

CREATE INDEX IF NOT EXISTS "announcement_reactions_announcement_idx"
    ON "announcement_reactions" ("announcement_uuid");

CREATE TABLE IF NOT EXISTS "announcement_replies" (
    "uuid" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    "announcement_uuid" uuid NOT NULL REFERENCES "announcements"("uuid") ON DELETE CASCADE,
    "user_uuid" uuid NOT NULL REFERENCES "users"("uuid") ON DELETE CASCADE,
    "body" text NOT NULL,
    "created" timestamp without time zone NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS "announcement_replies_announcement_created_idx"
    ON "announcement_replies" ("announcement_uuid", "created");

CREATE TABLE IF NOT EXISTS "announcement_images" (
    "uuid" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    "announcement_uuid" uuid NOT NULL REFERENCES "announcements"("uuid") ON DELETE CASCADE,
    "storage_path" text NOT NULL,
    "filename" varchar(255) NOT NULL,
    "content_type" varchar(64) NOT NULL,
    "size" bigint NOT NULL,
    "created" timestamp without time zone NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS "announcement_images_announcement_created_idx"
    ON "announcement_images" ("announcement_uuid", "created");
