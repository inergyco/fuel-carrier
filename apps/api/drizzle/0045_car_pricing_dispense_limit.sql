ALTER TABLE "car_pricing" ADD COLUMN "dispense_limit_liters" smallint;
--> statement-breakpoint
ALTER TABLE "car_pricing" ADD CONSTRAINT "car_pricing_dispense_limit_liters_check" CHECK ("dispense_limit_liters" IS NULL OR ("dispense_limit_liters" BETWEEN 0 AND 99));
