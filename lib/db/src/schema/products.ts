import {
  pgTable,
  serial,
  text,
  boolean,
  numeric,
  timestamp,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const productsTable = pgTable("products", {
  id: serial("id").primaryKey(),
  sku: text("sku").notNull().unique(),
  nameNl: text("name_nl").notNull(),
  nameFr: text("name_fr").notNull(),
  nameEn: text("name_en").notNull(),
  latinName: text("latin_name"),
  category: text("category"),
  unitType: text("unit_type").notNull().default("kg"),
  pricePerKg: numeric("price_per_kg", { precision: 10, scale: 2 }).notNull(),
  standardBoxWeightKg: numeric("standard_box_weight_kg", {
    precision: 10,
    scale: 3,
  }),
  origin: text("origin"),
  faoArea: text("fao_area"),
  certifications: text("certifications").array(),
  vatRate: numeric("vat_rate", { precision: 5, scale: 2 })
    .notNull()
    .default("6.00"),
  available: boolean("available").notNull().default(true),
  internalNotes: text("internal_notes"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export const insertProductSchema = createInsertSchema(productsTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertProduct = z.infer<typeof insertProductSchema>;
export type Product = typeof productsTable.$inferSelect;
