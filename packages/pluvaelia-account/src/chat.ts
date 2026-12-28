import type { Ask } from './ai.js';
import type { Database } from './database.js';
import { diagramsOf } from './diagrams.js';
import { Failure } from './failure.js';

export const chatLimits = {
  /** Messages for one person in a minute, so that nobody takes the turns of all others. */
  person: 4,
  /**
   * Messages for everybody in a minute. The free plan reads 250,000 tokens in a minute, and the guide
   * alone has about 30,000. It also has a limit for the day, which Google tells us when it is reached.
   */
  everybody: 7,
  words: 2000,
  item: 200,
  code: 30_000,
  /** Messages kept with one diagram. */
  kept: 100,
  /** Messages that the AI sees again. */
  before: 8,
};

/**
 * Where Google does not allow its free plan to serve people: the European Economic Area, the United
 * Kingdom and Switzerland (https://ai.google.dev/gemini-api/terms).
 */
const closed = new Set(
  'AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO GB CH'.split(
    ' '
  )
);
export const isClosedIn = (country: string | string[] | undefined) => closed.has(String(country));

export interface Message {
  id: string;
  role: 'person' | 'ai';
  words: string;
  item: string;
  /** The diagram at this point, when it was another one than before. */
  code: string | null;
  writtenAt: string;
}
export interface Request {
  words: string;
  item: string;
  code: string;
  revision: number;
}

const fields = `id, role, words, item, code, written_at as "writtenAt"`;

export function chatOf(database: Database, account: string) {
  const { query } = database;
  const diagrams = diagramsOf(database, account);

  async function messages(diagram: string) {
    await diagrams.read(diagram);
    const { rows } = await query<Message>(
      `select ${fields} from chat_message where diagram_id = $1 order by id`,
      [diagram]
    );
    return rows;
  }

  /** Counts the message, unless there were too many in the last minute. */
  async function take() {
    const { rows } = await query<{ person: number; everybody: number }>(
      `select count(*) filter (where account_id = $1)::int as person, count(*)::int as everybody
       from ai_call where called_at > now() - interval '1 minute'`,
      [account]
    );
    if (rows[0].person >= chatLimits.person) throw new Failure('too_fast');
    if (rows[0].everybody >= chatLimits.everybody) throw new Failure('ai_busy');
    await query(`delete from ai_call where called_at < now() - interval '1 hour'`);
    await query('insert into ai_call (account_id) values ($1)', [account]);
  }

  return {
    messages,

    async send(id: string, { words, item, code, revision }: Request, ask: Ask) {
      const earlier = await messages(id);
      await take();
      const answer = await ask({ words, item, code, before: earlier.slice(-chatLimits.before) });
      const last = earlier.findLast((message) => message.code !== null)?.code ?? '';
      // What the person wrote by hand since then becomes a version too, so Undo can lead to it.
      const byHand = code.trim() && code !== last ? code : null;
      const { rows } = await query<Message>(
        `insert into chat_message (diagram_id, role, words, item, code)
         values ($1, 'person', $2, $3, $4), ($1, 'ai', $5, '', $6)
         returning ${fields}`,
        [id, words, item, byHand, answer.words, answer.code || null]
      );
      await query(
        `delete from chat_message where diagram_id = $1 and id not in (
           select id from chat_message where diagram_id = $1 order by id desc limit $2
         )`,
        [id, chatLimits.kept]
      );
      let diagram;
      if (answer.code) {
        // Saved here, so that it is not lost when the page is closed before the answer comes.
        const { title } = await diagrams.read(id);
        try {
          diagram = await diagrams.save(id, revision, { title, code: answer.code });
        } catch (error) {
          // It has changed meanwhile, and the page decides what becomes of the answer.
          if (!(error instanceof Failure)) throw error;
        }
      }
      return { messages: rows, diagram };
    },
  };
}
