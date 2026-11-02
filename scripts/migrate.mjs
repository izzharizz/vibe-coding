import nextEnv from "@next/env";
import pg from "pg";
import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";

nextEnv.loadEnvConfig(process.cwd());
const url = process.env.DATABASE_URL_UNPOOLED;
if (!url) throw new Error("DATABASE_URL_UNPOOLED is required. Run neon deploy first.");
const pool = new pg.Pool({ connectionString: url, max: 1, connectionTimeoutMillis: 15000 });
try {
  await migrate(drizzle(pool), { migrationsFolder: "drizzle" });
  console.log("PASS: Clarity database migrations applied.");
} finally { await pool.end(); }
