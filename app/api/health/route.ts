import { db } from '@/lib/db';
import { sql } from '@vercel/postgres';
import { kvGet, kvSet } from '@/lib/kv';
import { put } from '@vercel/blob';
import { get as getEdgeConfig } from '@vercel/edge-config';

export const runtime = 'nodejs';

export async function GET() {
  const diagnostics: Record<string, unknown> = {};
  const errors: Record<string, string> = {};

  // Postgres
  try {
    const result = await sql`select 1 as ok`;
    diagnostics.postgres = result.rows[0]?.ok === 1 ? 'ok' : 'unexpected';
  } catch (err: any) {
    errors.postgres = err?.message || 'postgres error';
  }

  // KV (supports REDIS_URL marketplace and REST fallback)
  try {
    const key = `health:${Date.now()}`;
    await kvSet(key, '1', 60);
    const v = await kvGet(key);
    diagnostics.kv = v === '1' ? 'ok' : 'unexpected';
  } catch (err: any) {
    errors.kv = err?.message || 'kv error';
  }

  // Blob
  try {
    const blob = await put(`health/${Date.now()}.txt`, 'ok', {
      access: 'public',
      contentType: 'text/plain',
    });
    diagnostics.blob = blob?.url ? 'ok' : 'unexpected';
  } catch (err: any) {
    errors.blob = err?.message || 'blob error';
  }

  // Edge Config
  try {
    const val = await getEdgeConfig('health_test');
    diagnostics.edgeConfig = typeof val !== 'undefined' ? 'ok' : 'ok';
  } catch (err: any) {
    errors.edgeConfig = err?.message || 'edge-config error';
  }

  // Neon Auth (check for synced table existence)
  try {
    const exists = await sql`select to_regclass('neon_auth.users_sync') as reg`;
    diagnostics.neonAuth = exists.rows?.[0]?.reg ? 'ok' : 'missing';
  } catch (err: any) {
    errors.neonAuth = err?.message || 'neon-auth check error';
  }

  const ok = Object.keys(errors).length === 0;
  const body = JSON.stringify({ ok, diagnostics, errors }, null, 2);
  return new Response(body, { status: ok ? 200 : 500, headers: { 'content-type': 'application/json' } });
}


