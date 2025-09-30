import { drizzle } from 'drizzle-orm/vercel-postgres';
import { sql } from '@vercel/postgres';
import * as schema from '../../drizzle/schema';

// Ensure '@vercel/postgres' picks up a connection string even if only DATABASE_URL is set
if (!process.env.POSTGRES_URL && process.env.DATABASE_URL) {
  process.env.POSTGRES_URL = process.env.DATABASE_URL;
}

export const db = drizzle(sql, { schema });


