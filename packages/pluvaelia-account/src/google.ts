import { createHash, randomBytes } from 'node:crypto';
import type { AccountConfig } from './config.js';

/* https://developers.google.com/identity/openid-connect/openid-connect, the server flow. */
const signInPage = 'https://accounts.google.com/o/oauth2/v2/auth';
const tokenAddress = 'https://oauth2.googleapis.com/token';
const issuers = ['https://accounts.google.com', 'accounts.google.com'];

export interface Person {
  googleId: string;
  email: string;
  name: string;
}

const secret = () => randomBytes(32).toString('base64url');

/** What the browser keeps while the person is at Google, to prove that the answer belongs to it. */
export interface Attempt {
  state: string;
  nonce: string;
  verifier: string;
}
export const newAttempt = (): Attempt => ({
  state: secret(),
  nonce: secret(),
  verifier: secret(),
});

export function googleAddress({ googleId }: AccountConfig, attempt: Attempt, callback: string) {
  const query = new URLSearchParams({
    client_id: googleId,
    redirect_uri: callback,
    response_type: 'code',
    scope: 'openid email profile',
    state: attempt.state,
    nonce: attempt.nonce,
    code_challenge: createHash('sha256').update(attempt.verifier).digest('base64url'),
    code_challenge_method: 'S256',
    prompt: 'select_account',
  });
  return `${signInPage}?${query.toString()}`;
}

/** Trades the code that Google gave the browser for the person it stands for. */
export async function personFrom(
  config: AccountConfig,
  attempt: Attempt,
  code: string,
  callback: string,
  fetcher: typeof fetch
): Promise<Person> {
  const response = await fetcher(tokenAddress, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({
      code,
      client_id: config.googleId,
      client_secret: config.googleSecret,
      redirect_uri: callback,
      grant_type: 'authorization_code',
      code_verifier: attempt.verifier,
    }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`Google refused the sign-in with status ${response.status}`);
  const { id_token: token } = (await response.json()) as { id_token?: string };
  // The token comes from Google itself over HTTPS, so its signature needs no check of its own.
  const claims = JSON.parse(
    Buffer.from(token?.split('.')[1] ?? '', 'base64url').toString('utf8')
  ) as Record<string, unknown>;
  if (
    !issuers.includes(String(claims.iss)) ||
    claims.aud !== config.googleId ||
    claims.nonce !== attempt.nonce ||
    !(Number(claims.exp) * 1000 > Date.now()) ||
    typeof claims.sub !== 'string' ||
    !claims.sub
  ) {
    throw new Error('The answer of Google does not belong to this sign-in');
  }
  const email = typeof claims.email === 'string' ? claims.email : '';
  return {
    googleId: claims.sub,
    email,
    name: typeof claims.name === 'string' && claims.name ? claims.name : email,
  };
}
