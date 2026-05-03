import { sql } from "drizzle-orm";
import { db } from "@workspace/db";

const SEQ_NAME_RE = /^[a-z][a-z0-9_]{0,62}$/;

async function nextValSafe(seqName: string): Promise<number> {
  if (!SEQ_NAME_RE.test(seqName)) {
    throw new Error(`Invalid sequence name: ${seqName}`);
  }
  // Idempotent create + nextval. Guarded by regex above so raw is safe.
  await db.execute(sql.raw(`CREATE SEQUENCE IF NOT EXISTS ${seqName} START 1`));
  const result = await db.execute<{ nextval: string }>(
    sql.raw(`SELECT nextval('${seqName}') AS nextval`),
  );
  const row = (result as unknown as { rows?: { nextval: string }[] }).rows?.[0]
    ?? (Array.isArray(result) ? (result as { nextval: string }[])[0] : undefined);
  const seq = row?.nextval;
  if (seq == null) throw new Error(`Failed to read nextval for ${seqName}`);
  const n = Number.parseInt(String(seq), 10);
  if (!Number.isFinite(n) || n <= 0) {
    throw new Error(`Invalid nextval ${seq} for ${seqName}`);
  }
  return n;
}

export async function nextOrderNumber(now: Date = new Date()): Promise<string> {
  const year = now.getUTCFullYear();
  const seq = await nextValSafe(`order_seq_${year}`);
  return `ORD-${year}-${String(seq).padStart(4, "0")}`;
}

export async function nextInvoiceNumber(now: Date = new Date()): Promise<string> {
  const year = now.getUTCFullYear();
  const seq = await nextValSafe(`invoice_seq_${year}`);
  return `INV-${year}-${String(seq).padStart(4, "0")}`;
}
