import "server-only";
import postgres from "postgres";
import { get, put } from "@vercel/blob";

// Storage: hosted Postgres when POSTGRES_URL / DATABASE_URL is set (Supabase/Neon),
// otherwise a private Vercel Blob store. Same interface either way.

// Supabase URLs carry extra query params (e.g. supa=..., sslmode) that the driver would forward
// to the server as runtime settings; strip them and set SSL explicitly instead.
const PG_URL = (process.env.POSTGRES_URL || process.env.DATABASE_URL || "").split("?")[0];

type Sql = ReturnType<typeof postgres>;
let sqlClient: Sql | null = null;
let schemaReady: Promise<void> | null = null;

function sql(): Sql {
  if (!sqlClient) {
    sqlClient = postgres(PG_URL, { ssl: "require", prepare: false, max: 3, idle_timeout: 20 });
  }
  return sqlClient;
}

async function ensureSchema() {
  if (!schemaReady) {
    schemaReady = (async () => {
      const s = sql();
      await s`create table if not exists tutor_users (
        id text primary key,
        email text unique not null,
        password_hash text not null,
        name text not null default '',
        created_at timestamptz not null default now()
      )`;
      await s`create table if not exists tutor_state (
        user_id text primary key,
        data jsonb not null,
        updated_at timestamptz not null default now()
      )`;
      await s`create table if not exists tutor_kv (
        key text primary key,
        value jsonb not null,
        updated_at timestamptz not null default now()
      )`;
    })();
  }
  return schemaReady;
}

export const storageBackend = () => (PG_URL ? "postgres" : "blob");

// If the app ran on Blob before Postgres was connected, copy records over lazily the first time they are read.
const HAS_BLOB = !!process.env.BLOB_READ_WRITE_TOKEN;

export type UserRow = { id: string; email: string; password_hash: string; name: string };

async function blobGetJson<T>(path: string): Promise<T | null> {
  try {
    const r = await get(path, { access: "private", useCache: false });
    if (!r || r.statusCode !== 200 || !r.stream) return null;
    const text = await new Response(r.stream).text();
    return JSON.parse(text) as T;
  } catch (e: unknown) {
    const msg = String((e as Error)?.message || e);
    if (/not.?found|404/i.test(msg)) return null;
    throw e;
  }
}

async function blobPutJson(path: string, value: unknown) {
  await put(path, JSON.stringify(value), {
    access: "private",
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: "application/json",
    cacheControlMaxAge: 60,
  });
}

const emailKey = (email: string) => Buffer.from(email.toLowerCase()).toString("base64url");

export async function findUserByEmail(email: string): Promise<UserRow | null> {
  if (PG_URL) {
    await ensureSchema();
    const rows = await sql()<UserRow[]>`select id, email, password_hash, name from tutor_users where email = ${email.toLowerCase()}`;
    if (rows[0]) return rows[0];
    if (!HAS_BLOB) return null;
    const old = await blobGetJson<UserRow>(`users/${emailKey(email)}.json`).catch(() => null);
    if (!old) return null;
    await sql()`insert into tutor_users (id, email, password_hash, name) values (${old.id}, ${old.email.toLowerCase()}, ${old.password_hash}, ${old.name}) on conflict do nothing`;
    return old;
  }
  return blobGetJson<UserRow>(`users/${emailKey(email)}.json`);
}

export async function createUser(u: UserRow) {
  if (PG_URL) {
    await ensureSchema();
    await sql()`insert into tutor_users (id, email, password_hash, name) values (${u.id}, ${u.email.toLowerCase()}, ${u.password_hash}, ${u.name})`;
    return;
  }
  await blobPutJson(`users/${emailKey(u.email)}.json`, { ...u, email: u.email.toLowerCase() });
}

export async function countUsers(): Promise<number> {
  if (PG_URL) {
    await ensureSchema();
    const r = await sql()<{ n: number }[]>`select count(*)::int as n from tutor_users`;
    const n = r[0]?.n ?? 0;
    if (n > 0 || !HAS_BLOB) return n;
    const meta = await blobGetJson<{ n: number }>(`meta/users.json`).catch(() => null);
    return meta?.n ?? 0;
  }
  const meta = await blobGetJson<{ n: number }>(`meta/users.json`);
  return meta?.n ?? 0;
}

export async function bumpUserCount() {
  if (PG_URL) return;
  const n = await countUsers();
  await blobPutJson(`meta/users.json`, { n: n + 1 });
}

export async function loadStateRaw<T>(userId: string): Promise<T | null> {
  if (PG_URL) {
    await ensureSchema();
    const rows = await sql()<{ data: T }[]>`select data from tutor_state where user_id = ${userId}`;
    if (rows[0]) return rows[0].data;
    if (!HAS_BLOB) return null;
    const old = await blobGetJson<T>(`state/${userId}.json`).catch(() => null);
    if (old) await saveStateRaw(userId, old);
    return old;
  }
  return blobGetJson<T>(`state/${userId}.json`);
}

export async function saveStateRaw(userId: string, data: unknown) {
  if (PG_URL) {
    await ensureSchema();
    await sql()`insert into tutor_state (user_id, data, updated_at) values (${userId}, ${sql().json(data as never)}, now())
      on conflict (user_id) do update set data = excluded.data, updated_at = now()`;
    return;
  }
  await blobPutJson(`state/${userId}.json`, data);
}

export async function kvGet<T>(key: string): Promise<T | null> {
  if (PG_URL) {
    await ensureSchema();
    const rows = await sql()<{ value: T }[]>`select value from tutor_kv where key = ${key}`;
    if (rows[0]) return rows[0].value;
    if (!HAS_BLOB) return null;
    const old = await blobGetJson<T>(`kv/${key}.json`).catch(() => null);
    if (old) await kvSet(key, old);
    return old;
  }
  return blobGetJson<T>(`kv/${key}.json`);
}

export async function kvSet(key: string, value: unknown) {
  if (PG_URL) {
    await ensureSchema();
    await sql()`insert into tutor_kv (key, value, updated_at) values (${key}, ${sql().json(value as never)}, now())
      on conflict (key) do update set value = excluded.value, updated_at = now()`;
    return;
  }
  await blobPutJson(`kv/${key}.json`, value);
}
