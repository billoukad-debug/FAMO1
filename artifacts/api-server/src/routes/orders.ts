import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import {
  ordersTable,
  orderItemsTable,
  orderStatusHistoryTable,
  customersTable,
  productsTable,
  addressesTable,
  customerPricesTable,
} from "@workspace/db";
import { and, asc, desc, eq, ilike, inArray, or, sql } from "drizzle-orm";
import {
  ListOrdersQueryParams,
  CreateOrderBody,
  UpdateOrderStatusBody,
} from "@workspace/api-zod";
import { randomUUID } from "node:crypto";
import { parseId } from "../lib/parse-id";
import { nextOrderNumber } from "../lib/sequences";
import { applyVat, fromCents, multiplyMoney } from "../lib/money";
import {
  canTransition,
  isOrderStatus,
  isUndeletable,
  type OrderStatus,
} from "../lib/order-status";

const router: IRouter = Router();

function pickProductName(
  product: { nameNl: string; nameFr: string; nameEn: string },
  lang: string | null | undefined,
): string {
  switch ((lang ?? "nl").toLowerCase()) {
    case "fr":
      return product.nameFr;
    case "en":
      return product.nameEn;
    default:
      return product.nameNl;
  }
}

function orderSummarySelect() {
  return {
    id: ordersTable.id,
    orderNumber: ordersTable.orderNumber,
    customerId: ordersTable.customerId,
    customerName: customersTable.companyName,
    deliveryAddressId: ordersTable.deliveryAddressId,
    deliveryCity: addressesTable.city,
    status: ordersTable.status,
    requestedDeliveryDate: ordersTable.requestedDeliveryDate,
    orderNotes: ordersTable.orderNotes,
    estimatedTotalExclVat: ordersTable.estimatedTotalExclVat,
    estimatedTotalInclVat: ordersTable.estimatedTotalInclVat,
    actualTotalExclVat: ordersTable.actualTotalExclVat,
    actualTotalInclVat: ordersTable.actualTotalInclVat,
    trackingToken: ordersTable.trackingToken,
    createdAt: ordersTable.createdAt,
  };
}

router.get("/orders", async (req, res, next) => {
  try {
    const params = ListOrdersQueryParams.parse(req.query);
    const filters = [];
    if (params.customerId) filters.push(eq(ordersTable.customerId, params.customerId));
    if (params.status) filters.push(eq(ordersTable.status, params.status));
    if (params.deliveryDate) filters.push(eq(ordersTable.requestedDeliveryDate, params.deliveryDate));
    if (params.q) {
      const term = `%${params.q}%`;
      filters.push(or(ilike(ordersTable.orderNumber, term), ilike(customersTable.companyName, term)));
    }
    const rows = await db
      .select(orderSummarySelect())
      .from(ordersTable)
      .innerJoin(customersTable, eq(ordersTable.customerId, customersTable.id))
      .innerJoin(addressesTable, eq(ordersTable.deliveryAddressId, addressesTable.id))
      .where(filters.length ? and(...filters) : undefined)
      .orderBy(desc(ordersTable.requestedDeliveryDate), desc(ordersTable.createdAt));
    res.json(rows);
  } catch (e) { next(e); }
});

router.get("/orders/:id", async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (id == null) { res.status(404).json({ message: "Not found" }); return; }
    const [row] = await db
      .select(orderSummarySelect())
      .from(ordersTable)
      .innerJoin(customersTable, eq(ordersTable.customerId, customersTable.id))
      .innerJoin(addressesTable, eq(ordersTable.deliveryAddressId, addressesTable.id))
      .where(eq(ordersTable.id, id));
    if (!row) { res.status(404).json({ message: "Not found" }); return; }
    const items = await db
      .select()
      .from(orderItemsTable)
      .where(eq(orderItemsTable.orderId, id))
      .orderBy(asc(orderItemsTable.id));
    res.json({ ...row, items });
  } catch (e) { next(e); }
});

