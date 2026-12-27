import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

const globalDb = globalThis as unknown as { tqPool?: Pool };

export function pool() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set. Copy .env.example to .env.");
  if (!globalDb.tqPool) {
    globalDb.tqPool = new Pool({ connectionString: url, max: 5 });
    // An idle connection can drop when the database restarts. The pool opens a new one on the next query.
    globalDb.tqPool.on("error", (e) => console.error("Database connection lost:", e.message));
  }
  return globalDb.tqPool;
}

let instance: NodePgDatabase<typeof schema> | undefined;
export function db() {
  return (instance ??= drizzle(pool(), { schema, casing: "snake_case" }));
}
