import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

const globalForDb = globalThis as unknown as {
  conn: postgres.Sql | undefined;
};

function getConnection() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL environment variable is not set");
  }
  if (!globalForDb.conn) {
    globalForDb.conn = postgres(connectionString, {
      prepare: false, // Required for PgBouncer / Neon / Supabase transaction pooling on Vercel
    });
  }
  return globalForDb.conn;
}

export function getDb() {
  return drizzle(getConnection(), { schema });
}
