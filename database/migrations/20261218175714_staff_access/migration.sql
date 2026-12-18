CREATE TABLE "server_staff_requests" (
	"uuid" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"server_uuid" uuid NOT NULL,
	"owner_uuid" uuid NOT NULL,
	"staff_uuid" uuid NOT NULL,
	"reason" text NOT NULL,
	"status" text DEFAULT 'pending' NOT NULL,
	"created" timestamp DEFAULT now() NOT NULL,
	"expires" timestamp DEFAULT now() + interval '24 hours' NOT NULL
);

CREATE INDEX "server_staff_requests_lookup" ON "server_staff_requests" ("server_uuid","owner_uuid","staff_uuid");
ALTER TABLE "server_staff_requests" ADD CONSTRAINT "server_staff_requests_server_uuid_servers_uuid_fkey" FOREIGN KEY ("server_uuid") REFERENCES "servers"("uuid") ON DELETE CASCADE;
ALTER TABLE "server_staff_requests" ADD CONSTRAINT "server_staff_requests_owner_uuid_users_uuid_fkey" FOREIGN KEY ("owner_uuid") REFERENCES "users"("uuid") ON DELETE CASCADE;
ALTER TABLE "server_staff_requests" ADD CONSTRAINT "server_staff_requests_staff_uuid_users_uuid_fkey" FOREIGN KEY ("staff_uuid") REFERENCES "users"("uuid") ON DELETE CASCADE;