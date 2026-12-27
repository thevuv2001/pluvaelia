export interface AccountConfig {
  databaseUrl: string;
  googleId: string;
  googleSecret: string;
}

/** The settings, or nothing when one is missing: Studio then works without accounts. */
export function readAccountConfig(env = process.env): AccountConfig | undefined {
  const { DATABASE_URL, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET } = env;
  if (!DATABASE_URL || !GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET) return undefined;
  return {
    databaseUrl: DATABASE_URL,
    googleId: GOOGLE_CLIENT_ID,
    googleSecret: GOOGLE_CLIENT_SECRET,
  };
}