router.post("/orders", async (req, res, next) => {
  try {
    const body = CreateOrderBody.parse(req.body);

    const [customer] = await db
      .select()
      .from(customersTable)
      .where(eq(customersTable.id, body.customerId));
    if (!customer) { res.status(404).json({ message: "Customer not found" }); return; }

    const productIds = [...new Set(body.items.map((i) => i.productId))];
    if (productIds.length === 0) {
      res.status(400).json({ message: "Order must contain at least one item" });
      return;
    }

    const products = await db
      .select()
      .from(productsTable)
      .where(inArray(productsTable.id, productIds));
    const productById = new Map(products.map((p) => [p.id, p]));
    const missing = productIds.filter((id) => !productById.has(id));
    if (missing.length > 0) {
      res.status(404).json({
        message: `Products not found: ${missing.join(", ")}`,
        code: "PRODUCT_NOT_FOUND",
      });
      return;
    }

    let totalExclCents = 0;
    let totalInclCents = 0;

    const itemsData = body.items.map((item) => {
      const product = productById.get(item.productId)!;
      const lineExclCents = multiplyMoney(item.pricePerKg, item.orderedQuantity);
      const lineVatCents = applyVat(lineExclCents, product.vatRate);
      const lineInclCents = lineExclCents + lineVatCents;
      totalExclCents += lineExclCents;
      totalInclCents += lineInclCents;
      return {
        productId: item.productId,
        productNameSnapshot: pickProductName(product, customer.preferredLanguage),
        unitType: product.unitType,
        orderedQuantity: item.orderedQuantity,
        estimatedWeightKg: item.orderedQuantity,
        pricePerKg: item.pricePerKg,
        vatRate: product.vatRate,
        estimatedLineTotalExclVat: fromCents(lineExclCents),
        itemNotes: item.itemNotes ?? null,
      };
    });

    const orderNumber = await nextOrderNumber();
    const trackingToken = randomUUID();

    const created = await db.transaction(async (tx) => {
      const [order] = await tx
        .insert(ordersTable)
        .values({
          orderNumber,
          trackingToken,
          customerId: body.customerId,
          deliveryAddressId: body.deliveryAddressId,
          requestedDeliveryDate: body.requestedDeliveryDate,
          orderNotes: body.orderNotes ?? null,
          status: "confirmed",
          estimatedTotalExclVat: fromCents(totalExclCents),
          estimatedTotalInclVat: fromCents(totalInclCents),
        })
        .returning();
      if (!order) throw new Error("Failed to create order");

      const items = await tx
        .insert(orderItemsTable)
        .values(itemsData.map((d) => ({ ...d, orderId: order.id })))
        .returning();

      await tx.insert(orderStatusHistoryTable).values({
        orderId: order.id,
        fromStatus: null,
        toStatus: "confirmed",
        note: "Order created",
      });

      return { order, items };
    });

    const [address] = await db
      .select({ city: addressesTable.city })
      .from(addressesTable)
      .where(eq(addressesTable.id, body.deliveryAddressId));

    res.status(201).json({
      ...created.order,
      customerName: customer.companyName,
      deliveryCity: address?.city ?? null,
      items: created.items,
    });
  } catch (e) { next(e); }
});

router.put("/orders/:id/status", async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (id == null) { res.status(404).json({ message: "Not found" }); return; }
    const body = UpdateOrderStatusBody.parse(req.body);

    const [existing] = await db.select().from(ordersTable).where(eq(ordersTable.id, id));
    if (!existing) { res.status(404).json({ message: "Not found" }); return; }

    if (!isOrderStatus(body.status)) {
      res.status(400).json({ message: `Unknown status: ${body.status}`, code: "UNKNOWN_STATUS" });
      return;
    }
    if (!isOrderStatus(existing.status)) {
      res.status(500).json({ message: `Order has invalid status: ${existing.status}` });
      return;
    }

    const from = existing.status as OrderStatus;
    const to = body.status as OrderStatus;
    if (!canTransition(from, to)) {
      res.status(409).json({
        message: `Illegal status transition: ${from} → ${to}`,
        code: "ILLEGAL_TRANSITION",
      });
      return;
    }

    const updated = await db.transaction(async (tx) => {
      const [row] = await tx
        .update(ordersTable)
        .set({ status: to })
        .where(eq(ordersTable.id, id))
        .returning();
      await tx.insert(orderStatusHistoryTable).values({
        orderId: id,
        fromStatus: from,
        toStatus: to,
        note: body.note ?? null,
      });
      return row;
    });

    const [customer] = await db.select({ companyName: customersTable.companyName }).from(customersTable).where(eq(customersTable.id, existing.customerId));
    const [address] = await db.select({ city: addressesTable.city }).from(addressesTable).where(eq(addressesTable.id, existing.deliveryAddressId));

    res.json({ ...updated, customerName: customer?.companyName ?? "", deliveryCity: address?.city ?? null });
  } catch (e) { next(e); }
});

