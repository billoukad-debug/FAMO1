import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { ordersTable, orderItemsTable, customersTable, addressesTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

router.get("/tracking/:token", async (req, res, next) => {
  try {
    const { token } = req.params;
    const [order] = await db
      .select({
        id: ordersTable.id,
        orderNumber: ordersTable.orderNumber,
        status: ordersTable.status,
        requestedDeliveryDate: ordersTable.requestedDeliveryDate,
        customerId: ordersTable.customerId,
        deliveryAddressId: ordersTable.deliveryAddressId,
      })
      .from(ordersTable)
      .where(eq(ordersTable.trackingToken, token));

    if (!order) { res.status(404).json({ message: "Not found" }); return; }

    const [customer] = await db
      .select({ companyName: customersTable.companyName })
      .from(customersTable)
      .where(eq(customersTable.id, order.customerId));

    const [address] = await db
      .select({ city: addressesTable.city })
      .from(addressesTable)
      .where(eq(addressesTable.id, order.deliveryAddressId));

    const orderItems = await db
      .select({
        name: orderItemsTable.productNameSnapshot,
        quantity: orderItemsTable.orderedQuantity,
        unitType: orderItemsTable.unitType,
      })
      .from(orderItemsTable)
      .where(eq(orderItemsTable.orderId, order.id));

    res.json({
      orderNumber: order.orderNumber,
      status: order.status,
      requestedDeliveryDate: order.requestedDeliveryDate,
      customerName: customer?.companyName ?? "",
      deliveryCity: address?.city ?? null,
      items: orderItems.map((i) => ({
        name: i.name,
        quantity: String(i.quantity),
        unitType: i.unitType,
      })),
    });
  } catch (e) { next(e); }
});

export default router;
