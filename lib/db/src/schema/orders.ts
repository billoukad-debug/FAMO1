import {
  pgTable,
  serial,
  text,
  integer,
  numeric,
  date,
  timestamp,
  boolean,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { customersTable, addressesTable } from "./customers";
import { productsTable } from "./products";
import { usersTable } from "./users";
import { deliveryRunsTable } from "./deliveries";

export const ORDER_STATUSES = [
  "draft",
  "confirmed",
  "preparing",
  "packed",
  "out_for_delivery",
  "delivered",
  "invoiced",
  "cancelled",
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ordersTable = pgTable("orders", {
  id: serial("id").primaryKey(),
  orderNumber: text("order_number").notNull().unique(),
  customerId: integer("customer_id")
    .notNull()
    .references(() => customersTable.id),
  deliveryAddressId: integer("delivery_address_id")
    .notNull()
    .references(() => addressesTable.id),
  status: text("status").notNull().default("draft"),
  requestedDeliveryDate: date("requested_delivery_date").notNull(),
  promisedDeliveryDate: date("promised_delivery_date"),
  cutoffShifted: boolean("cutoff_shifted").notNull().default(false),
  trackingToken: text("tracking_token").notNull().unique(),
  orderNotes: text("order_notes"),
  estimatedTotalExclVat: numeric("estimated_total_excl_vat", {
    precision: 12,
    scale: 2,
  })
    .notNull()
    .default("0"),
  estimatedTotalInclVat: numeric("estimated_total_incl_vat", {
    precision: 12,
    scale: 2,
  })
    .notNull()
    .default("0"),
  actualTotalExclVat: numeric("actual_total_excl_vat", {
    precision: 12,
    scale: 2,
  }),
  actualTotalInclVat: numeric("actual_total_incl_vat", {
    precision: 12,
    scale: 2,
  }),
  deliveryRunId: integer("delivery_run_id").references(
    () => deliveryRunsTable.id,
  ),
  createdByUserId: integer("created_by_user_id").references(
    () => usersTable.id,
  ),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export const orderItemsTable = pgTable("order_items", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id")
    .notNull()
    .references(() => ordersTable.id, { onDelete: "cascade" }),
  productId: integer("product_id")
    .notNull()
    .references(() => productsTable.id),
  productNameSnapshot: text("product_name_snapshot").notNull(),
  unitType: text("unit_type").notNull(),
  orderedQuantity: numeric("ordered_quantity", {
    precision: 12,
    scale: 3,
  }).notNull(),
  estimatedWeightKg: numeric("estimated_weight_kg", {
    precision: 12,
    scale: 3,
  }).notNull(),
  actualWeightKg: numeric("actual_weight_kg", { precision: 12, scale: 3 }),
  pricePerKg: numeric("price_per_kg", { precision: 10, scale: 2 }).notNull(),
  vatRate: numeric("vat_rate", { precision: 5, scale: 2 }).notNull(),
  estimatedLineTotalExclVat: numeric("estimated_line_total_excl_vat", {
    precision: 12,
    scale: 2,
  }).notNull(),
  actualLineTotalExclVat: numeric("actual_line_total_excl_vat", {
    precision: 12,
    scale: 2,
  }),
  itemNotes: text("item_notes"),
  lotReference: text("lot_reference"),
});

export const orderStatusHistoryTable = pgTable("order_status_history", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id")
    .notNull()
    .references(() => ordersTable.id, { onDelete: "cascade" }),
  fromStatus: text("from_status"),
  toStatus: text("to_status").notNull(),
  changedByUserId: integer("changed_by_user_id").references(
    () => usersTable.id,
  ),
  note: text("note"),
  changedAt: timestamp("changed_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const insertOrderSchema = createInsertSchema(ordersTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertOrder = z.infer<typeof insertOrderSchema>;
export type Order = typeof ordersTable.$inferSelect;

export const insertOrderItemSchema = createInsertSchema(orderItemsTable).omit({
  id: true,
});
export type InsertOrderItem = z.infer<typeof insertOrderItemSchema>;
export type OrderItem = typeof orderItemsTable.$inferSelect;

export const insertOrderStatusHistorySchema = createInsertSchema(
  orderStatusHistoryTable,
).omit({ id: true, changedAt: true });
export type InsertOrderStatusHistory = z.infer<
  typeof insertOrderStatusHistorySchema
>;
export type OrderStatusHistory = typeof orderStatusHistoryTable.$inferSelect;
