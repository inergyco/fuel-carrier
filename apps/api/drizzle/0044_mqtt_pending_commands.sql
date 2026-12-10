CREATE TABLE "mqtt_pending_commands" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"car_id" uuid NOT NULL,
	"company_id" uuid NOT NULL,
	"kind" varchar(32) NOT NULL,
	"command_id" bigint NOT NULL,
	"payload" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "mqtt_pending_commands_kind_check" CHECK ("kind" IN ('fuel-config', 'device-power', 'fueling'))
);
--> statement-breakpoint
ALTER TABLE "mqtt_pending_commands" ADD CONSTRAINT "mqtt_pending_commands_car_id_cars_id_fk" FOREIGN KEY ("car_id") REFERENCES "public"."cars"("id") ON DELETE cascade ON UPDATE no action;
--> statement-breakpoint
ALTER TABLE "mqtt_pending_commands" ADD CONSTRAINT "mqtt_pending_commands_company_id_companies_id_fk" FOREIGN KEY ("company_id") REFERENCES "public"."companies"("id") ON DELETE restrict ON UPDATE no action;
--> statement-breakpoint
CREATE UNIQUE INDEX "mqtt_pending_commands_car_kind_unique" ON "mqtt_pending_commands" USING btree ("car_id","kind");
--> statement-breakpoint
CREATE INDEX "mqtt_pending_commands_company_id_idx" ON "mqtt_pending_commands" USING btree ("company_id");
--> statement-breakpoint
ALTER TABLE "mqtt_pending_commands" ENABLE ROW LEVEL SECURITY;
--> statement-breakpoint
ALTER TABLE "mqtt_pending_commands" FORCE ROW LEVEL SECURITY;
--> statement-breakpoint
CREATE POLICY "mqtt_pending_commands_select_tenant_isolation" ON "mqtt_pending_commands" AS PERMISSIVE FOR SELECT TO public USING (app_tenant_allows_company(company_id));
--> statement-breakpoint
CREATE POLICY "mqtt_pending_commands_insert_tenant_isolation" ON "mqtt_pending_commands" AS PERMISSIVE FOR INSERT TO public WITH CHECK (app_tenant_allows_company(company_id));
--> statement-breakpoint
CREATE POLICY "mqtt_pending_commands_update_tenant_isolation" ON "mqtt_pending_commands" AS PERMISSIVE FOR UPDATE TO public USING (app_tenant_allows_company(company_id)) WITH CHECK (app_tenant_allows_company(company_id));
--> statement-breakpoint
CREATE POLICY "mqtt_pending_commands_delete_tenant_isolation" ON "mqtt_pending_commands" AS PERMISSIVE FOR DELETE TO public USING (app_tenant_allows_company(company_id));
--> statement-breakpoint
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE "mqtt_pending_commands" TO fuel_carrier_app;
