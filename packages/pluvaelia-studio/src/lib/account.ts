import { root } from '@/lib/route';

const base = `${root}api/account`;
export const signInAddress = `${base}/sign-in`;

export interface Account {
  id: string;
  name: string;
  email: string;
}
export interface DiagramText {
  title: string;
  code: string;
}
export interface SavedDiagram extends DiagramText {
  id: string;
  revision: number;
  updatedAt: string;
}
/** A diagram in the list, with the first lines of its code. */
export type DiagramEntry = Omit<SavedDiagram, 'code'> & { start: string };
export interface DiagramVersion {
  revision: number;
  code: string;
  writtenAt: string;
}

/** What the AI on this site allows a person in a day. */
export interface AiMessages {
  limit: number;
  left: number;
}
export interface ChatMessage {
  id: string;
  role: 'person' | 'ai';
  words: string;
  /** The thing in the drawing that the message is about. */
  item: string;
  /** The diagram at this point, when it was another one than before. */
  code: string | null;
}
export interface ChatAnswer {
  messages: ChatMessage[];
  /** What is saved now. Left out when the answer changed nothing, or could not be saved. */
  diagram?: SavedDiagram;
  left: number;
}

/** Longer code is not sent; the server refuses it too. */
export const longestCode = 100_000;

/** Why the account did not answer. `unreachable` stands for no answer, or one that is no JSON. */
export class AccountError extends Error {
  constructor(
    readonly code: string,
    /** What is saved now, when another device was faster. */
    readonly diagram?: SavedDiagram
  ) {
    super(code);
  }
}

async function call<T>(method: string, path: string, body?: object, wait = 20_000): Promise<T> {
  let response: Response;
  let value: T & { code?: string; diagram?: SavedDiagram };
  try {
    response = await fetch(base + path, {
      method,
      headers: body && { 'Content-Type': 'application/json' },
      body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(wait),
    });
    value = await response.json();
  } catch {
    throw new AccountError('unreachable');
  }
  if (!response.ok) throw new AccountError(value.code ?? 'unreachable', value.diagram);
  return value;
}

export const accountApi = {
  session: () =>
    call<{ available: boolean; account?: Account | null; ai?: AiMessages }>('GET', '/session'),
  signOut: () => call('POST', '/sign-out'),
  removeAccount: () => call('DELETE', ''),
  list: async () => (await call<{ diagrams: DiagramEntry[] }>('GET', '/diagrams')).diagrams,
  create: (text: DiagramText) => call<SavedDiagram>('POST', '/diagrams', text),
  read: (id: string) => call<SavedDiagram>('GET', `/diagrams/${id}`),
  save: (id: string, revision: number, text: DiagramText) =>
    call<SavedDiagram>('PUT', `/diagrams/${id}`, { ...text, revision }),
  rename: (id: string, title: string) =>
    call<SavedDiagram>('PUT', `/diagrams/${id}/title`, { title }),
  remove: (id: string) => call('DELETE', `/diagrams/${id}`),
  versions: async (id: string) =>
    (await call<{ versions: DiagramVersion[] }>('GET', `/diagrams/${id}/versions`)).versions,
  messages: async (id: string) =>
    (await call<{ messages: ChatMessage[] }>('GET', `/diagrams/${id}/messages`)).messages,
  /** The AI may need up to a minute. */
  say: (id: string, message: { words: string; item: string; code: string; revision: number }) =>
    call<ChatAnswer>('POST', `/diagrams/${id}/messages`, message, 65_000),
};
