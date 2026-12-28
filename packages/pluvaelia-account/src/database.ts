import pg from 'pg';

/** The one thing that is asked of the database, so that a test can bring its own. */
export interface Database {
  query: <Row>(text: string, values?: unknown[]) => Promise<{ rows: Row[] }>;
}

/* One statement, so it is done as a whole. The lock is for two functions that start at once. */
const tables = `do $$ begin
  perform pg_advisory_xact_lock(7588235);
  create table if not exists account (
    id uuid primary key default gen_random_uuid(),
    google_id text not null unique,
    email text not null,
    name text not null,
    created_at timestamptz not null default now()
  );
  create table if not exists session (
    token_hash bytea primary key,
    account_id uuid not null references account on delete cascade,
    expires_at timestamptz not null
  );
  create index if not exists session_account on session (account_id);
  create table if not exists diagram (
    id uuid primary key default gen_random_uuid(),
    account_id uuid not null references account on delete cascade,
    title text not null,
    code text not null,
    revision integer not null default 1,
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
  );
  create index if not exists diagram_account on diagram (account_id, updated_at desc);
  create table if not exists diagram_version (
    diagram_id uuid not null references diagram on delete cascade,
    revision integer not null,
    code text not null,
    written_at timestamptz not null,
    kept_at timestamptz not null default now(),
    primary key (diagram_id, revision)
  );
  create table if not exists chat_message (
    id bigint generated always as identity primary key,
    diagram_id uuid not null references diagram on delete cascade,
    role text not null,
    words text not null,
    item text not null,
    code text,
    written_at timestamptz not null default now()
  );
  create index if not exists chat_message_diagram on chat_message (diagram_id, id);
  create table if not exists ai_use (
    account_id uuid not null references account on delete cascade,
    day date not null,
    count integer not null,
    primary key (account_id, day)
  );
  create index if not exists ai_use_day on ai_use (day);
end $$`;

export const createTables = (database: Database) => database.query(tables);

export function openDatabase(connectionString: string): Database {
  const pool = new pg.Pool({
    connectionString,
    // A function answers few requests at once, and the free plan of a database has few connections.
    max: 3,
    idleTimeoutMillis: 5000,
    connectionTimeoutMillis: 10_000,
  });
  // A connection that the database closes while it rests must not end the process.
  pool.on('error', (error) => console.error('Database connection:', error.message));
  return {
    query: async <Row>(text: string, values?: unknown[]) => {
      const { rows } = await pool.query(text, values);
      return { rows: rows as Row[] };
    },
  };
}
