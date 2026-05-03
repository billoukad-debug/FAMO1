import {
  pgTable,
  serial,
  text,
  integer,
  numeric,
  date,
  timestamp,
} from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { customersTable } from "./customers";
import { ordersTable } from "./orders";

export const INVOICE_STATUSES = ["draft", "sent", "paid"] as const;
export type InvoiceStatus = (typeof INVOICE_STATUSES)[number];

export const invoicesTable = pgTable("invoices", {
  id: serial("id").primaryKey(),
  invoiceNumber: text("invoice_number").notNull().unique(),
  orderId: integer("order_id")
    .notNull()
    .references(() => ordersTable.id),
  customerId: integer("customer_id")
    .notNull()
    .references(() => customersTable.id),
  status: text("status").notNull().default("draft"),
  issueDate: date("issue_date").notNull(),
  dueDate: date("due_date"),
  subtotalExclVat: numeric("subtotal_excl_vat", {
    precision: 12,
    scale: 2,
  }).notNull(),
  vatTotal: numeric("vat_total", { precision: 12, scale: 2 }).notNull(),
  totalInclVat: numeric("total_incl_vat", { precision: 12, scale: 2 }).notNull(),
  currency: text("currency").notNull().default("EUR"),
  customerVatNumberSnapshot: text("customer_vat_number_snapshot"),
  customerCompanyNameSnapshot: text("customer_company_name_snapshot").notNull(),
  customerAddressSnapshot: text("customer_address_snapshot").notNull(),
  pdfPath: text("pdf_path"),
  notes: text("notes"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export const invoiceItemsTable = pgTable("invoice_items", {
  id: serial("id").primaryKey(),
  invoiceId: integer("invoice_id")
    .notNull()
    .references(() => invoicesTable.id, { onDelete: "cascade" }),
  description: text("description").notNull(),
  quantityKg: numeric("quantity_kg", { precision: 12, scale: 3 }).notNull(),
  pricePerKg: numeric("price_per_kg", { precision: 10, scale: 2 }).notNull(),
  vatRate: numeric("vat_rate", { precision: 5, scale: 2 }).notNull(),
  lineExclVat: numeric("line_excl_vat", { precision: 12, scale: 2 }).notNull(),
  lineVat: numeric("line_vat", { precision: 12, scale: 2 }).notNull(),
  lineInclVat: numeric("line_incl_vat", { precision: 12, scale: 2 }).notNull(),
});

export const insertInvoiceSchema = createInsertSchema(invoicesTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});
export type InsertInvoice = z.infer<typeof insertInvoiceSchema>;
export type Invoice = typeof invoicesTable.$inferSelect;

export const insertInvoiceItemSchema = createInsertSchema(
  invoiceItemsTable,
).omit({ id: true });
export type InsertInvoiceItem = z.infer<typeof insertInvoiceItemSchema>;
export type InvoiceItem = typeof invoiceItemsTable.$inferSelect;
