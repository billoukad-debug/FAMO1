import { Router, type IRouter } from "express";
import { db, productsTable } from "@workspace/db";
import { and, asc, eq, ilike, or } from "drizzle-orm";
import {
  CreateProductBody,
  UpdateProductBody,
  ListProductsQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

function parseId(value: string): number | null {
  const n = Number.parseInt(value, 10);
  return Number.isInteger(n) && n > 0 ? n : null;
}

router.get("/products", async (req, res, next) => {
  try {
    const params = ListProductsQueryParams.parse(req.query);
    const filters = [];
    if (params.q) {
      const term = `%${params.q}%`;
      filters.push(
        or(
          ilike(productsTable.sku, term),
          ilike(productsTable.nameNl, term),
          ilike(productsTable.nameFr, term),
          ilike(productsTable.nameEn, term),
          ilike(productsTable.latinName, term),
          ilike(productsTable.origin, term),
        ),
      );
    }
    if (params.category) {
      filters.push(eq(productsTable.category, params.category));
    }
    if (typeof params.available === "boolean") {
      filters.push(eq(productsTable.available, params.available));
    }
    const rows = await db
      .select()
      .from(productsTable)
      .where(filters.length ? and(...filters) : undefined)
      .orderBy(asc(productsTable.nameNl));
    res.json(rows);
  } catch (e) {
    next(e);
  }
});

router.get("/products/:id", async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (id == null) { res.status(404).json({ message: "Not found" }); return; }
    const [row] = await db
      .select()
      .from(productsTable)
      .where(eq(productsTable.id, id));
    if (!row) { res.status(404).json({ message: "Not found" }); return; }
    res.json(row);
  } catch (e) {
    next(e);
  }
});

router.post("/products", async (req, res, next) => {
  try {
    const body = CreateProductBody.parse(req.body);
    const [created] = await db
      .insert(productsTable)
      .values({
        sku: body.sku,
        nameNl: body.nameNl,
        nameFr: body.nameFr,
        nameEn: body.nameEn,
        latinName: body.latinName ?? null,
        category: body.category ?? null,
        unitType: body.unitType,
        pricePerKg: body.pricePerKg,
        standardBoxWeightKg: body.standardBoxWeightKg ?? null,
        origin: body.origin ?? null,
        faoArea: body.faoArea ?? null,
        certifications: body.certifications ?? null,
        vatRate: body.vatRate,
        available: body.available ?? true,
        internalNotes: body.internalNotes ?? null,
      })
      .returning();
    res.status(201).json(created);
  } catch (e) {
    next(e);
  }
});

router.put("/products/:id", async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (id == null) { res.status(404).json({ message: "Not found" }); return; }
    const body = UpdateProductBody.parse(req.body);
    const [updated] = await db
      .update(productsTable)
      .set({
        sku: body.sku,
        nameNl: body.nameNl,
        nameFr: body.nameFr,
        nameEn: body.nameEn,
        latinName: body.latinName ?? null,
        category: body.category ?? null,
        unitType: body.unitType,
        pricePerKg: body.pricePerKg,
        standardBoxWeightKg: body.standardBoxWeightKg ?? null,
        origin: body.origin ?? null,
        faoArea: body.faoArea ?? null,
        certifications: body.certifications ?? null,
        vatRate: body.vatRate,
        available: body.available ?? true,
        internalNotes: body.internalNotes ?? null,
      })
      .where(eq(productsTable.id, id))
      .returning();
    if (!updated) { res.status(404).json({ message: "Not found" }); return; }
    res.json(updated);
  } catch (e) {
    next(e);
  }
});

router.delete("/products/:id", async (req, res, next) => {
  try {
    const id = parseId(req.params.id);
    if (id == null) { res.status(404).json({ message: "Not found" }); return; }
    const deleted = await db
      .delete(productsTable)
      .where(eq(productsTable.id, id))
      .returning({ id: productsTable.id });
    if (deleted.length === 0)
      res.status(404).json({ message: "Not found" }); return;
    res.status(204).end();
  } catch (e) {
    next(e);
  }
});

export default router;
