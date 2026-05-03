import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import {
  customersTable,
  addressesTable,
  customerContactsTable,
} from "@workspace/db";
import { and, asc, eq, ilike, or, sql } from "drizzle-orm";
import {
  CreateCustomerBody,
  UpdateCustomerBody,
  CreateCustomerAddressBody,
  UpdateAddressBody,
  CreateCustomerContactBody,
  UpdateContactBody,
  ListCustomersQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

function parseId(value: string): number | null {
  const n = Number.parseInt(value, 10);
  return Number.isInteger(n) && n > 0 ? n : null;
}

router.get("/customers", async (req, res, next) => {
  try {
    const params = ListCustomersQueryParams.parse(req.query);
    const filters = [];
    if (params.q) {
      const term = `%${params.q}%`;
      filters.push(
        or(
          ilike(customersTable.companyName, term),
          ilike(customersTable.email, term),
          ilike(customersTable.vatNumber, term),
          ilike(customersTable.phone, term),
        ),
      );
    }
    if (params.language) {
      filters.push(eq(customersTable.preferredLanguage, params.language));
    }
    if (typeof params.active === "boolean") {
      filters.push(eq(customersTable.active, params.active));
    }

    const rows = await db
      .select({
        id: customersTable.id,
        companyName: customersTable.companyName,
        vatNumber: customersTable.vatNumber,
        email: customersTable.email,
        phone: customersTable.phone,
        preferredLanguage: customersTable.preferredLanguage,
        paymentTerms: customersTable.paymentTerms,
        defaultDeliveryDays: customersTable.defaultDeliveryDays,
        active: customersTable.active,
        primaryCity: sql<string | null>`(
          SELECT city FROM addresses
          WHERE customer_id = ${customersTable.id}
            AND kind = 'delivery'
          ORDER BY is_default DESC, id ASC
          LIMIT 1
        )`,
        addressCount: sql<number>`(
          SELECT count(*)::int FROM addresses
          WHERE customer_id = ${customersTable.id}
        )`,
        contactCount: sql<number>`(
          SELECT count(*)::int FROM customer_contacts
          WHERE customer_id = ${customersTable.id}
        )`,
      })
      .from(customersTable)
      .where(filters.length ? and(...filters) : undefined)
      .orderBy(asc(customersTable.companyName));
    res.json(rows);
  } catch (e) {
    next(e);
  }
});

async function loadCustomerDetail(id: number) {
  const [customer] = await db
    .select()
    .from(customersTable)
    .where(eq(customersTable.id, id));
  if (!customer) return null;
  const addresses = await db
    .select()
    .from(addressesTable)
    .where(eq(addressesTable.customerId, id))
    .orderBy(asc(addressesTable.kind), asc(addressesTable.id));
  const contacts = await db
    .select()
    .from(customerContactsTable)
    .where(eq(customerContactsTable.customerId, id))
    .orderBy(asc(customerContactsTable.id));
  return { ...customer, addresses, contacts };
}

router.get("/customers/:id", async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (id == null) { res.status(404).json({ message: "Not found" }); return; }
    const detail = await loadCustomerDetail(id);
    if (!detail) { res.status(404).json({ message: "Not found" }); return; }
    res.json(detail);
  } catch (e) {
    next(e);
  }
});

router.post("/customers", async (req, res, next) => {
  try {
    const body = CreateCustomerBody.parse(req.body);
    const [created] = await db
      .insert(customersTable)
      .values({
        companyName: body.companyName,
        vatNumber: body.vatNumber ?? null,
        email: body.email ?? null,
        phone: body.phone ?? null,
        preferredLanguage: body.preferredLanguage,
        paymentTerms: body.paymentTerms ?? null,
        internalNotes: body.internalNotes ?? null,
        defaultDeliveryDays: body.defaultDeliveryDays ?? null,
        active: body.active ?? true,
      })
      .returning();
    const detail = await loadCustomerDetail(created.id);
    res.status(201).json(detail);
  } catch (e) {
    next(e);
  }
});

