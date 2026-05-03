import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import {
  invoicesTable,
  invoiceItemsTable,
  ordersTable,
  orderItemsTable,
  customersTable,
  addressesTable,
} from "@workspace/db";
import { and, asc, desc, eq } from "drizzle-orm";
import { CreateInvoiceBody, UpdateInvoiceStatusBody } from "@workspace/api-zod";
import { parseId } from "../lib/parse-id";
import { nextInvoiceNumber } from "../lib/sequences";
import { applyVat, fromCents, multiplyMoney } from "../lib/money";

const router: IRouter = Router();

function invoiceSummarySelect() {
  return {
    id: invoicesTable.id,
    invoiceNumber: invoicesTable.invoiceNumber,
    orderId: invoicesTable.orderId,
    orderNumber: ordersTable.orderNumber,
    customerId: invoicesTable.customerId,
    customerName: customersTable.companyName,
    status: invoicesTable.status,
    issueDate: invoicesTable.issueDate,
    dueDate: invoicesTable.dueDate,
    subtotalExclVat: invoicesTable.subtotalExclVat,
    vatTotal: invoicesTable.vatTotal,
    totalInclVat: invoicesTable.totalInclVat,
    createdAt: invoicesTable.createdAt,
  };
}

router.get("/invoices", async (req, res, next) => {
  try {
    const filters = [];
    if (req.query.customerId) filters.push(eq(invoicesTable.customerId, Number(req.query.customerId)));
    if (req.query.status) filters.push(eq(invoicesTable.status, String(req.query.status)));
    const rows = await db
      .select(invoiceSummarySelect())
      .from(invoicesTable)
      .innerJoin(ordersTable, eq(invoicesTable.orderId, ordersTable.id))
      .innerJoin(customersTable, eq(invoicesTable.customerId, customersTable.id))
      .where(filters.length ? and(...filters) : undefined)
      .orderBy(desc(invoicesTable.createdAt));
    res.json(rows);
  } catch (e) { next(e); }
});

router.get("/invoices/:id", async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (id == null) { res.status(404).json({ message: "Not found" }); return; }
    const [row] = await db
      .select({ ...invoiceSummarySelect(), customerVatNumberSnapshot: invoicesTable.customerVatNumberSnapshot, customerCompanyNameSnapshot: invoicesTable.customerCompanyNameSnapshot, customerAddressSnapshot: invoicesTable.customerAddressSnapshot, notes: invoicesTable.notes })
      .from(invoicesTable)
      .innerJoin(ordersTable, eq(invoicesTable.orderId, ordersTable.id))
      .innerJoin(customersTable, eq(invoicesTable.customerId, customersTable.id))
      .where(eq(invoicesTable.id, id));
    if (!row) { res.status(404).json({ message: "Not found" }); return; }
    const items = await db
      .select()
      .from(invoiceItemsTable)
      .where(eq(invoiceItemsTable.invoiceId, id))
      .orderBy(asc(invoiceItemsTable.id));
    res.json({ ...row, items });
  } catch (e) { next(e); }
});

router.post("/invoices", async (req, res, next) => {
  try {
    const body = CreateInvoiceBody.parse(req.body);
    const [order] = await db
      .select()
      .from(ordersTable)
      .where(eq(ordersTable.id, body.orderId));
    if (!order) { res.status(404).json({ message: "Order not found" }); return; }

    const [customer] = await db.select().from(customersTable).where(eq(customersTable.id, order.customerId));
    if (!customer) { res.status(404).json({ message: "Customer not found" }); return; }

    const [billingAddr] = await db
      .select()
      .from(addressesTable)
      .where(and(eq(addressesTable.customerId, order.customerId), eq(addressesTable.kind, "billing")))
      .limit(1);

    const addressSnapshot = billingAddr
      ? `${billingAddr.line1}${billingAddr.line2 ? ", " + billingAddr.line2 : ""}, ${billingAddr.postalCode} ${billingAddr.city}, ${billingAddr.country}`
      : "";

    const orderItems = await db
      .select()
      .from(orderItemsTable)
      .where(eq(orderItemsTable.orderId, body.orderId));

    let subtotalExclCents = 0;
    let vatTotalCents = 0;

    const invoiceItems = orderItems.map((item) => {
      const qtyStr = String(item.actualWeightKg ?? item.estimatedWeightKg);
      const lineExclCents = multiplyMoney(item.pricePerKg, qtyStr);
      const lineVatCents = applyVat(lineExclCents, item.vatRate);
      const lineInclCents = lineExclCents + lineVatCents;
      subtotalExclCents += lineExclCents;
      vatTotalCents += lineVatCents;
      return {
        description: item.productNameSnapshot,
        quantityKg: Number.parseFloat(qtyStr).toFixed(3),
        pricePerKg: String(item.pricePerKg),
        vatRate: String(item.vatRate),
        lineExclVat: fromCents(lineExclCents),
        lineVat: fromCents(lineVatCents),
        lineInclVat: fromCents(lineInclCents),
      };
    });

    const totalInclCents = subtotalExclCents + vatTotalCents;
    const invoiceNumber = await nextInvoiceNumber();

    const created = await db.transaction(async (tx) => {
      const [invoice] = await tx
        .insert(invoicesTable)
        .values({
          invoiceNumber,
          orderId: body.orderId,
          customerId: order.customerId,
          status: "draft",
          issueDate: body.issueDate,
          dueDate: body.dueDate ?? null,
          subtotalExclVat: fromCents(subtotalExclCents),
          vatTotal: fromCents(vatTotalCents),
          totalInclVat: fromCents(totalInclCents),
          currency: "EUR",
          customerVatNumberSnapshot: customer.vatNumber ?? null,
          customerCompanyNameSnapshot: customer.companyName,
          customerAddressSnapshot: addressSnapshot,
          notes: body.notes ?? null,
        })
        .returning();
      if (!invoice) throw new Error("Failed to create invoice");

      const items = await tx
        .insert(invoiceItemsTable)
        .values(invoiceItems.map((i) => ({ ...i, invoiceId: invoice.id })))
        .returning();

      await tx.update(ordersTable).set({ status: "invoiced" }).where(eq(ordersTable.id, body.orderId));

      return { invoice, items };
    });

    res.status(201).json({
      ...created.invoice,
      orderNumber: order.orderNumber,
      customerName: customer.companyName,
      items: created.items,
    });
  } catch (e) { next(e); }
});

router.put("/invoices/:id/status", async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (id == null) { res.status(404).json({ message: "Not found" }); return; }
    const body = UpdateInvoiceStatusBody.parse(req.body);
    const [updated] = await db
      .update(invoicesTable)
      .set({ status: body.status })
      .where(eq(invoicesTable.id, id))
      .returning();
    if (!updated) { res.status(404).json({ message: "Not found" }); return; }
    const [customer] = await db.select({ companyName: customersTable.companyName }).from(customersTable).where(eq(customersTable.id, updated.customerId));
    const [order] = await db.select({ orderNumber: ordersTable.orderNumber }).from(ordersTable).where(eq(ordersTable.id, updated.orderId));
    res.json({ ...updated, customerName: customer?.companyName ?? "", orderNumber: order?.orderNumber ?? "" });
  } catch (e) { next(e); }
});

export default router;
