ALTER TABLE "user_noprofit_accounts"
    ADD COLUMN IF NOT EXISTS "region" varchar(16) NOT NULL DEFAULT 'global';

ALTER TABLE "nodes"
    ADD COLUMN IF NOT EXISTS "china_available" boolean NOT NULL DEFAULT TRUE;
