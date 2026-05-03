import {
  pgTable,
  serial,
  text,
  date,
  timestamp,
  boolean,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const deliveryRunsTable = pgTable("delivery_runs", {
  id: serial("id").primaryKey(),
  runDate: date("run_date").notNull(),
  routeZone: text("route_zone"),
  driverName: text("driver_name"),
  vehicle: text("vehicle"),
  deliveryWindow: text("delivery_window"),
  dispatchNotes: text("dispatch_notes"),
  delivered: boolean("delivered").notNull().default(false),
  deliveredAt: timestamp("delivered_at", { withTimezone: true }),
  hasIssue: boolean("has_issue").notNull().default(false),
  issueNote: text("issue_note"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const insertDeliveryRunSchema = createInsertSchema(
  deliveryRunsTable,
).omit({ id: true, createdAt: true });
export type InsertDeliveryRun = z.infer<typeof insertDeliveryRunSchema>;
export type DeliveryRun = typeof deliveryRunsTable.$inferSelect;
