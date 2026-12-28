import type { Ask } from './ai.js';
import type { Database } from './database.js';
import { diagramsOf } from './diagrams.js';
import { Failure } from './failure.js';

export const chatLimits = {
  /** Messages for one person in a day, by the clock of UTC. */
  person: 10,
  /** Messages for everybody in a day, so that the free plan of the AI is enough. */
  everybody: 200,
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

  async function left() {
    const { rows } = await query<{ count: number }>(
      `select count from ai_use where account_id = $1 and day = (now() at time zone 'utc')::date`,
      [account]
    );
    return Math.max(0, chatLimits.person - (rows.at(0)?.count ?? 0));
  }

  /** Takes one message off the day of the person, before the AI is asked. */
  async function take() {
    const { rows: all } = await query<{ sum: string }>(
      `select coalesce(sum(count), 0) as sum from ai_use
       where day = (now() at time zone 'utc')::date`
    );
    if (Number(all[0].sum) >= chatLimits.everybody) throw new Failure('ai_busy');
    const { rows } = await query(
      `insert into ai_use (account_id, day, count)
       values ($1, (now() at time zone 'utc')::date, 1)
       on conflict (account_id, day) do update set count = ai_use.count + 1
       where ai_use.count < $2 returning count`,
      [account, chatLimits.person]
    );
    if (!rows.length) throw new Failure('no_messages_left');
  }

  const giveBack = () =>
    query(
      `update ai_use set count = count - 1
       where account_id = $1 and day = (now() at time zone 'utc')::date and count > 0`,
      [account]
    );

  return {
    messages,
    left,

    async send(id: string, { words, item, code, revision }: Request, ask: Ask) {
      const earlier = await messages(id);
      await take();
      let answer;
      try {
        answer = await ask({ words, item, code, before: earlier.slice(-chatLimits.before) });
      } catch (error) {
        // Nobody pays for a fault of the AI. An answer that cannot be drawn was still an answer.
        if (!(error instanceof Failure && error.code === 'not_drawn')) await giveBack();
        throw error;
      }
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
      return { messages: rows, diagram, left: await left() };
    },
  };
}