router.put("/customers/:id", async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (id == null) { res.status(404).json({ message: "Not found" }); return; }
    const body = UpdateCustomerBody.parse(req.body);
    const [updated] = await db
      .update(customersTable)
      .set({
        companyName: body.companyName,
        vatNumber: body.vatNumber ?? null,
        email: body.email ?? null,
        phone: body.phone ?? null,
        preferredLanguage: body.preferredLanguage,
        paymentTerms: body.paymentTerms ?? null,
        internalNotes: body.internalNotes ?? null,
        defaultDeliveryDays: body.defaultDeliveryDays ?? null,
        active: body.active ?? true,
      })
      .where(eq(customersTable.id, id))
      .returning();
    if (!updated) { res.status(404).json({ message: "Not found" }); return; }
    const detail = await loadCustomerDetail(id);
    res.json(detail);
  } catch (e) {
    next(e);
  }
});

router.delete("/customers/:id", async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (id == null) { res.status(404).json({ message: "Not found" }); return; }
    const result = await db
      .delete(customersTable)
      .where(eq(customersTable.id, id))
      .returning({ id: customersTable.id });
    if (result.length === 0)
      res.status(404).json({ message: "Not found" }); return;
    res.status(204).end();
  } catch (e) {
    next(e);
  }
});

router.post("/customers/:id/addresses", async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (id == null) { res.status(404).json({ message: "Not found" }); return; }
    const body = CreateCustomerAddressBody.parse(req.body);
    const [created] = await db
      .insert(addressesTable)
      .values({
        customerId: id,
        label: body.label ?? null,
        kind: body.kind,
        line1: body.line1,
        line2: body.line2 ?? null,
        postalCode: body.postalCode,
        city: body.city,
        country: body.country ?? "BE",
        isDefault: body.isDefault ?? false,
      })
      .returning();
    res.status(201).json(created);
  } catch (e) {
    next(e);
  }
});

router.put("/addresses/:id", async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (id == null) { res.status(404).json({ message: "Not found" }); return; }
    const body = UpdateAddressBody.parse(req.body);
    const [updated] = await db
      .update(addressesTable)
      .set({
        label: body.label ?? null,
        kind: body.kind,
        line1: body.line1,
        line2: body.line2 ?? null,
        postalCode: body.postalCode,
        city: body.city,
        country: body.country ?? "BE",
        isDefault: body.isDefault ?? false,
      })
      .where(eq(addressesTable.id, id))
      .returning();
    if (!updated) { res.status(404).json({ message: "Not found" }); return; }
    res.json(updated);
  } catch (e) {
    next(e);
  }
});

router.delete("/addresses/:id", async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (id == null) { res.status(404).json({ message: "Not found" }); return; }
    await db.delete(addressesTable).where(eq(addressesTable.id, id));
    res.status(204).end();
  } catch (e) {
    next(e);
  }
});

router.post("/customers/:id/contacts", async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (id == null) { res.status(404).json({ message: "Not found" }); return; }
    const body = CreateCustomerContactBody.parse(req.body);
    const [created] = await db
      .insert(customerContactsTable)
      .values({
        customerId: id,
        name: body.name,
        role: body.role ?? null,
        email: body.email ?? null,
        phone: body.phone ?? null,
        isMain: body.isMain ?? false,
      })
      .returning();
    res.status(201).json(created);
  } catch (e) {
    next(e);
  }
});

router.put("/contacts/:id", async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (id == null) { res.status(404).json({ message: "Not found" }); return; }
    const body = UpdateContactBody.parse(req.body);
    const [updated] = await db
      .update(customerContactsTable)
      .set({
        name: body.name,
        role: body.role ?? null,
        email: body.email ?? null,
        phone: body.phone ?? null,
        isMain: body.isMain ?? false,
      })
      .where(eq(customerContactsTable.id, id))
      .returning();
    if (!updated) { res.status(404).json({ message: "Not found" }); return; }
    res.json(updated);
  } catch (e) {
    next(e);
  }
});

router.delete("/contacts/:id", async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (id == null) { res.status(404).json({ message: "Not found" }); return; }
    await db
      .delete(customerContactsTable)
      .where(eq(customerContactsTable.id, id));
    res.status(204).end();
  } catch (e) {
    next(e);
  }
});

export default router;
