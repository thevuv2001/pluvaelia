export interface AccountConfig {
  databaseUrl: string;
  googleId: string;
  googleSecret: string;
}

/** The AI that draws from words, when there is a key for it. */
export function readAiConfig(env = process.env) {
  const { GEMINI_API_KEY, PLUVAELIA_AI_MODEL } = env;
  if (!GEMINI_API_KEY) return undefined;
  return { key: GEMINI_API_KEY, model: PLUVAELIA_AI_MODEL || 'gemini-3.5-flash-lite' };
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