router.delete("/orders/:id", async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (id == null) { res.status(404).json({ message: "Not found" }); return; }
    const [existing] = await db.select().from(ordersTable).where(eq(ordersTable.id, id));
    if (!existing) { res.status(404).json({ message: "Not found" }); return; }

    if (isUndeletable(existing.status)) {
      res.status(409).json({
        message: `Cannot delete order with status: ${existing.status}`,
        code: "ORDER_LOCKED",
      });
      return;
    }

    await db.transaction(async (tx) => {
      await tx.delete(orderItemsTable).where(eq(orderItemsTable.orderId, id));
      await tx.delete(orderStatusHistoryTable).where(eq(orderStatusHistoryTable.orderId, id));
      await tx.delete(ordersTable).where(eq(ordersTable.id, id));
    });

    res.status(204).end();
  } catch (e) { next(e); }
});

router.get("/customers/:id/prices", async (req, res, next) => {
  try {
    const customerId = parseId(req.params.id);
    if (customerId == null) { res.status(404).json({ message: "Not found" }); return; }
    const rows = await db
      .select({
        id: customerPricesTable.id,
        customerId: customerPricesTable.customerId,
        productId: customerPricesTable.productId,
        productSku: productsTable.sku,
        productNameNl: productsTable.nameNl,
        productNameFr: productsTable.nameFr,
        productNameEn: productsTable.nameEn,
        catalogPrice: productsTable.pricePerKg,
        pricePerKg: customerPricesTable.pricePerKg,
        notes: customerPricesTable.notes,
      })
      .from(customerPricesTable)
      .innerJoin(productsTable, eq(customerPricesTable.productId, productsTable.id))
      .where(eq(customerPricesTable.customerId, customerId))
      .orderBy(asc(productsTable.nameNl));
    res.json(rows);
  } catch (e) { next(e); }
});

router.put("/customers/:id/prices", async (req, res, next) => {
  try {
    const customerId = parseId(req.params.id);
    if (customerId == null) { res.status(404).json({ message: "Not found" }); return; }
    const body = req.body as { prices: { productId: number; pricePerKg: string; notes?: string | null }[] };

    await db.transaction(async (tx) => {
      await tx.delete(customerPricesTable).where(eq(customerPricesTable.customerId, customerId));
      if (body.prices && body.prices.length > 0) {
        await tx.insert(customerPricesTable).values(
          body.prices.map((p) => ({
            customerId,
            productId: p.productId,
            pricePerKg: p.pricePerKg,
            notes: p.notes ?? null,
          })),
        );
      }
    });

    const rows = await db
      .select({
        id: customerPricesTable.id,
        customerId: customerPricesTable.customerId,
        productId: customerPricesTable.productId,
        productSku: productsTable.sku,
        productNameNl: productsTable.nameNl,
        productNameFr: productsTable.nameFr,
        productNameEn: productsTable.nameEn,
        catalogPrice: productsTable.pricePerKg,
        pricePerKg: customerPricesTable.pricePerKg,
        notes: customerPricesTable.notes,
      })
      .from(customerPricesTable)
      .innerJoin(productsTable, eq(customerPricesTable.productId, productsTable.id))
      .where(eq(customerPricesTable.customerId, customerId))
      .orderBy(asc(productsTable.nameNl));
    res.json(rows);
  } catch (e) { next(e); }
});

export default router;
