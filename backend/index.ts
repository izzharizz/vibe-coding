import { timingSafeEqual, randomUUID } from "node:crypto";
import { Pool } from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { and, eq, desc } from "drizzle-orm";
import { attachDatabasePool } from "@neon/functions";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { S3Client, PutObjectCommand, GetObjectCommand, DeleteObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { expenses, loans, uploads } from "./schema";
import { validateExpense, validateLoan } from "../lib/validation";

const pool = new Pool({ connectionString: process.env.DATABASE_URL, max: 5, connectionTimeoutMillis: 15000 });
attachDatabasePool(pool);
const db = drizzle(pool);
const jwks = createRemoteJWKSet(new URL(process.env.NEON_AUTH_JWKS_URL!));
const issuer = new URL(process.env.NEON_AUTH_BASE_URL!).origin;
const s3 = new S3Client({ forcePathStyle: true });
const bucket = "assets";
const secret = process.env.ORIGIN_SECRET;
if (!secret) throw new Error("ORIGIN_SECRET is required.");
const expected = Buffer.from(secret);
const json = (body: unknown, status = 200) => Response.json(body, { status, headers: { "Cache-Control": "no-store" } });
const mimeTypes: Record<string, string> = { pdf: "application/pdf", csv: "text/csv", xls: "application/vnd.ms-excel", xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp" };

async function userId(request: Request) {
  const supplied = Buffer.from(request.headers.get("x-secret") || "");
  if (supplied.length !== expected.length || !timingSafeEqual(supplied, expected)) return null;
  try {
    const bearer = request.headers.get("authorization") || "";
    if (!bearer.startsWith("Bearer ")) return null;
    const { payload } = await jwtVerify(bearer.slice(7), jwks, { issuer, audience: issuer, algorithms: ["EdDSA"] });
    return payload.sub || null;
  } catch { return null; }
}

export default {
  async fetch(request: Request): Promise<Response> {
    const owner = await userId(request);
    if (!owner) return json({ error: "Unauthorized" }, 401);
    const url = new URL(request.url);
    const [, resource, rawId] = url.pathname.split("/");
    const id = Number(rawId);
    try {
      if (request.method !== "GET" && request.method !== "DELETE" && Number(request.headers.get("content-length")) > (resource === "uploads" ? 11 * 1024 * 1024 : 100000)) return json({ error: "Request too large." }, 413);
      if (resource === "expenses") {
        if (request.method === "GET") {
          const rows = await db.select({ id: expenses.id, description: expenses.description, amount: expenses.amount, date: expenses.date, category: expenses.category, source: expenses.source }).from(expenses).where(eq(expenses.userId, owner)).orderBy(desc(expenses.date), desc(expenses.id));
          return json({ entries: rows.map(row => ({ ...row, amount: Number(row.amount) })) });
        }
        if (request.method === "POST" && !rawId) {
          const body = await request.json();
          if (!Array.isArray(body.entries) || body.entries.length < 1 || body.entries.length > 50) return json({ error: "Submit between 1 and 50 expenses." }, 400);
          const values = body.entries.map((entry: unknown) => ({ ...validateExpense(entry), userId: owner }));
          const rows = await db.insert(expenses).values(values.map((row: ReturnType<typeof validateExpense> & { userId: string }) => ({ ...row, amount: String(row.amount) }))).returning();
          return json({ entries: rows.map(({ userId: _owner, createdAt: _created, ...row }) => ({ ...row, amount: Number(row.amount) })) }, 201);
        }
        if (!Number.isSafeInteger(id) || id <= 0) return json({ error: "Invalid expense ID." }, 400);
        if (request.method === "PUT") {
          const value = validateExpense(await request.json());
          const [row] = await db.update(expenses).set({ ...value, amount: String(value.amount) }).where(and(eq(expenses.id,id), eq(expenses.userId,owner))).returning();
          return row ? json({ entry: { id: row.id, ...value } }) : json({ error: "Expense not found." }, 404);
        }
        if (request.method === "DELETE") {
          const rows = await db.delete(expenses).where(and(eq(expenses.id,id), eq(expenses.userId,owner))).returning({ id: expenses.id });
          return rows.length ? json({ ok: true }) : json({ error: "Expense not found." }, 404);
        }
      }
      if (resource === "loans") {
        if (request.method === "GET") return json({ loans: await db.select({ id: loans.id, form: loans.form }).from(loans).where(eq(loans.userId,owner)).orderBy(desc(loans.id)) });
        if (request.method === "POST" && !rawId) {
          const form = validateLoan(await request.json());
          const [row] = await db.insert(loans).values({ userId: owner, form }).returning({ id: loans.id, form: loans.form });
          return json({ loan: row }, 201);
        }
        if (!Number.isSafeInteger(id) || id <= 0) return json({ error: "Invalid loan ID." }, 400);
        if (request.method === "PUT") {
          const form = validateLoan(await request.json());
          const [row] = await db.update(loans).set({ form }).where(and(eq(loans.id,id), eq(loans.userId,owner))).returning({ id: loans.id, form: loans.form });
          return row ? json({ loan: row }) : json({ error: "Loan not found." }, 404);
        }
        if (request.method === "DELETE") {
          const rows = await db.delete(loans).where(and(eq(loans.id,id), eq(loans.userId,owner))).returning({ id: loans.id });
          return rows.length ? json({ ok: true }) : json({ error: "Loan not found." }, 404);
        }
      }
      if (resource === "uploads") {
        if (request.method === "GET" && !rawId) return json({ uploads: await db.select({ id: uploads.id, name: uploads.name, size: uploads.size, createdAt: uploads.createdAt }).from(uploads).where(eq(uploads.userId,owner)).orderBy(desc(uploads.createdAt)) });
        if (request.method === "POST" && !rawId) {
          const form = await request.formData();
          const file = form.get("file");
          if (!(file instanceof File) || !file.size || file.size > 10*1024*1024) return json({ error: "Choose a file between 1 byte and 10 MB." }, 400);
          const extension = file.name.split(".").pop()?.toLowerCase() || "";
          const contentType = mimeTypes[extension];
          if (!contentType) return json({ error: "Unsupported file type." }, 400);
          const uploadId = randomUUID();
          const key = `${owner}/${uploadId}.${extension}`;
          await s3.send(new PutObjectCommand({ Bucket: bucket, Key: key, Body: new Uint8Array(await file.arrayBuffer()), ContentType: contentType, CacheControl: "private, no-store" }));
          try {
            await db.insert(uploads).values({ id: uploadId, userId: owner, key, name: file.name.slice(0,255), contentType, size: file.size });
          } catch (error) {
            await s3.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
            throw error;
          }
          return json({ upload: { id: uploadId, name: file.name, size: file.size } }, 201);
        }
        if (!rawId || !/^[a-f0-9-]{36}$/.test(rawId)) return json({ error: "Invalid file ID." }, 400);
        const [upload] = await db.select().from(uploads).where(and(eq(uploads.id,rawId), eq(uploads.userId,owner)));
        if (!upload) return json({ error: "File not found." }, 404);
        if (request.method === "GET") return json({ url: await getSignedUrl(s3, new GetObjectCommand({ Bucket: bucket, Key: upload.key, ResponseContentDisposition: "attachment" }), { expiresIn: 60 }) });
        if (request.method === "DELETE") {
          await s3.send(new DeleteObjectCommand({ Bucket: bucket, Key: upload.key }));
          await db.delete(uploads).where(and(eq(uploads.id,rawId), eq(uploads.userId,owner)));
          return json({ ok: true });
        }
      }
      return json({ error: "Not found." }, 404);
    } catch (error) {
      if (error instanceof SyntaxError) return json({ error: "Invalid JSON." }, 400);
      // Database and infrastructure errors must not disclose credentials or query details.
      const message = error instanceof Error ? error.message : "";
      if (/^(Invalid |Enter |Choose |Description |Check |Non-EMI |Use rupee |Complete |Principal |Tenure |Payments |The monthly payment |This payment |Check the fee)/.test(message)) return json({ error: message }, 400);
      console.error("Backend request failed", { resource, method: request.method, errorType: error instanceof Error ? error.name : "Unknown" });
      return json({ error: "The backend request failed. Please try again." }, 502);
    }
  },
};
