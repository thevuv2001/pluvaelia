/** Google counts the requests of a day for each model, so the second one goes on when the first is used up. */
const models = 'gemini-3.5-flash-lite, gemini-3.1-flash-lite';

export interface AccountConfig {
  databaseUrl: string;
  googleId: string;
  googleSecret: string;
}

/** The AI that draws from words, when there is a key for it. */
export function readAiConfig(env = process.env) {
  const { GEMINI_API_KEY, PLUVAELIA_AI_MODEL } = env;
  if (!GEMINI_API_KEY) return undefined;
  const names = (PLUVAELIA_AI_MODEL || models).split(',').map((name) => name.trim());
  return { key: GEMINI_API_KEY, models: names.filter(Boolean) };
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
