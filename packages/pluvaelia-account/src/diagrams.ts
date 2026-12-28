import type { Database } from './database.js';
import { Failure } from './failure.js';

export const limits = {
  diagrams: 50,
  versions: 20,
  title: 200,
  code: 100_000,
  /** Bytes of code in one account, with the earlier versions. */
  account: 5_000_000,
  /** While someone writes, one earlier version is kept in this time. */
  minutesBetweenVersions: 10,
};

export interface DiagramText {
  title: string;
  code: string;
}
export interface Diagram extends DiagramText {
  id: string;
  revision: number;
  updatedAt: string;
}

const fields = `id, title, code, revision, updated_at as "updatedAt"`;

/** Every question names the account, so nobody reaches the diagrams of someone else. */
export function diagramsOf(database: Database, account: string) {
  const { query } = database;

  async function read(id: string) {
    const { rows } = await query<Diagram>(
      `select ${fields} from diagram where id = $1 and account_id = $2`,
      [id, account]
    );
    if (!rows.length) throw new Failure('not_found');
    return rows[0];
  }

  async function checkRoom(code: string) {
    const { rows } = await query<{ used: string }>(
      `select coalesce(sum(octet_length(code)), 0) as used from (
         select code from diagram where account_id = $1
         union all
         select v.code from diagram_version v join diagram d on d.id = v.diagram_id
         where d.account_id = $1
         union all
         select m.code from chat_message m join diagram d on d.id = m.diagram_id
         where d.account_id = $1 and m.code is not null
       ) kept`,
      [account]
    );
    if (Number(rows[0].used) + Buffer.byteLength(code) > limits.account) {
      throw new Failure('account_full');
    }
  }

  return {
    read,

    /** The newest first, each with the first lines of its code, which tell its type and its title. */
    async list() {
      const { rows } = await query(
        `select id, title, left(code, 400) as start, revision, updated_at as "updatedAt"
         from diagram where account_id = $1 order by updated_at desc, id`,
        [account]
      );
      return rows;
    },

    async create({ title, code }: DiagramText) {
      await checkRoom(code);
      const { rows } = await query<Diagram>(
        `insert into diagram (account_id, title, code)
         select $1::uuid, $2::text, $3::text
         where (select count(*) from diagram where account_id = $1::uuid) < $4
         returning ${fields}`,
        [account, title, code, limits.diagrams]
      );
      if (!rows.length) throw new Failure('too_many');
      return rows[0];
    },

    /** Saves over the revision that the writer knows. A newer one is not lost, but sent back. */
    async save(id: string, revision: number, { title, code }: DiagramText) {
      await checkRoom(code);
      const { rows } = await query<Diagram>(
        `with old as (
           select * from diagram where id = $1 and account_id = $2 and revision = $3 for update
         ), kept as (
           insert into diagram_version (diagram_id, revision, code, written_at)
           select id, revision, code, updated_at from old
           where code <> $5 and not exists (
             select 1 from diagram_version v
             where v.diagram_id = old.id and v.kept_at > now() - make_interval(mins => $6)
           )
         )
         update diagram set title = $4, code = $5, revision = diagram.revision + 1, updated_at = now()
         from old where diagram.id = old.id
         returning diagram.id, diagram.title, diagram.code, diagram.revision,
           diagram.updated_at as "updatedAt"`,
        [id, account, revision, title, code, limits.minutesBetweenVersions]
      );
      if (!rows.length) throw new Failure('changed_elsewhere', { diagram: await read(id) });
      await query(
        `delete from diagram_version where diagram_id = $1 and revision not in (
           select revision from diagram_version where diagram_id = $1
           order by revision desc limit $2
         )`,
        [id, limits.versions]
      );
      return rows[0];
    },

    async rename(id: string, title: string) {
      const { rows } = await query<Diagram>(
        `update diagram set title = $3, revision = revision + 1
         where id = $1 and account_id = $2 returning ${fields}`,
        [id, account, title]
      );
      if (!rows.length) throw new Failure('not_found');
      return rows[0];
    },

    async remove(id: string) {
      await query('delete from diagram where id = $1 and account_id = $2', [id, account]);
    },

    async versions(id: string) {
      await read(id);
      const { rows } = await query(
        `select revision, code, written_at as "writtenAt" from diagram_version
         where diagram_id = $1 order by revision desc`,
        [id]
      );
      return rows;
    },
  };
}
