import { pgTable, serial, integer, numeric, text, timestamp, unique } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { customersTable } from "./customers";
import { productsTable } from "./products";

export const customerPricesTable = pgTable(
  "customer_prices",
  {
    id: serial("id").primaryKey(),
    customerId: integer("customer_id")
      .notNull()
      .references(() => customersTable.id, { onDelete: "cascade" }),
    productId: integer("product_id")
      .notNull()
      .references(() => productsTable.id, { onDelete: "cascade" }),
    pricePerKg: numeric("price_per_kg", { precision: 10, scale: 2 }).notNull(),
    notes: text("notes"),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date()),
  },
  (t) => [unique().on(t.customerId, t.productId)],
);

export const insertCustomerPriceSchema = createInsertSchema(customerPricesTable).omit({ id: true });
export type InsertCustomerPrice = z.infer<typeof insertCustomerPriceSchema>;
export type CustomerPrice = typeof customerPricesTable.$inferSelect;
