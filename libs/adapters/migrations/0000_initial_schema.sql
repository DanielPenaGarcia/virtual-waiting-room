CREATE TYPE "public"."room_status" AS ENUM('draft', 'active', 'paused', 'closed');--> statement-breakpoint
CREATE TABLE "room_events" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "room_events_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"room_id" uuid NOT NULL,
	"ticket_id" text,
	"type" text NOT NULL,
	"payload" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"occurred_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rooms" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"status" "room_status" DEFAULT 'draft' NOT NULL,
	"admission_rate" integer NOT NULL,
	"token_ttl_seconds" integer NOT NULL,
	"ticket_ttl_seconds" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "rooms_admission_rate_positive" CHECK ("rooms"."admission_rate" > 0),
	CONSTRAINT "rooms_token_ttl_positive" CHECK ("rooms"."token_ttl_seconds" > 0),
	CONSTRAINT "rooms_ticket_ttl_positive" CHECK ("rooms"."ticket_ttl_seconds" > 0)
);
--> statement-breakpoint
ALTER TABLE "room_events" ADD CONSTRAINT "room_events_room_id_rooms_id_fk" FOREIGN KEY ("room_id") REFERENCES "public"."rooms"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "room_events_room_id_occurred_at_idx" ON "room_events" USING btree ("room_id","occurred_at");